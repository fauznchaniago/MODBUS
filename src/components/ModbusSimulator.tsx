import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Square, 
  Pause, 
  Database, 
  Network, 
  Activity, 
  FileText, 
  RefreshCw, 
  Zap, 
  Sliders, 
  Eye, 
  HelpCircle, 
  AlertTriangle, 
  CheckCircle2, 
  Info, 
  Settings, 
  Link2, 
  Terminal, 
  ArrowRight, 
  ChevronRight, 
  Download, 
  Upload, 
  ToggleLeft, 
  ToggleRight, 
  Cpu,
  BookOpen,
  Globe
} from 'lucide-react';

// Define the display format options
enum DisplayFormat {
  INTEGER = 'Integer',
  HEX = 'Hex',
  BINARY = 'Binary',
  LED = 'LED',
  FLOAT_REV = 'FloatReverse'
}

// Define the available target devices for real-time connection
interface OTDevice {
  id: string;
  name: string;
  ipAddress: string;
  port: number;
  slaveId: number;
  description: string;
  type: 'meter' | 'vsd' | 'sensor';
  defaultStartAddress: number;
}

const OT_DEVICES: OTDevice[] = [
  {
    id: 'ion_s2p',
    name: 'ION Meter S2P Substation',
    ipAddress: '192.168.35.8',
    port: 502,
    slaveId: 1,
    description: 'Relay Substation Power Quality & Energy Billing Historian.',
    type: 'meter',
    defaultStartAddress: 206
  },
  {
    id: 'ion_sst',
    name: 'ION Meter SST Solar Plant',
    ipAddress: '192.168.35.11',
    port: 502,
    slaveId: 1,
    description: 'Inverter Grid-TIE Metering & Real-time Load Balance.',
    type: 'meter',
    defaultStartAddress: 206
  },
  {
    id: 'vsd_g120',
    name: 'Siemens G120 Motor Drive',
    ipAddress: '192.168.35.20',
    port: 502,
    slaveId: 2,
    description: 'Variable Speed Conveyor Pump Motor Controller.',
    type: 'vsd',
    defaultStartAddress: 206
  },
  {
    id: 'esp_temp',
    name: 'DAQ Env Chamber Sensor',
    ipAddress: '192.168.0.5',
    port: 502,
    slaveId: 3,
    description: 'Ambient clean-room telemetry (Temp/Humidity).',
    type: 'sensor',
    defaultStartAddress: 206
  }
];

// Hex helper functions
const toHexByte = (val: number): string => {
  const h = (val & 0xFF).toString(16).toUpperCase();
  return h.length === 1 ? '0' + h : h;
};

const toHexWord = (val: number): string => {
  const h1 = toHexByte((val >> 8) & 0xFF);
  const h2 = toHexByte(val & 0xFF);
  return h1 + ' ' + h2;
};

const isPrivateIp = (ip: string): boolean => {
  const trimmed = ip.trim();
  if (trimmed === 'localhost' || trimmed === '127.0.0.1') return true;
  return /^192\.168\./.test(trimmed) || 
         /^10\./.test(trimmed) || 
         /^172\.(1[6-9]|2[0-9]|3[01])\./.test(trimmed);
};

export default function ModbusSimulator() {
  // Communication config
  const [commMode, setCommMode] = useState<'TCP' | 'UDP' | 'RTU'>('TCP');
  const [ipAddress, setIpAddress] = useState<string>('192.168.35.8');
  const [port, setPort] = useState<number>(502);
  const [slaveId, setSlaveId] = useState<number>(1);
  const [displayFormat, setDisplayFormat] = useState<DisplayFormat>(DisplayFormat.INTEGER);
  const [pollInterval, setPollInterval] = useState<number>(2000);
  const [isPolling, setIsPolling] = useState<boolean>(true);

  // Serial RTU configs
  const [comPort, setComPort] = useState<string>('COM1');
  const [baudRate, setBaudRate] = useState<number>(9600);
  const [parity, setParity] = useState<'None' | 'Even' | 'Odd'>('None');
  const [dataBits, setDataBits] = useState<number>(8);
  const [stopBits, setStopBits] = useState<number>(1);

  // Active status
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [selectedDevice, setSelectedDevice] = useState<OTDevice>(OT_DEVICES[0]);

  // Query specifications
  const [startAddress, setStartAddress] = useState<number>(206);
  const [size, setSize] = useState<number>(64);
  const [activeFunction, setActiveFunction] = useState<string>('Read Holding Registers (03)');

  // Registers state map (keys 206 to 301)
  const [registers, setRegisters] = useState<Record<number, number>>({});
  const [coils, setCoils] = useState<Record<number, boolean>>({});

  // Connected live hardware simulated variables
  const [vsdMotorRunning, setVsdMotorRunning] = useState<boolean>(false);
  const [vsdTargetFreq, setVsdTargetFreq] = useState<number>(35.0);
  const [vsdActualFreq, setVsdActualFreq] = useState<number>(0.0);
  const [vsdCurrent, setVsdCurrent] = useState<number>(0.0);
  const [vsdTemperature, setVsdTemperature] = useState<number>(42.5);
  const [meterVoltage, setMeterVoltage] = useState<number>(399.8);
  const [meterCurrent, setMeterCurrent] = useState<number>(45.2);
  const [meterKwh, setMeterKwh] = useState<number>(12845.3);
  const [sensorTemp, setSensorTemp] = useState<number>(23.8);
  const [sensorHumid, setSensorHumid] = useState<number>(54.2);

  // Communication Logs
  const [logs, setLogs] = useState<string[]>([]);
  const [isLogPaused, setIsLogPaused] = useState<boolean>(false);
  const logContainerRef = useRef<HTMLDivElement>(null);

  // Write single dialog
  const [writeRegisterAddr, setWriteRegisterAddr] = useState<number>(206);
  const [writeRegisterVal, setWriteRegisterVal] = useState<number>(0);
  const [writeCoilAddr, setWriteCoilAddr] = useState<number>(206);
  const [writeCoilVal, setWriteCoilVal] = useState<boolean>(false);

  // Active user selection for double-click edits in grid
  const [editingRegister, setEditingRegister] = useState<number | null>(null);
  const [editingValStr, setEditingValStr] = useState<string>('');

  // Interactive physical field connection checklist states
  const [checklist, setChecklist] = useState<Record<number, boolean>>({
    1: false,
    2: false,
    3: false,
    4: false,
    5: false,
    6: false,
  });

  const [guideTab, setGuideTab] = useState<'tcp' | 'rtu' | 'polling' | 'wifi'>('polling');
  const [connectionType, setConnectionType] = useState<'simulation' | 'hardware'>('simulation');
  const isLocalEnvironment = typeof window !== 'undefined' && 
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const [isFlashingTx, setIsFlashingTx] = useState<boolean>(false);
  const [isFlashingRx, setIsFlashingRx] = useState<boolean>(false);

  // Local Bridge Configs
  const [useBridge, setUseBridge] = useState<boolean>(true);
  const [bridgeId, setBridgeId] = useState<string>(() => (typeof window !== 'undefined' ? localStorage.getItem('modbus_bridge_id') || '' : ''));
  const [onlineBridges, setOnlineBridges] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('modbus_bridge_id', bridgeId);
    }
  }, [bridgeId]);

  useEffect(() => {
    let activeInterval: NodeJS.Timeout | null = null;
    const fetchActiveBridges = async () => {
      try {
        const response = await fetch('/api/bridge/active');
        const data = await response.json();
        if (data.success && Array.isArray(data.bridges)) {
          setOnlineBridges(data.bridges);
        }
      } catch (err) {
        // Silent error
      }
    };
    fetchActiveBridges();
    activeInterval = setInterval(fetchActiveBridges, 3000);
    return () => {
      if (activeInterval) clearInterval(activeInterval);
    };
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportMap = () => {
    try {
      // Create a CSV of all currently mapped registers
      let csvContent = 'Address,Value,Display_Hex,Device_Mapping\n';
      
      // We will loop from startAddress up to startAddress + size
      for (let i = 0; i < size; i++) {
        const addr = startAddress + i;
        const val = registers[addr] || 0;
        const hexStr = '0x' + val.toString(16).toUpperCase().padStart(4, '0');
        
        let mappingLabel = '';
        if (selectedDevice.id === 'vsd_g120' && addr >= 220 && addr <= 224) {
          mappingLabel = addr === 220 ? 'CTRL' : addr === 221 ? 'SET_HZ' : addr === 222 ? 'ACT_RPM' : addr === 223 ? 'CURR' : 'TEMP';
        } else if (selectedDevice.id === 'ion_s2p' && addr >= 206 && addr <= 215) {
          mappingLabel = addr === 206 ? 'VOLT_A' : addr === 209 ? 'CURR_A' : addr === 212 ? 'KW_TOT' : addr === 215 ? 'KWH' : 'METER';
        } else if (selectedDevice.id === 'esp_temp' && addr >= 230 && addr <= 231) {
          mappingLabel = addr === 230 ? 'CHBR_T' : 'CHBR_H';
        }
        
        csvContent += `${addr},${val},${hexStr},"${mappingLabel}"\n`;
      }
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `Modbus_Register_Map_${selectedDevice.id || 'Custom'}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      addLog(`System - Exported register map successfully for Excel. (${size} registers)`, 'success');
    } catch (err: any) {
      addLog(`System - Failed to export register map: ${err.message}`, 'err');
    }
  };

  const handleImportMap = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;
        
        const lines = text.split(/\r?\n/);
        const importedRegisters: Record<number, number> = { ...registers };
        let count = 0;
        
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          
          const parts = line.split(',');
          if (parts.length >= 2) {
            const addr = parseInt(parts[0].trim(), 10);
            const val = parseInt(parts[1].trim(), 10);
            
            if (!isNaN(addr) && !isNaN(val)) {
              importedRegisters[addr] = val;
              count++;
            }
          }
        }
        
        setRegisters(importedRegisters);
        addLog(`System - Imported ${count} registers successfully from CSV.`, 'success');
      } catch (err: any) {
        addLog(`System - Failed to parse register map file: ${err.message}`, 'err');
      }
    };
    reader.readAsText(file);
    // Reset the input value so the same file can be imported again
    e.target.value = '';
  };

  // Setup initial register block
  useEffect(() => {
    const initialRegs: Record<number, number> = {};
    const initialCoils: Record<number, boolean> = {};
    for (let i = 100; i < 400; i++) {
      initialRegs[i] = 0;
      initialCoils[i] = false;
    }

    // Populate defaults for ION meter / VSD / ESP sensors
    // ION Meter values
    initialRegs[206] = 400;  // Phase Voltage A-B
    initialRegs[207] = 401;  // Phase Voltage B-C
    initialRegs[208] = 398;  // Phase Voltage C-A
    initialRegs[209] = 45;   // Phase Current A
    initialRegs[210] = 46;   // Phase Current B
    initialRegs[211] = 45;   // Phase Current C
    initialRegs[212] = 312;  // Power Total kW
    initialRegs[213] = 98;   // Power Factor * 100
    initialRegs[214] = 5002; // Grid Frequency * 100
    initialRegs[215] = 12845; // Energy Total kWh

    // VSD initial registers
    initialRegs[220] = 0;    // Control word (0: STOP, 1: RUN)
    initialRegs[221] = 350;  // Speed Setpoint (35.0 Hz * 10)
    initialRegs[222] = 0;    // Output speed (RPM)
    initialRegs[223] = 0;    // Output current (Amps * 10)
    initialRegs[224] = 425;  // Temp (42.5 degC * 10)

    // ESP Cleanroom sensors
    initialRegs[230] = 238;  // Temp * 10
    initialRegs[231] = 542;  // Humid * 10

    setRegisters(initialRegs);
    setCoils(initialCoils);

    // Initial log
    addLog('System - Modbus Master application initialized. Ready to connect.', 'info');
  }, []);

  // Sync state between Modbus Register Map and Live Hardware variables
  // Fulfill the dynamic real-time bidirection requirement
  useEffect(() => {
    // If registers state changes, update variables if selected device matches
    if (selectedDevice.id === 'vsd_g120') {
      const runningState = (registers[220] || 0) > 0;
      const targetSpeed = (registers[221] || 0) / 10.0;
      
      if (runningState !== vsdMotorRunning) {
        setVsdMotorRunning(runningState);
        addLog(`Device Sync - VSD Motor Run logic modified to ${runningState ? 'START' : 'STOP'} via Register 220.`, 'sync');
      }
      if (Math.abs(targetSpeed - vsdTargetFreq) > 0.05) {
        setVsdTargetFreq(targetSpeed);
        addLog(`Device Sync - VSD Frequency reference adjusted to ${targetSpeed} Hz via Register 221.`, 'sync');
      }
    }
  }, [registers, selectedDevice]);

  // Handle hardware physics simulation loop (runs even if disconnected, but registers only poll if connected)
  useEffect(() => {
    const timer = setInterval(() => {
      // 1. Siemens VSD physics
      setVsdActualFreq(prev => {
        if (!vsdMotorRunning) {
          const next = Math.max(0, prev - 1.5);
          if (next !== prev) {
            setRegisters(r => ({ ...r, 222: Math.round((next / 50.0) * 1480), 223: Math.round(next * 0.15 * 10) }));
          }
          return next;
        }
        const diff = vsdTargetFreq - prev;
        let next = prev;
        if (Math.abs(diff) < 0.2) {
          next = vsdTargetFreq;
        } else {
          next = prev + (diff > 0 ? 1.0 : -1.8);
        }
        
        if (next !== prev) {
          // Sync with registers: 222 (RPM, where 50Hz is 1480 RPM) and 223 (Current, Amps * 10)
          const rpmVal = Math.round((next / 50.0) * 1480);
          const currentVal = Math.round((next * 0.22 + 1.2) * 10);
          setRegisters(r => ({ ...r, 222: rpmVal, 223: currentVal }));
        }
        return next;
      });

      // Update current based on frequency
      setVsdCurrent(prev => {
        if (vsdActualFreq === 0) return 0;
        return Number((vsdActualFreq * 0.22 + 1.2).toFixed(1));
      });

      // Update temperature slowly
      setVsdTemperature(prev => {
        const ambient = 28.5;
        const speedRatio = vsdActualFreq / 50.0;
        const targetTemp = vsdMotorRunning ? ambient + 18.0 + (speedRatio * 15.0) : ambient;
        const diff = targetTemp - prev;
        const next = prev + diff * 0.05;
        setRegisters(r => ({ ...r, 224: Math.round(next * 10) }));
        return Number(next.toFixed(1));
      });

      // 2. ION Meter Fluctuations
      setMeterVoltage(prev => {
        const base = 400.0;
        const dev = (Math.random() - 0.5) * 1.8;
        const next = Number((base + dev).toFixed(1));
        const currentA = Math.max(0, Math.round(meterCurrent + (Math.random() - 0.5) * 1.2));
        
        setRegisters(r => ({
          ...r,
          206: Math.round(next),
          207: Math.round(base + (Math.random() - 0.5) * 1.5),
          208: Math.round(base - 1.2 + (Math.random() - 0.5) * 1.5),
          209: currentA,
          210: Math.round(currentA + (Math.random() - 0.5) * 0.5),
          211: Math.round(currentA - 0.8 + (Math.random() - 0.5) * 0.6),
          212: Math.round((next * currentA * 1.732 * 0.92) / 1000.0)
        }));
        return next;
      });

      setMeterKwh(prev => {
        const increment = (meterVoltage * meterCurrent * 1.732 * 0.92) / (3600.0 * 1000.0) * 10.0; // sped up 10x
        const next = prev + increment;
        setRegisters(r => ({ ...r, 215: Math.round(next) }));
        return next;
      });

      // 3. Environment Chamber Temperature sensor
      setSensorTemp(prev => {
        const base = 23.5;
        const dev = Math.sin(Date.now() / 60000.0) * 0.6;
        const next = Number((base + dev + (Math.random() - 0.5) * 0.1).toFixed(1));
        setRegisters(r => ({ ...r, 230: Math.round(next * 10) }));
        return next;
      });

      setSensorHumid(prev => {
        const base = 54.0;
        const dev = Math.cos(Date.now() / 45000.0) * 1.2;
        const next = Number((base + dev).toFixed(1));
        setRegisters(r => ({ ...r, 231: Math.round(next * 10) }));
        return next;
      });

    }, 1000);

    return () => clearInterval(timer);
  }, [vsdMotorRunning, vsdTargetFreq, vsdActualFreq, meterCurrent]);

  // Handle Poll Trigger Loop
  useEffect(() => {
    let pollTimer: NodeJS.Timeout | null = null;
    if (isConnected && isPolling && pollInterval > 0) {
      pollTimer = setInterval(() => {
        triggerPollQuery();
      }, pollInterval);
    }
    return () => {
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [isConnected, isPolling, pollInterval, startAddress, size, activeFunction, selectedDevice]);

  // Function to push to console log
  const addLog = (text: string, type: 'info' | 'tx' | 'rx' | 'sync' | 'err' | 'success') => {
    if (isLogPaused) return;
    const now = new Date();
    const ts = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
    
    let prefix = `[${ts}] - `;
    if (type === 'tx') prefix += '⚡ [TX] ';
    else if (type === 'rx') prefix += '✅ [RX] ';
    else if (type === 'err') prefix += '❌ [ERROR] ';
    else if (type === 'success') prefix += '🟢 [OK] ';
    else if (type === 'sync') prefix += '🔄 [SYNC] ';
    else prefix += 'ℹ️ [SYS] ';

    setLogs(prev => {
      const updated = [...prev, `${prefix}${text}`];
      return updated.slice(-150); // Keep last 150 lines
    });

    // Auto-scroll to bottom of log terminal
    setTimeout(() => {
      if (logContainerRef.current) {
        logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
      }
    }, 20);
  };

  // Connect sequence
  const handleConnect = async () => {
    if (isConnected) return;
    setIsConnecting(true);
    
    if (connectionType === 'hardware') {
      if (useBridge && !bridgeId.trim()) {
        setIsConnecting(false);
        addLog(`System - Connection cancelled: Please enter or select a valid Bridge ID.`, 'err');
        return;
      }

      const connectionLabel = useBridge ? `Local Bridge Agent (${bridgeId.trim()})` : `Direct Cloud Route`;
      addLog(`System - Connecting to ${ipAddress}:${port} via ${connectionLabel}...`, 'info');
      addLog(`MODBUS CONNECTING`, 'info');

      try {
        if (useBridge) {
          addLog(`BRIDGE CONNECTED - Active local bridge found, sending connection probe...`, 'success');
          const response = await fetch('/api/bridge/connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              bridgeId: bridgeId.trim(),
              host: ipAddress,
              port: port
            })
          });
          const resData = await response.json();
          if (resData.success) {
            setIsConnecting(false);
            setIsConnected(true);
            addLog(`MODBUS CONNECTED - Local Modbus Bridge successfully connected to ${ipAddress}:${port}`, 'success');
          } else {
            setIsConnecting(false);
            const errMsg = resData.error || "Unknown error";
            if (errMsg.includes("CONNREFUSED")) {
              addLog(`CONNECTION REFUSED - Target slave at ${ipAddress}:${port} rejected the socket connection.`, 'err');
            } else if (errMsg.includes("TIMEOUT")) {
              addLog(`MODBUS TIMEOUT - Connection to target device timed out.`, 'err');
            } else {
              addLog(`SOCKET ERROR - Bridge connection failed: ${errMsg}`, 'err');
            }
          }
        } else {
          // Direct route (cloud to public device)
          addLog(`Hardware Bridge - Dispatching direct handshake TCP socket to ${ipAddress}:${port}...`, 'info');
          const fnCode = activeFunction.includes('(01)') ? 1 : activeFunction.includes('(02)') ? 2 : activeFunction.includes('(04)') ? 4 : 3;
          const response = await fetch('/api/modbus/poll', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              host: ipAddress,
              port: port,
              slaveId: slaveId,
              functionCode: fnCode,
              address: startAddress,
              quantity: 1
            })
          });
          const resData = await response.json();
          if (resData.success) {
            setIsConnecting(false);
            setIsConnected(true);
            addLog(`System - Socket established successfully over real-world TCP. Protocol: Modbus TCP stack online.`, 'success');
          } else {
            setIsConnecting(false);
            addLog(`System - Connection failed: ${resData.error}`, 'err');
          }
        }
      } catch (err: any) {
        setIsConnecting(false);
        addLog(`SOCKET ERROR - Handshake failed: ${err.message}`, 'err');
      }
    } else {
      setTimeout(() => {
        setIsConnecting(false);
        setIsConnected(true);
        addLog(`System - Socket established successfully via ${commMode}. Protocol: Modbus TCP/IP stack active.`, 'success');
        addLog(`System - Device "${selectedDevice.name}" answered ping diagnostic. Commuting register mappings.`, 'success');
      }, 1000);
    }
  };

  const handleDisconnect = () => {
    if (!isConnected) return;
    setIsConnected(false);
    addLog(`System - Session closed. Connection with ${selectedDevice.ipAddress} terminated. Socket closed.`, 'warn' as any);
  };

  // Trigger Modbus query polling visual TX/RX bytes
  const triggerPollQuery = async () => {
    // Check if active function is a Read function
    const isReadFn = activeFunction.includes('(01)') || activeFunction.includes('(02)') || activeFunction.includes('(03)') || activeFunction.includes('(04)');
    
    if (!isReadFn) {
      addLog(`Poll Suspended - Polling is only applicable for Read functions (FC 01, 02, 03, 04). Write functions are executed on-demand.`, 'info');
      return;
    }

    const transactionId = Math.floor(Math.random() * 10000);
    const length = 6; // Unit identifier + Function code + Start address (2 bytes) + Quantity (2 bytes)
    const tIdHex = toHexWord(transactionId);
    
    // Build real simulated Hex dump
    // Modbus TCP header: Transaction ID (2B) + Protocol ID (2B, always 0) + Length (2B) + Unit ID (1B) + Function Code (1B) + Data...
    const unitIdHex = toHexByte(slaveId);
    
    let fnCode = 3;
    let fnName = 'Holding Registers';
    if (activeFunction.includes('(01)')) {
      fnCode = 1;
      fnName = 'Coils';
    } else if (activeFunction.includes('(02)')) {
      fnCode = 2;
      fnName = 'Discrete Inputs';
    } else if (activeFunction.includes('(03)')) {
      fnCode = 3;
      fnName = 'Holding Registers';
    } else if (activeFunction.includes('(04)')) {
      fnCode = 4;
      fnName = 'Input Registers';
    }

    const fnCodeHex = toHexByte(fnCode);
    const startHex = toHexWord(startAddress);
    const qtyHex = toHexWord(size);

    const txPacket = `${tIdHex} 00 00 00 06 ${unitIdHex} ${fnCodeHex} ${startHex} ${qtyHex}`;
    addLog(`Query: Read ${fnName} at Addr: ${startAddress}, Qty: ${size}`, 'tx');
    addLog(`TX: ${txPacket}`, 'tx');
    addLog(`Modbus Protocol Frame [Tx]: ${txPacket}`, 'tx');
    setIsFlashingTx(true);
    setTimeout(() => setIsFlashingTx(false), 120);

    if (connectionType === 'hardware') {
      try {
        const response = await fetch('/api/modbus/poll', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            host: ipAddress,
            port: port,
            slaveId: slaveId,
            functionCode: fnCode,
            address: startAddress,
            quantity: size,
            bridgeId: useBridge ? bridgeId.trim() : undefined
          })
        });
        const resData = await response.json();
        if (resData.success) {
          setIsFlashingRx(true);
          setTimeout(() => setIsFlashingRx(false), 120);
          const newValues = resData.values || [];
          setRegisters(prev => {
            const updated = { ...prev };
            newValues.forEach((val: number, idx: number) => {
              updated[startAddress + idx] = val;
            });
            return updated;
          });
          
          addLog(`Response: ${newValues.length} ${fnName.toLowerCase()} retrieved from real device.`, 'rx');
          addLog(`RX: ${resData.rxHex}`, 'rx');
          addLog(`Modbus Protocol Frame [Rx]: ${resData.rxHex}`, 'rx');
        } else {
          const errMsg = resData.error || "Unknown error";
          if (errMsg.includes("TIMEOUT")) {
            addLog(`MODBUS TIMEOUT - No response from Slave device.`, 'err');
          } else {
            addLog(`Query Error - Device unreachable or threw exception: ${errMsg}`, 'err');
          }
        }
      } catch (err: any) {
        addLog(`Network Bridge Error: ${err.message}`, 'err');
      }
    } else {
      // Simulating response
      setTimeout(() => {
        setIsFlashingRx(true);
        setTimeout(() => setIsFlashingRx(false), 120);
        const dataByteCount = size * 2;
        const respLen = 3 + dataByteCount; // Unit ID + Function + Byte count + data bytes
        const respLenHex = toHexWord(respLen);
        const byteCountHex = toHexByte(dataByteCount);

        // Generate a slice of registers as HEX string
        let dataHex = '';
        for (let i = 0; i < Math.min(size, 8); i++) {
          const val = registers[startAddress + i] || 0;
          dataHex += toHexWord(val) + ' ';
        }
        if (size > 8) dataHex += '... [truncated]';

        const rxPacket = `${tIdHex} 00 00 ${respLenHex} ${unitIdHex} ${fnCodeHex} ${byteCountHex} ${dataHex.trim()}`;
        addLog(`Response: ${size} ${fnName.toLowerCase()} retrieved successfully.`, 'rx');
        addLog(`Modbus Protocol Frame [Rx]: ${rxPacket}`, 'rx');
      }, 150);
    }
  };

  // Handle single write
  const handleWriteSingle = async () => {
    if (!isConnected) {
      addLog('Cannot write. Modbus connection is currently offline.', 'err');
      return;
    }

    addLog(`Write Query: Preset Single Register ${writeRegisterAddr} to value ${writeRegisterVal}`, 'tx');
    const tId = Math.floor(Math.random() * 10000);
    const tx = `${toHexWord(tId)} 00 00 00 06 ${toHexByte(slaveId)} 06 ${toHexWord(writeRegisterAddr)} ${toHexWord(writeRegisterVal)}`;
    addLog(`TX: ${tx}`, 'tx');
    addLog(`Modbus Frame [Tx]: ${tx}`, 'tx');

    if (connectionType === 'hardware') {
      try {
        const response = await fetch('/api/modbus/poll', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            host: ipAddress,
            port: port,
            slaveId: slaveId,
            functionCode: 6,
            address: writeRegisterAddr,
            quantity: 1,
            writeValues: [writeRegisterVal],
            bridgeId: useBridge ? bridgeId.trim() : undefined
          })
        });
        const resData = await response.json();
        if (resData.success) {
          setRegisters(prev => ({
            ...prev,
            [writeRegisterAddr]: writeRegisterVal
          }));
          addLog(`RX: ${resData.rxHex}`, 'rx');
          addLog(`Write Response [Rx]: ${resData.rxHex}`, 'rx');
          addLog(`Success - Register ${writeRegisterAddr} written on real device. value: ${writeRegisterVal}`, 'success');
        } else {
          addLog(`Write Error - Device rejected frame or is offline: ${resData.error}`, 'err');
        }
      } catch (err: any) {
        addLog(`Network Bridge Error: ${err.message}`, 'err');
      }
    } else {
      setTimeout(() => {
        // Modify register local store
        setRegisters(prev => ({
          ...prev,
          [writeRegisterAddr]: writeRegisterVal
        }));

        // Trigger action updates based on register
        if (writeRegisterAddr === 220) {
          setVsdMotorRunning(writeRegisterVal > 0);
        } else if (writeRegisterAddr === 221) {
          setVsdTargetFreq(writeRegisterVal / 10.0);
        }

        const rx = `${toHexWord(tId)} 00 00 00 06 ${toHexByte(slaveId)} 06 ${toHexWord(writeRegisterAddr)} ${toHexWord(writeRegisterVal)}`;
        addLog(`Write Response [Rx]: ${rx}`, 'rx');
        addLog(`Success - Register ${writeRegisterAddr} written successfully. value: ${writeRegisterVal}`, 'success');
      }, 200);
    }
  };

  // Double-click grid value to open quick edit or toggle coils instantly
  const openGridEdit = (addr: number) => {
    const isCoilFunction = activeFunction.includes('(01)') || activeFunction.includes('(02)') || activeFunction.includes('(05)') || activeFunction.includes('(15)');
    if (isCoilFunction) {
      const currentVal = registers[addr] || 0;
      const nextVal = currentVal > 0 ? 0 : 1;
      setRegisters(prev => ({ ...prev, [addr]: nextVal }));
      addLog(`Local Write - Toggle Coil ${addr} to ${nextVal > 0 ? 'ON' : 'OFF'}.`, 'sync');
      
      // Sync variables if matching
      if (addr === 220) {
        setVsdMotorRunning(nextVal > 0);
      }

      if (isConnected) {
        addLog(`Write Single Coil 05 at Address: ${addr} with value: ${nextVal}`, 'tx');
        const tId = Math.floor(Math.random() * 10000);
        const tx = `${toHexWord(tId)} 00 00 00 06 ${toHexByte(slaveId)} 05 ${toHexWord(addr)} ${nextVal > 0 ? 'FF00' : '0000'}`;
        addLog(`Modbus TCP [Tx Frame]: ${tx}`, 'tx');
      }
      return;
    }
    setEditingRegister(addr);
    setEditingValStr(String(registers[addr] || 0));
  };

  const saveGridEdit = (addr: number) => {
    const val = parseInt(editingValStr);
    if (!isNaN(val)) {
      setRegisters(prev => ({ ...prev, [addr]: val }));
      addLog(`Local Write - Register ${addr} value manually overridden to ${val}.`, 'sync');
      
      // If connected, simulate direct protocol command log of this change
      if (isConnected) {
        addLog(`Write Single Register 06 at Address: ${addr} with value: ${val}`, 'tx');
        const tId = Math.floor(Math.random() * 10000);
        const tx = `${toHexWord(tId)} 00 00 00 06 ${toHexByte(slaveId)} 06 ${toHexWord(addr)} ${toHexWord(val)}`;
        addLog(`Modbus TCP [Tx Frame]: ${tx}`, 'tx');
      }

      // Sync variables
      if (addr === 220) {
        setVsdMotorRunning(val > 0);
      } else if (addr === 221) {
        setVsdTargetFreq(val / 10.0);
      }
    }
    setEditingRegister(null);
  };

  // Align settings when selecting an OT Device
  const handleDeviceChange = (devId: string) => {
    const device = OT_DEVICES.find(d => d.id === devId);
    if (!device) return;
    setSelectedDevice(device);
    setIpAddress(device.ipAddress);
    setPort(device.port);
    setSlaveId(device.slaveId);
    setStartAddress(device.defaultStartAddress);
    addLog(`System - Loaded OT Network profile: ${device.name}. IP: ${device.ipAddress}. Ready to connect.`, 'info');
  };

  // Convert register value based on selected display format
  const formatValue = (val: number): string => {
    if (val === undefined || val === null) return '0';
    switch (displayFormat) {
      case DisplayFormat.HEX:
        return '0x' + val.toString(16).toUpperCase().padStart(4, '0');
      case DisplayFormat.BINARY:
        return val.toString(2).padStart(16, '0').replace(/(.{4})/g, '$1 ').trim();
      case DisplayFormat.LED:
        return `[ ${String(val).padStart(5, '0')} ]`;
      case DisplayFormat.FLOAT_REV:
        return (val * 1.0001).toFixed(4);
      case DisplayFormat.INTEGER:
      default:
        return String(val);
    }
  };

  // Render the consecutive grid of registers just like the Modbus Master image!
  // Columns of registers, default Size is 64, row indices like consecutive increments
  const renderRegisterGrid = () => {
    const gridCols = [];
    const numRows = 12; // 12 rows
    const numCols = 6;  // 6 columns
    const isCoilFunction = activeFunction.includes('(01)') || activeFunction.includes('(02)') || activeFunction.includes('(05)') || activeFunction.includes('(15)');
    
    // Build rows of consecutive indices
    for (let r = 0; r < numRows; r++) {
      const rowCells = [];
      for (let c = 0; c < numCols; c++) {
        // Compute register address for this grid coordinate
        const indexOffset = c * numRows + r;
        if (indexOffset >= size) continue;
        const addr = startAddress + indexOffset;
        const val = registers[addr] || 0;
        const isEditing = editingRegister === addr;

        // Check if this register belongs to the selected OT Device's core mapping for highlighting
        let isDeviceMapping = false;
        let mappingLabel = '';
        if (selectedDevice.id === 'vsd_g120' && addr >= 220 && addr <= 224) {
          isDeviceMapping = true;
          mappingLabel = addr === 220 ? 'CTRL' : addr === 221 ? 'SET_HZ' : addr === 222 ? 'ACT_RPM' : addr === 223 ? 'CURR' : 'TEMP';
        } else if (selectedDevice.id === 'ion_s2p' && addr >= 206 && addr <= 215) {
          isDeviceMapping = true;
          mappingLabel = addr === 206 ? 'VOLT_A' : addr === 209 ? 'CURR_A' : addr === 212 ? 'KW_TOT' : addr === 215 ? 'KWH' : 'METER';
        } else if (selectedDevice.id === 'esp_temp' && addr >= 230 && addr <= 231) {
          isDeviceMapping = true;
          mappingLabel = addr === 230 ? 'CHBR_T' : 'CHBR_H';
        }

        const isValOn = val > 0;
        const coilLabel = isValOn ? 'ON' : 'OFF';
        const cellValueDisplay = isCoilFunction ? coilLabel : formatValue(val);

        let cellBgClass = isDeviceMapping ? 'bg-indigo-50/50 hover:bg-indigo-100/60' : 'bg-white hover:bg-slate-50';
        let valColorClass = isDeviceMapping ? 'text-indigo-700 font-black' : 'text-slate-900 font-bold';

        if (isCoilFunction) {
          if (isValOn) {
            cellBgClass = 'bg-emerald-50/80 hover:bg-emerald-100/90 border-emerald-200';
            valColorClass = 'text-emerald-700 font-extrabold bg-emerald-100/50 px-1.5 py-0.5 rounded border border-emerald-300';
          } else {
            cellBgClass = 'bg-slate-50/70 hover:bg-slate-100/80 border-slate-200';
            valColorClass = 'text-slate-400 font-medium bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200';
          }
        }

        rowCells.push(
          <div 
            key={c} 
            className={`
              flex items-center justify-between px-2.5 py-1.5 text-xs border-r border-b border-slate-150 font-mono transition-all group
              ${cellBgClass}
            `}
          >
            <span className="text-slate-400 font-mono font-bold select-none text-[10px]">
              {addr}:
            </span>
            {isEditing ? (
              <input
                type="text"
                autoFocus
                value={editingValStr}
                onChange={(e) => setEditingValStr(e.target.value)}
                onBlur={() => saveGridEdit(addr)}
                onKeyDown={(e) => e.key === 'Enter' && saveGridEdit(addr)}
                className="w-16 h-4.5 bg-slate-900 text-green-400 font-mono text-[10px] px-1 rounded border border-indigo-500 outline-none text-right py-0"
              />
            ) : (
              <span 
                onDoubleClick={() => openGridEdit(addr)}
                className={`font-mono text-[11px] text-right cursor-pointer select-none py-0.5 rounded px-1 transition-all flex items-center space-x-1
                  ${valColorClass}
                `}
                title={isCoilFunction ? "Double click to toggle coil ON/OFF" : "Double click to manually override register value"}
              >
                <span>{cellValueDisplay}</span>
                {isDeviceMapping && !isCoilFunction && (
                  <span className="text-[7.5px] font-black uppercase bg-indigo-600 text-white px-1 py-0.2 rounded-full leading-none scale-90">
                    {mappingLabel}
                  </span>
                )}
              </span>
            )}
          </div>
        );
      }
      gridCols.push(
        <div key={r} className="grid grid-cols-6 border-l border-slate-200">
          {rowCells}
        </div>
      );
    }
    return gridCols;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 font-sans" id="modbus-master-app-root">
      
      {/* 2-Column Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: The Modbus Master Software Frame */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-slate-100 rounded-3xl border-4 border-slate-800 shadow-2xl overflow-hidden">
            
            {/* Desktop Window Title Bar */}
            <div className="bg-slate-800 px-5 py-3.5 flex items-center justify-between text-white border-b border-slate-700 select-none">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 rounded-lg bg-indigo-600">
                  <Database className="w-4 h-4 text-white" />
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-xs font-black uppercase tracking-wider font-mono">Modbus Master (2.1.3.0)</h3>
                  <p className="text-[9px] font-bold text-slate-400 font-mono leading-none">VIRTUAL SERIAL/TCP-IP BRIDGE WORKSPACE</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                {/* Real-time TX/RX Packet Flashing Indicators */}
                <div className="flex items-center space-x-2 bg-slate-900/40 rounded-full px-3 py-1 border border-slate-700 font-mono text-[9px] font-black">
                  <span className="text-slate-500 uppercase">Comm:</span>
                  <div className="flex items-center space-x-1.5">
                    <span className={`px-1 py-0.2 rounded font-black transition-all ${isFlashingTx ? 'bg-indigo-500 text-white shadow scale-105' : 'bg-slate-850 text-slate-500'}`}>TX</span>
                    <span className={`px-1 py-0.2 rounded font-black transition-all ${isFlashingRx ? 'bg-green-500 text-white shadow scale-105' : 'bg-slate-850 text-slate-500'}`}>RX</span>
                  </div>
                </div>

                <div className="flex items-center space-x-1.5 bg-slate-900/60 rounded-full px-3 py-1 border border-slate-700">
                  <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : isConnecting ? 'bg-yellow-400 animate-pulse' : 'bg-red-500'}`} />
                  <span className="text-[9px] font-mono font-black uppercase text-slate-300">
                    {isConnected ? 'ONLINE' : isConnecting ? 'CONNECTING...' : 'OFFLINE'}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick OT Device Direct Binding Panel */}
            <div className="bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center space-x-2">
                <Link2 className="w-4 h-4 text-indigo-600 animate-pulse" />
                <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-500">
                  Quick-Connect Live OT Network:
                </span>
                <select 
                  value={selectedDevice.id}
                  onChange={(e) => handleDeviceChange(e.target.value)}
                  className="bg-slate-100 border border-slate-300 hover:border-slate-400 rounded px-2 py-1 text-xs font-bold font-mono outline-none cursor-pointer"
                  id="ot-device-selector"
                >
                  {OT_DEVICES.map(dev => (
                    <option key={dev.id} value={dev.id}>{dev.name} ({dev.ipAddress})</option>
                  ))}
                </select>
              </div>

              <div className="text-[11px] text-slate-400 font-medium italic">
                {selectedDevice.description}
              </div>
            </div>

            {/* Application Configuration Area (The panels layout from image) */}
            <div className="p-6 bg-slate-50 border-b border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-6">
              
              {/* Panel 1: Communication settings */}
              <div className="md:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 space-y-4 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Communication</span>
                    <span className="text-[9px] font-bold text-slate-300">Port 502</span>
                  </div>

                  {/* Mode Selector Toggle: Simulation vs Real TCP Bridge */}
                  <div className="mb-4 bg-slate-100 p-1 rounded-xl grid grid-cols-2 text-center text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setConnectionType('simulation');
                        addLog('System - Switched to Local Simulation Engine.', 'info');
                      }}
                      className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${connectionType === 'simulation' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-850'}`}
                    >
                      🤖 Simulation
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConnectionType('hardware');
                        addLog('System - Switched to Real-Life Hardware Bridge. Ready for TCP port 502 connections.', 'info');
                      }}
                      className={`py-1.5 px-2 rounded-lg transition-all cursor-pointer ${connectionType === 'hardware' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-850'}`}
                    >
                      🔌 Real TCP Bridge
                    </button>
                  </div>
                  
                  <div className="space-y-3.5 text-xs font-semibold">
                    <div className="flex items-center space-x-4">
                      {['TCP', 'UDP', 'RTU'].map(mode => (
                        <label key={mode} className="flex items-center space-x-1.5 cursor-pointer text-slate-700">
                          <input 
                            type="radio" 
                            name="commMode" 
                            checked={commMode === mode}
                            onChange={() => setCommMode(mode as any)}
                            className="text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5"
                          />
                          <span className="text-xs font-bold">{mode}</span>
                        </label>
                      ))}
                    </div>

                    {commMode !== 'RTU' ? (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[10px] font-bold uppercase text-slate-400">IP Address</label>
                            {isLocalEnvironment ? (
                              <span className="text-[8.5px] font-extrabold text-emerald-600 uppercase tracking-tighter bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                🟢 Local WiFi Mode
                              </span>
                            ) : (
                              <span className="text-[8.5px] font-extrabold text-amber-600 uppercase tracking-tighter bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 animate-pulse">
                                🌐 Cloud Sandbox
                              </span>
                            )}
                          </div>
                          <input 
                            type="text" 
                            value={ipAddress}
                            onChange={(e) => setIpAddress(e.target.value)}
                            disabled={isConnected}
                            className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-xs font-mono font-bold text-slate-800 focus:bg-white focus:ring-1 focus:ring-indigo-500 disabled:opacity-75"
                          />
                          
                          {/* Alert when entering a private IP address in Cloud mode */}
                          {connectionType === 'hardware' && !isLocalEnvironment && isPrivateIp(ipAddress) && (
                            <div className="mt-1.5 bg-amber-50/90 border border-amber-200 rounded-lg p-2.5 text-[10px] text-amber-800 font-medium leading-relaxed">
                              <div className="flex items-center space-x-1 font-bold text-amber-900">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                                <span>WiFi/Subnet Route Alert</span>
                              </div>
                              <p className="mt-0.5">
                                Cloud Run cannot access local subnets directly. Click below to learn how to bridge.
                              </p>
                              <button
                                type="button"
                                onClick={() => setGuideTab('wifi')}
                                className="text-indigo-700 hover:text-indigo-900 font-bold underline uppercase text-[9px] mt-1 block cursor-pointer outline-none text-left"
                              >
                                View Same-Subnet WiFi Guide
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-slate-400">Port</label>
                          <input 
                            type="number" 
                            value={port}
                            onChange={(e) => setPort(Number(e.target.value))}
                            disabled={isConnected}
                            className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-xs font-mono font-bold text-slate-800 focus:bg-white focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <div className="space-y-0.5 col-span-2">
                          <span className="font-bold text-slate-400 uppercase">Port Name</span>
                          <select value={comPort} onChange={(e) => setComPort(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded p-1 font-mono font-black text-xs">
                            <option value="COM1">COM1 (RS-485)</option>
                            <option value="COM2">COM2 (RS-232)</option>
                            <option value="COM3">COM3 (USB-Serial)</option>
                          </select>
                        </div>
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-400 uppercase">Baud</span>
                          <select value={baudRate} onChange={(e) => setBaudRate(Number(e.target.value))} className="w-full bg-slate-50 border border-slate-200 rounded p-1 text-[11px] font-semibold">
                            <option value="4800">4800</option>
                            <option value="9600">9600</option>
                            <option value="19200">19200</option>
                            <option value="115200">115200</option>
                          </select>
                        </div>
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-400 uppercase">Parity</span>
                          <select value={parity} onChange={(e) => setParity(e.target.value as any)} className="w-full bg-slate-50 border border-slate-200 rounded p-1 text-[11px] font-semibold">
                            <option value="None">None</option>
                            <option value="Even">Even</option>
                            <option value="Odd">Odd</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {connectionType === 'hardware' && (
                    <div className="mt-4 bg-indigo-50/50 border border-indigo-100 rounded-xl p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-indigo-700 tracking-wider flex items-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-ping mr-1.5"></span>
                          Local WebSocket Bridge
                        </span>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={useBridge} 
                            onChange={(e) => setUseBridge(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-7 h-4 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-600"></div>
                        </label>
                      </div>

                      {useBridge && (
                        <div className="space-y-2">
                          <div className="space-y-1">
                            <label className="text-[9px] font-black uppercase text-slate-500 flex justify-between">
                              <span>Bridge ID</span>
                              {onlineBridges.includes(bridgeId.trim()) ? (
                                <span className="text-emerald-600 font-bold lowercase">🟢 agent online</span>
                              ) : bridgeId.trim() ? (
                                <span className="text-amber-600 font-bold lowercase">🟡 agent offline</span>
                              ) : (
                                <span className="text-slate-400 font-medium lowercase">enter bridge ID</span>
                              )}
                            </label>
                            <div className="relative">
                              <input 
                                type="text" 
                                value={bridgeId}
                                onChange={(e) => setBridgeId(e.target.value.toUpperCase())}
                                placeholder="e.g. BRIDGE-A7F29C"
                                disabled={isConnected}
                                className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-mono font-bold text-slate-800 uppercase focus:ring-1 focus:ring-indigo-500 disabled:opacity-75"
                              />
                            </div>
                          </div>

                          {onlineBridges.length > 0 && (
                            <div className="space-y-1">
                              <label className="text-[9px] font-black uppercase text-slate-500">Discovered Online Bridges</label>
                              <div className="flex flex-wrap gap-1">
                                {onlineBridges.map(id => (
                                  <button
                                    key={id}
                                    type="button"
                                    disabled={isConnected}
                                    onClick={() => setBridgeId(id)}
                                    className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded transition-all cursor-pointer ${bridgeId === id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                                  >
                                    {id}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-150 grid grid-cols-2 gap-2">
                  <button
                    onClick={handleConnect}
                    disabled={isConnected || isConnecting}
                    id="btn-modbus-connect"
                    className={`w-full py-2 px-3 rounded-xl font-bold uppercase text-xs tracking-wider transition-all flex items-center justify-center space-x-1 outline-none cursor-pointer
                      ${isConnected ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-transparent' : 'bg-green-600 text-white hover:bg-green-500 active:scale-97 hover:shadow-lg'}
                    `}
                  >
                    <Play className="w-3.5 h-3.5 fill-current mr-1" />
                    <span>{isConnecting ? 'Conn...' : 'Connect'}</span>
                  </button>

                  <button
                    onClick={handleDisconnect}
                    disabled={!isConnected}
                    id="btn-modbus-disconnect"
                    className={`w-full py-2 px-3 rounded-xl font-bold uppercase text-xs tracking-wider transition-all flex items-center justify-center space-x-1 outline-none cursor-pointer
                      ${!isConnected ? 'bg-slate-50 text-slate-300 cursor-not-allowed border border-slate-200' : 'bg-red-600 text-white hover:bg-red-500 active:scale-97 hover:shadow-lg'}
                    `}
                  >
                    <Square className="w-3.5 h-3.5 fill-current mr-1" />
                    <span>Disconnect</span>
                  </button>
                </div>
              </div>

              {/* Panel 2: Classic Modbus Master Controls (Exactly as requested in image!) */}
              <div className="md:col-span-8 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-5">
                
                {/* Functions Fieldset (Left Part of Panel 2) */}
                <fieldset className="lg:col-span-8 border border-slate-300 rounded-xl p-4 bg-slate-50/50 flex flex-col justify-between">
                  <legend className="px-2 text-xs font-bold text-slate-500 font-mono">Functions</legend>
                  
                  {/* Grid of 8 buttons matching the user's uploaded image */}
                  <div className="grid grid-cols-4 gap-2">
                    {/* Row 1 */}
                    <button
                      onClick={() => {
                        setActiveFunction('Read Coils (01)');
                        addLog('User Command - Selected Function: Read Coils (FC 01)', 'info');
                      }}
                      className={`px-1.5 py-2 text-[10px] sm:text-[10.5px] font-medium border rounded text-center transition-all cursor-pointer outline-none shadow-sm
                        ${activeFunction.includes('(01)') 
                          ? 'bg-indigo-600 border-indigo-750 text-white font-bold shadow-indigo-200 shadow-sm' 
                          : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                        }`}
                    >
                      Read coils
                    </button>
                    <button
                      onClick={() => {
                        setActiveFunction('Read Holding Registers (03)');
                        addLog('User Command - Selected Function: Read Holding Registers (FC 03)', 'info');
                      }}
                      className={`px-1.5 py-2 text-[10px] sm:text-[10.5px] font-medium border rounded text-center transition-all cursor-pointer outline-none shadow-sm
                        ${activeFunction.includes('(03)') 
                          ? 'bg-indigo-600 border-indigo-750 text-white font-bold shadow-indigo-200 shadow-sm' 
                          : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                        }`}
                    >
                      Read holding register
                    </button>
                    <button
                      onClick={() => {
                        setActiveFunction('Write Single Coil (05)');
                        addLog('User Command - Selected Function: Write Single Coil (FC 05)', 'info');
                      }}
                      className={`px-1.5 py-2 text-[10px] sm:text-[10.5px] font-medium border rounded text-center transition-all cursor-pointer outline-none shadow-sm
                        ${activeFunction.includes('(05)') 
                          ? 'bg-indigo-600 border-indigo-750 text-white font-bold shadow-indigo-200 shadow-sm' 
                          : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                        }`}
                    >
                      Write single coil
                    </button>
                    <button
                      onClick={() => {
                        setActiveFunction('Write Multiple Coils (15)');
                        addLog('User Command - Selected Function: Write Multiple Coils (FC 15)', 'info');
                      }}
                      className={`px-1.5 py-2 text-[10px] sm:text-[10.5px] font-medium border rounded text-center transition-all cursor-pointer outline-none shadow-sm
                        ${activeFunction.includes('(15)') 
                          ? 'bg-indigo-600 border-indigo-750 text-white font-bold shadow-indigo-200 shadow-sm' 
                          : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                        }`}
                    >
                      Write multiple coils
                    </button>

                    {/* Row 2 */}
                    <button
                      onClick={() => {
                        setActiveFunction('Read Discrete Inputs (02)');
                        addLog('User Command - Selected Function: Read Discrete Inputs (FC 02)', 'info');
                      }}
                      className={`px-1.5 py-2 text-[10px] sm:text-[10.5px] font-medium border rounded text-center transition-all cursor-pointer outline-none shadow-sm
                        ${activeFunction.includes('(02)') 
                          ? 'bg-indigo-600 border-indigo-750 text-white font-bold shadow-indigo-200 shadow-sm' 
                          : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                        }`}
                    >
                      Read discrete
                    </button>
                    <button
                      onClick={() => {
                        setActiveFunction('Read Input Registers (04)');
                        addLog('User Command - Selected Function: Read Input Registers (FC 04)', 'info');
                      }}
                      className={`px-1.5 py-2 text-[10px] sm:text-[10.5px] font-medium border rounded text-center transition-all cursor-pointer outline-none shadow-sm
                        ${activeFunction.includes('(04)') 
                          ? 'bg-indigo-600 border-indigo-750 text-white font-bold shadow-indigo-200 shadow-sm' 
                          : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                        }`}
                    >
                      Read input register
                    </button>
                    <button
                      onClick={() => {
                        setActiveFunction('Write Single Register (06)');
                        addLog('User Command - Selected Function: Write Single Register (FC 06)', 'info');
                      }}
                      className={`px-1.5 py-2 text-[10px] sm:text-[10.5px] font-medium border rounded text-center transition-all cursor-pointer outline-none shadow-sm
                        ${activeFunction.includes('(06)') 
                          ? 'bg-indigo-600 border-indigo-750 text-white font-bold shadow-indigo-200 shadow-sm' 
                          : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                        }`}
                    >
                      Write single register
                    </button>
                    <button
                      onClick={() => {
                        setActiveFunction('Write Multiple Registers (16)');
                        addLog('User Command - Selected Function: Write Multiple Registers (FC 16)', 'info');
                      }}
                      className={`px-1.5 py-2 text-[10px] sm:text-[10.5px] font-medium border rounded text-center transition-all cursor-pointer outline-none shadow-sm
                        ${activeFunction.includes('(16)') 
                          ? 'bg-indigo-600 border-indigo-750 text-white font-bold shadow-indigo-200 shadow-sm' 
                          : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                        }`}
                    >
                      Write multiple register
                    </button>
                  </div>

                  {/* Poll & Interval Checkbox/Textfield (Exactly as in image) */}
                  <div className="flex items-center space-x-3 mt-4 pt-2 border-t border-slate-200 text-xs">
                    <label className="flex items-center space-x-2 cursor-pointer font-semibold text-slate-600">
                      <input
                        type="checkbox"
                        checked={isPolling}
                        onChange={(e) => {
                          setIsPolling(e.target.checked);
                          addLog(`User Command - Polling state modified to: ${e.target.checked ? 'ENABLED' : 'DISABLED'}`, 'info');
                        }}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                      />
                      <span>Poll</span>
                    </label>
                    <input
                      type="number"
                      value={pollInterval}
                      onChange={(e) => {
                        const val = Math.max(100, Number(e.target.value));
                        setPollInterval(val);
                        addLog(`User Command - Poll interval adjusted to: ${val} ms`, 'info');
                      }}
                      className="w-20 bg-white border border-slate-300 hover:border-slate-400 rounded px-2 py-1 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <span className="text-[10px] text-slate-400 font-bold uppercase font-mono mr-2">ms</span>

                    <button
                      type="button"
                      onClick={() => {
                        if (!isConnected) {
                          addLog('Cannot execute read. Please connect to the Modbus device first.', 'err');
                        } else {
                          addLog('User Command - Triggered Manual Single Scan (Read Once)', 'info');
                          triggerPollQuery();
                        }
                      }}
                      className="ml-auto bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg border border-indigo-700 shadow-sm cursor-pointer outline-none active:scale-95 transition-all flex items-center space-x-1"
                    >
                      <span>⚡ Scan Once</span>
                    </button>
                  </div>

                </fieldset>

                {/* Slave ID Panel (Right Part of Panel 2) */}
                <div className="lg:col-span-4 border border-slate-300 rounded-xl p-5 bg-slate-50/50 flex flex-col justify-center items-center space-y-3 shadow-sm">
                  <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-700 font-sans">Slave ID</span>
                  <input
                    type="number"
                    value={slaveId}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value));
                      setSlaveId(val);
                      addLog(`User Command - Slave Target ID updated to: ${val}`, 'info');
                    }}
                    className="w-24 text-center bg-white border border-slate-300 hover:border-slate-400 rounded-lg text-lg font-black font-mono py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-[9px] font-mono text-slate-400 font-bold text-center uppercase tracking-tighter">Device target address</p>
                </div>

              </div>

            </div>

            {/* Address query parameter configuration (Apply/Clear) */}
            <div className="bg-slate-200/80 px-6 py-4 border-b border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-600">
                <span>Start Address:</span>
                <input 
                  type="number" 
                  value={startAddress}
                  onChange={(e) => setStartAddress(Math.max(0, Number(e.target.value)))}
                  className="w-16 bg-white border border-slate-300 rounded px-2 py-1 font-mono font-bold text-slate-800"
                />
              </div>

              <div className="flex items-center space-x-2 text-xs font-bold text-slate-600">
                <span>Display Qty (Size):</span>
                <input 
                  type="number" 
                  value={size}
                  onChange={(e) => setSize(Math.max(1, Math.min(200, Number(e.target.value))))}
                  className="w-16 bg-white border border-slate-300 rounded px-2 py-1 font-mono font-bold text-slate-800"
                />
              </div>

              <div className="md:col-span-2 flex items-center space-x-2 justify-end">
                <button 
                  onClick={() => {
                    addLog(`User Command - Query configuration applied: Address ${startAddress}, Qty ${size}`, 'info');
                    if (isConnected) triggerPollQuery();
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider px-4 py-1.5 rounded-lg border border-indigo-700 shadow-md cursor-pointer outline-none"
                >
                  Apply Setup
                </button>
                <button 
                  onClick={() => {
                    setStartAddress(206);
                    setSize(64);
                    addLog('User Command - Reset Modbus mapping to defaults.', 'info');
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold px-4 py-1.5 rounded-lg border border-slate-300 cursor-pointer outline-none"
                >
                  Clear Setup
                </button>
              </div>
            </div>

            {/* Main Spreadsheet-like Register Grid (Exact look from desktop app) */}
            <div className="bg-slate-50 p-4 overflow-x-auto">
              <div className="bg-white rounded-xl border border-slate-200 shadow-inner overflow-hidden min-w-[700px]">
                
                {/* Grid header */}
                <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center space-x-2">
                    <Database className="w-3.5 h-3.5 text-slate-500" />
                    <span className="text-[10.5px] font-black uppercase tracking-widest text-slate-500">Modbus Register Database (Holding Area)</span>
                  </div>
                  <div className="flex items-center space-x-4 text-[10px] font-bold">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleImportMap} 
                      accept=".csv" 
                      className="hidden" 
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="text-indigo-600 hover:text-indigo-800 uppercase flex items-center tracking-tight cursor-pointer font-mono outline-none"
                    >
                      <Upload className="w-3 h-3 mr-1 text-indigo-500" /> Import Map
                    </button>
                    <button 
                      onClick={handleExportMap}
                      className="text-indigo-600 hover:text-indigo-800 uppercase flex items-center tracking-tight cursor-pointer font-mono outline-none"
                    >
                      <Download className="w-3 h-3 mr-1 text-indigo-500" /> Export Map
                    </button>
                    <span className="text-[10px] text-slate-400 font-mono italic">| Double-click value to override manually</span>
                  </div>
                </div>

                {/* The Grid table - 6 vertical columns layout matching Modbus Master */}
                <div className="p-2 select-text">
                  <div className="grid grid-cols-6 bg-slate-200 text-[10px] font-black uppercase text-slate-500 tracking-wider font-mono py-1.5 border border-slate-200 rounded-t">
                    <div className="px-3">Column 1</div>
                    <div className="px-3">Column 2</div>
                    <div className="px-3">Column 3</div>
                    <div className="px-3">Column 4</div>
                    <div className="px-3">Column 5</div>
                    <div className="px-3">Column 6</div>
                  </div>
                  <div className="divide-y divide-slate-100 bg-white rounded-b overflow-hidden border border-slate-200">
                    {renderRegisterGrid()}
                  </div>
                </div>

              </div>
            </div>



            {/* Protocol Analyzer & Communication Log (Bottom Terminal like the image!) */}
            <div className="bg-slate-900 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <Terminal className="w-4.5 h-4.5 text-indigo-400" />
                  <span className="text-[11px] font-black uppercase tracking-widest text-slate-400 font-mono">Modbus Protocol Hex Packet Log</span>
                </div>

                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => setIsLogPaused(!isLogPaused)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded text-[10px] font-bold uppercase transition-all flex items-center space-x-1 cursor-pointer outline-none"
                  >
                    <Pause className="w-3 h-3" />
                    <span>{isLogPaused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button 
                    onClick={() => setLogs([])}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-red-950/20 border border-slate-700 hover:border-red-900 text-slate-300 hover:text-red-400 rounded text-[10px] font-bold uppercase transition-all cursor-pointer outline-none"
                  >
                    Clear Screen
                  </button>
                </div>
              </div>

              {/* Terminal Viewbox */}
              <div 
                ref={logContainerRef}
                className="bg-black/90 border border-slate-800 rounded-xl p-4 h-48 overflow-y-auto font-mono text-[11px] space-y-1.5 custom-scrollbar text-slate-300"
              >
                {logs.length === 0 ? (
                  <div className="text-slate-600 italic font-mono text-center pt-16 uppercase tracking-wider">
                    - COMMUNICATOR LOG IDLE. CLICK CONNECT TO EMIT PROTOCOL PACKETS -
                  </div>
                ) : (
                  logs.map((log, idx) => {
                    let colorClass = 'text-indigo-400';
                    if (log.includes('[TX]')) colorClass = 'text-yellow-400 font-bold';
                    else if (log.includes('[RX]')) colorClass = 'text-green-400 font-bold';
                    else if (log.includes('[ERROR]')) colorClass = 'text-red-400 font-black';
                    else if (log.includes('[SYNC]')) colorClass = 'text-cyan-400';
                    else if (log.includes('[OK]')) colorClass = 'text-emerald-400';

                    return (
                      <div key={idx} className="whitespace-pre-wrap select-text selection:bg-slate-700 leading-relaxed font-mono">
                        <span className="text-slate-500 font-mono">{log.slice(0, 15)}</span>
                        <span className={`${colorClass} font-mono`}>{log.slice(15)}</span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 font-bold uppercase select-none leading-none">
                <span>Standard MBAP Application Header (Transaction ID + Protocol ID + Length + Unit ID)</span>
                <span>Buffer Size: {logs.length}/150</span>
              </div>
            </div>

            {/* Real-Time System Field Connection Guide (Highly requested interactive walkthrough!) */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest font-mono">INTEGRATOR HANDBOOK</span>
                <h3 className="text-lg font-black uppercase italic tracking-tight text-slate-800 flex items-center mt-1">
                  <BookOpen className="w-5 h-5 mr-2 text-indigo-500" />
                  Real-Time Physical Field Connection Guide
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-1 font-medium">
                  Set up physical connections between this Modbus Master application and actual industrial equipment (such as PLCs, VSDs, digital flowmeters, or electrical parameters analyzers).
                </p>
              </div>

              {/* Wiring Media Interactive Selector */}
              <div className="space-y-4">
                <span className="text-[10.5px] font-black text-slate-400 uppercase tracking-wider font-mono">1. Select Physical Link / Communication Pattern</span>
                <div className="flex bg-slate-100 p-1 rounded-xl gap-1 flex-wrap md:flex-nowrap">
                  <button 
                    onClick={() => setGuideTab('tcp')}
                    className={`flex-1 py-2 px-1.5 rounded-lg text-xs font-bold transition-all outline-none cursor-pointer whitespace-nowrap ${guideTab === 'tcp' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'}`}
                  >
                    Modbus TCP
                  </button>
                  <button 
                    onClick={() => setGuideTab('rtu')}
                    className={`flex-1 py-2 px-1.5 rounded-lg text-xs font-bold transition-all outline-none cursor-pointer whitespace-nowrap ${guideTab === 'rtu' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'}`}
                  >
                    Modbus RTU
                  </button>
                  <button 
                    onClick={() => setGuideTab('polling')}
                    className={`flex-1 py-2 px-1.5 rounded-lg text-xs font-bold transition-all outline-none cursor-pointer whitespace-nowrap ${guideTab === 'polling' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'}`}
                  >
                    On-Demand vs Poll
                  </button>
                  <button 
                    onClick={() => setGuideTab('wifi')}
                    className={`flex-1 py-2 px-1.5 rounded-lg text-xs font-bold transition-all outline-none cursor-pointer whitespace-nowrap ${guideTab === 'wifi' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'}`}
                  >
                    📶 Same-Subnet WiFi
                  </button>
                </div>

                {guideTab === 'tcp' ? (
                  <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-150 animate-in fade-in duration-300">
                    <div className="flex items-center space-x-1.5 font-bold text-slate-800 uppercase font-mono text-[10.5px]">
                      <Globe className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
                      <span>TCP/IP LAN Topology Blueprint</span>
                    </div>
                    <p>
                      Modbus TCP encapsulates the standard Modbus Protocol Data Unit (PDU) inside a standard TCP/IP envelope. Port <strong className="text-slate-800">502</strong> is the standard registered service port.
                    </p>
                    <div className="p-3 bg-white border border-slate-200 rounded-lg font-mono text-[9.5px] text-slate-500 space-y-1 overflow-x-auto whitespace-nowrap">
                      <p className="font-bold text-slate-700 uppercase">[Physical Network Path]</p>
                      <p>Field Gateway RJ45 ─── Cat6 Ethernet Cable ─── Industrial Ethernet Switch ─── Router ─── Host PC</p>
                    </div>
                    <ul className="list-decimal pl-4 space-y-1 font-medium text-slate-500">
                      <li>Configure your physical PLC or device with a static IP address in the same local subnet range (e.g. <code className="bg-slate-200 text-slate-700 font-mono px-1 rounded text-[10.5px]">192.168.35.X</code>).</li>
                      <li>Double-check that the IP input in the connection settings above matches the target device exactly.</li>
                      <li>Allow bidirectional TCP traffic on port <strong className="text-slate-800">502</strong> in standard Cisco/ASA Firewall ACLs.</li>
                    </ul>
                  </div>
                ) : guideTab === 'rtu' ? (
                  <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-150 animate-in fade-in duration-300">
                    <div className="flex items-center space-x-1.5 font-bold text-slate-800 uppercase font-mono text-[10.5px]">
                      <Cpu className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
                      <span>Serial RS-485 Bus Daisy-Chain Blueprint</span>
                    </div>
                    <p>
                      Modbus RTU relies on asynchronous master-slave serial frame structures. RS-485 Shielded Twisted Pair (STP) prevents electrical interference.
                    </p>
                    <div className="p-3 bg-white border border-slate-200 rounded-lg font-mono text-[9.5px] text-slate-500 space-y-1 overflow-x-auto whitespace-nowrap">
                      <p className="font-bold text-slate-700 uppercase">[Serial RS-485 Daisy Chain]</p>
                      <p>USB-to-RS485 Dongle ─── Twisted Pair (A+ / B-) ─── Node 1 (ID 1) ─── Node 2 (ID 2) ─── 120Ω Terminator</p>
                    </div>
                    <ul className="list-decimal pl-4 space-y-1 font-medium text-slate-500">
                      <li>Use standard 2-wire shielded cable. Connect <strong className="text-slate-800">A+</strong> to A+ and <strong className="text-slate-800">B-</strong> to B-. Do not reverse polarities!</li>
                      <li>Enable the physical <strong className="text-slate-800">120-Ohm end-of-line termination resistor jumper</strong> at the extreme ends of the RS-485 trunk.</li>
                      <li>Ensure matching baud rate (usually 9600 bps), data bits (8), parity (None or Even), and stop bits (1).</li>
                    </ul>
                  </div>
                ) : guideTab === 'wifi' ? (
                  <div className="space-y-4 text-xs text-slate-600 leading-relaxed bg-slate-50 p-5 rounded-xl border border-indigo-150 animate-in fade-in duration-300">
                    <div className="flex items-center space-x-1.5 font-bold text-indigo-800 uppercase font-mono text-[10.5px]">
                      <Network className="w-4 h-4 text-indigo-600 animate-pulse" />
                      <span>Same-Subnet WiFi & Private IP Router Integration</span>
                    </div>
                    
                    <p className="font-medium text-slate-600">
                      Private IP addresses (e.g. starting with <code className="bg-slate-200 text-slate-700 font-mono px-1 rounded">192.168.x.x</code> or <code className="bg-slate-200 text-slate-700 font-mono px-1 rounded">10.x.x.x</code>) are reserved for local networks and cannot be routed across the public internet. Since this application is currently running in a secure cloud sandbox, it cannot directly reach local devices on your private WiFi subnet.
                    </p>

                    <div className="space-y-3 mt-2">
                      <div className="bg-white p-3.5 rounded-xl border border-indigo-200 space-y-1.5 shadow-sm bg-indigo-50/10">
                        <span className="font-bold text-indigo-700 text-[10.5px] uppercase flex items-center">
                          <span className="bg-indigo-100 text-indigo-800 w-4 h-4 rounded-full inline-flex items-center justify-center text-[9.5px] font-black mr-1.5">A</span>
                          Option A: Local Windows WebSocket Bridge (Built-in!)
                        </span>
                        <p className="text-[11px] leading-relaxed text-slate-500">
                          We have created a custom Local Bridge Agent. You can download the individual runner files directly below, or copy them from the <strong className="text-slate-800 font-mono text-[10px]">/local-bridge</strong> workspace folder:
                        </p>
                        
                        {/* Interactive Direct Download Panel */}
                        <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold text-indigo-800 uppercase tracking-wider block w-full mb-1">⬇️ Click to Download Agent Files directly:</span>
                          <a 
                            href="/api/bridge/download/start.bat" 
                            download="start.bat"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow transition-all cursor-pointer select-none"
                          >
                            <Download className="w-3.5 h-3.5" />
                            1. Download start.bat
                          </a>
                          <a 
                            href="/api/bridge/download/bridge.js" 
                            download="bridge.js"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg text-xs shadow transition-all cursor-pointer select-none"
                          >
                            <Download className="w-3.5 h-3.5" />
                            2. Download bridge.js
                          </a>
                          <a 
                            href="/api/bridge/download/package.json" 
                            download="package.json"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg text-xs shadow transition-all cursor-pointer select-none"
                          >
                            <Download className="w-3.5 h-3.5" />
                            3. Download package.json
                          </a>
                        </div>

                        <div className="p-3 bg-slate-900 text-slate-200 font-mono text-[10.5px] rounded space-y-1">
                          <p className="text-indigo-400 font-bold"># Quick Launch Procedure on your Windows PC:</p>
                          <p className="text-slate-400">1. Place the three downloaded files together inside a new folder (e.g. "modbus-bridge")</p>
                          <p className="text-slate-400">2. Ensure Node.js is installed on your computer</p>
                          <p className="text-slate-400">3. Double-click the <span className="text-yellow-400 font-bold">start.bat</span> file to run the bridge</p>
                          <p className="text-slate-400">4. Copy the unique "Bridge ID" printed on the terminal (e.g., BRIDGE-XXXXXX)</p>
                          <p className="text-slate-400">5. Enter your Bridge ID in the connection panel here and click Connect!</p>
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium">
                          The local agent establishes an outbound secure socket tunnel. When you click Connect, the cloud app routes instructions down the tunnel to your local PC, which communicates with your local device on TCP port 502 and returns the response.
                        </p>
                      </div>

                      <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-1.5 shadow-sm">
                        <span className="font-bold text-amber-700 text-[10.5px] uppercase flex items-center">
                          <span className="bg-amber-100 text-amber-800 w-4 h-4 rounded-full inline-flex items-center justify-center text-[9.5px] font-black mr-1.5">B</span>
                          Option B: Run App Locally (Alternative)
                        </span>
                        <p className="text-[11px] leading-relaxed text-slate-500">
                          Since this is a standard React + Node full-stack app, you can run the entire system on your local machine. Because your machine is on the same WiFi subnet, it connects natively:
                        </p>
                        <div className="p-2 bg-slate-900 text-slate-200 font-mono text-[10px] rounded space-y-1">
                          <p># 1. Export the source files as a ZIP (Settings &gt; Export ZIP in top-right)</p>
                          <p># 2. Extract and open your terminal in the root directory</p>
                          <p># 3. Install packages and start the developer server:</p>
                          <p className="text-green-400 font-bold">npm install</p>
                          <p className="text-green-400 font-bold">npm run dev</p>
                        </div>
                      </div>

                      <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-1.5 shadow-sm">
                        <span className="font-bold text-slate-700 text-[10.5px] uppercase flex items-center">
                          <span className="bg-slate-100 text-slate-800 w-4 h-4 rounded-full inline-flex items-center justify-center text-[9.5px] font-black mr-1.5">C</span>
                          Option C: Secure Port Tunneling (Ngrok)
                        </span>
                        <p className="text-[11px] leading-relaxed text-slate-500">
                          Expose your local WiFi Modbus slave device (port 502) to the public internet securely using a tunnel. This allows the cloud-hosted app to bridge to your same-subnet device:
                        </p>
                        <div className="p-2 bg-slate-900 text-slate-200 font-mono text-[10px] rounded">
                          <p className="text-slate-400"># Run this command on your WiFi connected PC:</p>
                          <p className="text-amber-400 font-bold">ngrok tcp 502</p>
                          <p className="text-slate-400 mt-1"># Copy the public URL generated (e.g., 0.tcp.ngrok.io:12345)</p>
                          <p className="text-slate-400"># Enter IP Address: <span className="text-white font-bold">0.tcp.ngrok.io</span> and Port: <span className="text-white font-bold">12345</span></p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-150 animate-in fade-in duration-300">
                    <div className="flex items-center space-x-1.5 font-bold text-slate-800 uppercase font-mono text-[10.5px]">
                      <Activity className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Cyclic Polling vs. On-Demand Single Transactions</span>
                    </div>
                    <p>
                      In complex real-life industrial control rooms (SCADA, DCS, PLCs), Modbus communications are carefully engineered to balance network bandwidth and CPU load:
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                      <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
                        <span className="font-black text-indigo-600 uppercase text-[10px] tracking-wide block">🔄 Cyclic Polling (Continuous Scan)</span>
                        <p className="text-[11px] leading-relaxed text-slate-500">
                          Used for continuous monitoring of live variables (e.g. current phase Amps, actual motor speed, temperature telemetry) that change constantly. The Master sends a read request every <strong className="text-slate-800">{pollInterval}ms</strong> automatically. If the network goes silent, the SCADA logs a communication failure alarm.
                        </p>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
                        <span className="font-black text-indigo-600 uppercase text-[10px] tracking-wide block">⚡ On-Demand Single Transactions</span>
                        <p className="text-[11px] leading-relaxed text-slate-500">
                          Used for write operations (changing frequency reference setpoint, starting/stopping a VSD) or manually querying parameters during diagnostics. In professional Modbus diagnostic tools (like Modbus Poll), engineers disable repetitive polling to scan once (On-Demand), avoiding bus collision and congestion issues.
                        </p>
                      </div>
                    </div>
                    <p className="mt-1">
                      Our **"⚡ Scan Once"** button executes exactly one Modbus Read transaction (FC 01, 02, 03, or 04) based on your target starting address and quantity.
                    </p>
                  </div>
                )}
              </div>

              {/* Physical Commissioning Interactive Checklist */}
              <div className="space-y-3">
                <span className="text-[10.5px] font-black text-slate-400 uppercase tracking-wider font-mono">2. Physical Commissioning Checkoff</span>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: 1, text: 'Confirm PLC, Multi-function meter, or VSD has physical 24VDC/220VAC power applied and is booted.' },
                    { id: 2, text: 'Ensure Ethernet link LEDs are lit green or physical RS-485 twisted-pair terminal screws are tight.' },
                    { id: 3, text: 'Validate that the Slave ID setting matches the hardware rotary address dial or LCD parameter index.' },
                    { id: 4, text: 'Match serial protocol settings (Baudrate: 9600, Parity: None/Even, Stop Bits: 1) on both ends.' },
                    { id: 5, text: 'Verify terminal resistors (120 Ohm) are engaged on the last physical node to prevent packet loss.' },
                    { id: 6, text: 'Ping the target IP address (TCP/IP only) from the workstation CLI terminal to confirm physical routing.' }
                  ].map((item) => (
                    <label 
                      key={item.id} 
                      className={`flex items-start space-x-3 p-3 rounded-xl border transition-all cursor-pointer select-none
                        ${checklist[item.id] ? 'bg-indigo-50/40 border-indigo-200 text-indigo-950 font-medium' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'}
                      `}
                    >
                      <input 
                        type="checkbox"
                        checked={checklist[item.id] || false}
                        onChange={() => setChecklist(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                        className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                      />
                      <span className="text-xs leading-normal">{item.text}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Troubleshooting Exceptions */}
              <div className="space-y-3">
                <span className="text-[10.5px] font-black text-slate-400 uppercase tracking-wider font-mono">3. Field Exception Resolution Map</span>
                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-150 text-xs">
                  <div className="p-3.5 bg-slate-50 flex items-start space-x-3">
                    <span className="px-1.5 py-0.5 bg-red-150 text-red-700 font-mono font-bold rounded text-[9.5px] border border-red-200">EX 01</span>
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-800 uppercase tracking-tight text-[11px]">Illegal Function</p>
                      <p className="text-slate-500">The physical controller does not support this function code. Verify whether the target parameter is read-only (input registers) or write-capable.</p>
                    </div>
                  </div>
                  <div className="p-3.5 bg-slate-50 flex items-start space-x-3">
                    <span className="px-1.5 py-0.5 bg-red-150 text-red-700 font-mono font-bold rounded text-[9.5px] border border-red-200">EX 02</span>
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-800 uppercase tracking-tight text-[11px]">Illegal Data Address</p>
                      <p className="text-slate-500">The starting address or requested register count exceeds the register memory block bounds of the target device mapping.</p>
                    </div>
                  </div>
                  <div className="p-3.5 bg-slate-50 flex items-start space-x-3">
                    <span className="px-1.5 py-0.5 bg-orange-150 text-orange-700 font-mono font-bold rounded text-[9.5px] border border-orange-200">TIMEOUT</span>
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-800 uppercase tracking-tight text-[11px]">No Response / Timeout</p>
                      <p className="text-slate-500">The master request went unanswered. Usually caused by a broken RS-485 wire loop, mismatched parity configuration, or firewall dropping port 502 packets.</p>
                    </div>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </div>

        {/* Right Column: Live Connected Hardware Preview Panel */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-900 text-white rounded-3xl border-2 border-slate-800 p-6 space-y-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-[80px] -mr-20 -mt-20 pointer-events-none" />
            
            <div className="space-y-1">
              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest font-mono">LIVE SYSTEMS INTEGRATION</span>
              <h3 className="text-xl font-black uppercase italic tracking-tight flex items-center">
                <Network className="w-5 h-5 mr-2 text-indigo-500 animate-pulse" />
                OT Physical Feedback
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                This panel represents the physical industrial equipment wired onto IP address <code className="bg-slate-800 text-slate-300 font-mono px-1 rounded">{selectedDevice.ipAddress}</code>.
              </p>
            </div>

            {/* Display appropriate preview depending on device selection */}
            <AnimatePresence mode="wait">
              {selectedDevice.id === 'vsd_g120' ? (
                <motion.div
                  key="vsd-live"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className="bg-slate-950/80 border border-slate-800 p-5 rounded-2xl space-y-6 shadow-inner"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[10px] font-black text-slate-400 font-mono uppercase">VSD MOTOR SPEED DIAGRAM</span>
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${vsdMotorRunning ? 'bg-green-500/10 text-green-400 border border-green-500/20 animate-pulse' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                      {vsdMotorRunning ? 'MOTOR STARTING/RUNNING' : 'STOPPED'}
                    </span>
                  </div>

                  {/* Spinning Motor Graphic */}
                  <div className="flex flex-col items-center justify-center py-6 space-y-4">
                    <div className="relative w-28 h-28 bg-slate-900 border-4 border-slate-700 rounded-full flex items-center justify-center shadow-lg">
                      {/* Motor shaft fins spinning */}
                      <motion.div 
                        className="absolute w-24 h-24 border-2 border-dashed border-indigo-500/30 rounded-full"
                        animate={vsdMotorRunning ? { rotate: 360 } : {}}
                        transition={vsdMotorRunning ? { repeat: Infinity, duration: 60 / Math.max(1, vsdActualFreq), ease: 'linear' } : {}}
                      />
                      <motion.div 
                        className="w-16 h-16 bg-gradient-to-tr from-slate-700 to-slate-800 rounded-full flex items-center justify-center relative shadow-md"
                        animate={vsdMotorRunning ? { rotate: 360 } : {}}
                        transition={vsdMotorRunning ? { repeat: Infinity, duration: 60 / Math.max(1, vsdActualFreq), ease: 'linear' } : {}}
                      >
                        {/* Magnetic poles */}
                        <div className="absolute top-0 w-2.5 h-2.5 bg-indigo-500 rounded-full" />
                        <div className="absolute bottom-0 w-2.5 h-2.5 bg-indigo-500 rounded-full" />
                        <div className="absolute left-0 w-2.5 h-2.5 bg-indigo-500 rounded-full" />
                        <div className="absolute right-0 w-2.5 h-2.5 bg-indigo-500 rounded-full" />
                        
                        {/* Center core */}
                        <div className="w-5 h-5 bg-black rounded-full border border-slate-500" />
                      </motion.div>
                      
                      {/* Live Speed Overlay Badge */}
                      <div className="absolute bottom-1 bg-slate-950 px-2 py-0.5 border border-slate-800 rounded text-[9.5px] font-mono font-black text-indigo-400 leading-none shadow">
                        {Math.round(vsdActualFreq * 29.6)} RPM
                      </div>
                    </div>

                    <div className="text-center">
                      <p className="text-xl font-black uppercase tracking-tight italic font-mono text-green-400">
                        {vsdActualFreq.toFixed(1)} Hz
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono font-bold uppercase mt-0.5">TARGET SETPOINT: {vsdTargetFreq} HZ</p>
                    </div>
                  </div>

                  {/* Operational diagnostics gauges */}
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-850 text-xs font-mono">
                    <div className="p-3 bg-slate-900 border border-slate-850 rounded-xl space-y-1">
                      <span className="text-[8.5px] text-slate-500 font-black uppercase">Phase Amps (Reg 223)</span>
                      <p className="text-sm font-black text-slate-200">{vsdCurrent.toFixed(1)} A</p>
                    </div>
                    <div className="p-3 bg-slate-900 border border-slate-850 rounded-xl space-y-1">
                      <span className="text-[8.5px] text-slate-500 font-black uppercase">Heatsink °C (Reg 224)</span>
                      <p className="text-sm font-black text-orange-400">{vsdTemperature}°C</p>
                    </div>
                  </div>

                  {/* Interactive Quick control button inside hardware to simulate direct VSD feedback */}
                  <div className="p-3.5 bg-indigo-950/20 border border-indigo-900/30 rounded-xl space-y-2">
                    <p className="text-[10px] font-bold text-slate-400 leading-relaxed italic">
                      💡 Click below to simulate physical Hand Keypad trigger. Watch Register 220 & 221 update automatically via Modbus protocol bridge!
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setRegisters(prev => ({ ...prev, 220: vsdMotorRunning ? 0 : 1, 221: 450 }));
                          addLog(`Local Keypad override: Turned motor ${vsdMotorRunning ? 'OFF' : 'ON (at 45.0 Hz)'}. Syncing Modbus database.`, 'sync');
                        }}
                        className={`flex-1 py-1.5 px-3 rounded text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer outline-none
                          ${vsdMotorRunning ? 'bg-red-950/40 text-red-400 border border-red-900/40 hover:bg-red-900 hover:text-white' : 'bg-green-950/40 text-green-400 border border-green-900/40 hover:bg-green-900 hover:text-white'}
                        `}
                      >
                        {vsdMotorRunning ? 'Press STOP Key' : 'Press START Key'}
                      </button>
                    </div>
                  </div>
                </motion.div>
              ) : selectedDevice.id.startsWith('ion_') ? (
                <motion.div
                  key="ion-live"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className="bg-slate-950/80 border border-slate-800 p-5 rounded-2xl space-y-5 shadow-inner"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[10px] font-black text-slate-400 font-mono uppercase">POWER MONITOR LCD VIEW</span>
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      ION PROTOCOL DIRECT
                    </span>
                  </div>

                  {/* Styled LCD Screen */}
                  <div className="bg-emerald-950/30 border-2 border-emerald-900/50 p-5 rounded-xl space-y-4 shadow-inner relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
                    
                    <div className="flex justify-between items-start text-emerald-400 font-mono text-xs">
                      <div>
                        <p className="text-[8.5px] uppercase font-black tracking-widest text-emerald-600">Phase Voltages</p>
                        <p className="text-lg font-black leading-tight font-mono">{meterVoltage.toFixed(1)} V</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[8.5px] uppercase font-black tracking-widest text-emerald-600">Phase Current</p>
                        <p className="text-lg font-black leading-tight font-mono">{meterCurrent.toFixed(1)} A</p>
                      </div>
                    </div>

                    <div className="border-t border-emerald-900/60 pt-3 flex justify-between items-center text-emerald-400 font-mono text-xs">
                      <div>
                        <p className="text-[8.5px] uppercase font-black tracking-widest text-emerald-600 font-mono">Active Power (Reg 212)</p>
                        <p className="text-base font-black leading-none font-mono">{(meterVoltage * meterCurrent * 1.732 * 0.92 / 1000).toFixed(2)} kW</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[8.5px] uppercase font-black tracking-widest text-emerald-600">PF</p>
                        <p className="text-sm font-black leading-none font-mono">0.92</p>
                      </div>
                    </div>

                    <div className="border-t border-emerald-900/60 pt-3 text-emerald-400 font-mono">
                      <p className="text-[8.5px] uppercase font-black tracking-widest text-emerald-600">Accumulated Energy Historian (Reg 215)</p>
                      <div className="flex justify-between items-baseline">
                        <p className="text-xl font-black font-mono tracking-wider">{Math.round(meterKwh).toLocaleString()} </p>
                        <span className="text-xs font-bold font-mono text-emerald-500 uppercase">kWh</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed font-semibold italic">
                    💡 This ION Meter exposes high-resolution energy and demand registers on holding indexes 206 to 215. As Modbus Master polls, these fluctuating parameters sync instantly.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="sensor-live"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className="bg-slate-950/80 border border-slate-800 p-5 rounded-2xl space-y-5 shadow-inner"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[10px] font-black text-slate-400 font-mono uppercase">DAQ ENVIRONMENTAL SENSOR</span>
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
                      DHT-MB BRIDGE
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl text-center space-y-1">
                      <span className="text-[9px] text-slate-500 font-black uppercase font-mono">Chamber Temp (Reg 230)</span>
                      <p className="text-2xl font-black text-teal-400 font-mono">{sensorTemp}°C</p>
                    </div>

                    <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl text-center space-y-1">
                      <span className="text-[9px] text-slate-500 font-black uppercase font-mono">Chamber Humid (Reg 231)</span>
                      <p className="text-2xl font-black text-teal-400 font-mono">{sensorHumid}%</p>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-900 border border-slate-850 rounded-xl space-y-1.5">
                    <div className="flex items-center space-x-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
                      <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 font-mono">Cleanroom Safety Status</span>
                    </div>
                    <p className="text-[11px] text-slate-300 font-semibold">
                      Chamber climate is controlled and optimal. Standard serial communication loop verified.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick Education Info Box */}
            <div className="p-4 bg-indigo-950/20 border border-indigo-900/30 rounded-2xl text-slate-400 text-xs leading-relaxed space-y-3 font-semibold">
              <div className="flex items-center space-x-2 text-indigo-400 font-bold uppercase tracking-wider text-[10.5px]">
                <Info className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                <span>What is Modbus?</span>
              </div>
              <p>
                Modbus is the most resilient, open-source industrial communication standard designed in 1979. It utilizes a simple request-response mechanism:
              </p>
              <ul className="list-disc pl-4 space-y-1 font-medium">
                <li><strong className="text-slate-200">Coils (FC 01/05)</strong>: Read/Write single-bit binary discrete states.</li>
                <li><strong className="text-slate-200">Holding Registers (FC 03/06/16)</strong>: Read/Write 16-bit analog word parameters.</li>
                <li><strong className="text-slate-200">Polling</strong>: Continuous sequential requests to sync database memory tables.</li>
              </ul>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
