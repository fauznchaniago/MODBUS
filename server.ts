import express from "express";
import path from "path";
import net from "net";
import { createServer as createViteServer } from "vite";
import http from "http";
import { WebSocketServer, WebSocket } from "ws";

interface ModbusQuery {
  host: string;
  port: number;
  slaveId: number;
  functionCode: number;
  address: number;
  quantity: number;
  writeValues?: number[];
}

function buildReadRequest(transactionId: number, slaveId: number, functionCode: number, startAddress: number, quantity: number): Buffer {
  const buf = Buffer.alloc(12);
  buf.writeUInt16BE(transactionId, 0);
  buf.writeUInt16BE(0, 2); // Protocol ID
  buf.writeUInt16BE(6, 4); // Length
  buf.writeUInt8(slaveId, 6);
  buf.writeUInt8(functionCode, 7);
  buf.writeUInt16BE(startAddress, 8);
  buf.writeUInt16BE(quantity, 10);
  return buf;
}

function bufferToSpaceHex(buf: Buffer): string {
  const arr = [];
  for (let i = 0; i < buf.length; i++) {
    arr.push(buf[i].toString(16).toUpperCase().padStart(2, '0'));
  }
  return arr.join(' ');
}

function queryModbusTCP(query: ModbusQuery): Promise<{ values: any[]; txHex: string; rxHex: string }> {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let timeoutId = setTimeout(() => {
      socket.destroy();
      reject(new Error('Connection Timeout (TCP Port 502) - Check physical cabling, subnet routing, or device IP.'));
    }, 2500);

    socket.connect(query.port, query.host, () => {
      clearTimeout(timeoutId);
      
      const txId = Math.floor(Math.random() * 65535);
      let reqBuf: Buffer;
      
      if (query.functionCode === 1 || query.functionCode === 2 || query.functionCode === 3 || query.functionCode === 4) {
        reqBuf = buildReadRequest(txId, query.slaveId, query.functionCode, query.address, query.quantity);
      } else if (query.functionCode === 5) {
        const val = query.writeValues && query.writeValues[0] ? 0xFF00 : 0x0000;
        reqBuf = Buffer.alloc(12);
        reqBuf.writeUInt16BE(txId, 0);
        reqBuf.writeUInt16BE(0, 2);
        reqBuf.writeUInt16BE(6, 4);
        reqBuf.writeUInt8(query.slaveId, 6);
        reqBuf.writeUInt8(5, 7);
        reqBuf.writeUInt16BE(query.address, 8);
        reqBuf.writeUInt16BE(val, 10);
      } else if (query.functionCode === 6) {
        const val = query.writeValues ? query.writeValues[0] : 0;
        reqBuf = Buffer.alloc(12);
        reqBuf.writeUInt16BE(txId, 0);
        reqBuf.writeUInt16BE(0, 2);
        reqBuf.writeUInt16BE(6, 4);
        reqBuf.writeUInt8(query.slaveId, 6);
        reqBuf.writeUInt8(6, 7);
        reqBuf.writeUInt16BE(query.address, 8);
        reqBuf.writeUInt16BE(val, 10);
      } else {
        socket.destroy();
        return reject(new Error(`Unsupported function code: FC ${query.functionCode}`));
      }

      const txHex = bufferToSpaceHex(reqBuf);

      timeoutId = setTimeout(() => {
        socket.destroy();
        reject(new Error('Response Timeout - Device did not respond to the Modbus protocol frame.'));
      }, 1500);

      socket.write(reqBuf);

      let dataBuffer = Buffer.alloc(0);

      socket.on('data', (chunk) => {
        dataBuffer = Buffer.concat([dataBuffer, chunk]);
        
        if (dataBuffer.length >= 9) {
          clearTimeout(timeoutId);
          socket.destroy();

          const rxHex = bufferToSpaceHex(dataBuffer);
          const rxFnCode = dataBuffer.readUInt8(7);

          // Check for exception response (highest bit set)
          if (rxFnCode === (query.functionCode + 0x80)) {
            const exceptionCode = dataBuffer.readUInt8(8);
            const messages: Record<number, string> = {
              1: 'Illegal Function (FC not supported by hardware)',
              2: 'Illegal Data Address (Register address out of range)',
              3: 'Illegal Data Value (Value not permitted)',
              4: 'Slave Device Failure (Hardware error on device)',
            };
            const msg = messages[exceptionCode] || `Unknown Modbus Exception Code ${exceptionCode}`;
            return reject(new Error(`Modbus Exception: ${msg}`));
          }

          if (rxFnCode !== query.functionCode) {
            return reject(new Error(`Mismatch in response function code: expected FC ${query.functionCode}, received FC ${rxFnCode}`));
          }

          const values: any[] = [];
          
          if (query.functionCode === 1 || query.functionCode === 2) {
            const byteCount = dataBuffer.readUInt8(8);
            for (let i = 0; i < query.quantity; i++) {
              const byteIdx = Math.floor(i / 8);
              const bitIdx = i % 8;
              if (9 + byteIdx < dataBuffer.length) {
                const b = dataBuffer.readUInt8(9 + byteIdx);
                values.push((b & (1 << bitIdx)) !== 0);
              }
            }
          } else if (query.functionCode === 3 || query.functionCode === 4) {
            const byteCount = dataBuffer.readUInt8(8);
            const count = Math.min(query.quantity, Math.floor(byteCount / 2));
            for (let i = 0; i < count; i++) {
              if (9 + i * 2 + 1 < dataBuffer.length) {
                values.push(dataBuffer.readUInt16BE(9 + i * 2));
              }
            }
          } else if (query.functionCode === 5 || query.functionCode === 6) {
            values.push(query.writeValues ? query.writeValues[0] : 0);
          }

          resolve({ values, txHex, rxHex });
        }
      });
    });

    socket.on('error', (err) => {
      clearTimeout(timeoutId);
      socket.destroy();
      reject(new Error(`TCP Socket Error: ${err.message}`));
    });
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Active WebSocket Bridges
  const activeBridges = new Map<string, WebSocket>();
  const pendingRequests = new Map<string, {
    resolve: (val: any) => void;
    reject: (err: any) => void;
    timeoutId: NodeJS.Timeout;
  }>();

  app.use(express.json());

  // API health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // API to list active bridges
  app.get("/api/bridge/active", (req, res) => {
    res.json({ success: true, bridges: Array.from(activeBridges.keys()) });
  });

  // Endpoints to download the local-bridge files directly
  app.get("/api/bridge/download/bridge.js", (req, res) => {
    res.download(path.join(process.cwd(), "local-bridge", "bridge.js"), "bridge.js");
  });
  app.get("/api/bridge/download/package.json", (req, res) => {
    res.download(path.join(process.cwd(), "local-bridge", "package.json"), "package.json");
  });
  app.get("/api/bridge/download/start.bat", (req, res) => {
    res.download(path.join(process.cwd(), "local-bridge", "start.bat"), "start.bat");
  });

  // Connect/probe physical device via bridge
  app.post("/api/bridge/connect", async (req, res) => {
    try {
      const { bridgeId, host, port } = req.body;
      if (!bridgeId) {
        return res.status(400).json({ success: false, error: "Bridge ID is required." });
      }
      const ws = activeBridges.get(bridgeId);
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        return res.status(400).json({ success: false, error: `Bridge "${bridgeId}" is offline. Please launch the local agent.` });
      }

      const requestId = Math.random().toString(36).substring(2, 15);
      const promise = new Promise((resolve, reject) => {
        const timeoutId = setTimeout(() => {
          pendingRequests.delete(requestId);
          reject(new Error('Bridge Probe Timeout - Local bridge is not responding.'));
        }, 5000);

        pendingRequests.set(requestId, { resolve, reject, timeoutId });
      });

      ws.send(JSON.stringify({
        type: "connect_probe",
        id: requestId,
        payload: {
          host: host || "127.0.0.1",
          port: Number(port) || 502
        }
      }));

      const result: any = await promise;
      res.json({ success: true, message: "Connected successfully through local bridge.", details: result });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Physical Modbus TCP gateway proxy endpoint
  app.post("/api/modbus/poll", async (req, res) => {
    try {
      const { host, port, slaveId, functionCode, address, quantity, writeValues, bridgeId } = req.body;
      
      if (!host) {
        return res.status(400).json({ success: false, error: "Host IP/Address is required." });
      }

      // If bridgeId is supplied, route through WebSocket bridge
      if (bridgeId) {
        const ws = activeBridges.get(bridgeId);
        if (!ws || ws.readyState !== WebSocket.OPEN) {
          return res.status(400).json({ success: false, error: `Local Bridge "${bridgeId}" is offline. Please launch the local agent.` });
        }

        const requestId = Math.random().toString(36).substring(2, 15);
        const promise = new Promise((resolve, reject) => {
          const timeoutId = setTimeout(() => {
            pendingRequests.delete(requestId);
            reject(new Error('Bridge Request Timeout - The local bridge agent did not respond.'));
          }, 4500);

          pendingRequests.set(requestId, { resolve, reject, timeoutId });
        });

        ws.send(JSON.stringify({
          type: "request",
          id: requestId,
          payload: {
            host,
            port: Number(port) || 502,
            slaveId: Number(slaveId) || 1,
            functionCode: Number(functionCode),
            address: Number(address),
            quantity: Number(quantity),
            writeValues
          }
        }));

        const result: any = await promise;
        return res.json({ success: true, ...result });
      }

      // Default native cloud connection for public IPs/hostnames
      const result = await queryModbusTCP({
        host,
        port: Number(port) || 502,
        slaveId: Number(slaveId) || 1,
        functionCode: Number(functionCode),
        address: Number(address),
        quantity: Number(quantity),
        writeValues
      });

      res.json({ success: true, ...result });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Vite middleware for development or serving assets for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite dev server middleware mounted.");
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Create HTTP Server to handle both Express and WebSocket Upgrade
  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const urlObj = new URL(request.url || '', `http://${request.headers.host || 'localhost'}`);
    if (urlObj.pathname === '/bridge') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (ws, request) => {
    const urlObj = new URL(request.url || '', `http://${request.headers.host || 'localhost'}`);
    const bridgeId = urlObj.searchParams.get('bridgeId');

    if (!bridgeId) {
      ws.close(4001, "Missing bridgeId");
      return;
    }

    activeBridges.set(bridgeId, ws);
    console.log(`[WS Server] Bridge ${bridgeId} connected successfully.`);

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        if (message.type === 'response') {
          const pending = pendingRequests.get(message.id);
          if (pending) {
            clearTimeout(pending.timeoutId);
            pendingRequests.delete(message.id);
            if (message.success) {
              pending.resolve(message.data);
            } else {
              pending.reject(new Error(message.error));
            }
          }
        }
      } catch (err) {
        console.error(`[WS Server] Error parsing bridge message:`, err);
      }
    });

    ws.on('close', () => {
      activeBridges.delete(bridgeId);
      console.log(`[WS Server] Bridge ${bridgeId} disconnected.`);
    });

    ws.on('error', (err) => {
      console.error(`[WS Server] Bridge ${bridgeId} error:`, err);
    });
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Express Full-Stack Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
