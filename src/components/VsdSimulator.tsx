import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Square, 
  RotateCcw, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight, 
  Activity, 
  Cpu, 
  Database, 
  Server, 
  Info, 
  Settings, 
  Settings2, 
  FileText, 
  RefreshCw, 
  Zap, 
  Sliders, 
  PlayCircle, 
  HelpCircle,
  Eye,
  AlertOctagon,
  BookOpen
} from 'lucide-react';


enum VsdBrand {
  SIEMENS = 'siemens',
  ABB = 'abb',
  DANFOSS = 'danfoss',
  SCHNEIDER = 'schneider',
  YASKAWA = 'yaskawa'
}

type ModeType = 'HAND' | 'AUTO';

const BRAND_MACROS: Record<VsdBrand, { code: string; title: string; desc: string; matchMode: ModeType; parameters: { name: string; value: string }[]; terminals: { term: string; fn: string; param: string }[] }[]> = {
  [VsdBrand.SIEMENS]: [
    {
      code: 'Cn001',
      title: 'BOP control only',
      desc: 'Ramps and start command governed exclusively by physical keypad. Terminal inputs are ignored.',
      matchMode: 'HAND',
      parameters: [{ name: 'P0700', value: '1 (Keypad)' }, { name: 'P1000', value: '1 (Keypad)' }],
      terminals: [{ term: 'DI1 (T5)', fn: 'Disabled', param: 'P0701=0' }, { term: 'DI2 (T6)', fn: 'Disabled', param: 'P0702=0' }]
    },
    {
      code: 'Cn002',
      title: 'Terminal 2-wire',
      desc: 'Standard industrial startup. Speed setpoint is read from AI1, enable and Run commands are from terminal wire switches.',
      matchMode: 'AUTO',
      parameters: [{ name: 'P0700', value: '2 (Terminal)' }, { name: 'P1000', value: '2 (AI1 0-10V)' }],
      terminals: [
        { term: 'DI1 (T5)', fn: 'ON/OFF1 (Run/Stop)', param: 'P0701=1' },
        { term: 'DI2 (T6)', fn: 'REVERSAL (Direction)', param: 'P0702=12' },
        { term: 'DI3 (T7)', fn: 'JOG SPD (Force 5 Hz)', param: 'P0703=29' },
        { term: 'DI4 (T8)', fn: 'PLC TRIP (Safety Fault)', param: 'P0704=9' },
        { term: 'AI1 (T3/T4)', fn: 'Speed Potentiometer (0-10V)', param: 'P1000=2' }
      ]
    },
    {
      code: 'Cn003',
      title: 'Fixed spds direct',
      desc: 'Overrides analog reference entirely. Multiple preconfigured discrete presets are selected via digital terminals.',
      matchMode: 'AUTO',
      parameters: [
        { name: 'P0700', value: '2 (Terminal)' },
        { name: 'P1000', value: '3 (Fixed Frequency)' },
        { name: 'P1001', value: '15.00 Hz' },
        { name: 'P1002', value: '30.00 Hz' },
        { name: 'P1003', value: '45.00 Hz' }
      ],
      terminals: [
        { term: 'DI1 (T5)', fn: 'ON/OFF1 (Run Enable)', param: 'P0701=1' },
        { term: 'DI2 (T6)', fn: 'FF bit0 (Preset 15 Hz)', param: 'P0702=15' },
        { term: 'DI3 (T7)', fn: 'FF bit1 (Preset 30 Hz)', param: 'P0703=16' },
        { term: 'DI4 (T8)', fn: 'FF bit2 (Preset 45 Hz)', param: 'P0704=17' }
      ]
    },
    {
      code: 'Cn011',
      title: 'Modbus RTU Control',
      desc: 'Controls drive strictly through serial network commands using RS-485 registers (STW control word and speed).',
      matchMode: 'AUTO',
      parameters: [{ name: 'P0700', value: '5 (RS485)' }, { name: 'P1000', value: '5 (RS485)' }, { name: 'P2010', value: '6 (9600 baud)' }],
      terminals: [{ term: 'RS485+', fn: 'Data A+', param: 'T1' }, { term: 'RS485-', fn: 'Data B-', param: 'T2' }]
    }
  ],
  [VsdBrand.ABB]: [
    {
      code: 'ABB Std',
      title: 'ABB Standard 2-Wire',
      desc: 'Standard setting for constant speed applications using terminal digital input and analog reference.',
      matchMode: 'AUTO',
      parameters: [{ name: '9902', value: '1 (ABB STANDARD)' }, { name: '1001', value: '1 (DI1=Run/Stop)' }, { name: '1103', value: '1 (AI1 Pot)' }],
      terminals: [
        { term: 'DI1', fn: 'START/STOP (1=Run, 0=Stop)', param: '1001=1' },
        { term: 'DI2', fn: 'REVERSE (1=Rev, 0=Fwd)', param: '1001=2' },
        { term: 'DI3', fn: 'CONSTANT SPEED SEL 1', param: '1201=3' },
        { term: 'DI4', fn: 'PLC ESCAPE / TRIP INPUT', param: '3003=4' },
        { term: 'AI1', fn: 'Frequency Reference (0-10V)', param: '1103=1' }
      ]
    },
    {
      code: '3-Wire',
      title: '3-Wire Pulse Control',
      desc: 'Provides momentary push-button controls for start/stop. DI1 triggers start pulse, DI2 interrupts connection.',
      matchMode: 'AUTO',
      parameters: [{ name: '9902', value: '2 (3-WIRE)' }, { name: '1001', value: '4 (DI1P=Start, DI2P=Stop)' }],
      terminals: [
        { term: 'DI1', fn: 'START PULSE (Normally Open)', param: '1001=4' },
        { term: 'DI2', fn: 'STOP PULSE (Normally Closed)', param: '1001=4' },
        { term: 'DI3', fn: 'DIRECTION / REVERSAL', param: '1001=4' },
        { term: 'DI4', fn: 'PLC TRIP INTERLOCK', param: '3003=4' }
      ]
    }
  ],
  [VsdBrand.DANFOSS]: [
    {
      code: 'Ind 2-W',
      title: 'Industrial 2-Wire',
      desc: 'Standard operational setup for FC302. Terminal 18 acts as start command, reference is processed on AI 53.',
      matchMode: 'AUTO',
      parameters: [{ name: '5-10', value: '8 (Start)' }, { name: '5-11', value: '10 (Reversing)' }, { name: '3-15', value: '1 (AI 53)' }],
      terminals: [
        { term: 'Terminal 18', fn: 'START COMMAND (Run High)', param: '5-10=8' },
        { term: 'Terminal 19', fn: 'REVERSING ACTUATOR', param: '5-11=10' },
        { term: 'Terminal 27', fn: 'JOG SPEED', param: '5-12=2' },
        { term: 'Terminal 29', fn: 'PLC TRIP', param: '5-13=9' },
        { term: 'Terminal 53', fn: 'Analog speed input (0-10V)', param: '6-10=0.0' }
      ]
    },
    {
      code: 'LCP Hand',
      title: 'LCP Hand Control',
      desc: 'Manual override via physical local control panel keys. Hand key overrides terminal commands immediately.',
      matchMode: 'HAND',
      parameters: [{ name: '0-40', value: '1 (Hand Active)' }, { name: '3-13', value: '0 (Keypad Ref)' }],
      terminals: [{ term: 'LCP Screen', fn: 'Self-governed parameters', param: 'Local' }]
    }
  ],
  [VsdBrand.SCHNEIDER]: [
    {
      code: '2-W State',
      title: '2-Wire State Control',
      desc: 'Controls drive state automatically via DI1 level. High logic turns gates on, low logic safely decelerates.',
      matchMode: 'AUTO',
      parameters: [{ name: 'tCC', value: '2C (2-Wire)' }, { name: 'Fr1', value: 'AI1 (Analog Input 1)' }],
      terminals: [
        { term: 'DI1', fn: 'RUN FORWARD COMMAND', param: 'LI1=Fwd' },
        { term: 'DI2', fn: 'RUN REVERSE COMMAND', param: 'LI2=Rev' },
        { term: 'DI3', fn: 'JOG SPEED ACTIVATE', param: 'LI3=Jog' },
        { term: 'DI4', fn: 'SAFETY SHUTDOWN TRIP', param: 'LI4=Trip' }
      ]
    },
    {
      code: 'HMI Ref',
      title: 'HMI Local Channel',
      desc: 'Ignores physical wire setups. Operates Altivar exclusively through HMI screen buttons and keypad dial.',
      matchMode: 'HAND',
      parameters: [{ name: 'Fr1', value: 'LCC (LKP Display)' }, { name: 'CHCF', value: 'SEP (Separate Command)' }],
      terminals: [{ term: 'Altivar Display', fn: 'Graphic user setpoint', param: 'HMI' }]
    }
  ],
  [VsdBrand.YASKAWA]: [
    {
      code: 'Term Ref',
      title: '2-Wire Seq control',
      desc: 'Standard multi-wire command interface using Terminal S1. Speed is scaled via Terminal A1.',
      matchMode: 'AUTO',
      parameters: [{ name: 'b1-01', value: '1 (Terminals)' }, { name: 'b1-02', value: '1 (Terminals)' }],
      terminals: [
        { term: 'S1', fn: 'RUN FORWARD (High=Run)', param: 'H1-01=40' },
        { term: 'S2', fn: 'RUN REVERSE (High=Run)', param: 'H1-02=41' },
        { term: 'S3', fn: 'EXTERNAL BASEBLOCK (Fault)', param: 'H1-03=8' },
        { term: 'S4', fn: 'MULTI-STEP SPEED SELECT 1', param: 'H1-04=3' },
        { term: 'A1', fn: 'Frequency Reference (0-10V)', param: 'H3-02=1' }
      ]
    }
  ]
};

interface DiLabelInfo {
  tag: string;
  func: string;
  desc: string;
  btnLabelOn: string;
  btnLabelOff: string;
}

const getDiLabels = (brand: VsdBrand, macroCode: string): DiLabelInfo[] => {
  if (brand === VsdBrand.SIEMENS) {
    if (macroCode === 'Cn003') {
      return [
        { tag: 'DI1 (T5)', func: 'ON/OFF1', desc: 'General Run Enable', btnLabelOn: 'RUN', btnLabelOff: 'OFF' },
        { tag: 'DI2 (T6)', func: 'FF bit0', desc: 'Pre-charge 15 Hz Reference', btnLabelOn: '15Hz ON', btnLabelOff: '15Hz OFF' },
        { tag: 'DI3 (T7)', func: 'FF bit1', desc: 'Pre-charge 30 Hz Reference', btnLabelOn: '30Hz ON', btnLabelOff: '30Hz OFF' },
        { tag: 'DI4 (T8)', func: 'FF bit2', desc: 'Pre-charge 45 Hz Reference', btnLabelOn: '45Hz ON', btnLabelOff: '45Hz OFF' }
      ];
    }
    return [
      { tag: 'DI1 (T5)', func: 'ON/OFF1', desc: 'Start Drive in Auto', btnLabelOn: 'ON', btnLabelOff: 'OFF' },
      { tag: 'DI2 (T6)', func: 'REVERSAL', desc: 'Flip Motor Pole Direction', btnLabelOn: 'REV', btnLabelOff: 'FWD' },
      { tag: 'DI3 (T7)', func: 'JOG SPD', desc: 'Force 5.0 Hz Jogging', btnLabelOn: 'ACTIVE', btnLabelOff: 'MUTED' },
      { tag: 'DI4 (T8)', func: 'PLC TRIP', desc: 'External Relay Safety Loop', btnLabelOn: 'TRIPPED', btnLabelOff: 'NORMAL' }
    ];
  }

  if (brand === VsdBrand.ABB) {
    if (macroCode === '3-Wire') {
      return [
        { tag: 'DI1', func: 'START PULSE', desc: 'Momentary NO Start Command', btnLabelOn: 'PULSE', btnLabelOff: 'STANDBY' },
        { tag: 'DI2', func: 'STOP PULSE', desc: 'Momentary NC Stop Interlock', btnLabelOn: 'STOPPED', btnLabelOff: 'CLOSED' },
        { tag: 'DI3', func: 'REVERSE', desc: 'Constant direction input', btnLabelOn: 'REV', btnLabelOff: 'FWD' },
        { tag: 'DI4', func: 'PLC TRIP', desc: 'External Phase Protection', btnLabelOn: 'TRIPPED', btnLabelOff: 'NORMAL' }
      ];
    }
    return [
      { tag: 'DI1', func: 'START/STOP', desc: 'Main digital startup line', btnLabelOn: 'RUN', btnLabelOff: 'STOP' },
      { tag: 'DI2', func: 'REVERSAL', desc: 'Rotation shift toggle', btnLabelOn: 'REV', btnLabelOff: 'FWD' },
      { tag: 'DI3', func: 'CONST SPEED', desc: 'Force Constant 30 Hz preset', btnLabelOn: '30Hz ON', btnLabelOff: 'BYPASS' },
      { tag: 'DI4', func: 'PLC TRIP', desc: 'External Trip Circuit', btnLabelOn: 'TRIPPED', btnLabelOff: 'NORMAL' }
    ];
  }

  if (brand === VsdBrand.DANFOSS) {
    return [
      { tag: 'Term 18', func: 'START COMMAND', desc: 'Digital Run Command (High)', btnLabelOn: 'RUN', btnLabelOff: 'STOP' },
      { tag: 'Term 19', func: 'REVERSING', desc: 'Clockwise direction selector', btnLabelOn: 'REV', btnLabelOff: 'FWD' },
      { tag: 'Term 27', func: 'JOG SPEED', desc: 'Preset Jog 5 Hz Override', btnLabelOn: 'ACTIVE', btnLabelOff: 'BYPASS' },
      { tag: 'Term 29', func: 'PLC TRIP', desc: 'Safe Torque Off Loop (STO)', btnLabelOn: 'STO OPEN', btnLabelOff: 'STO OK' }
    ];
  }

  if (brand === VsdBrand.SCHNEIDER) {
    return [
      { tag: 'DI1', func: 'RUN FORWARD', desc: 'LI1 Digital Forward Enable', btnLabelOn: 'RUN FWD', btnLabelOff: 'STOP' },
      { tag: 'DI2', func: 'RUN REVERSE', desc: 'LI2 Digital Reverse Enable', btnLabelOn: 'RUN REV', btnLabelOff: 'STOP' },
      { tag: 'DI3', func: 'JOG ACTIVE', desc: 'LI3 Force 12.0 Hz Jogging', btnLabelOn: 'JOG ON', btnLabelOff: 'OFF' },
      { tag: 'DI4', func: 'PLC TRIP', desc: 'LI4 External Thermal Relay', btnLabelOn: 'TRIPPED', btnLabelOff: 'NORMAL' }
    ];
  }

  return [
    { tag: 'S1', func: 'RUN FWD', desc: 'Forward multi-sequence start', btnLabelOn: 'RUN', btnLabelOff: 'OFF' },
    { tag: 'S2', func: 'RUN REV', desc: 'Reverse multi-sequence start', btnLabelOn: 'REV', btnLabelOff: 'FWD' },
    { tag: 'S3', func: 'CONST SPEED 1', desc: 'Multi-step speed select preset 1', btnLabelOn: '15Hz ON', btnLabelOff: 'BYPASS' },
    { tag: 'S4', func: 'PLC TRIP', desc: 'Safe block emergency circuit', btnLabelOn: 'TRIPPED', btnLabelOff: 'NORMAL' }
  ];
};

function calculateCRC16(buffer: Uint8Array): number {
  let crc = 0xFFFF;
  for (let i = 0; i < buffer.length; i++) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j++) {
      if ((crc & 1) !== 0) {
        crc = (crc >> 1) ^ 0xA001;
      } else {
        crc >>= 1;
      }
    }
  }
  return crc;
}

function generateSvgPath(data: { freq: number; current: number }[], key: 'freq' | 'current', maxVal: number): string {
  if (data.length === 0) return 'M 40,140';
  const width = 600;
  const height = 150;
  const paddingX = 40;
  const paddingY = 10;
  const plotWidth = width - paddingX - 10;
  const plotHeight = height - paddingY * 2;
  
  const points = data.map((item, index) => {
    const x = paddingX + (index / (data.length - 1)) * plotWidth;
    let val = key === 'freq' ? item.freq : item.current;
    if (val < 0) val = 0;
    const yTarget = maxVal > 0 ? val / maxVal : 0;
    const y = height - paddingY - (yTarget * plotHeight);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  
  return `M ${points.join(' L ')}`;
}

type ActiveVsdTab = 'status' | 'motorData' | 'macros' | 'parameters' | 'faults' | 'modbus' | 'howTo';

interface ParamItem {
  code: string;
  name: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  desc: string;
}

interface BrandParams {
  voltage: ParamItem;
  current: ParamItem;
  power: ParamItem;
  speed: ParamItem;
  accel: ParamItem;
  decel: ParamItem;
  minF: ParamItem;
  maxF: ParamItem;
}

const initialAllBrandParams: Record<VsdBrand, BrandParams> = {
  [VsdBrand.SIEMENS]: {
    voltage: { code: 'P0304', name: 'Rated Motor Voltage', value: 400, unit: 'V', min: 200, max: 690, step: 10, desc: 'Nominal motor stator voltage from rating plate (V).' },
    current: { code: 'P0305', name: 'Rated Motor Current', value: 22.0, unit: 'A', min: 0.5, max: 50.0, step: 0.1, desc: 'Nominal nameplate full load current in Amperes.' },
    power: { code: 'P0307', name: 'Rated Motor Power', value: 11.0, unit: 'kW', min: 0.25, max: 45.0, step: 0.25, desc: 'Nominal shaft maximum mechanical kilowatt output.' },
    speed: { code: 'P0311', name: 'Rated Motor Speed', value: 1450, unit: 'RPM', min: 500, max: 3600, step: 10, desc: 'Full mechanical rotor RPM at grid standard frequency.' },
    accel: { code: 'P1120', name: 'Ramp-up (Accel) Time', value: 10.0, unit: 's', min: 0.1, max: 60.0, step: 0.5, desc: 'Duration to accelerate from rest up to maximum frequency.' },
    decel: { code: 'P1121', name: 'Ramp-down (Decel) Time', value: 10.0, unit: 's', min: 0.1, max: 60.0, step: 0.5, desc: 'Duration to decelerate from maximum frequency down to rest.' },
    minF: { code: 'P1080', name: 'Minimum Frequency Limit', value: 5.0, unit: 'Hz', min: 0.0, max: 20.0, step: 0.5, desc: 'Lower boundary filter below which frequency clamping takes effect.' },
    maxF: { code: 'P1082', name: 'Maximum Frequency Limit', value: 50.0, unit: 'Hz', min: 30.0, max: 120.0, step: 1.0, desc: 'Upper boundary filter defining highest allowed drive output frequency.' }
  },
  [VsdBrand.ABB]: {
    voltage: { code: '99.05', name: 'Motor nominal voltage', value: 400, unit: 'V', min: 200, max: 690, step: 10, desc: 'Defines the nominal motor voltage on the nameplate.' },
    current: { code: '99.06', name: 'Motor nominal current', value: 22.0, unit: 'A', min: 0.5, max: 50.0, step: 0.1, desc: 'Defines the nominal motor current on the nameplate.' },
    power: { code: '99.09', name: 'Motor nominal power', value: 11.0, unit: 'kW', min: 0.25, max: 45.0, step: 0.25, desc: 'Defines the nominal motor power on the nameplate.' },
    speed: { code: '99.08', name: 'Motor nominal speed', value: 1450, unit: 'RPM', min: 500, max: 3600, step: 10, desc: 'Defines the nominal speed on the motor nameplate.' },
    accel: { code: '22.02', name: 'Acceleration time 1', value: 10.0, unit: 's', min: 0.1, max: 60.0, step: 0.5, desc: 'Time required for the speed to change from zero to maximum speed.' },
    decel: { code: '22.03', name: 'Deceleration time 1', value: 10.0, unit: 's', min: 0.1, max: 60.0, step: 0.5, desc: 'Time required for the speed to change from maximum speed to zero.' },
    minF: { code: '30.13', name: 'Minimum frequency', value: 5.0, unit: 'Hz', min: 0.0, max: 20.0, step: 0.5, desc: 'Minimum frequency limit permitted (Hz) for safety safeguards.' },
    maxF: { code: '30.14', name: 'Maximum frequency', value: 50.0, unit: 'Hz', min: 30.0, max: 120.0, step: 1.0, desc: 'Maximum frequency limit permitted (Hz) for safety safeguards.' }
  },
  [VsdBrand.DANFOSS]: {
    voltage: { code: '1-22', name: 'Motor Voltage', value: 400, unit: 'V', min: 200, max: 690, step: 10, desc: 'Enter the nominal motor voltage according to nameplate.' },
    current: { code: '1-24', name: 'Motor Current', value: 22.0, unit: 'A', min: 0.5, max: 50.0, step: 0.1, desc: 'Enter the nominal motor current according to nameplate.' },
    power: { code: '1-20', name: 'Motor Power [kW]', value: 11.0, unit: 'kW', min: 0.25, max: 45.0, step: 0.25, desc: 'Enter the nominal motor power in kW according to nameplate.' },
    speed: { code: '1-25', name: 'Motor Nominal Speed', value: 1450, unit: 'RPM', min: 500, max: 3600, step: 10, desc: 'Enter the nominal motor speed from nameplate in RPM.' },
    accel: { code: '3-41', name: 'Ramp 1 Ramp Up Time', value: 10.0, unit: 's', min: 0.1, max: 60.0, step: 0.5, desc: 'The acceleration time from standstill up to synchronous rated speed.' },
    decel: { code: '3-42', name: 'Ramp 1 Ramp Down Time', value: 10.0, unit: 's', min: 0.1, max: 60.0, step: 0.5, desc: 'The deceleration time from synchronous speed down to standstill.' },
    minF: { code: '4-12', name: 'Motor Speed Low Limit [Hz]', value: 5.0, unit: 'Hz', min: 0.0, max: 20.0, step: 0.5, desc: 'Sets lower speed limit (Hz) below which the motor is restricted.' },
    maxF: { code: '4-14', name: 'Motor Speed High Limit [Hz]', value: 50.0, unit: 'Hz', min: 30.0, max: 120.0, step: 1.0, desc: 'Sets maximum speed limit (Hz) which the motor cannot exceed.' }
  },
  [VsdBrand.SCHNEIDER]: {
    voltage: { code: 'UnS', name: 'Rated Motor Voltage', value: 400, unit: 'V', min: 200, max: 690, step: 10, desc: 'Nominal motor voltage indicated on nameplate (VAC).' },
    current: { code: 'nCr', name: 'Rated Motor Current', value: 22.0, unit: 'A', min: 0.5, max: 50.0, step: 0.1, desc: 'Nominal motor current indicated on nameplate in Amps.' },
    power: { code: 'nPr', name: 'Rated Motor Power', value: 11.0, unit: 'kW', min: 0.25, max: 45.0, step: 0.25, desc: 'Nominal motor shaft power indicated on nameplate in kW.' },
    speed: { code: 'nSP', name: 'Rated Motor Speed', value: 1450, unit: 'RPM', min: 500, max: 3600, step: 10, desc: 'Nominal motor speed indicated on nameplate in RPM.' },
    accel: { code: 'ACC', name: 'Acceleration Time', value: 10.0, unit: 's', min: 0.1, max: 60.0, step: 0.5, desc: 'Time to accelerate from 0 Hz up to nominal motor frequency.' },
    decel: { code: 'DEC', name: 'Deceleration Time', value: 10.0, unit: 's', min: 0.1, max: 60.0, step: 0.5, desc: 'Time to decelerate from nominal motor frequency down to 0 Hz.' },
    minF: { code: 'LSP', name: 'Low Speed Limit', value: 5.0, unit: 'Hz', min: 0.0, max: 20.0, step: 0.5, desc: 'Defines the lowest speed limit acceptable for motor run.' },
    maxF: { code: 'HSP', name: 'High Speed Limit', value: 50.0, unit: 'Hz', min: 30.0, max: 120.0, step: 1.0, desc: 'Defines the highest speed limit acceptable for motor run.' }
  },
  [VsdBrand.YASKAWA]: {
    voltage: { code: 'E1-05', name: 'Motor Rated Voltage', value: 400, unit: 'V', min: 200, max: 690, step: 10, desc: 'Determines the rated motor voltage in Volts for V/f pattern.' },
    current: { code: 'E2-01', name: 'Motor Rated Current', value: 22.0, unit: 'A', min: 0.5, max: 50.0, step: 0.1, desc: 'Determines the rated motor current in Amps for thermal modeling.' },
    power: { code: 'o1-03', name: 'Rated Shaft Power', value: 11.0, unit: 'kW', min: 0.25, max: 45.0, step: 0.25, desc: 'Determines the configured rated kW rating of the motor.' },
    speed: { code: 'T1-04', name: 'Motor Rated Speed', value: 1450, unit: 'RPM', min: 500, max: 3600, step: 10, desc: 'Enter nominal nameplate RPM for vector slip computation.' },
    accel: { code: 'C1-01', name: 'Acceleration Time 1', value: 10.0, unit: 's', min: 0.1, max: 60.0, step: 0.5, desc: 'Sets time to accelerate from standstill up to maximum output speed.' },
    decel: { code: 'C1-02', name: 'Deceleration Time 1', value: 10.0, unit: 's', min: 0.1, max: 60.0, step: 0.5, desc: 'Sets time to decelerate from maximum output speed down to standstill.' },
    minF: { code: 'd1-01', name: 'Freq Reference 1 (Min)', value: 5.0, unit: 'Hz', min: 0.0, max: 20.0, step: 0.5, desc: 'Minimum allowed target frequency reference for run protection.' },
    maxF: { code: 'd1-02', name: 'Freq Reference 2 (Max)', value: 50.0, unit: 'Hz', min: 30.0, max: 120.0, step: 1.0, desc: 'Maximum allowed target frequency reference for run protection.' }
  }
};

export default function VsdSimulator() {
  // Brand state
  const [selectedBrand, setSelectedBrand] = useState<VsdBrand>(VsdBrand.SIEMENS);
  const [activeTab, setActiveTab] = useState<ActiveVsdTab>('status');
  const [driveMode, setDriveMode] = useState<ModeType>('HAND'); // HAND = controlled by keypad, AUTO = controlled by IO terminals

  // Interactive Workbook Handbook State
  const [labProgress, setLabProgress] = useState<Record<string, boolean>>({
    lab1: false,
    lab2: false,
    lab3: false,
    lab4: false,
    lab5: false,
    lab6: false,
  });
  const [activeLabGuide, setActiveLabGuide] = useState<string>('lab1');

  // Digital state
  const [di1, setDi1] = useState(false); // Start (Terminal mode)
  const [di2, setDi2] = useState(false); // Reverse Direction
  const [di3, setDi3] = useState(false); // Jog speed
  const [di4, setDi4] = useState(false); // External fault trip

  // Analog state 
  const [ai1Val, setAi1Val] = useState<number>(5.0); // 0-10V frequency reference potentiometer (default 5V = 25Hz)
  const [ai2Val, setAi2Val] = useState<number>(2.0); // 0-10V torque limit / motor load (default 2V = 20% torque)

  // Drive Core status variables
  const [isPowered, setIsPowered] = useState<boolean>(true);
  const [driveTripped, setDriveTripped] = useState<boolean>(false);
  const [activeFaultCode, setActiveFaultCode] = useState<string | null>(null);
  const [activeFaultDesc, setActiveFaultDesc] = useState<string | null>(null);

  // Keypad controls state
  const [keypadRunActive, setKeypadRunActive] = useState<boolean>(false);
  const [keypadSetpointHz, setKeypadSetpointHz] = useState<number>(30.0); // Default setpoint for local keypad control
  const [bopDisplayMode, setBopDisplayMode] = useState<'freq' | 'speed' | 'current' | 'voltage' | 'power' | 'dcLink'>('freq');

  const handleFuncClick = () => {
    if (!isPowered) return;
    setBopDisplayMode(prev => {
      const order: ('freq' | 'speed' | 'current' | 'voltage' | 'power' | 'dcLink')[] = [
        'freq', 'speed', 'current', 'voltage', 'power', 'dcLink'
      ];
      const nextIdx = (order.indexOf(prev) + 1) % order.length;
      const nextMode = order[nextIdx];
      addVsdLog(`BOP LCD Display Source switched to ${nextMode.toUpperCase()}`, 'info');
      return nextMode;
    });
  };

  // Sim Physics Engine Values (Interpolated dynamically on clock tick)
  const [actualFreq, setActualFreq] = useState<number>(0.0);
  const [targetFreq, setTargetFreq] = useState<number>(0.0);
  const [rpm, setRpm] = useState<number>(0.0);
  const [motorCurrent, setMotorCurrent] = useState<number>(0.0);
  const [motorVoltage, setMotorVoltage] = useState<number>(0.0);
  const [dcLinkVolts, setDcLinkVolts] = useState<number>(565.0);
  const [motorPowerKw, setMotorPowerKw] = useState<number>(0.0);
  const [isAccelerating, setIsAccelerating] = useState<boolean>(false);
  const [isDecelerating, setIsDecelerating] = useState<boolean>(false);

  // Real-time micro-fluctuations (jitter) ticker
  const [jitterSeed, setJitterSeed] = useState<number>(0);
  const [paramSearch, setParamSearch] = useState<string>('');
  const [telemetryHistory, setTelemetryHistory] = useState<{ freq: number; current: number }[]>(() =>
    Array.from({ length: 50 }, () => ({ freq: 0, current: 0 }))
  );

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isPowered && !driveTripped) {
      timer = setInterval(() => {
        setJitterSeed(prev => (prev + 1) % 10000);
      }, 80); // Beautiful sub-second update speed matches physical instrumentation refresh patterns
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPowered, driveTripped]);

  useEffect(() => {
    setTelemetryHistory(prev => {
      const nextPoint = isPowered && !driveTripped
        ? { freq: displayFreq, current: displayCurrent }
        : { freq: 0, current: 0 };
      const nextList = [...prev, nextPoint];
      if (nextList.length > 50) {
        return nextList.slice(nextList.length - 50);
      }
      return nextList;
    });
  }, [jitterSeed, isPowered, driveTripped]);

  // Connection connection macro presets
  const [connectionMacro, setConnectionMacro] = useState<string>('Cn002'); // Connection Macro (default terminal control)

  // History logs
  const [vsdLogs, setVsdLogs] = useState<{ time: string; msg: string; type: 'info' | 'warn' | 'success' | 'err' }[]>([
    { time: '10:15:32', msg: 'System initializing. Mains supply 400VAC connected.', type: 'info' },
    { time: '10:15:33', msg: 'VSD control board booted. Auto calibration OK.', type: 'success' },
    { time: '10:15:34', msg: 'Default Connection Macro Cn002 applied: 2-Wire Remote Terminal Control.', type: 'info' }
  ]);

  // Master Brand parameters containing actual configurations
  const [allBrandParams, setAllBrandParams] = useState<Record<VsdBrand, BrandParams>>(initialAllBrandParams);

  // Active derived parameter values representing exact brand selection
  const activeParams = allBrandParams[selectedBrand];

  const ratingV = activeParams.voltage.value;
  const ratingA = activeParams.current.value;
  const ratingKw = activeParams.power.value;
  const accelTime = activeParams.accel.value;
  const decelTime = activeParams.decel.value;
  const minF = activeParams.minF.value;
  const maxF = activeParams.maxF.value;
  const ratedSpeedRpm = activeParams.speed.value;

  // Modbus network configurations (Dynamic & interactive)
  const [modbusProto, setModbusProto] = useState<'RTU' | 'TCP'>('RTU');
  const [modbusSlaveId, setModbusSlaveId] = useState<number>(1);
  const [modbusBaudRate, setModbusBaudRate] = useState<number>(9600);
  const [modbusParity, setModbusParity] = useState<'None' | 'Even' | 'Odd'>('None');
  const [modbusFormat, setModbusFormat] = useState<string>('8-N-1');
  const [modbusIpAddress, setModbusIpAddress] = useState<string>('192.168.1.102');
  const [modbusPort, setModbusPort] = useState<number>(502);
  const [isModbusConnected, setIsModbusConnected] = useState<boolean>(true);
  const [writeRegAddr, setWriteRegAddr] = useState<string>('');
  const [writeRegVal, setWriteRegVal] = useState<string>('');
  const [modbusHistory, setModbusHistory] = useState<{
    id: string;
    time: string;
    dir: 'rx' | 'tx';
    proto: string;
    bytes: string;
    desc: string;
  }[]>([
    { id: '1', time: '10:15:34', dir: 'tx', proto: 'Modbus RTU', bytes: '01 03 9C 40 00 02 C5 CE', desc: 'HMI polling registers 40100 (STW) & 40101 (Setpoint)' },
    { id: '2', time: '10:15:34', dir: 'rx', proto: 'Modbus RTU', bytes: '01 03 04 04 7E 00 00 2A 8D', desc: 'Drive reply: Control STW=047E (Stop), Setpoint=0.00 Hz' }
  ]);

  // Serial cyclical update simulators
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isModbusConnected && isPowered && !driveTripped) {
      interval = setInterval(() => {
        // Trigger generic cyclic reads packets for visual network feedback
        const now = new Date();
        const pad = (n: number) => n.toString().padStart(2, '0');
        const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        
        // Formulated based on brand
        let rxBytes = '';
        let txBytes = '';
        let descRx = '';
        let descTx = '';

        if (selectedBrand === VsdBrand.SIEMENS) {
          // Read 40110 & 40111
          const statusVal = actualFreq > 0.05 ? 0x0337 : 0x0237;
          const speedVal = Math.round((actualFreq / maxF) * 16384);
          const sHex = statusVal.toString(16).padStart(4, '0').toUpperCase().match(/.{1,2}/g)?.join(' ') || '00 00';
          const spHex = speedVal.toString(16).padStart(4, '0').toUpperCase().match(/.{1,2}/g)?.join(' ') || '00 00';

          rxBytes = `01 03 9C 4A 00 02 E4 0D`; 
          txBytes = `01 03 04 ${sHex} ${spHex}`;
          
          // CRC for Siemens cyclic
          const txArr = new Uint8Array([0x01, 0x03, 0x04, Math.floor(statusVal/256), statusVal%256, Math.floor(speedVal/256), speedVal%256]);
          const crc = calculateCRC16(txArr);
          const crcHex = crc.toString(16).padStart(4, '0').toUpperCase().match(/.{1,2}/g)?.reverse().join(' ') || '00 00';
          txBytes += ` ${crcHex}`;
          
          descRx = `Master polling ZSW (40110) & HIW (40111) monitoring values`;
          descTx = `V20 feedback: Status=${statusVal.toString(16).toUpperCase()}H, Output Freq=${actualFreq.toFixed(1)} Hz`;
        } else if (selectedBrand === VsdBrand.ABB) {
          // Read 40003 & 40004
          const statusVal = actualFreq > 0.05 ? 0x1137 : 0x1133;
          const speedVal = Math.round((actualFreq / maxF) * 20000);
          const sHex = statusVal.toString(16).padStart(4, '0').toUpperCase().match(/.{1,2}/g)?.join(' ') || '00 00';
          const spHex = speedVal.toString(16).padStart(4, '0').toUpperCase().match(/.{1,2}/g)?.join(' ') || '00 00';

          rxBytes = `01 03 9C 42 00 02 C5 CB`;
          txBytes = `01 03 04 ${sHex} ${spHex}`;

          const txArr = new Uint8Array([0x01, 0x03, 0x04, Math.floor(statusVal/256), statusVal%256, Math.floor(speedVal/256), speedVal%256]);
          const crc = calculateCRC16(txArr);
          const crcHex = crc.toString(16).padStart(4, '0').toUpperCase().match(/.{1,2}/g)?.reverse().join(' ') || '00 00';
          txBytes += ` ${crcHex}`;

          descRx = `Master reading ACS310 holding registers 40003 & 40004`;
          descTx = `ACS310 feedback: StatusWord=0x${statusVal.toString(16).toUpperCase()}, Speed feedback=${speedVal} counts`;
        } else {
          // Standard Modbus
          rxBytes = `01 03 00 01 00 02 95 CB`;
          txBytes = `01 03 04 00 01 0F A0 3B A2`;
          descRx = `Master querying device live output status registers`;
          descTx = `Drive reply: registers loaded successfully`;
        }

        if (modbusProto === 'TCP') {
          // Convert to Modbus TCP format (adds 6-byte MBAP Header, strips CRC)
          // MBAP Header: [Transaction ID Lsb/Msb] [Protocol ID 00 00] [Length 00 06] [Unit ID 01]
          rxBytes = `1A B2 00 00 00 06 01 ` + rxBytes.split(' ').slice(1, -2).join(' ');
          txBytes = `1A B2 00 00 00 07 01 ` + txBytes.split(' ').slice(1, -2).join(' ');
        }

        setModbusHistory(prev => [
          { id: Math.random().toString(), time: timeStr, dir: 'rx', proto: `Modbus ${modbusProto}`, bytes: rxBytes, desc: descRx },
          { id: Math.random().toString(), time: timeStr, dir: 'tx', proto: `Modbus ${modbusProto}`, bytes: txBytes, desc: descTx },
          ...prev.slice(0, 18)
        ]);
      }, 3500); // Cyclical poll trace speed
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isModbusConnected, isPowered, driveTripped, actualFreq, selectedBrand, modbusProto, maxF]);

  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  // Helper to add logs safely
  const addVsdLog = (msg: string, type: 'info' | 'warn' | 'success' | 'err' = 'info') => {
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    setVsdLogs(prev => [{ time: timeStr, msg, type }, ...prev.slice(0, 49)]);
  };

  // Reset drive fault
  const handleFaultReset = () => {
    if (di4) {
      addVsdLog('Cannot reset VSD. External Fault DI4 terminal is still active!', 'err');
      return;
    }
    setDriveTripped(false);
    setActiveFaultCode(null);
    setActiveFaultDesc(null);
    addVsdLog('Drive fault reset successful via keypad control. Initializing diagnostic checks.', 'success');
  };

  // Turn Power On/Off
  const handlePowerToggle = () => {
    if (isPowered) {
      setIsPowered(false);
      setActualFreq(0);
      setRpm(0);
      setMotorCurrent(0);
      setMotorVoltage(0);
      setDcLinkVolts(0);
      setMotorPowerKw(0);
      addVsdLog('Mains three-phase isolator opened. Drive control board powered OFF.', 'warn');
    } else {
      setIsPowered(true);
      setDcLinkVolts(565);
      addVsdLog('Mains breaker engaged. Drive pre-charge relay clicking. DC Bus charged to 565V.', 'success');
    }
  };

  // Force External fault trigger on DI4 toggle based on current macro label
  useEffect(() => {
    const labels = getDiLabels(selectedBrand, connectionMacro);
    const di4IsTrip = labels[3]?.func === 'PLC TRIP' || labels[3]?.func === 'PLC ESCAPE / TRIP INPUT' || labels[3]?.func === 'LI4 External Thermal Relay' || labels[3]?.func === 'Safe Torque Off Loop (STO)';
    
    if (di4 && di4IsTrip && isPowered && !driveTripped) {
      setDriveTripped(true);
      setActiveFaultCode('F0085');
      setActiveFaultDesc('External Fault input (DI4 terminal) open circuit or tripped.');
      setTargetFreq(0);
      addVsdLog('CRITICAL: External Trip received on Digital Input 4. Gates disabled instantly.', 'err');
    }
  }, [di4, isPowered, selectedBrand, connectionMacro, driveTripped]);

  // Adjust Target Frequency based on Active mode and Macros
  useEffect(() => {
    if (!isPowered || driveTripped) {
      setTargetFreq(0);
      return;
    }

    let target = 0;

    // HAND (Manual) control always comes from local Keypad Setpoint
    if (driveMode === 'HAND') {
      if (keypadRunActive) {
        target = keypadSetpointHz;
      } else {
        target = 0;
      }
    } else {
      // AUTO (Terminal Reference Control)
      if (selectedBrand === VsdBrand.SIEMENS) {
        if (connectionMacro === 'Cn003') {
          // Siemens Cn003: Fixed Speeds direct
          // DI1 = Run Enable, DI2 = Fixed speed 15Hz, DI3 = Fixed speed 30Hz, DI4 = Fixed speed 45Hz
          if (di1) {
            if (di4) target = 45.0;
            else if (di3) target = 30.0;
            else if (di2) target = 15.0;
            else target = 5.0; // Idle creep speed
          } else {
            target = 0;
          }
        } else {
          // Standard Siemens 2-wire / other
          if (di1) {
            if (di3) target = 5.0; // Jog speed
            else target = minF + (ai1Val / 10.0) * (maxF - minF);
          } else {
            target = 0;
          }
        }
      } else if (selectedBrand === VsdBrand.ABB) {
        if (connectionMacro === '3-Wire') {
          // DI1 = Start Pulse, DI2 = Stop Pulse
          if (di1 && !di2) {
            target = minF + (ai1Val / 10.0) * (maxF - minF);
          } else {
            target = 0;
          }
        } else {
          // ABB Standard 2-wire
          if (di1) {
            if (di3) target = 30.0; // Constant speed preset
            else target = minF + (ai1Val / 10.0) * (maxF - minF);
          } else {
            target = 0;
          }
        }
      } else if (selectedBrand === VsdBrand.DANFOSS) {
        // Danfoss remote wiring
        if (di1) {
          if (di3) target = 5.0; // Jog speed override
          else target = minF + (ai1Val / 10.0) * (maxF - minF);
        } else {
          target = 0;
        }
      } else if (selectedBrand === VsdBrand.SCHNEIDER) {
        // Schneider Altivar: DI1 = Run Fwd, DI2 = Run Rev
        if (di1 || di2) {
          if (di3) target = 12.0; // Jog active
          else target = minF + (ai1Val / 10.0) * (maxF - minF);
        } else {
          target = 0;
        }
      } else if (selectedBrand === VsdBrand.YASKAWA) {
        if (di1) {
          if (di3) target = 15.0; // Fixed speed step 1
          else target = minF + (ai1Val / 10.0) * (maxF - minF);
        } else {
          target = 0;
        }
      } else {
        if (di1) {
          target = minF + (ai1Val / 10.0) * (maxF - minF);
        } else {
          target = 0;
        }
      }
    }

    // Clamp speed limits
    target = Math.max(minF, Math.min(maxF, target));
    setTargetFreq(target);
  }, [driveMode, keypadRunActive, keypadSetpointHz, di1, di2, di3, di4, ai1Val, connectionMacro, selectedBrand, minF, maxF, isPowered, driveTripped]);

  // Real-time Physics Engine loop simulating VSD micro-seconds math
  useEffect(() => {
    const tick = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const progress = timestamp - lastTimeRef.current;
      lastTimeRef.current = timestamp;

      // Only perform integration if drive is powered up
      if (isPowered && !driveTripped) {
        setActualFreq(prev => {
          if (Math.abs(prev - targetFreq) < 0.05) {
            setIsAccelerating(false);
            setIsDecelerating(false);
            return targetFreq;
          }

          let rate = 0;
          if (targetFreq > prev) {
            // Accelerating
            setIsAccelerating(true);
            setIsDecelerating(false);
            rate = maxF / (accelTime * 1000); // Hz per millisecond
            const next = prev + rate * progress;
            return Math.min(targetFreq, next);
          } else {
            // Decelerating
            setIsAccelerating(false);
            setIsDecelerating(true);
            rate = maxF / (decelTime * 1000); // Hz per millisecond
            const next = prev - rate * progress;
            return Math.max(targetFreq, next);
          }
        });
      } else if (!isPowered) {
        setIsAccelerating(false);
        setIsDecelerating(false);
        setActualFreq(0);
      } else if (driveTripped) {
        // Fast dynamic fault deceleration (coasting to stop)
        setIsAccelerating(false);
        setIsDecelerating(true);
        setActualFreq(prev => {
          if (prev <= 0.1) return 0;
          return prev - (maxF / 1.5) * (progress / 1000); // Stop within 1.5s under fault coast
        });
      }

      animationRef.current = requestAnimationFrame(tick);
    };

    animationRef.current = requestAnimationFrame(tick);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPowered, driveTripped, targetFreq, accelTime, decelTime, maxF]);

  // Derive secondary electric/motor outputs based on Actual speed variables
  useEffect(() => {
    if (!isPowered) {
      setRpm(0);
      setMotorCurrent(0);
      setMotorVoltage(0);
      setDcLinkVolts(0);
      setMotorPowerKw(0);
      return;
    }

    if (actualFreq <= 0.05) {
      setRpm(0);
      setMotorCurrent(0.2); // Core self-ventilation magnetization current
      setMotorVoltage(0.5); // Stator low copper losses
      setDcLinkVolts(565.0); // Idle charging bus
      setMotorPowerKw(0.0);
      return;
    }

    // Dynamic calculations representing actual industrial standards
    const actualPercent = actualFreq / maxF;
    const directionSign = di2 ? -1 : 1;
    
    // Slips and poles calculations
    const physicalRpm = directionSign * Math.round(actualPercent * (ratedSpeedRpm - 45 * (ai2Val/10)));
    setRpm(physicalRpm);

    // Motor Stator Voltage using classic V/F constant Law (constant flux ratio)
    const baseVoltage = actualPercent * ratingV;
    const boostVolts = (1 - actualPercent) * 8.0; // Stator voltage boost at low frequency
    const voltageOutput = Math.min(ratingV, Math.round(baseVoltage + boostVolts));
    setMotorVoltage(voltageOutput);

    // Motor Draw Amps based on loading potentiometer (ai2Val) and momentum slip
    const baseCurrent = 0.3 * ratingA; // no load current
    const loadCurrentFactor = (ai2Val / 10) * 0.7 * ratingA;
    // Inertial acceleration compensation current spike representing real load inrush current
    const accelSurcharge = isAccelerating ? 0.35 * ratingA : 0.0;
    const currentOut = Number((baseCurrent + loadCurrentFactor + accelSurcharge).toFixed(2));
    setMotorCurrent(currentOut);

    // Power output kW (P = V * I * sqrt(3) * Cos-Fi)
    const powerFactor = 0.82;
    const activeKw = (voltageOutput * currentOut * 1.732 * powerFactor) / 1000;
    setMotorPowerKw(Number(Math.min(ratingKw * 1.5, activeKw).toFixed(2)));

    // DC Link voltage reacts actively to acceleration magnet surge & deceleration regenerative back-EMF!
    let dcVolts = 565.0; // standard 3-phase diode bridge rectifier DC line
    if (isAccelerating) {
      dcVolts -= 15.0 * (currentOut / ratingA); // voltage sag due to heavy inrush induction
    } else if (isDecelerating) {
      dcVolts += 35.0 * (actualFreq / maxF); // Back-EMF pumping back into DC bus capacitors
    }
    setDcLinkVolts(Math.round(dcVolts));

    // Dynamic Trip Alarms simulation (Overcurrent or Overvoltage safeguards)
    if (currentOut > ratingA * 1.4 && !driveTripped) {
      setDriveTripped(true);
      setActiveFaultCode('F0001');
      setActiveFaultDesc('Motor Overcurrent. Output exceeded drive phase limit rating.');
      addVsdLog('CRITICAL: Overcurrent limit tripped. Motor winding load exceeds maximum safe boundaries.', 'err');
    } else if (dcVolts > 615 && !driveTripped) {
      setDriveTripped(true);
      setActiveFaultCode('F0002');
      setActiveFaultDesc('DC Bus Overvoltage. Regenerative braking exceeded capacitor surge capacity.');
      addVsdLog('CRITICAL: DC Bus Overvoltage. Inertial load acting as generator during fast deceleration.', 'err');
    }

  }, [actualFreq, maxF, isPowered, di2, ai2Val, isAccelerating, isDecelerating, ratingV, ratingA, ratingKw, ratedSpeedRpm, driveTripped]);

  // Toggle buttons in macro selection
  const handleMacroSelect = (macroCode: string) => {
    setConnectionMacro(macroCode);
    if (macroCode === 'Cn001') {
      setDriveMode('HAND');
      addVsdLog('Macro Cn001 applied: Local Keypad speed governance and keypad Run/Stop control active.', 'info');
    } else if (macroCode === 'Cn002') {
      setDriveMode('AUTO');
      addVsdLog('Macro Cn002 applied: 2-Wire Remote Terminal Control. Digital input start, Analog AI1 references speed.', 'info');
    } else if (macroCode === 'Cn003') {
      setDriveMode('AUTO');
      addVsdLog('Macro Cn003 applied: Local Fixed Speeds. Terminal control overrides AI1 with preconfigured digital step references.', 'info');
    } else {
      setDriveMode('AUTO');
      addVsdLog(`Macro ${macroCode} initialized: Automated PLC digital network profiling activated.`, 'info');
    }
  };

  // Modify manual speed reference
  const adjustKeypadFreq = (amount: number) => {
    setKeypadSetpointHz(prev => {
      const next = Math.max(0, Math.min(maxF, Number((prev + amount).toFixed(1))));
      addVsdLog(`Keypad frequency setpoint regulated to ${next} Hz`, 'info');
      return next;
    });
  };

  // Interactive Lab Manual Progress Auto-Detector
  useEffect(() => {
    // Lab 1 check: HAND mode start & run above 35 Hz
    if (!labProgress.lab1) {
      if (
        isPowered &&
        !driveTripped &&
        driveMode === 'HAND' &&
        keypadRunActive &&
        actualFreq >= 35.0
      ) {
        setLabProgress(prev => ({ ...prev, lab1: true }));
        addVsdLog('🎉 INTERACTIVE BOOK: Lab 1 (HAND mode startup) successfully completed! Excellent operator speed control.', 'success');
      }
    }

    // Lab 2 check: AUTO mode start via Terminals (DI1 & AI1 >= 30Hz)
    if (!labProgress.lab2) {
      if (
        isPowered &&
        !driveTripped &&
        driveMode === 'AUTO' &&
        di1 &&
        actualFreq >= 30.0
      ) {
        setLabProgress(prev => ({ ...prev, lab2: true }));
        addVsdLog('🎉 INTERACTIVE BOOK: Lab 2 (AUTO mode remote wire command) successfully completed! Remote PLC terminals synchronized.', 'success');
      }
    }

    // Lab 3 check: Friction and Loading (Motor loading AI2 >= 6.0V while running)
    if (!labProgress.lab3) {
      if (
        isPowered &&
        actualFreq > 10.0 &&
        ai2Val >= 6.0
      ) {
        setLabProgress(prev => ({ ...prev, lab3: true }));
        addVsdLog('🎉 INTERACTIVE BOOK: Lab 3 (Shaft Torque Surcharge) successfully completed! You observed magnetic drag raise stator slot current.', 'success');
      }
    }

    // Lab 4 check: External Safety interlock trip (DI4 activation with motor running)
    if (!labProgress.lab4) {
      if (
        isPowered &&
        di4 &&
        driveTripped &&
        activeFaultCode === 'F0085'
      ) {
        setLabProgress(prev => ({ ...prev, lab4: true }));
        addVsdLog('🎉 INTERACTIVE BOOK: Lab 4 (External Safety Trip) successfully completed! Drive safely killed power to preserve bearings.', 'success');
      }
    }

    // Lab 5 check: Deceleration regenerative braking overvoltage trip (F0002)
    if (!labProgress.lab5) {
      if (
        isPowered &&
        driveTripped &&
        activeFaultCode === 'F0002'
      ) {
        setLabProgress(prev => ({ ...prev, lab5: true }));
        addVsdLog('🎉 INTERACTIVE BOOK: Lab 5 (Overvoltage Regeneration Trip) successfully completed! This demonstrates kinetic rotor back-feeding.', 'success');
      }
    }

    // Lab 6 check: Modbus holding register polled
    if (!labProgress.lab6) {
      if (modbusHistory.length >= 2) {
        setLabProgress(prev => ({ ...prev, lab6: true }));
        addVsdLog('🎉 INTERACTIVE BOOK: Lab 6 (RS485 Modbus RTU telemetry poll) successfully completed! Digital serial bus configured.', 'success');
      }
    }
  }, [
    isPowered,
    driveTripped,
    driveMode,
    keypadRunActive,
    actualFreq,
    di1,
    di4,
    ai2Val,
    activeFaultCode,
    modbusHistory,
    labProgress
  ]);

  const runAutopilotDemo = (labId: string) => {
    if (!isPowered) setIsPowered(true);
    setDriveTripped(false);
    setActiveFaultCode(null);
    setActiveFaultDesc(null);

    switch(labId) {
      case 'lab1':
        setDriveMode('HAND');
        setKeypadSetpointHz(45.0);
        setKeypadRunActive(true);
        addVsdLog('AUTOPILOT: Keypad local mode initialized, target dialed to 45.0 Hz, RUN engaged.', 'info');
        break;
      case 'lab2':
        setDriveMode('AUTO');
        setDi1(true);
        setAi1Val(7.5); // 7.5V = 37.5Hz
        addVsdLog('AUTOPILOT: Remote AUTO terminals connected, DI1 wire closed, AI1 frequency slide references dialed to 37.5 Hz.', 'info');
        break;
      case 'lab3':
        setDriveMode('HAND');
        setKeypadSetpointHz(30.0);
        setKeypadRunActive(true);
        setAi2Val(8.0); // Extreme motor drag torque load
        addVsdLog('AUTOPILOT: High stator mechanical loading applied under 30Hz keypad drive. Watch current elevate.', 'info');
        break;
      case 'lab4':
        // Run motor first, then trip
        setDriveMode('AUTO');
        setDi1(true);
        setAi1Val(8.0);
        setTimeout(() => {
          setDi4(true);
        }, 800);
        addVsdLog('AUTOPILOT: Injecting external critical safety breakdown via active DI4 interlock wire.', 'info');
        break;
      case 'lab5':
        // Decel Overvoltage trip: set decel parameter to 0.5s, run high, then stop
        setDriveMode('HAND');
        setKeypadSetpointHz(50.0);
        setKeypadRunActive(true);
        setAllBrandParams(prev => {
          const updated = { ...prev };
          if (updated[selectedBrand]) {
            updated[selectedBrand] = {
              ...updated[selectedBrand],
              decel: { ...updated[selectedBrand].decel, value: 0.5 }
            };
          }
          return updated;
        });
        setTimeout(() => {
          setKeypadRunActive(false); // Stop, which triggers extremely rapid decel and trips DC overvoltage (F0002)
        }, 1200);
        addVsdLog('AUTOPILOT: Safety parameter decel time set to 0.5s. Running to limit and initiating emergency brake.', 'info');
        break;
      case 'lab6':
        // Perform a Modbus query
        setModbusHistory(prev => [
          { time: new Date().toLocaleTimeString(), type: 'read', addr: 'r0024 (Holding 40024)', status: 'Success', val: '50.00 Hz' },
          { time: new Date().toLocaleTimeString(), type: 'read', addr: 'r0027 (Holding 40027)', status: 'Success', val: '22.0 A' },
          ...prev
        ]);
        addVsdLog('AUTOPILOT: RS485 Modbus registers queried. Local modbus controller frame completed.', 'info');
        break;
    }
  };

  // Switch Brand Theme Configurations
  const getBrandDetails = (brand: VsdBrand) => {
    switch (brand) {
      case VsdBrand.SIEMENS:
        return {
          name: 'Siemens SINAMICS V20',
          desc: '11kW 3AC 400V Industrial Duty',
          logoColor: 'text-[#00BFA5]',
          primaryBg: 'bg-[#1e2530]',
          bezelBg: 'border-2 border-slate-700 bg-gradient-to-b from-[#1C2330] to-[#0D121A]',
          displayBg: 'bg-[#4c6328]',
          textColor: 'text-[#ccff66]',
          badgeBg: 'bg-[#00BFA5]/10 text-[#00BFA5] border-[#00BFA5]/20',
          accentBorder: 'border-[#00BFA5]',
          glowEffect: 'shadow-[0_0_15px_rgba(0,191,165,0.2)]'
        };
      case VsdBrand.ABB:
        return {
          name: 'ABB ACS310 Drive',
          desc: 'Low-Voltage General Purpose Machinery',
          logoColor: 'text-[#0052CC]',
          primaryBg: 'bg-[#10141e]',
          bezelBg: 'border-2 border-slate-800 bg-[#121824]',
          displayBg: 'bg-[#1b2330]',
          textColor: 'text-[#5cd6ff]',
          badgeBg: 'bg-[#0052CC]/10 text-[#0052CC] border-[#0052CC]/20',
          accentBorder: 'border-[#0052CC]',
          glowEffect: 'shadow-[0_0_15px_rgba(0,82,204,0.2)]'
        };
      case VsdBrand.DANFOSS:
        return {
          name: 'Danfoss VLT FC302',
          desc: 'High-Performance Dual-Process Controller',
          logoColor: 'text-[#D50000]',
          primaryBg: 'bg-[#212121]',
          bezelBg: 'border-2 border-zinc-700 bg-[#1e1e1e]',
          displayBg: 'bg-[#031526]',
          textColor: 'text-[#8cd2ff]',
          badgeBg: 'bg-[#D50000]/10 text-[#D50000] border-[#D50000]/20',
          accentBorder: 'border-[#D50000]',
          glowEffect: 'shadow-[0_0_15px_rgba(213,0,0,0.2)]'
        };
      case VsdBrand.SCHNEIDER:
        return {
          name: 'Schneider Altivar ATV630',
          desc: 'Process Focused Ethernet-Embedded Drive',
          logoColor: 'text-[#00E676]',
          primaryBg: 'bg-[#2b302c]',
          bezelBg: 'border-2 border-zinc-800 bg-[#1c221d]',
          displayBg: 'bg-[#042823]',
          textColor: 'text-[#00ffcc]',
          badgeBg: 'bg-[#00E676]/10 text-[#00E676] border-[#00E676]/20',
          accentBorder: 'border-[#00E676]',
          glowEffect: 'shadow-[0_0_15px_rgba(0,230,118,0.25)]'
        };
      case VsdBrand.YASKAWA:
        return {
          name: 'Yaskawa GA800 Matrix',
          desc: 'High-Efficiency Multi-Motor Torque Master',
          logoColor: 'text-[#0091EA]',
          primaryBg: 'bg-[#1a202c]',
          bezelBg: 'border-2 border-indigo-900 bg-[#1b2130]',
          displayBg: 'bg-[#0a101d]',
          textColor: 'text-[#20c0ff]',
          badgeBg: 'bg-[#0091EA]/10 text-[#0091EA] border-[#0091EA]/20',
          accentBorder: 'border-[#0091EA]',
          glowEffect: 'shadow-[0_0_15px_rgba(0,145,234,0.25)]'
        };
    }
  };

  const bConf = getBrandDetails(selectedBrand);

  // Real-time micro-fluctuations (jitter) derived values to prevent value "stuck" feel
  const hasMotion = isPowered && !driveTripped && actualFreq > 0.05;

  const freqNoise = hasMotion 
    ? (Math.sin(jitterSeed * 0.35) * 0.02 + Math.cos(jitterSeed * 0.85) * 0.01) 
    : 0;
  const displayFreq = Math.max(0, Math.min(maxF, actualFreq + freqNoise));

  const currentNoise = hasMotion 
    ? (Math.sin(jitterSeed * 0.5) * 0.03 + Math.cos(jitterSeed * 1.1) * 0.015) 
    : 0;
  const displayCurrent = actualFreq > 0.05 
    ? Math.max(0.1, motorCurrent + currentNoise) 
    : (isPowered && !driveTripped ? 0.2 + (Math.sin(jitterSeed * 0.2) * 0.01) : 0);

  const voltageNoise = hasMotion 
    ? Math.round(Math.sin(jitterSeed * 0.45) * 1.2 + Math.cos(jitterSeed * 0.95) * 0.4) 
    : 0;
  const displayVoltage = actualFreq > 0.05 
    ? Math.max(1, Math.min(ratingV, motorVoltage + voltageNoise)) 
    : (isPowered && !driveTripped ? 1 : 0);

  const dcLinkNoise = hasMotion 
    ? Math.round(Math.sin(jitterSeed * 0.25) * 1.8 + Math.cos(jitterSeed * 0.6) * 0.8) 
    : (isPowered && !driveTripped ? Math.round(Math.sin(jitterSeed * 0.1) * 0.5) : 0);
  const displayDcLink = isPowered 
    ? Math.max(0, dcLinkVolts + dcLinkNoise) 
    : 0;

  const rpmNoise = hasMotion 
    ? Math.round(Math.sin(jitterSeed * 0.4) * 1.5 + Math.cos(jitterSeed * 0.9) * 0.5) 
    : 0;
  const displayRpm = actualFreq > 0.05 
    ? rpm + (rpm < 0 ? -rpmNoise : rpmNoise) 
    : 0;

  const powerNoise = hasMotion 
    ? (Math.sin(jitterSeed * 0.4) * 0.01 + Math.cos(jitterSeed * 1.0) * 0.005) 
    : 0;
  const displayPowerKw = actualFreq > 0.05 
    ? Math.max(0, Number((motorPowerKw + powerNoise).toFixed(2))) 
    : 0;

  return (
    <div className="space-y-8 select-none">
      
      {/* BRAND SELECTOR HEADER BAR */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 text-white rounded-[2rem] p-6 border-2 border-slate-800 shadow-lg">
        <div className="space-y-1">
          <div className="flex items-center space-x-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-300">Brand Multi-Profile Switcher</h3>
          </div>
          <h4 className="text-xl font-bold font-mono tracking-tight text-white">Select VSD Hardware Matrix</h4>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {Object.values(VsdBrand).map(brand => {
            const active = selectedBrand === brand;
            let themeBtn = '';
            let dotC = '';
            if (active) {
              if (brand === 'siemens') {
                themeBtn = 'border-emerald-500 bg-white text-emerald-800 shadow-md font-extrabold scale-102';
                dotC = 'bg-emerald-500';
              } else if (brand === 'abb') {
                themeBtn = 'border-blue-600 bg-white text-blue-800 shadow-md font-extrabold scale-102';
                dotC = 'bg-blue-600';
              } else if (brand === 'danfoss') {
                themeBtn = 'border-rose-600 bg-white text-rose-800 shadow-md font-extrabold scale-102';
                dotC = 'bg-rose-600';
              } else if (brand === 'schneider') {
                themeBtn = 'border-green-500 bg-white text-green-800 shadow-md font-extrabold scale-102';
                dotC = 'bg-green-500';
              } else {
                themeBtn = 'border-indigo-500 bg-white text-indigo-800 shadow-md font-extrabold scale-102';
                dotC = 'bg-indigo-500';
              }
            } else {
              themeBtn = 'border-slate-850 bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-750';
              dotC = 'bg-slate-600';
            }

            return (
              <button
                key={brand}
                onClick={() => {
                  setSelectedBrand(brand);
                  const defaultMacro = BRAND_MACROS[brand]?.[0]?.code || 'Cn001';
                  handleMacroSelect(defaultMacro);
                  addVsdLog(`Hardware profile swapped to ${brand.toUpperCase()}. Real-time registers, parameter limits, and display fonts remeasured.`, 'info');
                }}
                className={`px-4 py-2 text-xs rounded-2xl border font-bold transition-all uppercase tracking-wide cursor-pointer flex items-center space-x-2 ${themeBtn}`}
              >
                <span className={`w-2 h-2 rounded-full ${dotC}`} />
                <span>{brand} Profile</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* DUAL COLUMN ACTION ZONE: KEYPAD vs DIRECT IO SIMULATOR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN (COL SPAN 5): PHYSICAL BOP CONTROL FLANGE */}
        <div className="lg:col-span-5 bg-slate-950 rounded-[2.5rem] p-7 border-2 border-slate-900 text-white relative shadow-2xl flex flex-col justify-between self-stretch">
          <div className="absolute top-0 left-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-[80px] pointer-events-none" />
          <div className="space-y-6 w-full">
            
            {/* BRAND LOGO PRINTED EMBOSS */}
            <div className="flex justify-between items-center border-b border-white/5 pb-3">
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400 flex items-center space-x-1">
                <span>⚡</span>
                <span className="font-black">PHYSICAL BOP KEYPAD</span>
              </div>
              <span className={`text-[10px] font-black uppercase tracking-widest ${bConf.logoColor} font-mono animate-pulse`}>
                {selectedBrand.toUpperCase()} SYSTEM
              </span>
            </div>

            {/* PWR BUTTON HEADER COMPARTMENT */}
            <div className="flex items-center justify-between bg-slate-900/50 p-3 rounded-2xl border border-slate-900/80">
              <div className="flex items-center space-x-2">
                <span className={`w-2.5 h-2.5 rounded-full ${isPowered ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)] animate-pulse' : 'bg-slate-700'}`} />
                <span className="text-[10px] uppercase text-slate-350 font-black font-mono">
                  {isPowered ? 'STATUS: ACTIVE' : 'STATUS: OFF'}
                </span>
              </div>
              
              <button 
                onClick={handlePowerToggle}
                className={`text-[9px] font-black px-3 py-1 rounded-xl border uppercase select-none cursor-pointer transition-all ${
                  isPowered 
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-600 hover:text-white' 
                    : 'bg-emerald-500 text-black border-transparent font-black hover:scale-103'
                }`}
              >
                {isPowered ? 'CUT POWER' : 'ENGAGE PWR'}
              </button>
            </div>

            {/* HIGH-CONTRAST DIGITAL LCD SCREEN DISPLAY */}
            <div className={`p-4 rounded-xl ${bConf.displayBg} border-2 border-slate-900 shadow-inner flex flex-col justify-between min-h-[170px] font-mono relative overflow-hidden transition-all duration-350`}>
              <div className="absolute inset-0 bg-transparent opacity-5 backdrop-contrast-125 pointer-events-none" style={{ backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.05), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.05))', backgroundSize: '100% 4px, 6px 100%' }} />
              
              {!isPowered ? (
                <div className="flex-1 flex items-center justify-center text-black/20 font-black">
                  [ SCREEN DEAD ]
                </div>
              ) : driveTripped ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-2 bg-rose-950/60 rounded">
                  <div className="font-mono font-black text-rose-500 text-xs tracking-wider animate-pulse flex items-center justify-center gap-1">
                    ⚠️ DRIVE TRIPPED
                  </div>
                  <p className="text-xl md:text-2xl font-black text-rose-500 mt-1 font-mono tracking-widest">{activeFaultCode}</p>
                  <p className="text-[9px] text-rose-300 font-sans mt-1 leading-snug line-clamp-2">{activeFaultDesc}</p>
                </div>
              ) : (() => {
                let mainValStr = '';
                let mainUnit = '';
                let mainLabel = '';

                switch (bopDisplayMode) {
                  case 'freq':
                    mainValStr = displayFreq.toFixed(2);
                    mainUnit = 'Hz';
                    mainLabel = 'Output frequency';
                    break;
                  case 'speed':
                    mainValStr = Math.round(displayRpm).toString();
                    mainUnit = 'rpm';
                    mainLabel = 'Motor Speed';
                    break;
                  case 'current':
                    mainValStr = displayCurrent.toFixed(1);
                    mainUnit = 'A';
                    mainLabel = 'Output Current';
                    break;
                  case 'voltage':
                    mainValStr = Math.round(displayVoltage).toString();
                    mainUnit = 'V';
                    mainLabel = 'Output Voltage';
                    break;
                  case 'power':
                    mainValStr = displayPowerKw.toFixed(2);
                    mainUnit = 'kW';
                    mainLabel = 'Shaft Power';
                    break;
                  case 'dcLink':
                    mainValStr = Math.round(displayDcLink).toString();
                    mainUnit = 'V DC';
                    mainLabel = 'DC Link Bus';
                    break;
                }

                return (
                  <>
                    {/* Top Line status markers */}
                    <div className={`flex justify-between items-center text-[9px] uppercase font-bold tracking-wider ${bConf.textColor} opacity-90 border-b border-white/15 pb-1.5`}>
                      <div className="flex items-center space-x-1">
                        <span className={driveMode === 'HAND' ? 'underline font-black text-white px-1 rounded bg-white/15' : 'opacity-65'}>HAND</span>
                        <span className="opacity-40">/</span>
                        <span className={driveMode === 'AUTO' ? 'underline font-black text-white px-1 rounded bg-white/15' : 'opacity-65'}>AUTO</span>
                      </div>
                      <div className="text-center font-black animate-pulse flex items-center gap-1">
                        {actualFreq > 0.1 && !driveTripped ? (
                          <>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-450 inline-block" />
                            <span>RUNNING</span>
                          </>
                        ) : (
                          <>
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400 inline-block" />
                            <span>READY</span>
                          </>
                        )}
                      </div>
                      <div className="font-mono text-[8.5px] opacity-70">
                        {connectionMacro}
                      </div>
                    </div>

                    {/* Gigantic Main Numerical Display */}
                    <div className="py-2.5 flex flex-col items-center justify-center flex-1">
                      <div className="flex items-baseline justify-center">
                        <p className={`text-4xl md:text-5xl font-black font-mono tracking-widest ${bConf.textColor} block leading-none`}>
                          {mainValStr}
                        </p>
                        <span className={`text-xs font-black font-mono ml-1.5 ${bConf.textColor} opacity-80`}>
                          {mainUnit}
                        </span>
                      </div>
                      <p className={`text-[9.5px] font-semibold tracking-wider font-mono uppercase mt-1.5 text-white/70 bg-black/30 px-2.5 py-0.5 rounded`}>
                        {mainLabel}
                      </p>
                    </div>

                    {/* Parameter bottom ribbon */}
                    <div className={`grid grid-cols-4 gap-1 text-center text-[8.5px] font-mono font-bold tracking-tighter ${bConf.textColor} border-t border-white/15 pt-1.5 opacity-95`}>
                      <div className="border-r border-white/5 pr-0.5 whitespace-nowrap">{ratingV}V</div>
                      <div className="border-r border-white/5 pr-0.5 whitespace-nowrap">{displayCurrent.toFixed(1)}A</div>
                      <div className="border-r border-white/5 pr-0.5 whitespace-nowrap">{displayPowerKw.toFixed(2)}kW</div>
                      <div className="whitespace-nowrap">{displayDcLink}V DC</div>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* PHYSICAL CLICKABLE RUBBER BUTTONS CONTAINER */}
            <div className="space-y-4 pt-4 border-t border-slate-900 w-full">
              
              {/* Membrane Buttons row 1 */}
              <div className="grid grid-cols-4 gap-2.5">
                {/* 1. STOP BUTTON (Red O) */}
                <button 
                  onClick={() => {
                    if (!isPowered) return;
                    if (driveTripped) {
                      handleFaultReset();
                    } else if (driveMode === 'HAND') {
                      setKeypadRunActive(false);
                      addVsdLog('Keypad Stop [O] button pressed. Initiating controlled deceleration ramp down.', 'warn');
                    }
                  }}
                  disabled={!isPowered}
                  className="bg-rose-950 border-2 border-rose-600 font-extrabold hover:bg-rose-900 text-white py-3.5 px-1 rounded-2xl shadow-lg flex flex-col justify-center items-center active:scale-95 transition-all text-center select-none cursor-pointer disabled:opacity-40"
                >
                  <span className="text-sm font-black tracking-tighter">STOP</span>
                </button>

                {/* 2. RUN BUTTON (Green I) */}
                <button 
                  onClick={() => {
                    if (!isPowered || driveTripped) return;
                    if (driveMode === 'HAND') {
                      setKeypadRunActive(true);
                      addVsdLog(`Keypad Run [I] button pressed. Initiating ramping up toward custom setpoint ${keypadSetpointHz} Hz.`, 'success');
                    } else {
                      addVsdLog('Local [I] Run ignored. Drive set to AUTO (Terminal control mode) via macros.', 'warn');
                    }
                  }}
                  disabled={!isPowered || driveTripped || driveMode !== 'HAND'}
                  className={`py-3.5 px-3 rounded-2xl border-2 shadow-lg flex flex-col justify-center items-center active:scale-95 transition-all text-center select-none cursor-pointer font-black ${
                    keypadRunActive 
                      ? 'bg-emerald-500 border-white text-black animate-pulse' 
                      : 'bg-emerald-950 border-emerald-600 text-emerald-450 hover:bg-emerald-900 disabled:opacity-30'
                  }`}
                >
                  <span className="text-sm font-black tracking-tighter">RUN</span>
                </button>

                {/* 3. FUNC BUTTON (CyclDisplay) */}
                <button 
                  onClick={handleFuncClick}
                  disabled={!isPowered}
                  className="bg-slate-800 font-black border-2 border-slate-700 hover:bg-slate-700 text-white py-3.5 px-3 rounded-2xl shadow-lg flex flex-col justify-center items-center active:scale-95 transition-all text-center select-none cursor-pointer disabled:opacity-40"
                >
                  <span className="text-xs font-black tracking-tighter">FUNC</span>
                </button>

                {/* 4. OK COMMAND CONFIRMATION */}
                <button 
                  onClick={() => {
                    if (!isPowered) return;
                    addVsdLog('Keypad parameter selection confirmation [OK] processed.', 'info');
                  }}
                  disabled={!isPowered}
                  className="bg-slate-850 font-bold border-2 border-slate-700 hover:bg-slate-700 text-white py-3.5 px-3 rounded-2xl shadow-lg flex flex-col justify-center items-center active:scale-95 transition-all text-center select-none cursor-pointer disabled:opacity-40"
                >
                  <span className="text-xs font-black tracking-tighter">OK</span>
                </button>
              </div>

              {/* Arrow Keys block & Mode switch (M) */}
              <div className="flex justify-between items-center bg-black/40 p-2.5 rounded-2xl gap-3">
                
                {/* Mode Button */}
                <button 
                  onClick={() => {
                    if (!isPowered) return;
                    setDriveMode(prev => {
                      const next = prev === 'HAND' ? 'AUTO' : 'HAND';
                      addVsdLog(`Control source toggle: Drive source mode changed now to [${next} Mode].`, 'info');
                      return next;
                    });
                  }}
                  disabled={!isPowered}
                  className="px-4 py-2.5 bg-slate-850 hover:bg-slate-750 text-slate-200 rounded-xl border border-slate-700 font-extrabold text-[11px] active:scale-95 flex items-center justify-center transition-all cursor-pointer"
                >
                  <span>M / Mode</span>
                </button>

                {/* Arrow sets */}
                <div className="flex items-center gap-1 font-mono text-[9px] text-slate-500 font-bold">
                  <span>U/D</span>
                  <div className="flex gap-1.5">
                    <button 
                      onClick={() => isPowered && !driveTripped && driveMode === 'HAND' && adjustKeypadFreq(1.0)}
                      disabled={!isPowered || driveTripped || driveMode !== 'HAND'}
                      className="w-10 h-10 bg-slate-800 hover:bg-slate-700 text-white rounded-xl active:scale-90 border-t border-slate-600 shadow flex items-center justify-center transition-all cursor-pointer disabled:opacity-30"
                    >
                      <span className="text-base font-black">▲</span>
                    </button>
                    <button 
                      onClick={() => isPowered && !driveTripped && driveMode === 'HAND' && adjustKeypadFreq(-1.0)}
                      disabled={!isPowered || driveTripped || driveMode !== 'HAND'}
                      className="w-10 h-10 bg-slate-800 hover:bg-slate-700 text-white rounded-xl active:scale-90 border-b border-slate-900 shadow flex items-center justify-center transition-all cursor-pointer disabled:opacity-30"
                    >
                      <span className="text-base font-black">▼</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Secondary text shortcuts on physical casing */}
              <div className="grid grid-cols-3 gap-1 pt-1.5 text-center text-[8.5px] font-mono text-slate-500 leading-tight">
                <div className="border-r border-slate-900 font-medium">
                  <p className="font-extrabold text-slate-400">M + OK</p>
                  <p>Mode sw.</p>
                </div>
                <div className="border-r border-slate-900 font-medium">
                  <p className="font-extrabold text-slate-400">M 2s</p>
                  <p>Disp-Setup</p>
                </div>
                <div className="font-medium">
                  <p className="font-extrabold text-[#00FF88]/70">OK 2s</p>
                  <p>Fault log</p>
                </div>
              </div>

              {/* Casing Bottom Status Segment bar */}
              <div className="bg-black/80 rounded-xl p-2.5 border border-slate-900 text-center text-[10px] font-mono tracking-wide text-[#00FF88] flex justify-between px-3">
                <span className="opacity-60">{selectedBrand.toUpperCase()}</span>
                <span>{driveMode} CONTROL REF</span>
                <span className="font-black text-[10.5px]">SP: {driveMode === 'HAND' ? `${keypadSetpointHz.toFixed(1)}Hz` : `${actualFreq.toFixed(1)}Hz`}</span>
              </div>
            </div>

          </div>
        </div>

        {/* RIGHT COLUMN (COL SPAN 7): TERMINAL I/O BOARD AND PHYSICAL SLIDERS */}
        <div className="lg:col-span-7 bg-[#0b0f1a] rounded-[2.5rem] p-6 border-2 border-slate-800 text-white relative shadow-xl overflow-hidden self-stretch flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/5 rounded-full blur-[80px] pointer-events-none" />
          
          <div className="space-y-6 flex-1">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div className="space-y-0.5">
                <span className="inline-flex items-center px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[9px] font-black uppercase tracking-widest rounded border border-blue-500/20">
                  <Sliders className="w-3 h-3 mr-1" /> Control IO Block
                </span>
                <h4 className="text-sm font-bold uppercase tracking-tight text-white">Direct Terminal Wiring Interface</h4>
              </div>
              <span className="text-[9px] font-mono text-slate-400">STATUS: AUTO {driveMode === 'AUTO' ? 'ACTIVE' : 'STANDBY'}</span>
            </div>

            {/* DIGITAL INPUT TERMINALS */}
            <div className="space-y-3">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Digital Inputs (Click LED to Toggle)
              </h5>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {/* DI1 Start */}
                <div className={`p-3 rounded-2xl border transition-all ${di1 ? 'bg-emerald-500/5 border-emerald-500/30' : 'bg-slate-900/40 border-slate-800'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-black font-mono text-slate-400">DI1 (T5)</span>
                    <button 
                      onClick={() => {
                        setDi1(!di1);
                        addVsdLog(`Digital Input 1 (DI1) toggled ${!di1 ? 'HIGH' : 'LOW'} - [RUN Command]`, 'info');
                      }}
                      className={`w-3.5 h-3.5 rounded-full border cursor-pointer ${di1 ? 'bg-emerald-400 border-emerald-300 animate-pulse' : 'bg-slate-800 border-slate-700'}`} 
                    />
                  </div>
                  <p className="text-xs font-bold leading-none uppercase text-white">ON/OFF1</p>
                  <p className="text-[8px] text-slate-500 leading-tight mt-1">Start Drive in Auto</p>
                  <button 
                    onClick={() => setDi1(!di1)}
                    className={`mt-2.5 w-full text-center py-1 text-[9px] font-black rounded-lg cursor-pointer ${di1 ? 'bg-emerald-500 text-black' : 'bg-slate-800 text-slate-305'}`}
                  >
                    {di1 ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* DI2 Direction Reversal */}
                <div className={`p-3 rounded-2xl border transition-all ${di2 ? 'bg-amber-500/5 border-amber-500/30' : 'bg-slate-900/40 border-slate-800'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-black font-mono text-slate-400">DI2 (T6)</span>
                    <button 
                      onClick={() => {
                        setDi2(!di2);
                        addVsdLog(`Digital Input 2 (DI2) toggled ${!di2 ? 'HIGH' : 'LOW'} - [Direction Reversal]`, 'info');
                      }}
                      className={`w-3.5 h-3.5 rounded-full border cursor-pointer ${di2 ? 'bg-amber-400 border-amber-300' : 'bg-slate-800 border-slate-700'}`} 
                    />
                  </div>
                  <p className="text-xs font-bold leading-none uppercase text-white">REVERSAL</p>
                  <p className="text-[8px] text-slate-500 leading-tight mt-1">Flip Motor Pole Rotation</p>
                  <button 
                    onClick={() => setDi2(!di2)}
                    className={`mt-2.5 w-full text-center py-1 text-[9px] font-black rounded-lg cursor-pointer ${di2 ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-305'}`}
                  >
                    {di2 ? 'REV' : 'FWD'}
                  </button>
                </div>

                {/* DI3 Jog command */}
                <div className={`p-3 rounded-2xl border transition-all ${di3 ? 'bg-blue-500/5 border-blue-500/30' : 'bg-slate-900/40 border-slate-800'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-black font-mono text-slate-400">DI3 (T7)</span>
                    <button 
                      onClick={() => {
                        setDi3(!di3);
                        addVsdLog(`Digital Input 3 (DI3) toggled ${!di3 ? 'HIGH' : 'LOW'} - [Jog Frequency Command]`, 'info');
                      }}
                      className={`w-3.5 h-3.5 rounded-full border cursor-pointer ${di3 ? 'bg-blue-400 border-blue-300' : 'bg-slate-800 border-slate-700'}`} 
                    />
                  </div>
                  <p className="text-xs font-bold leading-none uppercase text-white">JOG SPD</p>
                  <p className="text-[8px] text-slate-500 leading-tight mt-1">Force 5 Hz Maintenance</p>
                  <button 
                    onClick={() => setDi3(!di3)}
                    className={`mt-2.5 w-full text-center py-1 text-[9px] font-black rounded-lg cursor-pointer ${di3 ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-305'}`}
                  >
                    {di3 ? 'ACTIVE' : 'INACTIVE'}
                  </button>
                </div>

                {/* DI4 Trip Link */}
                <div className={`p-3 rounded-2xl border transition-all ${di4 ? 'bg-red-500/10 border-red-500/30' : 'bg-slate-900/40 border-slate-800'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-black font-mono text-slate-400">DI4 (T8)</span>
                    <button 
                      onClick={() => {
                        setDi4(!di4);
                        addVsdLog(`Digital Input 4 (DI4) toggled ${!di4 ? 'HIGH (TRIP)' : 'LOW (NORMAL)'} - [Safety Interlock]`, 'info');
                      }}
                      className={`w-3.5 h-3.5 rounded-full border rect cursor-pointer ${di4 ? 'bg-red-500 border-red-300 animate-bounce' : 'bg-slate-850 border-slate-700'}`} 
                    />
                  </div>
                  <p className="text-xs font-bold leading-none uppercase text-red-400">PLC TRIP</p>
                  <p className="text-[8px] text-slate-500 leading-tight mt-1">External Loop Safety Fault</p>
                  <button 
                    onClick={() => setDi4(!di4)}
                    className={`mt-2.5 w-full text-center py-1 text-[9px] font-black rounded-lg cursor-pointer ${di4 ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-800 text-slate-305'}`}
                  >
                    {di4 ? 'TRIPPED' : 'NORMAL'}
                  </button>
                </div>
              </div>
            </div>

            {/* ANALOG INPUT POTENTIOMETERS */}
            <div className="space-y-4 pt-2">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Analog Inputs (Drag slider to modulate)
              </h5>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-900/60 p-5 rounded-2xl border border-slate-800">
                {/* AI1 Frequency demand */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-300">AI1 Potentiometer (T3/T4)</span>
                    <span className="font-mono text-blue-400 font-bold">{ai1Val.toFixed(1)} V</span>
                  </div>
                  <p className="text-[9px] text-slate-500">Represents physical speed controller dial (0V = {minF}Hz, 10V = {maxF}Hz)</p>
                  <input 
                    type="range"
                    min="0"
                    max="10"
                    step="0.1"
                    value={ai1Val}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setAi1Val(val);
                      if (driveMode === 'AUTO') {
                        addVsdLog(`AI1 Analog setpoint regulated to ${val} V. Setting target frequency output proportionally.`, 'info');
                      }
                    }}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-slate-500">
                    <span>0 V (Min)</span>
                    <span>5 V</span>
                    <span>10 V (Max)</span>
                  </div>
                </div>

                {/* AI2 Torque Load demand */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-300">AI2 Shaft Friction (Motor Load)</span>
                    <span className="font-mono text-amber-400 font-bold">{ai2Val.toFixed(1)} V</span>
                  </div>
                  <p className="text-[9px] text-slate-500">Applies dynamic friction on rotor (increases shaft Amps & DC voltage ripple)</p>
                  <input 
                    type="range"
                    min="0"
                    max="10"
                    step="0.1"
                    value={ai2Val}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setAi2Val(val);
                      addVsdLog(`AI2 Load torque dialed to ${(val * 10).toFixed(0)}% rated shaft friction. Watch current draw.`, 'info');
                    }}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-slate-500">
                    <span>0 V (No Load)</span>
                    <span>5 V (Half-Load)</span>
                    <span>10 V (Overload Limit)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* CONTROL LED OUTPUTS FROM VSD CHIP */}
            <div className="pt-2">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">
                Digital & Analog Outputs (Drive Controlled)
              </h5>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
                {/* DO1 ready */}
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800/80 flex items-center space-x-3">
                  <span className={`w-3 h-3 rounded-full flex-shrink-0 ${isPowered && !driveTripped ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]' : 'bg-slate-800'}`} />
                  <div>
                    <h6 className="font-black text-slate-200">DO1 (T18/20)</h6>
                    <p className="text-[9px] text-slate-550 lowercase">active = ready</p>
                  </div>
                </div>

                {/* DO2 Running */}
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800/80 flex items-center space-x-3">
                  <span className={`w-3 h-3 rounded-full flex-shrink-0 ${actualFreq > 0.1 && !driveTripped ? 'bg-[#00FF66] shadow-[0_0_8px_rgba(0,255,102,0.5)] animate-pulse' : 'bg-slate-800'}`} />
                  <div>
                    <h6 className="font-black text-slate-200">DO2 (T18/21)</h6>
                    <p className="text-[9px] text-slate-550 lowercase">active = running</p>
                  </div>
                </div>

                {/* AO1 Analog Output */}
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800/80">
                  <div className="flex justify-between mb-1">
                    <span className="font-black text-slate-200">AO1 mA (T12)</span>
                    <span className="text-blue-400 font-bold">
                      {isPowered ? (4 + (displayFreq/maxF) * 16).toFixed(2) : '0.00'} mA
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded overflow-hidden">
                    <div 
                      className="bg-blue-400 h-full transition-all duration-300"
                      style={{ width: `${isPowered ? (displayFreq/maxF) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* QUICK DIAL HELPER GUIDE PANEL */}
          <div className="mt-6 pt-4 border-t border-slate-800 text-[10px] text-slate-400 font-mono leading-relaxed space-y-1">
            <p>🔧 <b className="text-white">Industrial Wire Tip:</b> Hook up a <b className="text-[#00FF56]">4-20mA process signal</b> from a transmitter to AI1 to establish closed-loop cascade feedback!</p>
          </div>
        </div>

      </div>

      {/* CORE DIAGNOSTIC MONITORING COMPARTMENT (BENTO TABS) */}
      <div className="bg-white rounded-[2rem] border-2 border-slate-100 p-6 md:p-8 space-y-6 shadow-sm">
        
        {/* Diagnostics Tabs Menus */}
        <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-4">
          <button 
            onClick={() => setActiveTab('status')}
            className={`px-5 py-2.5 text-xs font-black uppercase tracking-wide rounded-xl transition-all cursor-pointer ${
              activeTab === 'status' 
                ? 'bg-slate-900 text-white shadow-md' 
                : 'bg-slate-100 text-slate-650 hover:bg-slate-150'
            }`}
          >
            Motor Status
          </button>
          <button 
            onClick={() => setActiveTab('motorData')}
            className={`px-5 py-2.5 text-xs font-black uppercase tracking-wide rounded-xl transition-all cursor-pointer ${
              activeTab === 'motorData' 
                ? 'bg-slate-900 text-white shadow-md' 
                : 'bg-slate-100 text-slate-650 hover:bg-slate-150'
            }`}
          >
            Motor Nameplate
          </button>
          <button 
            onClick={() => setActiveTab('macros')}
            className={`px-5 py-2.5 text-xs font-black uppercase tracking-wide rounded-xl transition-all cursor-pointer ${
              activeTab === 'macros' 
                ? 'bg-slate-900 text-white shadow-md' 
                : 'bg-slate-100 text-slate-650 hover:bg-slate-150'
            }`}
          >
            Connection Macros
          </button>
          <button 
            onClick={() => setActiveTab('parameters')}
            className={`px-5 py-2.5 text-xs font-black uppercase tracking-wide rounded-xl transition-all cursor-pointer ${
              activeTab === 'parameters' 
                ? 'bg-slate-900 text-white shadow-md' 
                : 'bg-slate-100 text-slate-650 hover:bg-slate-150'
            }`}
          >
            Parameters
          </button>
          <button 
            onClick={() => setActiveTab('faults')}
            className={`px-5 py-2.5 text-xs font-black uppercase tracking-wide rounded-xl transition-all cursor-pointer ${
              activeTab === 'faults' 
                ? 'bg-slate-900 text-white shadow-md' 
                : 'bg-slate-100 text-slate-650 hover:bg-slate-150'
            }`}
          >
            Event & Fault Log
          </button>
          <button 
            onClick={() => setActiveTab('modbus')}
            className={`px-5 py-2.5 text-xs font-black uppercase tracking-wide rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'modbus' 
                ? 'bg-indigo-900 text-white shadow-md' 
                : 'bg-indigo-50/50 text-indigo-900 hover:bg-indigo-100/60 border border-indigo-100'
            }`}
          >
            <Server className="w-3.5 h-3.5 text-indigo-600" />
            Modbus Connection
          </button>
          <button 
            onClick={() => setActiveTab('howTo')}
            className={`px-5 py-2.5 text-xs font-black uppercase tracking-wide rounded-xl transition-all cursor-pointer flex items-center space-x-1 border border-teal-500/10 ${
              activeTab === 'howTo' 
                ? 'bg-teal-600 text-white shadow-md' 
                : 'bg-teal-50 text-teal-700 hover:bg-teal-100/70 font-bold'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Operational Manual</span>
          </button>
        </div>

        {/* Diagnostic Contents Panels with AnimatePresence */}
        <AnimatePresence mode="wait">
          
          {/* TAB 1: REAL-TIME MOTOR STATUS METRIC TILES */}
          {activeTab === 'status' && (() => {
            const codes = {
              [VsdBrand.SIEMENS]: { freq: 'r0024', current: 'r0027', voltage: 'r0025', dcLink: 'r0026', speed: 'r0021', power: 'r0031' },
              [VsdBrand.ABB]: { freq: '01.03', current: '01.04', voltage: '01.05', dcLink: '01.11', speed: '01.01', power: '01.06' },
              [VsdBrand.DANFOSS]: { freq: '16-13', current: '16-14', voltage: '16-12', dcLink: '16-30', speed: '16-17', power: '16-10' },
              [VsdBrand.SCHNEIDER]: { freq: 'rFr', current: 'LCr', voltage: 'oPr', dcLink: 'vDb', speed: 'rSP', power: 'oPr' },
              [VsdBrand.YASKAWA]: { freq: 'U1-02', current: 'U1-03', voltage: 'U1-06', dcLink: 'U1-07', speed: 'U1-05', power: 'U1-08' }
            }[selectedBrand];

            return (
              <motion.div 
                key="status"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
              >
                {/* Frequency Tile */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">FREQ ({codes.freq.toUpperCase()})</span>
                    <span className="px-1.5 py-0.5 bg-blue-50 text-blue-600 text-[8px] font-black rounded uppercase">SPD</span>
                  </div>
                  <p className="text-2xl font-black font-mono text-slate-900 mt-2">{displayFreq.toFixed(2)} Hz</p>
                  <div className="w-full bg-slate-200 h-1 rounded overflow-hidden mt-3">
                    <div className="bg-blue-600 h-full transition-all duration-150" style={{ width: `${(displayFreq/maxF) * 100}%` }} />
                  </div>
                  <span className="text-[8px] text-slate-400 font-mono mt-2 lowercase">output speed frequency</span>
                </div>

                {/* RMS Current Tile */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">CURRENT ({codes.current.toUpperCase()})</span>
                    <span className="px-1.5 py-0.5 bg-amber-50 text-amber-600 text-[8px] font-black rounded uppercase">AMP</span>
                  </div>
                  <p className="text-2xl font-black font-mono text-slate-900 mt-2">{displayCurrent.toFixed(2)} A</p>
                  <div className="w-full bg-slate-200 h-1 rounded overflow-hidden mt-3">
                    <div className="bg-amber-500 h-full transition-all duration-150" style={{ width: `${Math.min(100, (displayCurrent/ratingA) * 100)}%` }} />
                  </div>
                  <span className="text-[8px] text-slate-405 font-mono mt-2 lowercase">Winding draw current</span>
                </div>

                {/* Out Volts Tile */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">VOLTAGE ({codes.voltage.toUpperCase()})</span>
                    <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-600 text-[8px] font-black rounded uppercase">POT</span>
                  </div>
                  <p className="text-2xl font-black font-mono text-slate-900 mt-2">{displayVoltage} V</p>
                  <div className="w-full bg-slate-200 h-1 rounded overflow-hidden mt-3">
                    <div className="bg-emerald-500 h-full transition-all duration-150" style={{ width: `${(displayVoltage/ratingV) * 105}%` }} />
                  </div>
                  <span className="text-[8px] text-slate-400 font-mono mt-2 lowercase">PWM filtered value</span>
                </div>

                {/* DC Bus Cap Voltage */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">DC LINK ({codes.dcLink.toUpperCase()})</span>
                    <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 text-[8px] font-black rounded uppercase">BUS</span>
                  </div>
                  <p className="text-2xl font-black font-mono text-slate-900 mt-2">{displayDcLink} V</p>
                  <div className="w-full bg-slate-200 h-1 rounded overflow-hidden mt-3">
                    <div className="bg-indigo-500 h-full transition-all" style={{ width: `${(displayDcLink/650) * 100}%` }} />
                  </div>
                  <span className="text-[8px] text-slate-400 font-mono mt-2 lowercase">Capacitor bus charge</span>
                </div>

                {/* Shaft RPM */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col justify-between col-span-1 shadow-sm">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">SPEED ({codes.speed.toUpperCase()})</span>
                    <span className="px-1.5 py-0.5 bg-purple-50 text-purple-600 text-[8px] font-black rounded uppercase">RPM</span>
                  </div>
                  <p className="text-2xl font-black font-mono text-slate-900 mt-2">{displayRpm} r/min</p>
                  <div className="inline-block px-1 inline-flex items-center text-indigo-600 font-black tracking-tighter text-[8px] mt-3">
                    DIR: {displayRpm < -1 ? 'REVERSE' : displayRpm > 1 ? 'FORWARD' : 'STOPPED'}
                  </div>
                  <span className="text-[8px] text-slate-400 font-mono mt-1 lowercase">Derived rotor speed</span>
                </div>

                {/* Shaft power kW */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col justify-between col-span-1 shadow-sm">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">POWER ({codes.power.toUpperCase()})</span>
                    <span className="px-1.5 py-0.5 bg-rose-50 text-rose-600 text-[8px] font-black rounded uppercase">kW</span>
                  </div>
                  <p className="text-2xl font-black font-mono text-slate-900 mt-2">{displayPowerKw} kW</p>
                  <div className="inline-block px-2 py-0.5 mt-2 bg-slate-100 rounded text-slate-650 font-black text-[8px] uppercase tracking-wider text-center">
                    EFF: {(displayPowerKw / (ratingKw || 1) * 100).toFixed(0)}% Rated
                  </div>
                  <span className="text-[8px] text-slate-400 font-mono mt-1 lowercase">mechanical load kW</span>
                </div>

                {/* REAL-TIME DUAL SERIES WAVEFORM OSCILLOGRAPH CHART */}
                <div className="col-span-full bg-slate-900 border border-slate-800 rounded-3xl p-5 md:p-6 text-white space-y-4 shadow-xl">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-800 pb-3">
                    <div className="space-y-0.5">
                      <h4 className="text-xs font-black uppercase tracking-widest text-[#00E676] flex items-center gap-1.5 animate-pulse">
                        <span className="w-2 h-2 rounded-full bg-[#00E676] inline-block animate-ping" />
                        Dynamic Telemetry Waveform Scope
                      </h4>
                      <p className="text-[10px] text-slate-450">Oscillograph graph charting speed and load amperes in real-time.</p>
                    </div>
                    <div className="flex items-center space-x-4 text-[9.5px] font-mono font-bold">
                      <div className="flex items-center space-x-1.5">
                        <span className="w-3 h-0.5 bg-sky-400 block" />
                        <span className="text-sky-300">Freq (0 - {maxF.toFixed(0)} Hz)</span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <span className="w-3 h-0.5 bg-rose-450 block" />
                        <span className="text-rose-300">Current (0 - {(ratingA * 1.5).toFixed(1)} A)</span>
                      </div>
                    </div>
                  </div>

                  {/* SVG Live Rendering */}
                  <div className="relative w-full h-[160px] bg-slate-950/90 rounded-2xl border border-slate-800/80 overflow-hidden">
                    <svg className="w-full h-full" viewBox="0 0 600 150" preserveAspectRatio="none">
                      {/* Horizontal Grid */}
                      {[0.25, 0.5, 0.75].map((ratio, idx) => (
                        <line
                          key={idx}
                          x1="40"
                          y1={10 + ratio * 130}
                          x2="590"
                          y2={10 + ratio * 130}
                          stroke="#1e293b"
                          strokeDasharray="4 3"
                          strokeWidth="1"
                        />
                      ))}

                      {/* Vertical Grid lines */}
                      {[0.2, 0.4, 0.6, 0.8].map((ratio, idx) => (
                        <line
                          key={idx}
                          x1={40 + ratio * 550}
                          y1="10"
                          x2={40 + ratio * 550}
                          y2="140"
                          stroke="#1e293b"
                          strokeDasharray="4 3"
                          strokeWidth="1"
                        />
                      ))}

                      {/* Scalers */}
                      <text x="5" y="16" fill="#475569" className="text-[8px] font-mono">Hz</text>
                      <text x="5" y="45" fill="#475569" className="text-[8px] font-mono">{maxF.toFixed(0)}</text>
                      <text x="5" y="138" fill="#475569" className="text-[8px] font-mono">0</text>

                      <text x="578" y="16" fill="#475569" className="text-[8px] font-mono text-right">Amps</text>
                      <text x="572" y="45" fill="#475569" className="text-[8px] font-mono text-right">{(ratingA * 1.2).toFixed(1)}</text>
                      <text x="578" y="138" fill="#475569" className="text-[8px] font-mono text-right">0</text>

                      {/* Frequency curve line */}
                      <path
                        d={generateSvgPath(telemetryHistory, 'freq', maxF)}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                      {/* Current curve line */}
                      <path
                        d={generateSvgPath(telemetryHistory, 'current', ratingA * 1.5)}
                        fill="none"
                        stroke="#f43f5e"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    
                    {/* Live values overlaid */}
                    <div className="absolute top-2 left-12 flex space-x-4 text-[9px] font-mono font-bold bg-slate-950/80 px-2.5 py-1 rounded border border-slate-900">
                      <span className="text-sky-400">Hz: {displayFreq.toFixed(2)}</span>
                      <span className="text-rose-400">Current: {displayCurrent.toFixed(2)} A</span>
                      <span className="text-slate-400">Duty Cycle: {((displayFreq / maxF) * 100).toFixed(0)}%</span>
                    </div>

                    <div className="absolute bottom-2.5 left-12 flex space-x-3 text-[9px] font-mono">
                      <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded flex items-center gap-1 select-none">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Temp: {Math.max(30, Math.min(120, Math.round(32 + (displayCurrent / ratingA) * 44 + ai2Val * 2.8)))} °C
                      </span>
                      <span className="bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700 select-none">
                        Sampling: 80ms
                      </span>
                    </div>
                  </div>
                </div>

              </motion.div>
            );
          })()}

          {/* TAB 2: EDITABLE MOTOR NAMEPLATE REGISTERS */}
          {activeTab === 'motorData' && (
            <motion.div 
              key="motorData"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-sm font-black uppercase tracking-wider text-slate-700 mb-4">
                    Motor Rating Plate Details
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-normal mb-4">
                    The details configured below represent parameters keyed directly from physical motor nameplates during commissioning. If you configure incorrect nameplate standards (e.g. mismatching voltage or speed poles), the vector computing unit calculates incorrect slip offsets, resulting in immediate efficiency loss, winding temperatures, or high current limits.
                  </p>
                </div>
                <div className="bg-slate-100 border border-slate-200 rounded-2xl p-5 font-mono text-[10px] text-slate-600 space-y-2">
                  <div className="border-b border-slate-200 pb-2 flex justify-between uppercase font-black text-slate-800">
                    <span>Parameter Register</span>
                    <span>Active Commissioned Standard</span>
                  </div>
                  <div className="flex justify-between"><span>{activeParams.voltage.code} - {activeParams.voltage.name}</span> <span className="font-bold text-slate-800">{ratingV} V</span></div>
                  <div className="flex justify-between"><span>{activeParams.current.code} - {activeParams.current.name}</span> <span className="font-bold text-[#E65100]">{ratingA} A</span></div>
                  <div className="flex justify-between"><span>{activeParams.power.code} - {activeParams.power.name}</span> <span className="font-bold text-slate-800">{ratingKw} kW</span></div>
                  <div className="flex justify-between"><span>{activeParams.speed.code} - {activeParams.speed.name}</span> <span className="font-bold text-slate-850">{ratedSpeedRpm} RPM</span></div>
                </div>
              </div>

              {/* Dynamic slider edits */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
                {[
                  { key: 'voltage' as const, icon: '⚡' },
                  { key: 'current' as const, icon: '🔥' },
                  { key: 'power' as const, icon: '🔩' },
                  { key: 'speed' as const, icon: '⚙️' }
                ].map(({ key, icon }) => {
                  const param = activeParams[key];
                  return (
                    <div key={key} className="bg-slate-50 border border-slate-100 rounded-2xl p-4 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">{param.code}</span>
                        <span className="text-xs">{icon}</span>
                      </div>
                      <p className="text-xs font-bold text-slate-800 tracking-tight leading-none truncate">{param.name}</p>
                      <div className="flex items-center space-x-2 pt-2">
                        <input 
                          type="range"
                          min={param.min}
                          max={param.max}
                          step={param.step}
                          value={param.value}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setAllBrandParams(prev => ({
                              ...prev,
                              [selectedBrand]: {
                                ...prev[selectedBrand],
                                [key]: { ...prev[selectedBrand][key], value: val }
                              }
                            }));
                            addVsdLog(`Parameter ${param.code} (${param.name}) re-tuned to ${val} ${param.unit}. Dynamic recalculation active.`, 'warn');
                          }}
                          className="flex-1 h-1 bg-slate-205 rounded-lg appearance-none cursor-pointer accent-slate-800"
                        />
                        <span className="font-mono text-xs font-bold whitespace-nowrap">{param.value} {param.unit}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* TAB 3: CONNECTION MACROS */}
          {activeTab === 'macros' && (
            <motion.div 
              key="macros"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-sm font-black uppercase tracking-wider text-slate-700">
                  Pre-configured Connection Macros (Siemens / Standard)
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed font-normal mt-1">
                  Macros configure digital and analog inputs instantaneously, instructing the processing unit where to search for start references and analog frequency loops.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-1">
                {[
                  { code: 'Cn001', title: 'Local Keypad Mode', desc: 'Speed setpoint governed exclusively by physical arrow keys. Start/Stop controlled via red/green physical keypad buttons.', matchMode: 'HAND' },
                  { code: 'Cn002', title: '2-Wire Remote Terminal', desc: 'Default industrial mode. Startup governed by DI1 digital hookup, speed modulated linearly by AI1 0-10V input loop.', matchMode: 'AUTO' },
                  { code: 'Cn003', title: 'Fixed Speed Selection', desc: 'DI1 represents general enable. Toggle digital presets: DI2 representing speed reference 15Hz, DI3 representing 30Hz.', matchMode: 'AUTO' },
                  { code: 'Cn004', title: 'USS Serial Control', desc: 'Ignore hardware terminals completely. Start/Stop and speed values programmed down serial RS-485 Modbus registers.', matchMode: 'AUTO' }
                ].map((macro) => (
                  <button
                    key={macro.code}
                    onClick={() => handleMacroSelect(macro.code)}
                    className={`p-4 border-2 rounded-2xl text-left flex flex-col justify-between transition-all outline-none cursor-pointer select-none relative overflow-hidden ${
                      connectionMacro === macro.code 
                        ? 'border-slate-800 bg-slate-900 text-white shadow-lg scale-102' 
                        : 'border-slate-100 bg-slate-50/50 text-slate-700 hover:bg-slate-100/60'
                    }`}
                  >
                    <div className="flex justify-between items-center w-full">
                      <span className={`font-mono text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                        connectionMacro === macro.code ? 'bg-white/10 text-white' : 'bg-slate-200 text-slate-600 font-bold'
                      }`}>
                        {macro.code}
                      </span>
                      {connectionMacro === macro.code && (
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      )}
                    </div>
                    
                    <div className="mt-4">
                      <h5 className="text-xs font-black uppercase tracking-tight">{macro.title}</h5>
                      <p className={`text-[10px] font-normal leading-relaxed mt-1.5 ${connectionMacro === macro.code ? 'text-slate-300' : 'text-slate-500'}`}>
                        {macro.desc}
                      </p>
                    </div>

                    <p className={`text-[8px] font-black uppercase tracking-widest mt-4 ${connectionMacro === macro.code ? 'text-emerald-400' : 'text-slate-400'}`}>
                      DEFAULT MODE: {macro.matchMode}
                    </p>
                    
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* TAB 4: GENERAL PRINTABLE PARAMETERS MATRIX */}
          {activeTab === 'parameters' && (() => {
            const parameterKeys = ['voltage' as const, 'current' as const, 'power' as const, 'speed' as const, 'accel' as const, 'decel' as const, 'minF' as const, 'maxF' as const];
            const matchingParams = parameterKeys.filter(pKey => {
              const param = activeParams[pKey];
              const term = paramSearch.toLowerCase();
              return (
                param.code.toLowerCase().includes(term) ||
                param.name.toLowerCase().includes(term) ||
                (param.desc && param.desc.toLowerCase().includes(term))
              );
            });

            return (
              <motion.div 
                key="parameters"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center border-b border-slate-100 pb-4">
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-black uppercase tracking-wider text-slate-700">
                      Electronic Parameter Registers (Parameter Handbook)
                    </h4>
                    <p className="text-xs text-slate-500">Search and adjust commission parameters, ramps, and torque variables in real-time.</p>
                  </div>
                  
                  <div className="flex items-center space-x-3 w-full sm:w-auto">
                    {/* Compact Interactive search parameter input */}
                    <div className="relative flex-1 sm:w-64">
                      <input 
                        type="text"
                        placeholder="Search parameter number or text..."
                        value={paramSearch}
                        onChange={(e) => setParamSearch(e.target.value)}
                        className="w-full text-xs font-semibold pl-8 pr-7 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-850 bg-slate-50/50"
                      />
                      <svg className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      {paramSearch && (
                        <button 
                          onClick={() => setParamSearch('')}
                          className="text-[11px] text-slate-400 hover:text-slate-650 absolute right-2.5 top-2.5 font-bold cursor-pointer"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <button 
                      onClick={() => {
                        setAllBrandParams(prev => ({
                          ...prev,
                          [selectedBrand]: {
                            ...prev[selectedBrand],
                            accel: { ...prev[selectedBrand].accel, value: 10.0 },
                            decel: { ...prev[selectedBrand].decel, value: 10.0 },
                            minF: { ...prev[selectedBrand].minF, value: 5.0 },
                            maxF: { ...prev[selectedBrand].maxF, value: 50.0 }
                          }
                        }));
                        addVsdLog('User triggered Parameter Reset. Set Accel=10s, Decel=10s, Min=5Hz, Max=50Hz.', 'success');
                      }}
                      className="shrink-0 px-3.5 py-2 text-[10px] font-black uppercase border border-slate-200 hover:bg-slate-100 rounded-xl cursor-pointer"
                    >
                      Reset Defaults
                    </button>
                  </div>
                </div>

                <div className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/20">
                  <table className="w-full text-left font-normal border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-900 text-slate-305 font-bold uppercase tracking-wider text-[10px] font-mono border-b border-slate-800">
                        <th className="px-5 py-3">Code</th>
                        <th className="px-5 py-3">Register Label</th>
                        <th className="px-5 py-3">Current Value</th>
                        <th className="px-5 py-3">Safe Range</th>
                        <th className="px-5 py-3">Quick Range Slider</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700 bg-white">
                      {matchingParams.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-8 text-center text-slate-400 font-sans font-normal">
                            No parameter matches search term "{paramSearch}". Search for codes like 'P03', 'UnS', or descriptions like 'Ramp'.
                          </td>
                        </tr>
                      ) : (
                        matchingParams.map(pKey => {
                          const param = activeParams[pKey];
                          return (
                            <tr key={pKey} className="hover:bg-slate-50/50 transition-colors font-mono">
                              <td className="px-5 py-4 text-slate-900 font-black">{param.code}</td>
                              <td className="px-5 py-4 font-sans font-bold text-slate-800">
                                <div>{param.name}</div>
                                <div className="text-[10px] text-slate-400 font-normal mt-0.5 lowercase leading-relaxed">{param.desc}</div>
                              </td>
                              <td className="px-5 py-4 font-bold text-blue-600">{param.value} {param.unit}</td>
                              <td className="px-5 py-4 text-slate-400 text-[10px]">{param.min} to {param.max} {param.unit}</td>
                              <td className="px-5 py-4">
                                <div className="flex items-center space-x-3 w-56">
                                  <input 
                                    type="range"
                                    min={param.min}
                                    max={param.max}
                                    step={param.step}
                                    value={param.value}
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      setAllBrandParams(prev => ({
                                        ...prev,
                                        [selectedBrand]: {
                                          ...prev[selectedBrand],
                                          [pKey]: { ...prev[selectedBrand][pKey], value: val }
                                        }
                                      }));
                                      addVsdLog(`Parameter registry updated: ${param.code} = ${val} ${param.unit}`, 'success');
                                    }}
                                    className="flex-1 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-800"
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            );
          })()}

          {/* TAB 5: EVENT HISTORY LOGS & SYSTEM FAULT TRIGGERS */}
          {activeTab === 'faults' && (
            <motion.div 
              key="faults"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <div>
                  <h4 className="text-sm font-black uppercase tracking-wider text-slate-700">
                    Historical Event & Diagnostic Alarm Records
                  </h4>
                  <p className="text-xs text-slate-500">Chronological telemetry traces from VSD controller memory registers.</p>
                </div>
                <button 
                  onClick={() => {
                    setVsdLogs([]);
                    addVsdLog('VSD Event terminal buffer cleared successfully.', 'info');
                  }}
                  className="px-3.5 py-1 text-[10px] font-black uppercase border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Clear Event Buffer
                </button>
              </div>

              {/* Console log box mimic */}
              <div className="bg-[#05070f] rounded-2xl p-5 border border-slate-900 font-mono text-[11px] text-slate-350 space-y-2.5 max-h-[250px] overflow-y-auto shadow-inner select-text">
                {vsdLogs.length === 0 ? (
                  <p className="text-slate-600 text-center py-6">Buffer Empty. Tweak I/O switches or parameters and watch telemetry logs populate here.</p>
                ) : (
                  vsdLogs.map((log, idx) => {
                    let textC = 'text-slate-400';
                    if (log.type === 'success') textC = 'text-emerald-400';
                    else if (log.type === 'warn') textC = 'text-amber-400';
                    else if (log.type === 'err') textC = 'text-rose-400 font-bold';

                    return (
                      <div key={idx} className="flex items-start space-x-2 border-b border-white/5 pb-1 select-text">
                        <span className="text-slate-600 select-none">[{log.time}]</span>
                        <span className={textC}>{log.msg}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}

          {/* TAB 6: BRAND-NEW COMPREHENSIVE OPERATING MANUAL */}
          {activeTab === 'howTo' && (() => {
            const completedCount = Object.values(labProgress).filter(Boolean).length;
            const progressPercent = Math.round((completedCount / 6) * 100);

            const labDetails: Record<string, {
              title: string;
              difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
              time: string;
              objective: string;
              procedure: string[];
              expected: string;
              indicators: { label: string; current: string; target: string; met: boolean }[];
            }> = {
              lab1: {
                title: 'Local Keypad Operation (HAND Mode)',
                difficulty: 'Beginner',
                time: '3-5 Mins',
                objective: 'Transition control of the frequency converter to the local operator panel and manually regulate shaft speeds safely.',
                procedure: [
                  'Ensure the VSD is powered up (keypad shows numeric values).',
                  'Verify drive mode is set to "HAND" (toggle using the physical "M / Mode" key on the bottom of the keypad).',
                  'Increase the keypad frequency target to 35.0 Hz or above using the keypad Arrow Up ▲ key.',
                  'Press the Green RUN (I) button to fire up the pulses and ramp the motor to the target speed.'
                ],
                expected: 'Observe the output frequency ramp smoothly from 0.0 Hz to your configured setpoint.',
                indicators: [
                  { label: 'Drive mode', current: driveMode, target: 'HAND', met: driveMode === 'HAND' },
                  { label: 'Keypad run status', current: keypadRunActive ? 'ACTIVE' : 'INACTIVE', target: 'ACTIVE', met: keypadRunActive },
                  { label: 'Shaft speed', current: `${actualFreq.toFixed(1)} Hz`, target: '>= 35.0 Hz', met: actualFreq >= 35.0 }
                ]
              },
              lab2: {
                title: 'Remote Terminal Hookup (AUTO Mode)',
                difficulty: 'Beginner',
                time: '4-6 Mins',
                objective: 'Pass drive control over to the hardwired terminal block so external digital relays and analog sensors dictate the running state.',
                procedure: [
                  'Switch the drive mode to "AUTO" (using the physical "M / Mode" key or choosing the "Cn002" Connection Profile).',
                  'On the right-hand Control Terminal Board, click the "DI1 (ON/OFF1)" switch to close the start circuit thread.',
                  'Slide the "AI1 Frequency Reference" potentiometer up until the target reference is at least 30.0 Hz.',
                  'Optionally click "DI2 (Reverse)" while running to reverse the rotor poles.'
                ],
                expected: 'The keypad buttons are now ignored as terminal control DI1 initiates high-integrity current ramp.',
                indicators: [
                  { label: 'Drive mode', current: driveMode, target: 'AUTO', met: driveMode === 'AUTO' },
                  { label: 'DI1 Start Kontakt', current: di1 ? 'CLOSED' : 'OPEN', target: 'CLOSED', met: di1 },
                  { label: 'Terminal speed', current: `${actualFreq.toFixed(1)} Hz`, target: '>= 30.0 Hz', met: actualFreq >= 30.0 }
                ]
              },
              lab3: {
                title: 'Torque Loading & Core Saturation',
                difficulty: 'Intermediate',
                time: '5 Mins',
                objective: 'Observe dynamic power equations and stator current feedback as you simulation-load the active mechanical shaft.',
                procedure: [
                  'Operate the motor to any running speed (such as local HAND mode or AUTO remote mode).',
                  'With the motor rotating, drag the physical red "AI2 Torque Limit / Friction" slider up past 6.0 V (representing heavy drag).',
                  'Watch the real-time Motor current in Amps escalate accordingly as slip torque demands more active magnet current.'
                ],
                expected: 'Stator current rises towards the rated nameplate threshold to counter the dragging braking force on the load shaft.',
                indicators: [
                  { label: 'Motor state', current: actualFreq > 10.0 ? 'RUNNING' : 'RESTING', target: 'RUNNING', met: actualFreq > 10.0 },
                  { label: 'AI2 load slider', current: `${ai2Val.toFixed(1)} V`, target: '>= 6.0 V', met: ai2Val >= 6.0 }
                ]
              },
              lab4: {
                title: 'Safety Interlocks: PLC External Trip',
                difficulty: 'Intermediate',
                time: '3 Mins',
                objective: 'Deploy and test standard industrial Normally Closed (NC) dry contacts routed to emergency stops or safety doors.',
                procedure: [
                  'Configure the drive and run the motor at a steady state (e.g. 20 Hz or higher).',
                  'Toggle the Terminal Board "DI4 (PLC TRIP / EXT FAULT)" switch on the right side to simulate an open contact chain.',
                  'Verify the drive instantly disables IGBT switching and trips with code F0085 (External Fault).'
                ],
                expected: 'The drive goes into immediate safety shutdown, and the motor coast-stops to prevent hardware fire.',
                indicators: [
                  { label: 'PLC digital trip wire (DI4)', current: di4 ? 'TRIPPED/ACTIVE' : 'HEALTHY/NORMAL', target: 'TRIPPED/ACTIVE', met: di4 },
                  { label: 'Drive status', current: driveTripped ? 'MUTED/TRIPPED' : 'HEALTHY/ONLINE', target: 'MUTED/TRIPPED', met: driveTripped && activeFaultCode === 'F0085' }
                ]
              },
              lab5: {
                title: 'Regenerative Braking Overvoltage (F0002)',
                difficulty: 'Advanced',
                time: '8 Mins',
                objective: 'Simulate disaster kinetic deceleration, forcing the motor to act as an alternator and pump power back into the DC capacitors.',
                procedure: [
                  'Navigate to the "Parameters" tab on the workbook menu.',
                  'Select the "Ramp-down (Decel) Time" parameter (P1121 / 22.03) and reduce its value to 1.5 seconds or lower.',
                  'Return to the motor, select HAND mode, and set manual Keypad target to 50.0 Hz. Hit RUN and wait for it to stabilize.',
                  'Hit the Red STOP [O] key. The sudden deceleration brake forces back-EMF into the bus and trips the drive with Overvoltage F0002!'
                ],
                expected: 'DC-Link voltage spikes past the 615V protection line as kinetic force converts to high-potential electrical surge.',
                indicators: [
                  { label: 'Decel configuration', current: `${activeParams.decel.value.toFixed(1)} s`, target: '<= 1.5 s', met: activeParams.decel.value <= 1.5 },
                  { label: 'Fault triggered', current: activeFaultCode || 'NONE', target: 'F0002', met: driveTripped && activeFaultCode === 'F0002' }
                ]
              },
              lab6: {
                title: 'Industrial Modbus Network Telemetry',
                difficulty: 'Advanced',
                time: '5 Mins',
                objective: 'Establish a communication frame on the industrial secondary RS485 loop, reading telemetry variables back to a master PLC unit.',
                procedure: [
                  'Click the "Modbus Connection" tab on the lower menu list.',
                  'Locate the "Modbus holding registers map" representing hex readings.',
                  'Submit at least two read requests or write requests using the "Query Modbus Register" debugger tool to verify communication lines.'
                ],
                expected: 'Valid RTU hex codes return representing primary registers like actual speed (U1-02/r0024) or stator amps.',
                indicators: [
                  { label: 'Network queries executed', current: `${modbusHistory.length} frames`, target: '>= 2 frames', met: modbusHistory.length >= 2 }
                ]
              }
            };

            const selectedLab = labDetails[activeLabGuide];

            return (
              <motion.div 
                key="howTo"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6 text-left"
              >
                {/* Manual Book Header Plate */}
                <div className="bg-gradient-to-r from-teal-950 via-[#0f172a] to-slate-950 p-6 rounded-3xl border border-teal-500/25 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 select-none animate-fade-in">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-teal-500/10 flex items-center justify-center border border-teal-500/20">
                        <BookOpen className="w-4 h-4 text-teal-400" />
                      </div>
                      <h4 className="text-sm font-black uppercase tracking-widest text-[#00ebc7] font-mono">
                        Industrial VSD Operations Workbook
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-400 font-medium max-w-xl text-left font-semibold">
                      Become a certified systems integrator. Work through step-by-step laboratories, operate real-time parameters, and achieve dynamic certification checkpoints.
                    </p>
                  </div>

                  {/* Dynamic Progress Circular badge or bar */}
                  <div className="bg-black/40 border border-slate-800 p-4 rounded-2xl flex items-center space-x-4 min-w-[200px]">
                    <div className="flex-1 space-y-1.5 text-left">
                      <div className="flex justify-between text-[9px] font-black uppercase font-mono tracking-tight text-slate-400 font-bold">
                        <span>Course Progress</span>
                        <span className="text-teal-400 font-bold">{progressPercent}%</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-teal-500 to-[#00ebc7] h-full transition-all duration-500"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <p className="text-[8px] font-mono uppercase font-black text-slate-500 tracking-wider font-bold">
                        {completedCount} of 6 Labs Verified
                      </p>
                    </div>
                    
                    {completedCount === 6 ? (
                      <div className="w-10 h-10 rounded-full bg-teal-400/15 flex items-center justify-center border border-teal-500/30 animate-bounce text-lg">
                        🏆
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 text-xs font-mono font-bold">
                        {completedCount}/6
                      </div>
                    )}
                  </div>
                </div>

                {/* Main Handbook Split View */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  
                  {/* Left Column representing Chapter list Index (4 cols) */}
                  <div className="lg:col-span-4 bg-slate-50/50 rounded-2xl p-3 border border-slate-100 space-y-2">
                    <p className="text-[9px] uppercase tracking-widest text-slate-400 font-black font-mono pl-2 py-1.5 font-bold">
                      Workbook Index Chapters
                    </p>
                    
                    <div className="space-y-1">
                      {Object.entries(labDetails).map(([key, details], idx) => {
                        const isCurrent = activeLabGuide === key;
                        const isDone = labProgress[key];
                        
                        return (
                          <button
                            key={key}
                            onClick={() => setActiveLabGuide(key)}
                            className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between border cursor-pointer ${
                              isCurrent 
                                ? 'bg-white border-slate-200 shadow-sm font-black text-slate-900 translate-x-1' 
                                : 'bg-transparent border-transparent hover:bg-slate-100/50 text-slate-600 font-medium'
                            }`}
                          >
                            <div className="flex items-start space-x-2.5 min-w-0">
                              <span className="text-[10px] font-mono text-slate-400 font-black mt-0.5 font-bold">
                                0{idx + 1}
                              </span>
                              <div className="truncate text-left shrink">
                                <p className={`text-[11px] font-bold truncate ${isCurrent ? 'text-slate-950 font-black font-extrabold' : 'text-slate-700'}`}>
                                  {details.title}
                                </p>
                                <span className={`inline-block text-[8px] font-mono tracking-tight font-black uppercase rounded px-1 mt-1 font-bold ${
                                  details.difficulty === 'Beginner' ? 'text-emerald-600 bg-emerald-50' :
                                  details.difficulty === 'Intermediate' ? 'text-amber-600 bg-amber-50' :
                                  'text-red-650 bg-red-50 font-black'
                                }`}>
                                  {details.difficulty}
                                </span>
                              </div>
                            </div>

                            {/* Status Indicator check */}
                            {isDone ? (
                              <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center border border-emerald-300 shadow shrink-0 animate-fade-in">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              </div>
                            ) : (
                              <div className="w-2.5 h-2.5 rounded-full bg-slate-200 border border-slate-300 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Reset Button */}
                    <div className="pt-3 border-t border-slate-200 mt-4 px-2">
                      <button
                        onClick={() => {
                          setLabProgress({
                            lab1: false,
                            lab2: false,
                            lab3: false,
                            lab4: false,
                            lab5: false,
                            lab6: false,
                          });
                          addVsdLog('Interactive workbook progress reset successfully. Clear to restart certification labs.', 'warn');
                        }}
                        className="w-full py-2 bg-white text-slate-500 tracking-tight uppercase hover:text-rose-600 border border-slate-200 rounded-xl hover:border-rose-100 hover:bg-rose-50/20 text-[9px] transition-all cursor-pointer font-bold"
                      >
                        Reset Workbook Progress
                      </button>
                    </div>
                  </div>

                  {/* Right Column representing Chapter Workspace Details (8 cols) */}
                  <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 text-left">
                    <div className="flex flex-wrap items-center justify-between pb-4 border-b border-slate-100 gap-4">
                      <div>
                        <span className="text-[9px] font-mono font-black uppercase text-slate-400 bg-slate-100 px-2 py-0.5 rounded font-bold">
                          CHAPTER {Object.keys(labDetails).indexOf(activeLabGuide) + 1} • {selectedLab.time}
                        </span>
                        <h4 className="text-base font-black text-slate-900 tracking-tight mt-1 uppercase italic font-sans font-extrabold">
                          {selectedLab.title}
                        </h4>
                      </div>
                      
                      {/* Coach Helper Demo Button */}
                      <button
                        onClick={() => runAutopilotDemo(activeLabGuide)}
                        className="px-3.5 py-1.5 bg-teal-50 hover:bg-teal-100/70 text-teal-850 rounded-xl text-[10px] uppercase font-black tracking-tight border border-teal-200 flex items-center space-x-1 hover:scale-105 active:scale-95 transition-all cursor-pointer font-bold animate-pulse"
                      >
                        <span>🚀 Autopilot Coach Demo</span>
                      </button>
                    </div>

                    {/* Objective Box */}
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl leading-relaxed text-left">
                      <h5 className="text-[10px] uppercase tracking-widest text-slate-500 font-black font-mono font-bold">
                        Hardware Objective
                      </h5>
                      <p className="text-xs text-slate-650 font-medium mt-1 text-left">
                        {selectedLab.objective}
                      </p>
                    </div>

                    {/* Step-by-step instructions details */}
                    <div className="space-y-3 text-left">
                      <h5 className="text-[10px] uppercase tracking-widest text-slate-500 font-black font-mono font-bold">
                        Required Bench Procedure
                      </h5>
                      <ol className="space-y-2.5 text-left">
                        {selectedLab.procedure.map((step, sIdx) => (
                          <li key={sIdx} className="flex items-start text-xs text-slate-650 leading-relaxed font-semibold text-left">
                            <span className="w-5 h-5 rounded bg-slate-100 text-slate-800 flex items-center justify-center text-[10px] font-mono font-black mr-3 shrink-0 font-bold">
                              {sIdx + 1}
                            </span>
                            <span className="pt-0.5 text-left">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Real-time Verification Box of variables */}
                    <div className="space-y-3 pt-2 text-left">
                      <h5 className="text-[10px] uppercase tracking-widest text-slate-500 font-black font-mono font-bold">
                        Interactive Live Calibration Check
                      </h5>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {selectedLab.indicators.map((ind, iIdx) => (
                          <div 
                            key={iIdx} 
                            className={`p-3 rounded-xl border flex flex-col justify-between space-y-2 text-left transition-all duration-300 ${
                              ind.met ? 'bg-emerald-500/5 border-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.08)]' : 'bg-slate-50 border-slate-100'
                            }`}
                          >
                            <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold block truncate text-left font-bold">
                              {ind.label}
                            </span>
                            
                            <div className="flex items-baseline justify-between select-none">
                              <span className={`text-[11px] font-mono font-extrabold ${ind.met ? 'text-emerald-700 font-black font-bold' : 'text-slate-800'}`}>
                                {ind.current}
                              </span>
                              <span className="text-[9px] text-slate-400 font-mono font-bold">
                                Req: {ind.target}
                              </span>
                            </div>
                            
                            <div className="flex items-center space-x-1.5 pt-1 border-t border-slate-100 text-[9px] uppercase font-bold font-mono">
                              <span className={`w-2 h-2 rounded-full ${ind.met ? 'bg-emerald-500 animate-pulse' : 'bg-slate-350'}`} />
                              <span className={ind.met ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                                {ind.met ? 'MATCH' : 'PENDING'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Completion Stamp Plate */}
                    <div className="pt-2 text-left">
                      {labProgress[activeLabGuide] ? (
                        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-500/30 rounded-2xl p-4 flex items-center space-x-4 shadow-sm animate-fade-in text-left">
                          <span className="text-3xl select-none">🏅</span>
                          <div className="flex-1 space-y-0.5 text-left">
                            <h5 className="text-xs uppercase font-black text-emerald-850 font-mono font-bold text-left font-bold">
                              LABORATORY WORK SHEET CERTIFIED COMPLETE
                            </h5>
                            <p className="text-[10px] font-medium text-slate-500 text-left leading-normal font-semibold">
                              System has detected correct parameter variables. Engineering verification code logged into VSD register successfully.
                            </p>
                          </div>
                          <span className="text-[10px] font-mono text-emerald-600 bg-emerald-100 px-2 py-1.5 rounded-lg border border-emerald-200 uppercase font-black select-none font-bold">
                            CERTIFIED
                          </span>
                        </div>
                      ) : (
                        <div className="bg-amber-50/45 border border-amber-300/40 rounded-2xl p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 text-left">
                          <div className="flex items-center space-x-3 text-left">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping shrink-0" />
                            <div className="space-y-0.5 text-left">
                              <h5 className="text-[10px] uppercase font-black text-amber-700 font-mono font-bold text-left font-bold">
                                AWAITING TELEMETRY VERIFICATION...
                              </h5>
                              <p className="text-[9px] font-medium text-slate-500 font-sans leading-tight text-left font-semibold">
                                Operate the tactile simulator controls based on the required bench procedure checklist above to qualify.
                              </p>
                            </div>
                          </div>
                          
                          <p className="text-[9px] font-mono text-slate-500 font-bold italic select-none self-center">
                            Expected outcome: {selectedLab.expected}
                          </p>
                        </div>
                      )}
                    </div>

                  </div>

                </div>

              </motion.div>
            );
          })()}

        </AnimatePresence>

      </div>

    </div>
  );
}
