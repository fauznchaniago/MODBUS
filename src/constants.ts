import { TransmitterType, type TransmitterData, type SignalHistoryItem, type KnowledgeTopic, type ControlLoopStep, type CalibrationProtocol, type LoopDistanceData, type CiscoCommand } from './types';

export const TRANSMITTER_DATA: Record<TransmitterType, TransmitterData> = {
  [TransmitterType.TWO_WIRE]: {
    id: TransmitterType.TWO_WIRE,
    title: '2-Wire',
    loopPowered: 'LOOP POWERED',
    signalFlow: 'Signal = Power',
    color: 'text-red-600',
    bgColor: 'bg-red-50 border-red-200',
    description: 'The most common setup. Power and signal share the same two wires. The transmitter acts as a variable resistor controlled by the sensor.',
    bullets: [
      'Extremely cost-effective due to reduced wiring needs.',
      'Low power consumption mandatory (electronics must run on < 4mA).',
      'High ground loop risk if multiple transmitters are non-isolated.'
    ],
    wireInfo: {
      power: 'Combined with Signal',
      signal: '4-20mA Current Loop',
      loopPoweredDesc: 'Yes — series loop',
      groundRisk: 'HIGH'
    },
    faultMatrix: [
      {
        issue: 'Reads OK at 4mA, WRONG at 20mA',
        severity: 'CRITICAL',
        analyze: {
          root: '24V PSU collapses under load. Voltage drop = cable R x 0.02A is too large.',
          confirm: 'Measure V at transmitter terminals at 20mA. If <12V -> PSU or cable resistance fault.'
        },
        plan: {
          tools: 'HART Communicator or Loop Calibrator',
          details: 'Force output to 20mA. Read voltage at transmitter terminals. Calculate: cable Ω x 0.02 = voltage lost to cable.'
        },
        solution: {
          fix: 'Upgrade 24V supply. Check: total loop resistance ≤ (Vsupply - 12) ÷ 0.02. If cable too long -> add loop power booster or move PSU closer to field.'
        }
      },
      {
        issue: 'Zero output — 0mA, no signal',
        severity: 'CRITICAL',
        analyze: {
          root: 'Open circuit — broken wire, corroded terminal, blown fuse, or failed IS barrier.',
          confirm: '0mA = transmitter is not powered. Check fuse first.'
        },
        plan: {
          tools: 'Multimeter continuity mode',
          details: 'Test each segment: PSU -> fuse -> junction box -> transmitter terminals.'
        },
        solution: {
          fix: 'Replace fuse, repair wire, clean corroded terminals. Check IS barrier — blown zener clamps loop to 0. Replace barrier if shorted.'
        }
      },
      {
        issue: 'Signal stuck at 3.6mA or 21mA',
        severity: 'HIGH',
        analyze: {
          root: 'NAMUR fault state. 3.6mA = low alarm (hardware/sensor fault). 21–22mA = high alarm (sensor over-range or internal error).',
        },
        plan: {
          tools: 'HART Communicator',
          details: 'Read device status: PV out of range, sensor break, internal diagnostics, config mismatch.'
        },
        solution: {
          fix: 'Sensor break -> inspect/replace sensor element. Config error -> reconfigure via HART. Hardware fault -> recalibrate or replace transmitter.'
        }
      },
      {
        issue: 'Noisy / erratic reading',
        severity: 'HIGH',
        analyze: {
          root: 'Ground loop from multiple earth points, or EMI from VFD/motor on unshielded cable.',
          confirm: 'Multimeter AC mode across loop. AC ripple >50mV = noise confirmed.'
        },
        plan: {
          tools: 'Multimeter (AC + DC)',
          details: 'Check voltage between instrument earth and panel earth. >0.5V = ground loop.'
        },
        solution: {
          fix: 'Single-point grounding only. Shielded cable, shield grounded at panel side only. Install signal isolator. Re-route cable away from power conductors.'
        }
      }
    ]
  },
  [TransmitterType.THREE_WIRE]: {
    id: TransmitterType.THREE_WIRE,
    title: '3-Wire',
    loopPowered: 'SEPARATE POWER',
    signalFlow: 'Signal + Power + Common',
    color: 'text-orange-600',
    bgColor: 'bg-orange-50 border-orange-200',
    description: 'Three wires sharing a common return line. Used when power requirements are higher than what 2-wire can provide.',
    bullets: [
      'Simplifies wiring while allowing higher power for displays or sensors.',
      'Common ground can lead to noise interference if cable runs are very long.',
      'Commonly used in gas detectors or specialized analyzers.'
    ],
    wireInfo: {
      power: 'V+ and Common',
      signal: 'Signal and Common',
      loopPoweredDesc: 'No — active signal',
      groundRisk: 'MEDIUM'
    },
    faultMatrix: [
      {
        issue: 'Linearity error — reading drifts, not a fixed offset',
        severity: 'CRITICAL',
        analyze: {
          root: 'Common mode noise. Shared common wire picks up interference. EMI from VFDs/motors rides on signal.',
          confirm: 'Multimeter AC mode on signal wire. >50mV AC = noise confirmed.'
        },
        plan: {
          tools: 'Disconnect transmitter',
          details: 'Inject clean mA via Loop Calibrator. If controller now reads correctly -> noise is field-side, not controller.'
        },
        solution: {
          fix: 'Install galvanic isolator between transmitter and controller. Use shielded cable. Ground shield at panel side only. Separate signal cables from power cables physically.'
        }
      },
      {
        issue: 'Fixed offset — reading always high or low by same amount',
        severity: 'CRITICAL',
        analyze: {
          root: 'Ground loop. Stray current through common wire adds/subtracts from signal. Voltage difference between two earth references = stray current = offset.',
          confirm: 'Measure Vdc between instrument earth and panel earth. >0.5V = ground loop.'
        },
        plan: {
          tools: 'HART loop test',
          details: 'Force fixed output. If offset disappears -> external ground current. If offset stays -> transmitter trim error.'
        },
        solution: {
          fix: 'Remove all but one ground connection. Add signal isolator. If trim error -> perform zero/span trim via HART. Document single ground point location.'
        }
      },
      {
        issue: 'Display on transmitter correct, controller reading wrong',
        severity: 'HIGH',
        analyze: {
          root: 'Config mismatch — LRV/URV set wrong, engineering unit mismatch, or excessive damping masking fast process changes.',
        },
        plan: {
          tools: 'HART Communicator',
          details: 'Read PV, AO%, LRV, URV. Compare to Loop Calibrator mA reading at controller AI terminals.'
        },
        solution: {
          fix: 'Reconfigure LRV/URV to match P&ID spec. Reduce damping if response is sluggish. Perform sensor trim if PV drifts from reference instrument.'
        }
      },
      {
        issue: 'Intermittent signal loss under load',
        severity: 'MEDIUM',
        analyze: {
          root: 'Insufficient loop supply voltage. Common wire resistance causes voltage drop under load, changing the common reference potential.',
        },
        plan: {
          tools: 'Multimeter',
          details: 'Measure voltage at transmitter power terminals (+Power to Common) under full load. Should be 12–36V (check datasheet).'
        },
        solution: {
          fix: 'Upgrade power supply. Increase common wire gauge for long runs. Dedicate one common return wire per instrument — never share common with other devices.'
        }
      }
    ]
  },
  [TransmitterType.FOUR_WIRE]: {
    id: TransmitterType.FOUR_WIRE,
    title: '4-Wire',
    loopPowered: 'FULLY ISOLATED',
    signalFlow: 'Power + Signal separated',
    color: 'text-green-600',
    bgColor: 'bg-green-50 border-green-200',
    description: 'Power and signal are completely separate circuits. Typically used for high-power devices like flow meters or analyzers.',
    bullets: [
      'Transmitter has its own internal power supply (AC or DC).',
      'Signal loop is typically passive or isolated.',
      'Highest ground loop immunity due to galvanic isolation.',
      'Most robust — faults are usually just wiring errors or PSU issues.'
    ],
    wireInfo: {
      power: 'AC/DC Power Supply',
      signal: '4-20mA Signal Out',
      loopPoweredDesc: 'No — active output',
      groundRisk: 'LOW'
    },
    faultMatrix: [
      {
        issue: 'No signal at all — 0mA, controller shows break',
        severity: 'CRITICAL',
        analyze: {
          root: 'Either power circuit dead (transmitter unpowered) OR signal wires open/reversed.',
          confirm: 'Step 1: Is transmitter display ON? If NO -> power fault. If YES -> signal wiring fault.'
        },
        plan: {
          tools: 'Multimeter',
          details: 'Check: (1) Supply voltage at power terminals. (2) Continuity of signal wires. (3) Polarity — reversed signal wires = 0mA.'
        },
        solution: {
          fix: 'Restore supply voltage. Fix polarity if reversed. Repair open signal wire. Check supply fuse — 4-wire transmitters typically have separate supply fusing at panel.'
        }
      },
      {
        issue: 'Transmitter reads correct, controller reads wrong',
        severity: 'CRITICAL',
        analyze: {
          root: 'AI card input impedance mismatch, or high-resistance joint in signal cable causing voltage drop misread.',
          confirm: 'Measure mA at transmitter output terminals vs at controller AI terminals. Any difference = cable/connection fault.'
        },
        plan: {
          tools: 'Loop Calibrator in measure mode',
          details: 'Clip at transmitter output first, then at controller input terminals.'
        },
        solution: {
          fix: 'Check AI card input impedance (max 250Ω for standard 4–20mA). Replace faulty AI card. Clean or re-terminate corroded signal connections.'
        }
      },
      {
        issue: 'Signal noisy only at controller, clean at transmitter',
        severity: 'HIGH',
        analyze: {
          root: 'EMI on long signal cable run, or ground loop between power earth and signal earth both grounded at panel.',
          confirm: 'AC ripple higher at panel end than at transmitter end.'
        },
        plan: {
          tools: 'Multimeter AC mode at both ends',
          details: 'HART test to verify transmitter PV is clean on device side.'
        },
        solution: {
          fix: 'Add signal isolator at controller input. Shield signal cable — ground shield at one end only. Ensure power earth and signal earth are not both earthed at panel.'
        }
      },
      {
        issue: 'Transmitter trips / restarts intermittently',
        severity: 'HIGH',
        analyze: {
          root: 'Power supply dropping below transmitter min supply spec under load, or AC ripple too high on DC supply (poor rectification).',
          confirm: 'Monitor supply voltage under full load. Check ripple with AC mode.'
        },
        plan: {
          tools: 'Multimeter',
          details: 'Measure Vac ripple on DC supply. >100mV ripple = poor PSU filtering. Check transmitter datasheet for min supply voltage.'
        },
        solution: {
          fix: 'Replace with better-regulated power supply. Add capacitor filter for ripple only. Size supply for full load including startup inrush current.'
        }
      },
      {
        issue: 'Calibration drift over time',
        severity: 'MEDIUM',
        analyze: {
          root: 'Sensor aging (RTD drift, diaphragm fatigue) or reference voltage drift in transmitter A/D converter.',
        },
        plan: {
          tools: 'HART Communicator',
          details: 'Compare PV to NIST-traceable reference. If >0.1% span error -> calibration required.'
        },
        solution: {
          fix: 'Perform sensor trim (lower/upper). Then output trim if AO still off. Schedule recalibration per plant maintenance cycle.'
        }
      }
    ]
  }
};

export const SIGNAL_HISTORY: SignalHistoryItem[] = [
  {
    id: 'pneumatic',
    title: '3 - 15 psi',
    type: 'PNEUMATIC SIGNAL',
    technology: 'Flapper & Nozzle',
    description: 'Before electronics, air pressure was the standard. 3 - 15 psi with 1:5 ratio was chosen for linearity.',
    icon: 'Wind',
    color: 'text-blue-500',
    faultMatrix: [
      {
        issue: '0 psi (Signal Loss)',
        severity: 'CRITICAL',
        analyze: {
          root: 'Source air compressor failure or line leak.',
          confirm: 'Check main header pressure and regulator gauge.'
        },
        plan: {
          tools: 'Soapy water (leak test)',
          details: 'Check all fittings from compressor to transmitter.'
        },
        solution: { fix: 'Repair leak or restart compressor.' }
      },
      {
        issue: '15+ psi (Saturation)',
        severity: 'HIGH',
        analyze: {
          root: 'Flapper stuck against nozzle or nozzle blockage.',
          confirm: 'Inspect flapper-nozzle physical alignment.'
        },
        plan: {
          tools: 'Cleaning wire',
          details: 'Gently clear the nozzle orifice.'
        },
        solution: { fix: 'Clean nozzle or adjust mechanical linkage.' }
      }
    ],
    advantages: [
      '100% Intrinsically Safe: No electricity or sparks; perfect for explosive or gaseous environments.',
      'Raw Actuating Power: Directly drives heavy mechanical control valves without any extra converter units.',
      'Total EMI/RFI Immunity: Completely unaffected by electrical noise, static, or radio interference.'
    ],
    disadvantages: [
      'Significant Signal Lag: Pressure pulses travel slower, causing control delays over long distances (>100m).',
      'High Tube Maintenance: Expensive copper/plastic lines that suffer from vibration fractures and leaks.',
      'Strict Air Quality Needs: Demands highly clean, dry air; freezing condensation causes immediate failure.'
    ]
  },
  {
    id: 'early-electronic',
    title: '10-50 mA',
    type: 'ANALOG ELECTRONIC',
    technology: 'Magnetic Amplifiers',
    description: 'First electronic signal. 10mA "Live Zero" was the lowest reliable current for early magnetic amplifiers.',
    icon: 'Zap',
    color: 'text-orange-500',
    faultMatrix: [
      {
        issue: 'Current fixed at 10mA',
        severity: 'HIGH',
        analyze: {
          root: 'Primary sensor not oscillating or mag-amp failed.',
          confirm: 'Check magnetic amplifier bias current.'
        },
        plan: {
          tools: 'Ammeter',
          details: 'Measure bias winding current.'
        },
        solution: { fix: 'Replace magnetic core module.' }
      },
      {
        issue: 'High Background Noise',
        severity: 'MEDIUM',
        analyze: {
          root: 'Insufficient shielding for high-current signals.',
          confirm: 'Verify cable shield grounding.'
        },
        plan: {
          tools: 'Spectrum Analyzer (legacy)',
          details: 'Check for 60Hz induction signatures.'
        },
        solution: { fix: 'Re-route signal away from AC power lines.' }
      }
    ],
    advantages: [
      'High Signal Strength: Powerful loop energy easily cuts through dirty terminals or high joint resistance.',
      'Built-in Wire Check: Robust 10mA Live Zero instantly identifies a broken cable from actual zero process state.',
      'Solid-State Beginnings: Replaced fragile vacuum tubes with high-reliability magnetic core amplifiers.'
    ],
    disadvantages: [
      'High Thermal Output: Heavy power consumption forces magnetic nodes to heat up quickly in cabinets.',
      'Spark Ignition Danger: High currents can trigger combustion; strictly unsafe for gaseous/flammable areas.',
      'Heavy & Bulky Units: Required hefty copper-wound iron transformers to create sufficient magnetic flux.'
    ]
  },
  {
    id: 'modern',
    title: '4-20 mA',
    type: 'ANALOG ELECTRONIC',
    technology: 'Transistors & HART',
    description: 'Reduced current Needs. 4-20mA allows modern devices to run on loop power. Foundation for HART protocol.',
    icon: 'Cpu',
    color: 'text-green-500',
    faultMatrix: [
      {
        issue: 'Below 4mA (e.g. 3.8mA)',
        severity: 'HIGH',
        analyze: {
          root: 'Smart instrument reporting internal diagnostics error.',
          confirm: 'Connect HART communicator to read error code.'
        },
        plan: {
          tools: 'HART Communicator',
          details: 'Refer to device manual for NAMUR NE43 codes.'
        },
        solution: { fix: 'Refer to device manual for NAMUR NE43 codes.' }
      },
      {
        issue: 'Drifting Signal',
        severity: 'MEDIUM',
        analyze: {
          root: 'Temperature effects or high-resistance terminals.',
          confirm: 'Measure loop voltage at transmitter terminals.'
        },
        plan: {
          tools: 'Multimeter',
          details: 'Inspect for corrosion on terminal blocks.'
        },
        solution: { fix: 'Clean corroded terminals or replace cable.' }
      }
    ],
    advantages: [
      '2-Wire Loop Powered: Minimal power lets instruments run directly off the active signal wire pathway.',
      'Digital Channel (HART): Overlays dynamic parameter setup and live health diagnostics over the analog loop.',
      'Universal Cheap Standard: Scalable, highly cost-effective, global format, and dead-simple to wire across kilometers.'
    ],
    disadvantages: [
      'Ground Loop Noise: Vulnered by differential voltage currents if sharing non-isolated return paths.',
      'Vulnerable to EMI: Lower current loop picks up high AC induction if cables are not properly shielded/grounded.',
      'Single Value Restrict: Purely points-to-point and physically restricted to exactly one process reading.'
    ]
  }
];

export const SUMMARY_CARDS = [
  {
    title: 'FAULT RESOLVED',
    description: 'Signal stable at 4mA and 20mA endpoints. Verify with loop calibrator. Document fix in maintenance log.',
    icon: 'CheckCircle2',
    color: 'text-green-500',
    bgColor: 'bg-green-500/5',
    borderColor: 'border-green-500/20'
  },
  {
    title: 'RECALIBRATION NEEDED',
    description: 'Instrument functional but trim has drifted. Perform zero + span trim via HART against reference standard.',
    icon: 'Settings',
    color: 'text-orange-500',
    bgColor: 'bg-orange-500/5',
    borderColor: 'border-orange-500/20'
  },
  {
    title: 'REPLACEMENT REQUIRED',
    description: 'Hardware failure confirmed. Isolate loop, raise work order, swap transmitter. Return failed unit for bench test.',
    icon: 'X',
    color: 'text-red-500',
    bgColor: 'bg-red-500/5',
    borderColor: 'border-red-500/20'
  }
];

export const KNOWLEDGE_TOPICS: KnowledgeTopic[] = [
  {
    id: 'control-loops',
    title: 'Control Loops',
    description: 'The fundamental building block of industrial automation. It maintains a process variable at a desired setpoint.',
    icon: 'RefreshCw',
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    details: [
      { label: 'Open Loop', content: 'No feedback. The controller sends a signal but doesn\'t check the result (e.g., a simple timer).' },
      { label: 'Closed Loop', content: 'Uses feedback to adjust the process continuously (e.g., a thermostat).' }
    ]
  },
  {
    id: 'instrument-types',
    title: 'Instrument Roles',
    description: 'Understanding the chain of command from the physical process to the digital controller.',
    icon: 'Layers',
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    details: [
      { label: 'Sensor', content: 'Detects the physical parameter (Pressure, Temp, Flow).' },
      { label: 'Transmitter', content: 'Converts sensor signal to standard 4-20mA or digital signal.' },
      { label: 'Controller', content: 'The brain (PLC/DCS) that decides the action based on Setpoint.' }
    ]
  },
  {
    id: 'terminologies',
    title: 'Key Terminology',
    description: 'Essential acronyms every I&C engineer must know.',
    icon: 'BookOpen',
    color: 'text-teal-600',
    bgColor: 'bg-teal-50',
    details: [
      { label: 'PV / SV', content: 'Process Variable (actual) vs Setpoint Variable (target).' },
      { label: 'PLC', content: 'Programmable Logic Controller — for discrete & fast control.' },
      { label: 'DCS', content: 'Distributed Control System — for large-scale continuous processes.' }
    ]
  }
];

export const CONTROL_LOOP_STEPS: ControlLoopStep[] = [
  {
    id: 'process',
    name: 'The Process',
    role: 'Physical Reality',
    description: 'The actual entity being controlled, like water in a tank or steam in a pipe.',
    example: 'Water Level'
  },
  {
    id: 'measurement',
    name: 'Measurement',
    role: 'The Senses',
    description: 'Sensors and transmitters observe the process and report the value.',
    example: 'Level Transmitter'
  },
  {
    id: 'decision',
    name: 'Decision',
    role: 'The Brain',
    description: 'The controller compares the measurement to the Setpoint and calculates the error.',
    example: 'PLC / PID Loop'
  },
  {
    id: 'actuation',
    name: 'Actuation',
    role: 'The Muscle',
    description: 'Final Control Elements (FCE) like valves or motors change the process state.',
    example: 'Control Valve'
  }
];

export const CALIBRATION_PROTOCOL: CalibrationProtocol = {
  title: 'TEMPERATURE TRANSMITTER CALIBRATION PROCESS',
  purpose: 'To ensure that the temperature transmitter measures accurately and provides correct 4–20 mA output.',
  requiredEquipment: [
    'Temperature Calibrator / RTD Simulator',
    'Multimeter (mA)',
    '24V DC Power Supply',
    'HART Communicator (Optional)'
  ],
  steps: [
    {
      id: 1,
      title: 'VISUAL INSPECTION',
      description: 'Perform a physical check of the unit before powering. Inspect for any physical damage that may affect measurement accuracy.',
      checklist: ['Check for loose terminals', 'Check for damaged wiring', 'Check for corrosion', 'Check for physical damage'],
      target: 'A damaged transmitter may give inaccurate readings.',
      technicalCommentary: 'Physical integrity is the foundation of measurement. Loose terminals create micro-voltage drops that introduce offsets into the 4-20mA signal.'
    },
    {
      id: 2,
      title: 'APPLY INPUT SIGNAL',
      description: 'Apply temperature using calibrator / simulator. Verify the output follows the expected current range.',
      technicalCommentary: 'The simulator must be set to the specific RTD type (e.g., Pt100 DIN) to match the transmitter configuration. A mismatch here will cause a non-linear scaling error.',
      table: {
        headers: ['Temperature (°C)', 'Expected Output (mA)'],
        rows: [
          ['0', '4.00'],
          ['25', '8.00'],
          ['50', '12.00'],
          ['75', '16.00'],
          ['100', '20.00']
        ]
      },
      target: 'Example Range: 0 °C to 100 °C = 4 to 20 mA'
    },
    {
      id: 3,
      title: 'OUTPUT VERIFICATION',
      description: 'Check transmitter output current using multimeter. Compare the applied temperature to the actual output current.',
      checklist: ['Compare applied temperature', 'Compare actual output current'],
      technicalCommentary: 'Use a multimeter with at least 4.5 digits of resolution. Internal resistance of the meter must be accounted for if the loop power is near the minimum operating voltage.'
    },
    {
      id: 4,
      title: 'ZERO ADJUSTMENT',
      description: 'Apply minimum input (0 °C). Output should be exactly 4.00 mA. If incorrect, adjust ZERO setting.',
      target: 'Target: 4.00 mA',
      technicalCommentary: 'Zero adjustment shifts the entire curve. It corrects for constant offsets caused by cable resistance or component aging.'
    },
    {
      id: 5,
      title: 'SPAN ADJUSTMENT',
      description: 'Apply maximum input (100 °C). Output should be exactly 20.00 mA. If incorrect, adjust SPAN setting.',
      target: 'Target: 20.00 mA',
      technicalCommentary: 'Span adjustment changes the slope (gain) of the transfer function. Always re-check Zero after adjusting Span as they are often interactive in analog circuits.'
    },
    {
      id: 6,
      title: 'MID-POINT CHECKING',
      description: 'Check intermediate points (25%, 50%, 75%) to confirm transmitter linearity across the full range.',
      technicalCommentary: 'Non-linearity often indicates internal hardware degradation or A/D converter issues. Linear transmitters should ideally show <0.1% error at 50% span.',
      table: {
        headers: ['Temperature (°C)', 'Expected Output (mA)', 'Check (v)'],
        rows: [
          ['25', '8.00', ''],
          ['50', '12.00', ''],
          ['75', '16.00', '']
        ]
      },
      target: 'This confirms transmitter linearity.'
    }
  ],
  commonErrors: [
    { issue: 'Wrong Wiring / Polarity', description: 'No output or wrong reading' },
    { issue: 'Incorrect Range Setting', description: 'Incorrect 4–20 mA output' },
    { issue: 'Loose Connections', description: 'Fluctuating readings' },
    { issue: 'No Stabilization Time', description: 'Incorrect calibration' },
    { issue: 'Damaged Sensor / Input', description: 'Permanent measurement error' }
  ],
  finalDecision: [
    {
      status: 'WITHIN TOLERANCE',
      description: 'Transmitter is acceptable for use.',
      isOk: true
    },
    {
      status: 'OUTSIDE TOLERANCE',
      description: 'Recalibration or replacement is required.',
      isOk: false
    }
  ],
  fieldNotes: [
    { topic: 'Linearity', note: 'Linearity is confirmed when the output at 50% input is exactly 12.00 mA (or within ±0.05 mA tolerance).' },
    { topic: 'HART Trim', note: 'If digital communication is available, a "D/A Trim" should be performed before manual Zero/Span adjustment.' },
    { topic: 'Damping', note: 'Ensure damping is set to 0.0 seconds during calibration to ensure instant response to input changes.' },
    { topic: 'Ambient Temp', note: 'Calibration should be performed in a stable ambient environment (typically 20°C - 25°C) for best results.' }
  ]
};

export const LOOP_DISTANCE_DATA: LoopDistanceData = {
  title: 'HOW FAR CAN A 4 - 20 mA SIGNAL TRAVEL RELIABLY?',
  summary: 'The 4 - 20 mA signal can be transmitted over long distances, limited primarily by the loop resistance and the supply voltage.',
  maxDistanceEstimate: 'In most industrial settings using standard 18 AWG or 16 AWG wiring, the 4 - 20 mA signal can travel several kilometers (up to 5 km), provided the minimum voltage requirements are met.',
  details: 'Typical 4 - 20 mA Loop consisting of Transmitter, Receiver (PLC/DCS/Indicator), and Cable.',
  factors: [
    {
      id: 1,
      title: 'LOOP RESISTANCE (RL)',
      description: 'The total loop resistance includes cable resistance, receiver input impedance, intrinsic safety barriers, and any additional series devices. Higher resistance increases voltage drop across the loop.',
      formula: 'ΔV = I × RL',
      formulaLabel: 'VOLTAGE DROP',
      variables: [
        { label: 'ΔV', desc: 'Voltage Drop (V)' },
        { label: 'I', desc: 'Loop Current (A)' },
        { label: 'RL', desc: 'Total Loop Resistance (Ω)' }
      ],
      icon: 'Activity'
    },
    {
      id: 2,
      title: 'SUPPLY VOLTAGE (VS)',
      description: 'The available supply voltage must remain high enough for the transmitter to operate correctly. The maximum allowable loop resistance is calculated by:',
      formula: 'RL(max) = (VS - Vmin) / 0.02',
      formulaLabel: 'MAXIMUM ALLOWABLE LOOP RESISTANCE',
      variables: [
        { label: 'VS', desc: 'Supply Voltage (V)' },
        { label: 'Vmin', desc: 'Minimum Transmitter Operating Voltage (V)' },
        { label: '0.02 A', desc: '20 mA Maximum Loop Current' }
      ],
      icon: 'Zap'
    },
    {
      id: 3,
      title: 'CABLE CHARACTERISTICS',
      description: 'Wire gauge directly affects resistance per meter. Lower resistance cables such as 18 AWG or 16 AWG are commonly preferred for long-distance transmission.',
      variables: [
        { label: '18 AWG / 16 AWG', desc: 'Lower resistance for longer distances' },
        { label: 'Shielded Pair', desc: 'Ground properly to minimize interference' },
        { label: 'Low Capacitance', desc: 'Good practices reduce noise' }
      ],
      icon: 'Wind'
    }
  ],
  cableTips: [
    'Use lower resistance cable (18 AWG or 16 AWG) for longer distances.',
    'Use shielded twisted-pair cable and ground the shield properly.',
    'Lower capacitance and good installation practices reduce noise and ensure reliability.'
  ],
  practicalInsight: 'A properly engineered 4 - 20 mA loop is highly robust against electrical noise, making it the industry standard for process instrumentation in oil & gas, power plants, water treatment, and manufacturing facilities.'
};

export const CISCO_SWITCH_COMMANDS: CiscoCommand[] = [
  // BASIC LEVEL
  {
    category: 'Basic',
    topic: 'Session & Mode',
    syntax: 'enable',
    desc: 'Enter privileged EXEC mode (#) to unlock diagnostic and change commands.',
    simulatedOutput: 'Switch#',
    expectedStateAfter: 'privileged'
  },
  {
    category: 'Basic',
    topic: 'Session & Mode',
    syntax: 'configure terminal',
    desc: 'Enter global configuration mode to modify running configs.',
    simulatedOutput: 'Enter configuration commands, one per line. End with CNTL/Z.\nSwitch(config)#',
    expectedStateAfter: 'config'
  },
  {
    category: 'Basic',
    topic: 'Session & Mode',
    syntax: 'disable',
    desc: 'Exit privileged EXEC mode back to read-only user EXEC mode (Switch>).',
    simulatedOutput: 'Switch>',
    expectedStateAfter: 'user'
  },
  {
    category: 'Basic',
    topic: 'Session & Mode',
    syntax: 'exit',
    desc: 'Go up exactly one configuration tier or terminate terminal session.',
    simulatedOutput: 'Switch#',
    expectedStateAfter: 'privileged'
  },
  // VIEW CONFIG
  {
    category: 'Basic',
    topic: 'View Configuration',
    syntax: 'show running-config',
    desc: 'Display active volatile configurations currently active in high-speed RAM.',
    simulatedOutput: `Building configuration...\ncurrent config : 1240 bytes\n!\nhostname SW-CORE\nenable secret 5 $1$mERr$hx5rJG7\nvlan 10\n name MANAGEMENT\n!\ninterface FastEthernet0/1\n switchport mode access\n switchport access vlan 10\n!`
  },
  {
    category: 'Basic',
    topic: 'View Configuration',
    syntax: 'show startup-config',
    desc: 'Show saved boot configurations loaded from NVRAM on cold swap cycles.',
    simulatedOutput: 'Using 1240 bytes\n!\nboot-start-marker\nhostname SW-CORE\n!'
  },
  {
    category: 'Basic',
    topic: 'View Configuration',
    syntax: 'show version',
    desc: 'Display system boot timers, active IOS software versions, and hardware serial specs.',
    simulatedOutput: 'Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.2(2)E6\nUptime is 4 weeks, 2 days, 1 hour\nProcessor board ID FOC1437Y48W\n24 FastEthernet interfaces\n2 Gigabit Ethernet interfaces'
  },
  {
    category: 'Basic',
    topic: 'View Configuration',
    syntax: 'show ip interface brief',
    desc: 'Output highly scannable status report of all IPs, links, and operational layers.',
    simulatedOutput: 'Interface              IP-Address      OK? Method Status                Protocol\nFastEthernet0/1        unassigned      YES unset  up                    up\nFastEthernet0/2        unassigned      YES unset  down                  down\nGigabitEthernet0/1     unassigned      YES unset  up                    up\nVlan10                 192.168.10.1    YES manual up                    up'
  },
  {
    category: 'Basic',
    topic: 'View Configuration',
    syntax: 'show vlan brief',
    desc: 'Exhaustive listing of all virtual LANs existing on switch with physical port bindings.',
    simulatedOutput: 'VLAN Name                             Status    Ports\n---- -------------------------------- --------- -------------------------------\n1    default                          active    Fa0/2, Fa0/3, Gi0/2\n10   MANAGEMENT                       active    Fa0/1\n20   USERS                            active    '
  },
  // SAVE & RELOAD
  {
    category: 'Basic',
    topic: 'Save & Reload',
    syntax: 'write memory',
    desc: 'Write the active configuration file immediately into local non-volatile storage (NVRAM).',
    simulatedOutput: 'Building configuration...\n[OK]'
  },
  {
    category: 'Basic',
    topic: 'Save & Reload',
    syntax: 'copy running-config startup-config',
    desc: 'Standard command to save running configurations safely into local boot backup files.',
    simulatedOutput: 'Destination filename [startup-config]? \nBuilding configuration...\n[OK]'
  },
  {
    category: 'Basic',
    topic: 'Save & Reload',
    syntax: 'write erase',
    desc: 'Clear the boot-up startup configuration in NVRAM. Does not affect active RAM until reload.',
    simulatedOutput: 'Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]\n[OK]\nErase of nvram: complete'
  },
  {
    category: 'Basic',
    topic: 'Save & Reload',
    syntax: 'reload',
    desc: 'Reboot and restart the CPU, reloading the switch from NVRAM configuration templates.',
    simulatedOutput: 'Proceed with reload? [confirm]\n\nSystem restarting...\n\nPress RETURN to get started!\n\nSwitch>',
    expectedStateAfter: 'user'
  },
  // HOSTNAME & BANNER
  {
    category: 'Basic',
    topic: 'Hostname & Banner',
    syntax: 'hostname SW-CORE',
    desc: 'Set the device system identification name to "SW-CORE" in global config mode.',
    simulatedOutput: 'SW-CORE(config)#'
  },
  {
    category: 'Basic',
    topic: 'Hostname & Banner',
    syntax: 'banner motd # Authorized access only! #',
    desc: 'Create highly visible security warning banner that prints immediately before log-in.',
    simulatedOutput: 'SW-CORE(config)#'
  },
  // PASSWORDS & SECURITY
  {
    category: 'Basic',
    topic: 'Passwords & Security',
    syntax: 'enable secret Cisco@123',
    desc: 'Define MD5 encrypted super-administrator password to enter privileged shells.',
    simulatedOutput: 'SW-CORE(config)#'
  },
  {
    category: 'Basic',
    topic: 'Passwords & Security',
    syntax: 'service password-encryption',
    desc: 'Actively encrypt all stored cleartext authentication lines on screen for security.',
    simulatedOutput: 'SW-CORE(config)#'
  },
  {
    category: 'Basic',
    topic: 'Passwords & Security',
    syntax: 'line con 0',
    desc: 'Configure administrative security properties for the direct hardware console input port.',
    simulatedOutput: 'SW-CORE(config-line)#'
  },

  // INTERMEDIATE LEVEL
  // VLAN CONFIG
  {
    category: 'Intermediate',
    topic: 'VLAN Configuration',
    syntax: 'vlan 10',
    desc: 'Provision virtual segment ID 10 in the local hardware broadcast VLAN database.',
    simulatedOutput: 'SW-CORE(config-vlan)#'
  },
  {
    category: 'Intermediate',
    topic: 'VLAN Configuration',
    syntax: 'name MANAGEMENT',
    desc: 'Assign an administrative name label to the current active VLAN partition.',
    simulatedOutput: 'SW-CORE(config-vlan)#'
  },
  {
    category: 'Intermediate',
    topic: 'VLAN Configuration',
    syntax: 'switchport mode access',
    desc: 'Configure interface to strictly carry exactly one VLAN (dedicated host connection).',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'VLAN Configuration',
    syntax: 'switchport access vlan 10',
    desc: 'Physically route all access traffic entering this interface onto designated VLAN 10.',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'VLAN Configuration',
    syntax: 'switchport mode trunk',
    desc: 'Configure interface as multiplexed high-capacity trunk carrying multiple tagged VLANs.',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'VLAN Configuration',
    syntax: 'switchport trunk allowed vlan 10,20,30',
    desc: 'Prune trunk line to carry only specific allowed digital broadcast tags, reducing noise.',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'VLAN Configuration',
    syntax: 'interface vlan 10',
    desc: 'Create or enter Layer 3 Switch Virtual Interface (SVI) target for management access.',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'VLAN Configuration',
    syntax: 'ip address 192.168.10.1 255.255.255.0',
    desc: 'Bind structural administrative IP to SVI router sub-interface on the network.',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'VLAN Configuration',
    syntax: 'no shutdown',
    desc: 'Manually force interface out of administratively disabled mode into the active live state.',
    simulatedOutput: 'LINK-5-CHANGED: Interface Vlan10, changed state to up\nLINEPROTO-5-UPDOWN: Line protocol on Interface Vlan10, changed state to up'
  },
  // STP
  {
    category: 'Intermediate',
    topic: 'Spanning Tree Protocol (STP)',
    syntax: 'spanning-tree mode rapid-pvst',
    desc: 'Set the device global active spanning tree algorithm to modern rapid converging format.',
    simulatedOutput: 'SW-CORE(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'Spanning Tree Protocol (STP)',
    syntax: 'spanning-tree vlan 10 priority 4096',
    desc: 'Manually force bridge priority value down to 4096, guaranteeing root bridge role for VLAN 10.',
    simulatedOutput: 'SW-CORE(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'Spanning Tree Protocol (STP)',
    syntax: 'spanning-tree portfast',
    desc: 'Configure edge port to bypass Listening/Learning loops, allowing immediate connection up.',
    simulatedOutput: '%WARNING: portfast should only be enabled on ports connected to a single host.\nSW-CORE(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'Spanning Tree Protocol (STP)',
    syntax: 'spanning-tree bpduguard enable',
    desc: 'Force-shutdown port immediately if rogue switches are hot-swapped onto edge lines.',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  // PORT SECURITY
  {
    category: 'Intermediate',
    topic: 'Port Security',
    syntax: 'switchport port-security',
    desc: 'Activate local hardware frame checks to intercept unmapped MAC addresses.',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'Port Security',
    syntax: 'switchport port-security maximum 2',
    desc: 'Limit interface association buffer up to exactly two registered physical devices.',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'Port Security',
    syntax: 'switchport port-security violation restrict',
    desc: 'Block unauthorized frames and increment warning counters without shutting down wire completely.',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'Port Security',
    syntax: 'switchport port-security mac-address sticky',
    desc: 'Convert dynamically discovered MAC addresses to persistent configuration parameters.',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  // SSH ACCESS
  {
    category: 'Intermediate',
    topic: 'SSH Remote Access',
    syntax: 'ip domain-name lab.local',
    desc: 'Define local administrative DNS root namespace required for SSH cryptokeys.',
    simulatedOutput: 'SW-CORE(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'SSH Remote Access',
    syntax: 'crypto key generate rsa modulus 2048',
    desc: 'Synthesize highly secure export-restricted 2048-bit RSA keys for terminal encryption.',
    simulatedOutput: 'The name for the keys will be: SW-CORE.lab.local\n% Generating 2048 bit RSA keys, keys will be non-exportable...\n[OK]'
  },
  {
    category: 'Intermediate',
    topic: 'SSH Remote Access',
    syntax: 'ip ssh version 2',
    desc: 'Deactivate weak default SSHv1 protocol entirely, forcing cryptographic strength.',
    simulatedOutput: 'SW-CORE(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'SSH Remote Access',
    syntax: 'username admin privilege 15 secret Admin@Pass',
    desc: 'Create secure system-wide console credentials local log-in checks.',
    simulatedOutput: 'SW-CORE(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'SSH Remote Access',
    syntax: 'transport input ssh',
    desc: 'Surgical protection limiting port access to cryptographically protected terminal links.',
    simulatedOutput: 'SW-CORE(config-line)#'
  },
  {
    category: 'Intermediate',
    topic: 'SSH Remote Access',
    syntax: 'login local',
    desc: 'Direct auxiliary line listeners to query internal credentials table upon remote connection.',
    simulatedOutput: 'SW-CORE(config-line)#'
  },
  // ETHERCHANNEL
  {
    category: 'Intermediate',
    topic: 'EtherChannel (LACP)',
    syntax: 'interface range gi0/1 - 2',
    desc: 'Batch-configure dual physical ports collectively to accelerate setup operations.',
    simulatedOutput: 'SW-CORE(config-if-range)#'
  },
  {
    category: 'Intermediate',
    topic: 'EtherChannel (LACP)',
    syntax: 'channel-group 1 mode active',
    desc: 'Agglomerate physical wires into a virtual LACP channel dynamically.',
    simulatedOutput: 'Creating a port-channel interface Port-channel 1\nSW-CORE(config-if-range)#'
  },
  {
    category: 'Intermediate',
    topic: 'EtherChannel (LACP)',
    syntax: 'interface port-channel 1',
    desc: 'Configure aggregate logical port-channel characteristics (like trunks or VLAN limits).',
    simulatedOutput: 'SW-CORE(config-if)#'
  },
  // DHCP SNOOPING
  {
    category: 'Intermediate',
    topic: 'DHCP Snooping',
    syntax: 'ip dhcp snooping',
    desc: 'Enable core security checks to inspect DHCP responses before forwarding.',
    simulatedOutput: 'SW-CORE(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'DHCP Snooping',
    syntax: 'ip dhcp snooping vlan 10,20',
    desc: 'Apply snooping protection selectively on user/PLC network domains.',
    simulatedOutput: 'SW-CORE(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'DHCP Snooping',
    syntax: 'ip dhcp snooping trust',
    desc: 'Exempt port from scrutiny, allowing down-link DHCP offers to flow outward safely.',
    simulatedOutput: 'SW-CORE(config-if)#'
  }
];

export const CISCO_FIREWALL_COMMANDS: CiscoCommand[] = [
  // BASIC LEVEL
  {
    category: 'Basic',
    topic: 'Session & Mode',
    syntax: 'enable',
    desc: 'Enter privileged EXEC mode on ASA to run diagnostic checks and configs.',
    simulatedOutput: 'ciscoasa#',
    expectedStateAfter: 'privileged'
  },
  {
    category: 'Basic',
    topic: 'Session & Mode',
    syntax: 'configure terminal',
    desc: 'Enter global configuration mode to modify security policies and parameters.',
    simulatedOutput: 'ciscoasa(config)#',
    expectedStateAfter: 'config'
  },
  // VIEW & VERIFY
  {
    category: 'Basic',
    topic: 'View & Verify',
    syntax: 'show running-config',
    desc: 'Full read display of active security rules and operational parameters.',
    simulatedOutput: 'ASA Version 9.16(1)\n!\nhostname ciscoasa\nnames\n!\ninterface GigabitEthernet0/0\n nameif outside\n security-level 0\n ip address 203.0.113.1 255.255.255.0\n!\ninterface GigabitEthernet0/1\n nameif inside\n security-level 100\n ip address 192.168.1.1 255.255.255.0'
  },
  {
    category: 'Basic',
    topic: 'View & Verify',
    syntax: 'show interface ip brief',
    desc: 'Show a diagnostic summary of physical ports, IPs, subnet sizes, and security zones.',
    simulatedOutput: 'Interface                  IP-Address      OK? Method Status                Protocol\nGigabitEthernet0/0         203.0.113.1     YES manual up                    up\nGigabitEthernet0/1         192.168.1.1     YES manual up                    up\nInternal-Data0/0           unassigned      YES unset  up                    up'
  },
  {
    category: 'Basic',
    topic: 'View & Verify',
    syntax: 'show xlate',
    desc: 'Display active network translation sessions mapping inside IPs to public pools.',
    simulatedOutput: '1 in use, 3 most-used\nPAT Global 203.0.113.1(1024) Local 192.168.1.50(3854) NetType: Dynamic'
  },
  {
    category: 'Basic',
    topic: 'View & Verify',
    syntax: 'show conn',
    desc: 'Display current live protocol sockets currently passing through stateful tracking engine.',
    simulatedOutput: '4 active connections, 12 max\nTCP outside 203.0.113.84:443 inside 192.168.1.50:51224, idle 0:00:12, bytes 14382, flags UIO'
  },
  {
    category: 'Basic',
    topic: 'View & Verify',
    syntax: 'show access-list',
    desc: 'Display security rules and audit counters monitoring hits per rule.',
    simulatedOutput: 'access-list OUTSIDE-IN; 3 elements; name hash: 0x93bf11\n  access-list OUTSIDE-IN line 1 extended permit tcp any host 192.168.1.10 eq 80 (hitcnt=1423)\n  access-list OUTSIDE-IN line 2 extended permit tcp any host 192.168.1.10 eq 443 (hitcnt=69542)\n  access-list OUTSIDE-IN line 3 extended deny ip any any (hitcnt=85)'
  },
  // INTERFACE CONFIG
  {
    category: 'Basic',
    topic: 'Interface Configuration',
    syntax: 'nameif outside',
    desc: 'Assign administrative label to port, initializing safety zones.',
    simulatedOutput: 'ciscoasa(config-if)#\nINFO: Security level for "outside" set to 0 by default.'
  },
  {
    category: 'Basic',
    topic: 'Interface Configuration',
    syntax: 'security-level 0',
    desc: 'Enforce external zero reliance zone behavior. Standard level for untrusted networks.',
    simulatedOutput: 'ciscoasa(config-if)#'
  },
  {
    category: 'Basic',
    topic: 'Interface Configuration',
    syntax: 'nameif inside',
    desc: 'Assign internal administrative label, activating protected zone behavior.',
    simulatedOutput: 'ciscoasa(config-if)#\nINFO: Security level for "inside" set to 100 by default.'
  },
  {
    category: 'Basic',
    topic: 'Interface Configuration',
    syntax: 'security-level 100',
    desc: 'Set maximum confidence (100) on inside interface. Implicitly passes toward lower zones.',
    simulatedOutput: 'ciscoasa(config-if)#'
  },
  {
    category: 'Basic',
    topic: 'Interface Configuration',
    syntax: 'ip address 203.0.113.1 255.255.255.0',
    desc: 'Apply static operational IP credentials directly to active firewall interface.',
    simulatedOutput: 'ciscoasa(config-if)#'
  },
  {
    category: 'Basic',
    topic: 'Interface Configuration',
    syntax: 'no shutdown',
    desc: 'Actively turn on port hardware interface and listen for transit pulses.',
    simulatedOutput: 'ciscoasa(config-if)#'
  },
  // DEFAULT ROUTE & SAVE
  {
    category: 'Basic',
    topic: 'Default Route & Save',
    syntax: 'route outside 0.0.0.0 0.0.0.0 203.0.113.254',
    desc: 'Designate upstream ISP gatekeeper destination as general next-hop route.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  {
    category: 'Basic',
    topic: 'Default Route & Save',
    syntax: 'write memory',
    desc: 'Save active configuration changes to non-volatile local storage on firewall flash.',
    simulatedOutput: 'Crypting active config...\n[OK]'
  },

  // INTERMEDIATE LEVEL
  // NAT PAT
  {
    category: 'Intermediate',
    topic: 'NAT-PAT (Dynamic)',
    syntax: 'object network INSIDE-NET',
    desc: 'Create logical network block identifier for internal addresses.',
    simulatedOutput: 'ciscoasa(config-network-object)#'
  },
  {
    category: 'Intermediate',
    topic: 'NAT-PAT (Dynamic)',
    syntax: 'subnet 192.168.1.0 255.255.255.0',
    desc: 'Bind internal IP block scope to network definitions on the firewall.',
    simulatedOutput: 'ciscoasa(config-network-object)#'
  },
  {
    category: 'Intermediate',
    topic: 'NAT-PAT (Dynamic)',
    syntax: 'nat (inside,outside) dynamic interface',
    desc: 'Force LAN clients to share outside IP utilizing dynamic port translations (PAT).',
    simulatedOutput: 'ciscoasa(config-network-object)#'
  },
  // NAT STATIC
  {
    category: 'Intermediate',
    topic: 'NAT-Static (1-to-1)',
    syntax: 'object network WEB-SERVER',
    desc: 'Initialize specialized single-address profile target for static mapping.',
    simulatedOutput: 'ciscoasa(config-network-object)#'
  },
  {
    category: 'Intermediate',
    topic: 'NAT-Static (1-to-1)',
    syntax: 'host 192.168.1.10',
    desc: 'Formally focus network parameter strictly on static internal IP.',
    simulatedOutput: 'ciscoasa(config-network-object)#'
  },
  {
    category: 'Intermediate',
    topic: 'NAT-Static (1-to-1)',
    syntax: 'nat (inside,outside) static 203.0.113.10',
    desc: 'Permanently link external public IP to specific server, allowing unsolicited inflows.',
    simulatedOutput: 'ciscoasa(config-network-object)#'
  },
  // ACL
  {
    category: 'Intermediate',
    topic: 'ACL (Access Control List)',
    syntax: 'access-list OUTSIDE-IN extended permit tcp any host 192.168.1.10 eq 80',
    desc: 'Allow incoming traffic from any source globally to server on TCP HTTP port 80.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'ACL (Access Control List)',
    syntax: 'access-list OUTSIDE-IN extended permit tcp any host 192.168.1.10 eq 443',
    desc: 'Provide public access specifically to secure SSL terminal server at port 443.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'ACL (Access Control List)',
    syntax: 'access-list OUTSIDE-IN extended deny ip any any log',
    desc: 'Explicit deny of any remaining traffic, triggering security log alerts on violation.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'ACL (Access Control List)',
    syntax: 'access-group OUTSIDE-IN in interface outside',
    desc: 'Apply ruleset to filter packets entering the firewall from the internet.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  // OBJECT GROUPS
  {
    category: 'Intermediate',
    topic: 'Object Groups (Clean ACLs)',
    syntax: 'object-group network TRUSTED-HOSTS',
    desc: 'Create secure address grouping container to bundle multiple safe management IPs.',
    simulatedOutput: 'ciscoasa(config-network-object-group)#'
  },
  {
    category: 'Intermediate',
    topic: 'Object Groups (Clean ACLs)',
    syntax: 'network-object host 192.168.1.50',
    desc: 'Insert single target host IP into the active permission group.',
    simulatedOutput: 'ciscoasa(config-network-object-group)#'
  },
  {
    category: 'Intermediate',
    topic: 'Object Groups (Clean ACLs)',
    syntax: 'access-list INSIDE-IN extended permit ip object-group TRUSTED-HOSTS any',
    desc: 'Allow packets originating from the trusted host group to egress toward any destination.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  // DHCP SERVER
  {
    category: 'Intermediate',
    topic: 'DHCP Server',
    syntax: 'dhcpd address 192.168.1.100-192.168.1.200 inside',
    desc: 'Setup lease address boundaries for internal dynamic clients.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'DHCP Server',
    syntax: 'dhcpd dns 8.8.8.8 8.8.4.4',
    desc: 'Configure DNS addresses to dispatch on request.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'DHCP Server',
    syntax: 'dhcpd enable inside',
    desc: 'Fire up active dhcpd listener daemon on the internal networks inside face.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  // VPN IKEV1
  {
    category: 'Intermediate',
    topic: 'Site-to-Site VPN (IKEv1)',
    syntax: 'crypto isakmp policy 10',
    desc: 'Define initial Stage 1 key negotiation policy profiles.',
    simulatedOutput: 'ciscoasa(config-isakmp-policy)#'
  },
  {
    category: 'Intermediate',
    topic: 'Site-to-Site VPN (IKEv1)',
    syntax: 'authentication pre-share',
    desc: 'Employ low overhead pre-shared string passwords context validation standard.',
    simulatedOutput: 'ciscoasa(config-isakmp-policy)#'
  },
  {
    category: 'Intermediate',
    topic: 'Site-to-Site VPN (IKEv1)',
    syntax: 'encryption aes-256',
    desc: 'Set session symmetric data cipher to standard AES 256-bit encryption.',
    simulatedOutput: 'ciscoasa(config-isakmp-policy)#'
  },
  {
    category: 'Intermediate',
    topic: 'Site-to-Site VPN (IKEv1)',
    syntax: 'hash sha',
    desc: 'Set integrity checking hash to secure SHA format.',
    simulatedOutput: 'ciscoasa(config-isakmp-policy)#'
  },
  {
    category: 'Intermediate',
    topic: 'Site-to-Site VPN (IKEv1)',
    syntax: 'group 5',
    desc: 'Choose classic Diffie-Hellman Group 5 for cryptokey generation.',
    simulatedOutput: 'ciscoasa(config-isakmp-policy)#'
  },
  {
    category: 'Intermediate',
    topic: 'Site-to-Site VPN (IKEv1)',
    syntax: 'tunnel-group 203.0.113.50 type ipsec-l2l',
    desc: 'Provision target profile template linking firewall cryptographically with remote router.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'Site-to-Site VPN (IKEv1)',
    syntax: 'pre-shared-key VPN@Secret',
    desc: 'Formally configure VPN secret verification password for connection.',
    simulatedOutput: 'ciscoasa(config-tunnel-ipsec)#'
  },
  // SYSLOG
  {
    category: 'Intermediate',
    topic: 'Syslog / Logging',
    syntax: 'logging enable',
    desc: 'Initialize master logging engine capabilities globally.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'Syslog / Logging',
    syntax: 'logging host inside 192.168.1.200',
    desc: 'Direct warning messages immediately to external Syslog logging server.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'Syslog / Logging',
    syntax: 'logging trap informational',
    desc: 'Filter logs to capture level 6 (informational) alerts and above.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'Syslog / Logging',
    syntax: 'logging buffered debugging',
    desc: 'Build fine logs directly inside local RAM circular buffer for diagnostics.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  // SSH MANAGEMENT
  {
    category: 'Intermediate',
    topic: 'SSH Management',
    syntax: 'aaa authentication ssh console LOCAL',
    desc: 'Command SSH connections to consult local credential database upon connection.',
    simulatedOutput: 'ciscoasa(config)#'
  },
  {
    category: 'Intermediate',
    topic: 'SSH Management',
    syntax: 'ssh 192.168.1.0 255.255.255.0 inside',
    desc: 'Restrict administrator remote logins, admitting traffic ONLY from local inside subnet.',
    simulatedOutput: 'ciscoasa(config)#'
  }
];

export const CISCO_ROUTER_COMMANDS: CiscoCommand[] = [
  // BASIC LEVEL
  {
    category: 'Basic',
    topic: 'Session & Mode',
    syntax: 'enable',
    desc: 'Enter privileged EXEC mode (#) to unlock diagnostic and change commands.',
    simulatedOutput: 'Router#',
    expectedStateAfter: 'privileged'
  },
  {
    category: 'Basic',
    topic: 'Session & Mode',
    syntax: 'configure terminal',
    desc: 'Enter global configuration mode to modify running configs.',
    simulatedOutput: 'Enter configuration commands, one per line. End with CNTL/Z.\nRouter(config)#',
    expectedStateAfter: 'config'
  },
  {
    category: 'Basic',
    topic: 'Session & Mode',
    syntax: 'disable',
    desc: 'Exit privileged EXEC mode back to read-only user EXEC mode (Router>).',
    simulatedOutput: 'Router>',
    expectedStateAfter: 'user'
  },
  {
    category: 'Basic',
    topic: 'Session & Mode',
    syntax: 'exit',
    desc: 'Go up exactly one configuration tier or terminate terminal session.',
    simulatedOutput: 'Router#',
    expectedStateAfter: 'privileged'
  },
  // VIEW CONFIG/DIAGNOSTICS
  {
    category: 'Basic',
    topic: 'Diagnostics & Routing',
    syntax: 'show ip interface brief',
    desc: 'Output highly scannable status report of all Router interfaces, IPs, and link states.',
    simulatedOutput: 'Interface              IP-Address      OK? Method Status                Protocol\nGigabitEthernet0/0     10.0.0.1        YES manual up                    up\nGigabitEthernet0/1     unassigned      YES unset  down                  down\nSerial0/0/0            unassigned      YES unset  down                  down'
  },
  {
    category: 'Basic',
    topic: 'Diagnostics & Routing',
    syntax: 'show ip route',
    desc: 'Display current dynamic routing table, showing connected, static, and active paths.',
    simulatedOutput: 'Codes: L - local, C - connected, S - static, R - RIP, M - Mobile, B - BGP\n\nGateway of last resort is 203.0.113.1 to network 0.0.0.0\n\nS*    0.0.0.0/0 [1/0] via 203.0.113.1\nC     10.0.0.0/24 is directly connected, GigabitEthernet0/0\nL     10.0.0.1/32 is directly connected, GigabitEthernet0/0'
  },
  {
    category: 'Basic',
    topic: 'Diagnostics & Routing',
    syntax: 'show running-config',
    desc: 'Display active volatile configurations currently loaded in high-speed RAM.',
    simulatedOutput: 'Building configuration...\ncurrent config : 1420 bytes\n!\nhostname RT-GATEWAY\n!\ninterface GigabitEthernet0/0\n ip address 10.0.0.1 255.255.255.0\n duplex auto\n speed auto\n!\ninterface GigabitEthernet0/1\n no ip address\n shutdown\n!\nip route 0.0.0.0 0.0.0.0 203.0.113.1\n!'
  },
  // SAVE & RELOAD
  {
    category: 'Basic',
    topic: 'Save & Reload',
    syntax: 'write memory',
    desc: 'Write the active configuration file immediately into local non-volatile storage (NVRAM).',
    simulatedOutput: 'Building configuration...\n[OK]'
  },
  // INTERMEDIATE LEVEL
  {
    category: 'Intermediate',
    topic: 'Interface Configuration',
    syntax: 'interface gigabitethernet0/0',
    desc: 'Access configuration parameters for the fast core copper segment GigabitEthernet 0/0.',
    simulatedOutput: 'Router(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'Interface Configuration',
    syntax: 'ip address 10.0.0.1 255.255.255.0',
    desc: 'Bind static IP credentials and subnet mask to the currently focused interface slot.',
    simulatedOutput: 'Router(config-if)#'
  },
  {
    category: 'Intermediate',
    topic: 'Interface Configuration',
    syntax: 'no shutdown',
    desc: 'Acknowledge physical link signal and bring the interface UP from administrative shutdown.',
    simulatedOutput: '%LINK-5-CHANGED: Interface GigabitEthernet0/0, changed state to up'
  },
  {
    category: 'Intermediate',
    topic: 'Static Routing Paths',
    syntax: 'ip route 0.0.0.0 0.0.0.0 203.0.113.1',
    desc: 'Enforce static default route directing all out-of-subnet packets to the public ISP gateway IP.',
    simulatedOutput: 'Router(config)#'
  }
];

