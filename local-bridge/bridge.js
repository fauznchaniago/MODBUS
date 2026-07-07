const WebSocket = require('ws');
const net = require('net');

// Generate unique Bridge ID
const bridgeId = 'BRIDGE-' + Math.random().toString(36).substring(2, 8).toUpperCase();

// Default to the shared app URL of this workspace
const targetCloud = process.argv[2] || "wss://ais-pre-llkhrzgsr64gmwryxvaf6w-252674998449.asia-southeast1.run.app/bridge";

console.clear();
console.log("====================================");
console.log(" I&C GUIDE LOCAL MODBUS BRIDGE");
console.log("====================================");
console.log(`Bridge ID : ${bridgeId}`);
console.log(`Cloud Url : ${targetCloud}`);
console.log(`Cloud     : CONNECTING...`);
console.log("------------------------------------\n");

const ws = new WebSocket(`${targetCloud}?bridgeId=${bridgeId}`);

ws.on('open', () => {
  console.log(`Cloud     : CONNECTED`);
  console.log(`Status    : BRIDGE ONLINE\n`);
  console.log("Waiting for Modbus requests...");
});

ws.on('close', () => {
  console.log(`\nCloud     : DISCONNECTED`);
  console.log(`Status    : OFFLINE`);
  console.log("Reconnecting in 5 seconds...");
  setTimeout(() => {
    process.exit(1); // Exit so bat script loop restarts it
  }, 5000);
});

ws.on('error', (err) => {
  console.error(`\nWebSocket Error: ${err.message}`);
});

// Helper to convert buffer to spaced HEX string for printing logs
function bufferToHex(buf) {
  const arr = [];
  for (let i = 0; i < buf.length; i++) {
    arr.push(buf[i].toString(16).toUpperCase().padStart(2, '0'));
  }
  return arr.join(' ');
}

// Function to query a local Modbus device
function queryLocalModbus(payload) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    
    let timeoutId = setTimeout(() => {
      socket.destroy();
      reject(new Error('MODBUS TIMEOUT'));
    }, 2500);

    console.log(`\n[${new Date().toLocaleTimeString()}] MODBUS CONNECTING to ${payload.host}:${payload.port}...`);

    socket.connect(payload.port, payload.host, () => {
      clearTimeout(timeoutId);
      console.log(`[${new Date().toLocaleTimeString()}] MODBUS CONNECTED to ${payload.host}:${payload.port}`);

      // Assemble Modbus TCP frame
      const txId = Math.floor(Math.random() * 65535);
      let reqBuf;

      if (payload.functionCode >= 1 && payload.functionCode <= 4) {
        reqBuf = Buffer.alloc(12);
        reqBuf.writeUInt16BE(txId, 0);
        reqBuf.writeUInt16BE(0, 2); // Protocol
        reqBuf.writeUInt16BE(6, 4); // Length
        reqBuf.writeUInt8(payload.slaveId, 6);
        reqBuf.writeUInt8(payload.functionCode, 7);
        reqBuf.writeUInt16BE(payload.address, 8);
        reqBuf.writeUInt16BE(payload.quantity, 10);
      } else if (payload.functionCode === 5) {
        const val = payload.writeValues && payload.writeValues[0] ? 0xFF00 : 0x0000;
        reqBuf = Buffer.alloc(12);
        reqBuf.writeUInt16BE(txId, 0);
        reqBuf.writeUInt16BE(0, 2);
        reqBuf.writeUInt16BE(6, 4);
        reqBuf.writeUInt8(payload.slaveId, 6);
        reqBuf.writeUInt8(5, 7);
        reqBuf.writeUInt16BE(payload.address, 8);
        reqBuf.writeUInt16BE(val, 10);
      } else if (payload.functionCode === 6) {
        const val = payload.writeValues ? payload.writeValues[0] : 0;
        reqBuf = Buffer.alloc(12);
        reqBuf.writeUInt16BE(txId, 0);
        reqBuf.writeUInt16BE(0, 2);
        reqBuf.writeUInt16BE(6, 4);
        reqBuf.writeUInt8(payload.slaveId, 6);
        reqBuf.writeUInt8(6, 7);
        reqBuf.writeUInt16BE(payload.address, 8);
        reqBuf.writeUInt16BE(val, 10);
      } else {
        socket.destroy();
        return reject(new Error(`Unsupported function code: FC ${payload.functionCode}`));
      }

      console.log(`[${new Date().toLocaleTimeString()}] TX: ${bufferToHex(reqBuf)}`);

      timeoutId = setTimeout(() => {
        socket.destroy();
        reject(new Error('MODBUS TIMEOUT'));
      }, 2000);

      socket.write(reqBuf);

      let dataBuffer = Buffer.alloc(0);
      socket.on('data', (chunk) => {
        dataBuffer = Buffer.concat([dataBuffer, chunk]);
        if (dataBuffer.length >= 9) {
          clearTimeout(timeoutId);
          socket.destroy();

          console.log(`[${new Date().toLocaleTimeString()}] RX: ${bufferToHex(dataBuffer)}`);

          const rxFnCode = dataBuffer.readUInt8(7);
          if (rxFnCode === (payload.functionCode + 0x80)) {
            const exceptionCode = dataBuffer.readUInt8(8);
            return reject(new Error(`Modbus Slave Exception: Code ${exceptionCode}`));
          }

          const values = [];
          if (payload.functionCode === 1 || payload.functionCode === 2) {
            const byteCount = dataBuffer.readUInt8(8);
            for (let i = 0; i < payload.quantity; i++) {
              const byteIdx = Math.floor(i / 8);
              const bitIdx = i % 8;
              if (9 + byteIdx < dataBuffer.length) {
                const b = dataBuffer.readUInt8(9 + byteIdx);
                values.push((b & (1 << bitIdx)) !== 0);
              }
            }
          } else if (payload.functionCode === 3 || payload.functionCode === 4) {
            const byteCount = dataBuffer.readUInt8(8);
            const count = Math.min(payload.quantity, Math.floor(byteCount / 2));
            for (let i = 0; i < count; i++) {
              if (9 + i * 2 + 1 < dataBuffer.length) {
                values.push(dataBuffer.readUInt16BE(9 + i * 2));
              }
            }
          } else if (payload.functionCode === 5 || payload.functionCode === 6) {
            values.push(payload.writeValues ? payload.writeValues[0] : 0);
          }

          resolve({
            values,
            txHex: bufferToHex(reqBuf),
            rxHex: bufferToHex(dataBuffer)
          });
        }
      });
    });

    socket.on('error', (err) => {
      clearTimeout(timeoutId);
      socket.destroy();
      let errorType = 'SOCKET ERROR';
      if (err.code === 'ECONNREFUSED') {
        errorType = 'CONNECTION REFUSED';
      } else if (err.code === 'ETIMEDOUT') {
        errorType = 'MODBUS TIMEOUT';
      }
      console.log(`[${new Date().toLocaleTimeString()}] ${errorType}: ${err.message}`);
      reject(new Error(`${errorType}: ${err.message}`));
    });
  });
}

// Function to test a raw connection probe
function testConnectionProbe(payload) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let timeoutId = setTimeout(() => {
      socket.destroy();
      reject(new Error('MODBUS TIMEOUT'));
    }, 2500);

    console.log(`\n[${new Date().toLocaleTimeString()}] MODBUS CONNECTING (Probe) to ${payload.host}:${payload.port}...`);

    socket.connect(payload.port, payload.host, () => {
      clearTimeout(timeoutId);
      socket.destroy();
      console.log(`[${new Date().toLocaleTimeString()}] MODBUS CONNECTED (Probe success)`);
      resolve({ connected: true });
    });

    socket.on('error', (err) => {
      clearTimeout(timeoutId);
      socket.destroy();
      let errorType = 'SOCKET ERROR';
      if (err.code === 'ECONNREFUSED') {
        errorType = 'CONNECTION REFUSED';
      }
      console.log(`[${new Date().toLocaleTimeString()}] ${errorType}: ${err.message}`);
      reject(new Error(`${errorType}: ${err.message}`));
    });
  });
}

ws.on('message', async (data) => {
  try {
    const message = JSON.parse(data.toString());
    if (message.type === 'request') {
      try {
        const result = await queryLocalModbus(message.payload);
        ws.send(JSON.stringify({
          type: 'response',
          id: message.id,
          success: true,
          data: result
        }));
      } catch (err) {
        ws.send(JSON.stringify({
          type: 'response',
          id: message.id,
          success: false,
          error: err.message
        }));
      }
    } else if (message.type === 'connect_probe') {
      try {
        const result = await testConnectionProbe(message.payload);
        ws.send(JSON.stringify({
          type: 'response',
          id: message.id,
          success: true,
          data: result
        }));
      } catch (err) {
        ws.send(JSON.stringify({
          type: 'response',
          id: message.id,
          success: false,
          error: err.message
        }));
      }
    }
  } catch (err) {
    console.error('Error handling message from Cloud:', err);
  }
});
