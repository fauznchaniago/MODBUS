/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, 
  Wind, 
  Cpu, 
  ChevronRight, 
  Info, 
  AlertTriangle, 
  CheckCircle2, 
  Terminal,
  Search, 
  Wrench, 
  ShieldCheck,
  History,
  Activity,
  Award,
  RefreshCw,
  Settings,
  Layers,
  BookOpen,
  ArrowRight,
  MapPin,
  Menu,
  X,
  Thermometer,
  Target,
  ThumbsUp,
  AlertOctagon,
  ClipboardCheck,
  Settings2,
  FileText,
  XCircle,
  ExternalLink,
  Database,
  Server,
  Network,
  HardDrive,
  Lock,
  Key,
  Link2,
  Check,
  HelpCircle,
  FileCode,
  Globe
} from 'lucide-react';
import { TransmitterType } from './types';
import VsdSimulator from './components/VsdSimulator';
import ModbusSimulator from './components/ModbusSimulator';
import IndustrialTopology from './components/IndustrialTopology';
import { TRANSMITTER_DATA, SIGNAL_HISTORY, KNOWLEDGE_TOPICS, CONTROL_LOOP_STEPS, SUMMARY_CARDS, CALIBRATION_PROTOCOL, LOOP_DISTANCE_DATA, CISCO_SWITCH_COMMANDS, CISCO_FIREWALL_COMMANDS, CISCO_ROUTER_COMMANDS } from './constants';

export interface LabStep {
  id: number;
  text: string;
  trigger: string;
  check: (cmd: string, state: string) => boolean;
}

export interface LearningLab {
  id: string;
  title: string;
  device: string;
  difficulty: string;
  objective: string;
  steps: LabStep[];
}

export const CISCO_LEARNING_LABS: LearningLab[] = [
  {
    id: 'lab1',
    title: 'Lab 1: Initial Security & Switch Warmup',
    device: 'switch',
    difficulty: 'Basic',
    objective: 'Gain fundamental command of Cisco IOS executive states, configure device hostname identifiers, and lock down secure logins.',
    steps: [
      { id: 0, text: 'Elevate into Privileged EXEC mode (Type "enable")', trigger: 'Enter privileged mode', check: (cmd, state) => state === 'privileged' },
      { id: 1, text: 'Enter Global Configuration session (Type "configure terminal" or "conf t")', trigger: 'Enter global config mode', check: (cmd, state) => state === 'config' },
      { id: 2, text: 'Rename switch node to "SW-CORE" (Type "hostname SW-CORE")', trigger: 'Change hostname to SW-CORE', check: (cmd) => /hostname\s+SW-CORE/i.test(cmd) },
      { id: 3, text: 'Configure admin login passkey standard "Cisco@123" (Type "enable secret Cisco@123")', trigger: 'Configure enable secret password', check: (cmd) => /enable\s+secret\s+Cisco@123/i.test(cmd) },
      { id: 4, text: 'Write active run configs persistently to NVRAM boot configurations (Type "write memory" or "copy running-config startup-config")', trigger: 'Commit active changes to NVRAM', check: (cmd) => /write\s+memory|wr\s+mem|copy\s+running-config/i.test(cmd) }
    ]
  },
  {
    id: 'lab2',
    title: 'Lab 2: Switch VLAN Segments & Interface Security',
    device: 'switch',
    difficulty: 'Intermediate',
    objective: 'Partition physical LAN structures into logical VLAN scopes and protect ingress FastEthernet ports via port security rules.',
    steps: [
      { id: 0, text: 'Go into Global Configuration mode (Type "configure terminal")', trigger: 'Enter global config', check: (cmd, state) => state === 'config' },
      { id: 1, text: 'Initialize client VLAN segment index 40 (Type "vlan 40")', trigger: 'Create active VLAN 40', check: (cmd, state) => state === 'config-vlan' || /vlan\s+40/i.test(cmd) },
      { id: 2, text: 'Name the VLAN "SCADA_SYSTEM" (Type "name SCADA_SYSTEM" while inside VLAN config)', trigger: 'Name VLAN SCADA_SYSTEM', check: (cmd) => /name\s+SCADA_SYSTEM/i.test(cmd) },
      { id: 3, text: 'Focus console scope on interface "FastEthernet 0/1" (Type "interface fastethernet0/1" or "int fa0/1")', trigger: 'Access FastEthernet0/1 interface scope', check: (cmd, state) => state === 'config-if' || /interface\s+fastethernet0\/1|int\s+fa0\/1/i.test(cmd) },
      { id: 4, text: 'Enforce hardware MAC lock list rule protection (Type "switchport port-security")', trigger: 'Enable active switchport port-security', check: (cmd) => /switchport\s+port-security/i.test(cmd) }
    ]
  },
  {
    id: 'lab3',
    title: 'Lab 3: ASA Firewall Topology Setup',
    device: 'firewall',
    difficulty: 'Basic',
    objective: 'Identify safety trust sectors on Cisco Adaptive Security Appliances and set static gateway interface parameters.',
    steps: [
      { id: 0, text: 'Verify firewall is in Global Configuration mode (Type "configure terminal")', trigger: 'Enter configuration state', check: (cmd, state) => state === 'config' },
      { id: 1, text: 'Select physical GigEthernet interface 0/1 and assign trust zone "inside" (Type "interface gigabitethernet0/1" then "nameif inside")', trigger: 'Set inside zone nameif inside', check: (cmd) => /nameif\s+inside/i.test(cmd) },
      { id: 2, text: 'Enforce absolute trust security level 100 (Type "security-level 100")', trigger: 'Enforce trust security-level 100', check: (cmd) => /security-level\s+100/i.test(cmd) },
      { id: 3, text: 'Assign static network IP address "192.168.1.1 255.255.255.0" (Type "ip address 192.168.1.1 255.255.255.0")', trigger: 'Assign static interface IP address', check: (cmd) => /ip\s+address\s+192\.168\.1\.1\s+255\.255\.255\.0/i.test(cmd) },
      { id: 4, text: 'Turn hardware socket online (Type "no shutdown" to enable interface link)', trigger: 'Enable hardware link via no shutdown', check: (cmd) => /no\s+shutdown/i.test(cmd) }
    ]
  },
  {
    id: 'lab4',
    title: 'Lab 4: NAT Gateway & Address Group Policies',
    device: 'firewall',
    difficulty: 'Intermediate',
    objective: 'Deploy stateful NAT rule pools to pass LAN client traffic safely toward internet addresses without public disclosure.',
    steps: [
      { id: 0, text: 'Access network configuration group named "INSIDE-NET" (Type "object network INSIDE-NET" from config mode)', trigger: 'Access object network INSIDE-NET segment', check: (cmd, state) => state === 'config-network' || /object\s+network\s+INSIDE-NET/i.test(cmd) },
      { id: 1, text: 'Declare local target IP scope subnet "192.168.1.0 255.255.255.0" (Type "subnet 192.168.1.0 255.255.255.0")', trigger: 'Bind subnet scope IP blocks', check: (cmd) => /subnet\s+192\.168\.1\.0\s+255\.255\.255\.0/i.test(cmd) },
      { id: 2, text: 'Setup Dynamic NAT (PAT) port translations matching the outside interface (Type "nat (inside,outside) dynamic interface")', trigger: 'Establish dynamic gateway interface PAT translation group', check: (cmd) => /nat\s+\(inside\s*,\s*outside\)\s+dynamic\s+interface/i.test(cmd) },
      { id: 3, text: 'Save configurations persistently to solid state memory (Type "write memory")', trigger: 'Write configuration to persistent secure storage', check: (cmd) => /write\s+memory|wr\s+mem/i.test(cmd) }
    ]
  },
  {
    id: 'lab5',
    title: 'Lab 5: Cisco Router Gateway Configuration',
    device: 'router',
    difficulty: 'Intermediate',
    objective: 'Configure IP gateways, static IP paths, and active interfaces on a Cisco IOS Layer 3 Router to link local segments to public networks.',
    steps: [
      { id: 0, text: 'Elevate into Privileged EXEC mode (Type "enable")', trigger: 'Enter privileged mode', check: (cmd, state) => state === 'privileged' },
      { id: 1, text: 'Enter Global Configuration session (Type "configure terminal" or "conf t")', trigger: 'Enter global config mode', check: (cmd, state) => state === 'config' },
      { id: 2, text: 'Rename router node to "RT-GATEWAY" (Type "hostname RT-GATEWAY")', trigger: 'Change hostname to RT-GATEWAY', check: (cmd) => /hostname\s+RT-GATEWAY/i.test(cmd) },
      { id: 3, text: 'Focus scope on interface "GigabitEthernet 0/0" (Type "interface gigabitethernet0/0" or "int gi0/0")', trigger: 'Access GigabitEthernet0/0 interface scope', check: (cmd, state) => state === 'config-if' || /interface\s+gigabitethernet0\/0|int\s+gi0\/0/i.test(cmd) },
      { id: 4, text: 'Assign static router IP address "10.0.0.1 255.255.255.0" (Type "ip address 10.0.0.1 255.255.255.0")', trigger: 'Assign static interface IP address', check: (cmd) => /ip\s+address\s+10\.0\.0\.1\s+255\.255\.255\.0/i.test(cmd) },
      { id: 5, text: 'Enable hardware link via interface power-up (Type "no shutdown")', trigger: 'Enable hardware link via no shutdown', check: (cmd) => /no\s+shutdown/i.test(cmd) }
    ]
  }
];

// Helper component for the detailed fault matrix
function FaultMatrixTable({ faults, title }: { faults: any[], title: string }) {
  return (
    <section className="bg-[#0b0f1a] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
      <div className="p-6 bg-[#0f172a] border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="font-black text-[10px] sm:text-xs uppercase tracking-[0.25em] text-red-500 flex items-center">
            <Activity className="w-4 h-4 mr-3" />
            FAULT MATRIX — {title}
          </h4>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest ml-7">Diagnostics & Resolution Protocol</p>
        </div>
        <div className="flex space-x-1.5 px-3 py-1.5 bg-slate-900/50 rounded-lg border border-slate-800">
          <div className="flex items-center space-x-2 border-r border-slate-800 pr-3 mr-1">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-[8px] font-black text-slate-400 uppercase">Critical</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-orange-500" />
            <span className="text-[8px] font-black text-slate-400 uppercase">Warning</span>
          </div>
        </div>
      </div>
      
      {/* Explanation Banner */}
      <div className="bg-blue-500/5 px-8 py-3 border-b border-blue-500/10 flex items-center space-x-4">
        <Info className="w-3 h-3 text-blue-400" />
        <p className="text-[10px] text-blue-300 font-medium italic opacity-80 uppercase tracking-widest">
          SYSTEM ADVISORY: Follow sequence from left to right. Validate root cause before executing solution.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[900px]">
          <thead>
            <tr className="bg-[#0f172a]/50">
              <th className="px-8 py-5 text-[9px] font-black uppercase text-slate-500 tracking-widest border-b border-slate-800">Operational Issue</th>
              <th className="px-8 py-5 text-[9px] font-black uppercase text-slate-500 tracking-widest border-b border-slate-800">Analyze & Diagnose</th>
              <th className="px-8 py-5 text-[9px] font-black uppercase text-slate-500 tracking-widest border-b border-slate-800">Required Tools</th>
              <th className="px-8 py-5 text-[9px] font-black uppercase text-slate-500 tracking-widest border-b border-slate-800">Execution Plan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {faults.map((fault, idx) => (
              <tr key={idx} className="group hover:bg-white/[0.02] transition-colors">
                <td className="px-8 py-10 w-1/4 align-top">
                  {fault.severity && (
                    <span className={`inline-block px-2 py-0.5 rounded-[4px] text-[8px] font-black uppercase mb-4 border ${
                      fault.severity === 'CRITICAL' ? 'bg-[#b91c1c] text-white border-red-500' : 
                      fault.severity === 'HIGH' ? 'bg-[#c2410c] text-white border-orange-500' : 
                      'bg-slate-800 text-slate-200 border-slate-700'
                    }`}>
                      {fault.severity}
                    </span>
                  )}
                  <h5 className="text-[15px] font-black text-white leading-tight uppercase italic tracking-tight">{fault.issue}</h5>
                </td>
                <td className="px-8 py-10 w-1/4 align-top space-y-8">
                  <div className="space-y-3">
                    <span className="inline-block px-3 py-1 bg-[#450a0a] rounded text-[9px] font-black uppercase text-[#ef4444] tracking-widest border border-red-500/30">Root cause</span>
                    <p className="text-xs text-slate-400 leading-relaxed font-medium group-hover:text-slate-300 transition-colors">{fault.analyze.root}</p>
                  </div>
                  {fault.analyze.confirm && (
                    <div className="space-y-2 pt-4 border-t border-slate-800/50">
                      <p className="text-[10px] font-black uppercase text-slate-600 tracking-widest">Confirm Procedure:</p>
                      <p className="text-[11px] text-slate-400 leading-relaxed font-medium italic opacity-80">{fault.analyze.confirm}</p>
                    </div>
                  )}
                </td>
                <td className="px-8 py-10 w-1/4 align-top space-y-3">
                  <span className="inline-block px-3 py-1 bg-[#082f49] rounded text-[9px] font-black uppercase text-[#0ea5e9] tracking-widest border border-blue-500/30">Tools</span>
                  <div className="space-y-4">
                    <p className="text-sm text-white font-black italic uppercase leading-tight tracking-tight">{fault.plan.tools}</p>
                    {fault.plan.details && (
                      <p className="text-[11px] text-slate-500 leading-relaxed font-medium">{fault.plan.details}</p>
                    )}
                  </div>
                </td>
                <td className="px-8 py-10 w-1/4 align-top space-y-3">
                  <span className="inline-block px-3 py-1 bg-[#064e3b] rounded text-[9px] font-black uppercase text-[#10b981] tracking-widest border border-green-500/30">Fix</span>
                  <p className="text-xs text-slate-300 leading-relaxed font-bold border-l-2 border-green-500/50 pl-4 py-1">{fault.solution.fix}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'guides' | 'knowledge'>('guides');
  const [activeGuideSection, setActiveGuideSection] = useState<'wiring' | 'history' | 'calibration' | 'reliability' | 'network' | 'eds' | 'vsd' | 'modbus'>('wiring');
  const [activeType, setActiveType] = useState<TransmitterType>(TransmitterType.FOUR_WIRE);
  const [activeSignalId, setActiveSignalId] = useState<string>(SIGNAL_HISTORY[2].id);
  const [selectedNamurRegion, setSelectedNamurRegion] = useState<string>('normal');
  const [hoveredStep, setHoveredStep] = useState<string | null>(null);
  const [activeTopicId, setActiveTopicId] = useState<string>(KNOWLEDGE_TOPICS[0].id);

  // States for live simulated EDS (Database) terminal
  const [edsCommand, setEdsCommand] = useState('');
  const [edsPromptState, setEdsPromptState] = useState<'cmd' | 'mysql'>('cmd');
  const [edsActiveDb, setEdsActiveDb] = useState<string | null>(null);
  const [edsDisk2vhdProgress, setEdsDisk2vhdProgress] = useState<number | null>(null);
  const [edsDisk2vhdStatus, setEdsDisk2vhdStatus] = useState<string>('');
  const [edsTerminalLogs, setEdsTerminalLogs] = useState<string[]>([
    "Microsoft Windows [Version 10.0.19045.3693]",
    "(c) Microsoft Corporation. All rights reserved.",
    "",
    "C:\\Windows\\System32> echo \"Welcome to Enterprise Database System (EDS) Admin Hub\"",
    "\"Welcome to Enterprise Database System (EDS) Admin Hub\"",
    "",
    "C:\\Windows\\System32>"
  ]);

  const executeEdsCommand = (cmdText: string) => {
    const trimmed = cmdText.trim();
    if (!trimmed) return;
    const ltrimmed = trimmed.toLowerCase();
    
    let prefix = edsPromptState === 'cmd' ? "C:\\Windows\\System32> " : "mysql> ";
    const newLogs = [...edsTerminalLogs, `${prefix}${cmdText}`];
    
    if (edsPromptState === 'cmd') {
      if (ltrimmed.startsWith('mysqldump')) {
        if (ltrimmed.includes('eds_db') || ltrimmed.includes('eds ')) {
          newLogs.push(
            "Enter password: *****",
            "Executing parallel dump of database: eds_db...",
            "[INFO] Connecting to MySQL daemon localhost:3306",
            "[INFO] Exporting schema configurations...",
            "[INFO] Extracting table data definitions for: plc_tag_events, system_alarms, configuration_profiles, connection_registry",
            "[INFO] Parsing index structures & constraint registries...",
            "[OK] Database dump successful.",
            "Written 1.45 GB to destination file: D:\\Backup\\eds_backup.sql",
            "",
            "C:\\Windows\\System32>"
          );
        } else if (ltrimmed.includes('all--databases') || ltrimmed.includes('--all-databases')) {
          newLogs.push(
            "Enter password: *****",
            "Executing global parallel system dump on active node cluster...",
            "[INFO] Backing up schema: eds (1.45 GB)",
            "[INFO] Backing up schema: historian (2.10 GB)",
            "[INFO] Backing up schema: scada_db (0.65 GB)",
            "[INFO] Backing up schema: mysql system meta (0.02 GB)",
            "[OK] Combined database system dump successfully processed.",
            "Written 4.22 GB to permanent archive location: D:\\Backup\\eds_backup.sql",
            "",
            "C:\\Windows\\System32>"
          );
        } else {
          newLogs.push(
            "Enter password: *****",
            "Executing database backup...",
            "[INFO] Saved configuration logs and indexes.",
            "Written 520 MB archives to location: D:\\Backup\\eds_backup.sql",
            "",
            "C:\\Windows\\System32>"
          );
        }
      } else if (ltrimmed.includes('mysql -u root -p') && !ltrimmed.includes('<')) {
        setEdsPromptState('mysql');
        newLogs.push(
          "Enter password: *****",
          "Welcome to the MySQL monitor.  Commands end with ; or \\g.",
          "Your MySQL connection id is 14205.",
          "Server version: 8.0.32 MySQL Community Server (GPL)",
          "",
          "Copyright (c) 2000, 2026, Oracle and/or its affiliates. All rights reserved.",
          "",
          "Oracle is a registered trademark of Oracle Corporation and/or its",
          "affiliates. Other names may be trademarks of their respective owners.",
          "",
          "Type 'help;' or '\\h' for help. Type '\\c' to clear the current input statement.",
          "Default schema status: [NONE]",
          ""
        );
      } else if (ltrimmed.includes('mysql -u') && ltrimmed.includes('<') && (ltrimmed.includes('eds_backup.sql') || ltrimmed.includes('backup'))) {
        newLogs.push(
          "Enter password: *****",
          "Initializing SQL restoration engine...",
          "[INFO] Locating archive: D:\\Backup\\eds_backup.sql [FOUND]",
          "[INFO] Checking engine integrity: C:\\Program Files\\MySQL\\MySQL Server 8.0",
          "[WARN] Target schemas will be overwritten. Restoring tables...",
          "[REBUILD] Dropping legacy tables under 'eds_db' if exists [OK]",
          "[REBUILD] Recreating structures and allocating storage indexes... [OK]",
          "[IMPORT] Importing plc_tag_events (480,290 records)... [OK]",
          "[IMPORT] Importing system_alarms (12,940 records)... [OK]",
          "[IMPORT] Importing configuration_profiles (45 files)... [OK]",
          "[IMPORT] Syncing connection_registry profiles... [OK]",
          "[OK] Database restoration and checksum integrity match complete.",
          "Time elapsed: 6.42 seconds.",
          "",
          "C:\\Windows\\System32>"
        );
      } else if (ltrimmed.startsWith('disk2vhd64') || ltrimmed.startsWith('disk2vhd')) {
        setEdsDisk2vhdProgress(0);
        setEdsDisk2vhdStatus('Initializing snapshot engines...');
        newLogs.push(
          "Launching Disk2Vhd automated backup utility (Standalone Executable v2.01)...",
          "VSS (Volume Shadow Copy Service) snapshot state initialized.",
          "[SYS] Disk snapshot started in the background. Check progress visual below.",
          ""
        );
        let current = 0;
        const interval = setInterval(() => {
          current += 10;
          setEdsDisk2vhdProgress(current);
          if (current === 30) {
            setEdsDisk2vhdStatus('Creating Volume Shadow Copy snapshots for C:\\ and D:\\...');
          } else if (current === 60) {
            setEdsDisk2vhdStatus('Converting volumes to native VHD format to permanent path D:\\Backup\\Virtual_HDD.vhd...');
          } else if (current === 90) {
            setEdsDisk2vhdStatus('Finalizing indexes and metadata locks...');
          } else if (current >= 100) {
            clearInterval(interval);
            setEdsDisk2vhdStatus('Backup completed successfully! VHD created.');
            setTimeout(() => {
              setEdsDisk2vhdProgress(null);
            }, 5000);
          }
        }, 300);
      } else if (ltrimmed === 'dir') {
        newLogs.push(
          " Directory of C:\\Windows\\System32",
          "",
          "21/05/2026  14:44    <DIR>          .",
          "21/05/2026  14:44    <DIR>          ..",
          "15/02/2024  08:12         1,420,536 cmd.exe",
          "09/03/2024  12:20         4,118,520 disk2vhd64.exe",
          "12/04/2025  19:05         6,290,140 mysql.exe",
          "12/04/2025  19:05         5,980,180 mysqldump.exe",
          "               4 File(s)     17,809,376 bytes",
          "               2 Dir(s)   240,119,530,944 bytes free",
          "",
          "C:\\Windows\\System32>"
        );
      } else if (ltrimmed === 'help') {
        newLogs.push(
          "Available EDS Administration Commands:",
          "  dir                        - List current directory containing binaries",
          "  disk2vhd64                 - Create Bare Metal Virtual Hard Disk",
          "  mysql -u root -p           - Log into MySQL console daemon",
          "  mysqldump -u root -p ...   - Run backup script",
          "  mysql -u ... < file.sql    - Restore database from SQL dump",
          "  clear                      - Clear terminal prompt",
          "  exit                       - Close command session",
          "",
          "C:\\Windows\\System32>"
        );
      } else if (ltrimmed === 'clear') {
        setEdsTerminalLogs([
          "Microsoft Windows [Version 10.0.19045.3693]",
          "C:\\Windows\\System32>"
        ]);
        setEdsCommand('');
        return;
      } else if (ltrimmed === 'exit') {
        newLogs.push("Closing administrative shell session. Restarting prompt...");
        setEdsPromptState('cmd');
        setEdsTerminalLogs([
          "Microsoft Windows [Version 10.0.19045.3693]",
          "C:\\Windows\\System32>"
        ]);
        setEdsCommand('');
        return;
      } else {
        newLogs.push(
          `'${trimmed}' is not recognized as an internal or external command,`,
          "operable program or batch file. Type 'help' for support.",
          "",
          "C:\\Windows\\System32>"
        );
      }
    } else {
      if (ltrimmed === 'show databases;' || ltrimmed === 'show databases') {
        newLogs.push(
          "+--------------------+",
          "| Database           |",
          "+--------------------+",
          "| eds                |",
          "| historian          |",
          "| scada_db           |",
          "| mysql              |",
          "| performance_schema |",
          "+--------------------+",
          "5 rows in set (0.01 sec)",
          ""
        );
      } else if (ltrimmed.startsWith('use ')) {
        const db = trimmed.replace(/use /i, '').replace(';', '').trim();
        if (db === 'eds' || db === 'eds_db' || db === 'historian' || db === 'scada_db') {
          setEdsActiveDb(db);
          newLogs.push(`Database changed to: ${db}`, "");
        } else {
          newLogs.push(`ERROR 1049 (42000): Unknown database '${db}'`, "");
        }
      } else if (ltrimmed === 'show tables;' || ltrimmed === 'show tables') {
        if (!edsActiveDb) {
          newLogs.push("ERROR 1046 (3D000): No database selected", "");
        } else if (edsActiveDb === 'eds' || edsActiveDb === 'eds_db') {
          newLogs.push(
            "+------------------------+",
            "| Tables_in_eds          |",
            "+------------------------+",
            "| plc_tag_events         |",
            "| system_alarms          |",
            "| configuration_profiles |",
            "| connection_registry    |",
            "+------------------------+",
            "4 rows in set (0.00 sec)",
            ""
          );
        } else if (edsActiveDb === 'historian') {
          newLogs.push(
            "+------------------------+",
            "| Tables_in_historian    |",
            "+------------------------+",
            "| compressed_tag_logs    |",
            "| analytics_summaries    |",
            "+------------------------+",
            "2 rows in set (0.00 sec)",
            ""
          );
        } else {
          newLogs.push(
            "+------------------------+",
            "| Tables_in_scada_db     |",
            "+------------------------+",
            "| real_time_telemetry    |",
            "| interface_logs         |",
            "+------------------------+",
            "2 rows in set (0.00 sec)",
            ""
          );
        }
      } else if (ltrimmed.startsWith('select * from plc_tag_events') || ltrimmed.startsWith('select * from')) {
        newLogs.push(
          "+------------+--------------------+-------+---------+---------------------+",
          "| event_id   | tag_name           | value | status  | timestamp           |",
          "+------------+--------------------+-------+---------+---------------------+",
          "| 8940321    | PLC_FLOW_01        | 45.28 | OK      | 2026-05-21 14:31:02 |",
          "| 8940322    | PLC_TEMP_04        | 102.4 | WARN    | 2026-05-21 14:31:15 |",
          "| 8940323    | SHUTDOWN_VALVE_01  | FALSE | HEALTHY | 2026-05-21 14:32:00 |",
          "| 8940324    | COMPRESS_PSI_09    | 120.5 | OK      | 2026-05-21 14:44:01 |",
          "| 8940325    | SAFETY_RELAY_K1    | TRUE  | TRIPPED | 2026-05-21 14:44:53 |",
          "+------------+--------------------+-------+---------+---------------------+",
          "5 rows in set (0.03 sec)",
          ""
        );
      } else if (ltrimmed === 'exit' || ltrimmed === 'exit;' || ltrimmed === 'quit' || ltrimmed === 'quit;') {
        setEdsPromptState('cmd');
        setEdsActiveDb(null);
        newLogs.push("Bye", "", "C:\\Windows\\System32>");
      } else if (ltrimmed === 'help;' || ltrimmed === 'help' || ltrimmed === '\\h') {
        newLogs.push(
          "List of all SQL query helper commands:",
          "  show databases;            - List active databases",
          "  use [database];            - Connect to a database (e.g. use eds;)",
          "  show tables;               - List tables in current database",
          "  select * from plc_tag_events limit 5;  - Read real-time field registers",
          "  exit                       - Exit MySQL CLI monitor",
          ""
        );
      } else {
        newLogs.push(
          `ERROR 1064 (42000): You have an error in your SQL syntax; check the manual near '${cmdText}'`,
          ""
        );
      }
    }
    
    setEdsTerminalLogs(newLogs);
    setEdsCommand('');
  };  // States for live simulated network terminal
  const [activeCiscoTab, setActiveCiscoTab] = useState<'switch' | 'router' | 'firewall' | 'topology'>('switch');
  const [cliSearchText, setCliSearchText] = useState('');
  const [enteredCommand, setEnteredCommand] = useState('');
  const [terminalPromptState, setTerminalPromptState] = useState<'user' | 'privileged' | 'config' | 'config-if' | 'config-vlan' | 'config-network'>('user');
  
  // Custom high-fidelity simulated Cisco IOS state parameters
  const [switchHostname, setSwitchHostname] = useState<string>('Switch');
  const [firewallHostname, setFirewallHostname] = useState<string>('ciscoasa');
  const [routerHostname, setRouterHostname] = useState<string>('Router');
  const [simulatedVlans, setSimulatedVlans] = useState<{ id: number; name: string; ports: string }[]>([
    { id: 10, name: 'PLC_NET', ports: 'Fa0/1' },
    { id: 20, name: 'DCS_NET', ports: 'Fa0/2' },
    { id: 30, name: 'FIELDBUS', ports: '' }
  ]);
  const [portSecurityLog, setPortSecurityLog] = useState<boolean>(false);
  const [secretPassword, setSecretPassword] = useState<string | null>(null);
  const [currentVlanContext, setCurrentVlanContext] = useState<number | null>(null);
  const [currentInterfaceContext, setCurrentInterfaceContext] = useState<string | null>(null);
  
  // Router dynamic parameters
  const [routerGi0_0_Ip, setRouterGi0_0_Ip] = useState<string>('unassigned');
  const [routerGi0_0_Shut, setRouterGi0_0_Shut] = useState<boolean>(true);

  // ASA dynamic parameters
  const [insideLevel, setInsideLevel] = useState<number>(100);
  const [insideIp, setInsideIp] = useState<string>('192.168.1.1');
  const [insideShut, setInsideShut] = useState<boolean>(false);
  const [isInsideNameifSet, setIsInsideNameifSet] = useState<boolean>(false);
  const [objectNetworkSegment, setObjectNetworkSegment] = useState<string | null>(null);
  const [subnetBoundSegment, setSubnetBoundSegment] = useState<string | null>(null);
  const [dynamicNatEnabled, setDynamicNatEnabled] = useState<boolean>(false);

  // Guided Labs Completion Progress Tracker (Learning Scenarios)
  const [activeLabId, setActiveLabId] = useState<string>('lab1');
  const [labStepsCompleted, setLabStepsCompleted] = useState<Record<string, boolean[]>>({
    'lab1': [false, false, false, false, false],
    'lab2': [false, false, false, false, false],
    'lab3': [false, false, false, false, false],
    'lab4': [false, false, false, false],
    'lab5': [false, false, false, false, false, false]
  });

  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    "Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.2(2)E6",
    "Copyright (c) 1986-2026 by Cisco Systems, Inc.",
    "Compiled Wed 22-May-26 14:05 by prod_rel_team",
    "",
    "🚀 Cisco Network CLI Workspace & Guided Learning Labs Initialized.",
    "Review active labs on the left, check steps in real-time, or enter custom routing and switching commands below.",
    ""
  ]);

  const executeCommand = (cmdText: string) => {
    const trimmed = cmdText.trim();
    const ltrimmed = trimmed.toLowerCase();
    if (!trimmed) return;
    
    // Dynamic prefixes based on active device tab and prompt state
    const isSw = activeCiscoTab === 'switch';
    const isRt = activeCiscoTab === 'router';
    const isFw = activeCiscoTab === 'firewall';
    
    let devName = switchHostname;
    if (isSw) devName = switchHostname;
    else if (isRt) devName = routerHostname;
    else devName = firewallHostname;
    
    let prefix = `${devName}>`;
    if (terminalPromptState === 'privileged') prefix = `${devName}#`;
    if (terminalPromptState === 'config') prefix = `${devName}(config)#`;
    if (terminalPromptState === 'config-if') prefix = `${devName}(config-if)#`;
    if (terminalPromptState === 'config-vlan') prefix = `${devName}(config-vlan)#`;
    if (terminalPromptState === 'config-network') prefix = `${devName}(config-network-object)#`;
    
    const newLogs = [...terminalLogs, `${prefix} ${cmdText}`];

    // 1. Process custom Cisco CLI configurations intelligently
    if (terminalPromptState === 'config' && ltrimmed.startsWith('hostname ')) {
      const parts = trimmed.split(/\s+/);
      if (parts.length > 1) {
        const newHost = parts[1];
        if (isSw) {
          setSwitchHostname(newHost);
        } else if (isRt) {
          setRouterHostname(newHost);
        } else {
          setFirewallHostname(newHost);
        }
        newLogs.push(`% Hostname parsed and updated globally to "${newHost}".`);
      }
    }
    // Switch VLAN assignment
    else if (isSw && terminalPromptState === 'config' && /^vlan\s+(\d+)$/i.test(trimmed)) {
      const match = trimmed.match(/^vlan\s+(\d+)$/i);
      if (match) {
        const vlanId = parseInt(match[1]);
        setCurrentVlanContext(vlanId);
        setTerminalPromptState('config-vlan');
        if (!simulatedVlans.some(v => v.id === vlanId)) {
          setSimulatedVlans(prev => [...prev, { id: vlanId, name: `VLAN00${vlanId}`, ports: '' }]);
        }
        newLogs.push(`Entering configuration mode for VLAN ${vlanId}...`);
      }
    }
    // Switch VLAN rename
    else if (isSw && terminalPromptState === 'config-vlan' && ltrimmed.startsWith('name ')) {
      const vlanName = trimmed.substring(5).trim();
      if (vlanName && currentVlanContext !== null) {
        setSimulatedVlans(prev => prev.map(v => v.id === currentVlanContext ? { ...v, name: vlanName } : v));
        newLogs.push(`% VLAN ${currentVlanContext} logical marker labeled as: "${vlanName}"`);
      }
    }
    // Access Interface
    else if (terminalPromptState === 'config' && (ltrimmed.startsWith('interface ') || ltrimmed.startsWith('int '))) {
      const iface = ltrimmed.replace('interface ', '').replace('int ', '').trim();
      setCurrentInterfaceContext(iface);
      setTerminalPromptState('config-if');
      newLogs.push(`% Entered interface context bindings for: ${iface}`);
    }
    // Switch Port security
    else if (isSw && terminalPromptState === 'config-if' && ltrimmed === 'switchport port-security') {
      setPortSecurityLog(true);
      newLogs.push(`% Port security activated. Secure MAC limitations initiated default sticky behavior.`);
    }
    // Switch administrator secret password configuration
    else if (isSw && terminalPromptState === 'config' && ltrimmed.startsWith('enable secret ')) {
      const pass = trimmed.substring(14).trim();
      setSecretPassword(pass);
      newLogs.push(`% Administrator secret passphrase set in encrypted format.`);
    }
    // ASA firewall zone assignment
    else if (isFw && terminalPromptState === 'config-if' && ltrimmed.startsWith('nameif ')) {
      const zoneName = ltrimmed.replace('nameif ', '').trim();
      if (zoneName === 'inside') {
        setIsInsideNameifSet(true);
        newLogs.push(`INFO: Security level for "inside" set to 100 by default.`);
      } else {
        newLogs.push(`INFO: Security level for "${zoneName}" set to 0 by default.`);
      }
    }
    // ASA interface trust security metric configuration
    else if (isFw && terminalPromptState === 'config-if' && ltrimmed.startsWith('security-level ')) {
      const level = parseInt(ltrimmed.replace('security-level ', '').trim());
      if (currentInterfaceContext === 'gigabitethernet0/1' || currentInterfaceContext === 'gi0/1') {
        setInsideLevel(isNaN(level) ? 100 : level);
      }
      newLogs.push(`% Assigned security-level metric: ${level}`);
    }
    // ASA interface IP binding
    else if (isFw && terminalPromptState === 'config-if' && (ltrimmed.startsWith('ip address ') || ltrimmed.startsWith('ip addr '))) {
      const parts = trimmed.split(/\s+/).slice(2);
      if (parts.length >= 1) {
        if (currentInterfaceContext === 'gigabitethernet0/1' || currentInterfaceContext === 'gi0/1') {
          setInsideIp(parts[0]);
        }
      }
      newLogs.push(`% Assigned interface static unicast IP address: ${parts.join(' ')}`);
    }
    // Router interface IP binding
    else if (isRt && terminalPromptState === 'config-if' && (ltrimmed.startsWith('ip address ') || ltrimmed.startsWith('ip addr '))) {
      const parts = trimmed.split(/\s+/).slice(2);
      if (parts.length >= 1) {
        if (currentInterfaceContext?.toLowerCase().includes('gigabitethernet0/0') || currentInterfaceContext?.toLowerCase() === 'gi0/0') {
          setRouterGi0_0_Ip(parts[0]);
        }
      }
      newLogs.push(`% Assigned interface static unicast IP address: ${parts.join(' ')}`);
    }
    // Interface wake socket command
    else if (terminalPromptState === 'config-if' && ltrimmed === 'no shutdown') {
      if (isFw && (currentInterfaceContext === 'gigabitethernet0/1' || currentInterfaceContext === 'gi0/1')) {
        setInsideShut(false);
      } else if (isRt && (currentInterfaceContext?.toLowerCase().includes('gigabitethernet0/0') || currentInterfaceContext?.toLowerCase() === 'gi0/0')) {
        setRouterGi0_0_Shut(false);
      }
      newLogs.push(`% Interface link parameters activated. Hardware link state -> UP.`);
    }
    // ASA firewall logical object network configuration mode 
    else if (isFw && terminalPromptState === 'config' && ltrimmed === 'object network inside-net') {
      setObjectNetworkSegment('INSIDE-NET');
      setTerminalPromptState('config-network');
      newLogs.push(`% Object logical net initialization started.`);
    }
    // ASA subnet declaration inside network objects config
    else if (isFw && terminalPromptState === 'config-network' && ltrimmed.startsWith('subnet ')) {
      const sub = trimmed.substring(7);
      setSubnetBoundSegment(sub);
      newLogs.push(`% Net scope bound strictly to subnet mask: ${sub}`);
    }
    // ASA PAT network dynamic translation
    else if (isFw && terminalPromptState === 'config-network' && ltrimmed.replace(/\s+/g, '') === 'nat(inside,outside)dynamicinterface') {
      setDynamicNatEnabled(true);
      newLogs.push(`% Gateway translation PAT mapped securely on external interface.`);
    }

    // Standard control operators
    else if (ltrimmed === 'enable') {
      if (terminalPromptState === 'user') {
        setTerminalPromptState('privileged');
        newLogs.push(`Elevated to privileged administration shell.`);
      } else {
        newLogs.push(`% Already operating in privileged state.`);
      }
    } else if (ltrimmed === 'disable') {
      if (terminalPromptState !== 'user') {
        setTerminalPromptState('user');
        newLogs.push(`Returned to standard user level.`);
      } else {
        newLogs.push(`% Already operating in user state.`);
      }
    } else if (ltrimmed === 'configure terminal' || ltrimmed === 'conf t') {
      if (terminalPromptState === 'user') {
        newLogs.push("% Access denied: enter privileged mode first by typing 'enable'.");
      } else if (terminalPromptState === 'config') {
        newLogs.push(`% Already in global configuration mode.`);
      } else {
        setTerminalPromptState('config');
        newLogs.push(`Enter configuration commands, one per line. End with CNTL/Z.`);
      }
    } else if (ltrimmed === 'end') {
      if (terminalPromptState !== 'user' && terminalPromptState !== 'privileged') {
        setTerminalPromptState('privileged');
        newLogs.push(`Exited configuration context.`);
      } else {
        newLogs.push(`% Command not applicable at this level.`);
      }
    } else if (ltrimmed === 'exit') {
      if (terminalPromptState === 'config-if' || terminalPromptState === 'config-vlan' || terminalPromptState === 'config-network') {
        setTerminalPromptState('config');
        newLogs.push(`Exited submode context to global config.`);
      } else if (terminalPromptState === 'config') {
        setTerminalPromptState('privileged');
        newLogs.push(`Exited global configuration.`);
      } else if (terminalPromptState === 'privileged') {
        setTerminalPromptState('user');
        newLogs.push(`Exited privileged mode.`);
      } else {
        newLogs.push(`Logging out of terminal session...\n\nConnection closed by foreign host.`);
        setTerminalPromptState('user');
      }
    } else if (ltrimmed === 'clear') {
      setTerminalLogs([]);
      setEnteredCommand('');
      return;
    } else if (ltrimmed === 'help' || ltrimmed === '?') {
      if (isSw) {
        newLogs.push(`Cisco Switch (IOS) Dynamic CLI Console Help
Available commands and topics:
  enable                     - Enter privileged EXEC mode
  disable                    - Fall back to standard User EXEC mode
  configure terminal         - Enter global configuration mode
  hostname [NAME]            - Custom hostname modifier (config mode)
  vlan [ID]                  - Create and enter VLAN scope (config mode)
  show running-config        - View dynamic active configuration
  show VLAN brief            - View dynamic assigned VLAN lists
  show IP interface brief    - Show IP and status overview
  write memory               - Save configuration persistently
  exit                       - Back out of prompt submodes safely`);
      } else if (isRt) {
        newLogs.push(`Cisco Router (IOS) Dynamic CLI Console Help
Available commands and topics:
  enable                     - Enter privileged EXEC mode
  disable                    - Fall back to standard User EXEC mode
  configure terminal         - Enter global configuration mode
  hostname [NAME]            - Custom hostname modifier (config mode)
  interface [NAME]           - Focus interface context (e.g. interface GigabitEthernet0/0)
  ip address [IP] [MASK]     - Assign IP address to interface (config-if mode)
  no shutdown                - Wake up focused interface (config-if mode)
  ip route [NET] [MASK] [GW] - Configure static network routes (config mode)
  show running-config        - View dynamic active configurations
  show ip interface brief    - List IP addresses and statuses of ports
  show ip route              - Display core IP routing table
  write memory               - Save configurations to NVRAM
  exit                       - Back out of configs submodes safely`);
      } else {
        newLogs.push(`Cisco ASA Firewall CLI Console Help
Available commands and topics:
  enable                     - Enter privileged EXEC mode
  disable                    - Fall back to standard User EXEC mode
  configure terminal         - Enter global configuration mode
  show running-config        - View current live security configurations
  show interface IP brief    - IP address and security level list
  show Access-list           - Show ACL rules and counters
  write memory               - Commit configurations to flash
  exit                       - Back out of configurations submodes`);
      }
    } else {
      // Dynamic outputs for show running-config or show run
      if (ltrimmed === 'show running-config' || ltrimmed === 'show run') {
        if (terminalPromptState === 'user') {
          newLogs.push("% Access denied: enter privileged mode first.");
        } else {
          if (isSw) {
            const vlanBlocks = simulatedVlans.filter(v => v.id !== 1).map(v => `vlan ${v.id}\n name ${v.name}`).join('\n!\n');
            newLogs.push(`Building current configurations...
Current configuration size: 1680 bytes
!
version 15.2
hostname ${switchHostname}
!
${secretPassword ? `enable secret 5 ${btoa(secretPassword).slice(0, 15)}` : '! no enable administrator password set'}
!
${vlanBlocks}
!
interface FastEthernet0/1
 description Industrial PLC Communication Port
 switchport access vlan 10
 switchport mode access
 ${portSecurityLog ? 'switchport port-security\n switchport port-security mac-address sticky' : ''}
!
interface FastEthernet0/2
 description Distributed SCADA DCS Gateway
 switchport access vlan 20
 switchport mode access
!
interface GigabitEthernet0/1
 description Backbone High-Speed Uplink
 switchport mode trunk
!
interface Vlan1
 ip address 192.168.1.15 255.255.255.0
!
end`);
          } else if (isRt) {
            newLogs.push(`Building current configurations...
Current configuration size: 1420 bytes
!
version 15.2
hostname ${routerHostname}
!
interface GigabitEthernet0/0
 ip address ${routerGi0_0_Ip} 255.255.255.0
 duplex auto
 speed auto
 ${routerGi0_0_Shut ? 'shutdown' : 'no shutdown'}
!
interface GigabitEthernet0/1
 no ip address
 shutdown
!
ip route 0.0.0.0 0.0.0.0 203.0.113.1
!
end`);
          } else {
            newLogs.push(`ASA Version 9.16(1)
hostname ${firewallHostname}
!
interface GigabitEthernet0/0
 nameif outside
 security-level 0
 ip address 203.0.113.1 255.255.255.0
!
interface GigabitEthernet0/1
 nameif ${isInsideNameifSet ? 'inside' : 'unnamed'}
 security-level ${insideLevel}
 ip address ${insideIp} 255.255.255.0
 ${insideShut ? 'shutdown' : 'no shutdown'}
!
${objectNetworkSegment ? `object network INSIDE-NET
 subnet ${subnetBoundSegment || '192.168.1.0 255.255.255.0'}
 ${dynamicNatEnabled ? 'nat (inside,outside) dynamic interface' : ''}` : ''}
!
end`);
          }
        }
      } else if (isSw && (ltrimmed === 'show vlan brief' || ltrimmed === 'show vlan')) {
        if (terminalPromptState === 'user') {
          newLogs.push("% Access denied: enter privileged mode first.");
        } else {
          let lines = [`VLAN Name                             Status    Ports\n---- -------------------------------- --------- -------------------------------`];
          lines.push(`1    default                          active    Fa0/3, Fa0/4, Gi0/2`);
          simulatedVlans.forEach(v => {
            lines.push(`${v.id.toString().padEnd(4)} ${v.name.padEnd(32)} active    ${v.id === 10 ? 'Fa0/1' : v.id === 20 ? 'Fa0/2' : ''}`);
          });
          newLogs.push(lines.join('\n'));
        }
      } else if (isSw && (ltrimmed === 'show ip interface brief' || ltrimmed === 'show ip int brief')) {
        if (terminalPromptState === 'user') {
          newLogs.push("% Access denied: enter privileged mode first.");
        } else {
          newLogs.push(`Interface              IP-Address      YES Method Status                Protocol
FastEthernet0/1        unassigned      YES unset  up                    up      
FastEthernet0/2        unassigned      YES unset  up                    up      
Vlan1                  192.168.1.15    YES manual up                    up`);
        }
      } else if (isRt && (ltrimmed === 'show ip interface brief' || ltrimmed === 'show ip int brief')) {
        if (terminalPromptState === 'user') {
          newLogs.push("% Access denied: enter privileged mode first.");
        } else {
          newLogs.push(`Interface              IP-Address      YES Method Status                Protocol
GigabitEthernet0/0     ${routerGi0_0_Ip.padEnd(15)} YES manual ${routerGi0_0_Shut ? 'down' : 'up'}                  ${routerGi0_0_Shut ? 'down' : 'up'}      
GigabitEthernet0/1     unassigned      YES unset  down                  down      
Serial0/0/0            unassigned      YES unset  down                  down`);
        }
      } else if (isRt && ltrimmed === 'show ip route') {
        if (terminalPromptState === 'user') {
          newLogs.push("% Access denied: enter privileged mode first.");
        } else {
          newLogs.push(`Codes: L - local, C - connected, S - static, R - RIP, M - Mobile, B - BGP

Gateway of last resort is 203.0.113.1 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 203.0.113.1
C     10.0.0.0/24 is directly connected, GigabitEthernet0/0
L     ${routerGi0_0_Ip === 'unassigned' ? '127.0.0.1' : routerGi0_0_Ip}/32 is directly connected, GigabitEthernet0/0`);
        }
      } else if (isFw && (ltrimmed === 'show interface ip brief' || ltrimmed === 'show ip brief')) {
        newLogs.push(`Interface                  IP-Address      YES Method Status                Protocol
GigabitEthernet0/0         203.0.113.1     YES manual up                    up
GigabitEthernet0/1         ${insideIp}     YES manual ${insideShut ? 'down' : 'up'}                  ${insideShut ? 'down' : 'up'}`);
      } else if (ltrimmed === 'write memory' || ltrimmed === 'wr' || ltrimmed === 'wr mem') {
        newLogs.push(`Building configuration...
Compressing configurations to NVRAM static memory sectors...
[OK]`);
      } else {
        // Fallback for pre-defined commands in constant reference arrays
        const refCommand = (isSw ? CISCO_SWITCH_COMMANDS : isRt ? CISCO_ROUTER_COMMANDS : CISCO_FIREWALL_COMMANDS).find(
          c => c.syntax.toLowerCase() === ltrimmed
        );
        if (refCommand) {
          if (refCommand.expectedStateAfter) {
            setTerminalPromptState(refCommand.expectedStateAfter);
          }
          if (refCommand.simulatedOutput) {
            newLogs.push(refCommand.simulatedOutput);
          } else {
            newLogs.push(`% Task configurations adjusted. "${cmdText}" executed.`);
          }
        } else {
          newLogs.push(`% Unrecognized command: "${trimmed}". Type "help" or "?" to explore the reference guides.`);
        }
      }
    }

    // 2. Continuous real-time assessment validation for active learning labs
    const activeLab = CISCO_LEARNING_LABS.find(l => l.id === activeLabId);
    if (activeLab) {
      const currentCompleted = [...(labStepsCompleted[activeLabId] || [])];
      // Search for the first incomplete step index
      const nextStepIndex = currentCompleted.indexOf(false);
      if (nextStepIndex !== -1) {
        const step = activeLab.steps[nextStepIndex];
        // Validate command matches requirement
        if (step.check(ltrimmed, terminalPromptState)) {
          currentCompleted[nextStepIndex] = true;
          setLabStepsCompleted(prev => ({
            ...prev,
            [activeLabId]: currentCompleted
          }));
          newLogs.push(`⭐️ TASK ACCOMPLISHED: "${step.trigger}"! Check progress list on the left.`);
          
          // Verify if lab is completely done
          if (currentCompleted.every(Boolean)) {
            newLogs.push(`🎉 CONGRATULATIONS! You have successfully completed all milestones of "${activeLab.title}"!`);
          }
        }
      }
    }
    
    setTerminalLogs(newLogs);
    setEnteredCommand('');
  };

  const data = TRANSMITTER_DATA[activeType];
  const activeSignal = useMemo(() => SIGNAL_HISTORY.find(s => s.id === activeSignalId) || SIGNAL_HISTORY[2], [activeSignalId]);
  const activeTopic = useMemo(() => KNOWLEDGE_TOPICS.find(t => t.id === activeTopicId) || KNOWLEDGE_TOPICS[0], [activeTopicId]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Sticky Header Navigation */}
      <nav id="main-nav" className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 md:px-8 py-3">
        <div className="w-full flex items-center justify-between px-4 md:px-8">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="font-black uppercase tracking-tighter text-lg hidden sm:block">I&C Guide</span>
          </div>
          <div className="flex items-center bg-slate-100 p-1 rounded-full">
            <button 
              onClick={() => setActiveTab('guides')}
              className={`px-6 py-1.5 rounded-full text-xs font-bold transition-all ${activeTab === 'guides' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Technical Guides
            </button>
            <button 
              onClick={() => setActiveTab('knowledge')}
              className={`px-6 py-1.5 rounded-full text-xs font-bold transition-all ${activeTab === 'knowledge' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Knowledge Hub
            </button>
          </div>
        </div>
      </nav>

      <main className="p-4 md:p-12 lg:p-16">
        <div className="w-full space-y-12">
          
          <AnimatePresence mode="wait">
            {activeTab === 'guides' ? (
              <motion.div
                key="guides-tab"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-8"
              >
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                  {/* Sidebar Menu */}
                  <div className="lg:col-span-1 space-y-2">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4 px-4">Guide Sections</p>
                    
                    <button
                      onClick={() => setActiveGuideSection('wiring')}
                      className={`
                        w-full text-left p-4 rounded-2xl border-2 transition-all group flex items-start space-x-3 outline-none cursor-pointer
                        ${activeGuideSection === 'wiring' ? 'bg-[#0b0f1a] border-slate-700 shadow-xl scale-102 z-10' : 'bg-transparent border-transparent hover:bg-slate-100'}
                      `}
                    >
                      <div className={`p-2 rounded-xl transition-colors ${activeGuideSection === 'wiring' ? 'bg-red-500/10 border border-red-500/20' : 'bg-white'}`}>
                        <Zap className={`w-4 h-4 ${activeGuideSection === 'wiring' ? 'text-red-500' : 'text-slate-400'}`} />
                      </div>
                      <div>
                        <h4 className={`text-sm font-black uppercase italic tracking-tight ${activeGuideSection === 'wiring' ? 'text-white' : 'text-slate-500'}`}>Transmitter Wiring</h4>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">2, 3, 4-Wire Specs</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveGuideSection('history')}
                      className={`
                        w-full text-left p-4 rounded-2xl border-2 transition-all group flex items-start space-x-3 outline-none cursor-pointer
                        ${activeGuideSection === 'history' ? 'bg-[#0b0f1a] border-slate-700 shadow-xl scale-102 z-10' : 'bg-transparent border-transparent hover:bg-slate-100'}
                      `}
                    >
                      <div className={`p-2 rounded-xl transition-colors ${activeGuideSection === 'history' ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-white'}`}>
                        <History className={`w-4 h-4 ${activeGuideSection === 'history' ? 'text-blue-500' : 'text-slate-400'}`} />
                      </div>
                      <div>
                        <h4 className={`text-sm font-black uppercase italic tracking-tight ${activeGuideSection === 'history' ? 'text-white' : 'text-slate-500'}`}>Signal History</h4>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">3 - 15 psi to 4 - 20 mA</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveGuideSection('calibration')}
                      className={`
                        w-full text-left p-4 rounded-2xl border-2 transition-all group flex items-start space-x-3 outline-none cursor-pointer
                        ${activeGuideSection === 'calibration' ? 'bg-[#0b0f1a] border-slate-700 shadow-xl scale-102 z-10' : 'bg-transparent border-transparent hover:bg-slate-100'}
                      `}
                    >
                      <div className={`p-2 rounded-xl transition-colors ${activeGuideSection === 'calibration' ? 'bg-green-500/10 border border-green-500/20' : 'bg-white'}`}>
                        <Target className={`w-4 h-4 ${activeGuideSection === 'calibration' ? 'text-green-500' : 'text-slate-400'}`} />
                      </div>
                      <div>
                        <h4 className={`text-sm font-black uppercase italic tracking-tight ${activeGuideSection === 'calibration' ? 'text-white' : 'text-slate-500'}`}>Calibration Protocol</h4>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Step-by-step Procedure</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveGuideSection('reliability')}
                      className={`
                        w-full text-left p-4 rounded-2xl border-2 transition-all group flex items-start space-x-3 outline-none cursor-pointer
                        ${activeGuideSection === 'reliability' ? 'bg-[#0b0f1a] border-slate-700 shadow-xl scale-102 z-10' : 'bg-transparent border-transparent hover:bg-slate-100'}
                      `}
                    >
                      <div className={`p-2 rounded-xl transition-colors ${activeGuideSection === 'reliability' ? 'bg-indigo-500/10 border border-indigo-500/20' : 'bg-white'}`}>
                        <ShieldCheck className={`w-4 h-4 ${activeGuideSection === 'reliability' ? 'text-indigo-500' : 'text-slate-400'}`} />
                      </div>
                      <div>
                        <h4 className={`text-sm font-black uppercase italic tracking-tight ${activeGuideSection === 'reliability' ? 'text-white' : 'text-slate-500'}`}>Distance Reliability</h4>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Loop Distance Factors</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveGuideSection('network')}
                      className={`
                        w-full text-left p-4 rounded-2xl border-2 transition-all group flex items-start space-x-3 outline-none cursor-pointer
                        ${activeGuideSection === 'network' ? 'bg-[#0b0f1a] border-slate-700 shadow-xl scale-102 z-10' : 'bg-transparent border-transparent hover:bg-slate-100'}
                      `}
                    >
                      <div className={`p-2 rounded-xl transition-colors ${activeGuideSection === 'network' ? 'bg-amber-500/10 border border-amber-500/20' : 'bg-white'}`}>
                        <Terminal className={`w-4 h-4 ${activeGuideSection === 'network' ? 'text-amber-500' : 'text-slate-400'}`} />
                      </div>
                      <div>
                        <h4 className={`text-sm font-black uppercase italic tracking-tight ${activeGuideSection === 'network' ? 'text-white' : 'text-slate-500'}`}>Config Switch/Router</h4>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Cisco IOS Switch Sheet</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveGuideSection('eds')}
                      className={`
                        w-full text-left p-4 rounded-2xl border-2 transition-all group flex items-start space-x-3 outline-none cursor-pointer
                        ${activeGuideSection === 'eds' ? 'bg-[#0b0f1a] border-slate-700 shadow-xl scale-102 z-10' : 'bg-transparent border-transparent hover:bg-slate-100'}
                      `}
                    >
                      <div className={`p-2 rounded-xl transition-colors ${activeGuideSection === 'eds' ? 'bg-indigo-500/10 border border-indigo-500/20' : 'bg-white'}`}>
                        <Database className={`w-4 h-4 ${activeGuideSection === 'eds' ? 'text-indigo-400' : 'text-slate-400'}`} />
                      </div>
                      <div>
                        <h4 className={`text-sm font-black uppercase italic tracking-tight ${activeGuideSection === 'eds' ? 'text-white' : 'text-slate-500'}`}>EDS Database Admin</h4>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Backup, Connections, Installations</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveGuideSection('vsd')}
                      className={`
                        w-full text-left p-4 rounded-2xl border-2 transition-all group flex items-start space-x-3 outline-none cursor-pointer
                        ${activeGuideSection === 'vsd' ? 'bg-[#0b0f1a] border-slate-700 shadow-xl scale-102 z-10' : 'bg-transparent border-transparent hover:bg-slate-100'}
                      `}
                    >
                      <div className={`p-2 rounded-xl transition-colors ${activeGuideSection === 'vsd' ? 'bg-teal-500/10 border border-teal-500/20' : 'bg-white'}`}>
                        <Cpu className={`w-4 h-4 ${activeGuideSection === 'vsd' ? 'text-teal-400' : 'text-slate-400'}`} />
                      </div>
                      <div>
                        <h4 className={`text-sm font-black uppercase italic tracking-tight ${activeGuideSection === 'vsd' ? 'text-white' : 'text-slate-500'}`}>VSD Multi-Brand Sim</h4>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Real-time Drive Commissioning</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveGuideSection('modbus')}
                      className={`
                        w-full text-left p-4 rounded-2xl border-2 transition-all group flex items-start space-x-3 outline-none cursor-pointer
                        ${activeGuideSection === 'modbus' ? 'bg-[#0b0f1a] border-slate-700 shadow-xl scale-102 z-10' : 'bg-transparent border-transparent hover:bg-slate-100'}
                      `}
                    >
                      <div className={`p-2 rounded-xl transition-colors ${activeGuideSection === 'modbus' ? 'bg-indigo-500/10 border border-indigo-500/20' : 'bg-white'}`}>
                        <Network className={`w-4 h-4 ${activeGuideSection === 'modbus' ? 'text-indigo-400' : 'text-slate-400'}`} />
                      </div>
                      <div>
                        <h4 className={`text-sm font-black uppercase italic tracking-tight ${activeGuideSection === 'modbus' ? 'text-white' : 'text-slate-500'}`}>Modbus Master Sim</h4>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Real-time Protocol Analyzer</p>
                      </div>
                    </button>
                  </div>

                  {/* Content Area */}
                  <div className="lg:col-span-3">
                    <AnimatePresence mode="wait">
                      {activeGuideSection === 'wiring' ? (
                        <motion.div
                          key="wiring-section"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="space-y-8"
                        >
                          {/* Bold Section Header */}
                          <div className="text-center mb-12 space-y-2">
                            <h2 className="text-5xl font-black uppercase tracking-tight flex items-center justify-center">
                              Anatomy of
                            </h2>
                            <p className="text-4xl font-black uppercase">
                              <span className="text-red-600">2-Wire</span>, 
                              <span className="text-orange-600"> 3-Wire</span>, and 
                              <span className="text-green-600"> 4-Wire</span>
                            </p>
                            <div className="inline-block px-4 py-1 bg-slate-100 rounded-full text-slate-500 font-bold uppercase text-xs tracking-widest mt-4">
                              Transmitter Wiring
                            </div>
                          </div>

                          {/* Top Selection Cards */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {(Object.values(TransmitterType) as TransmitterType[]).map((type) => {
                              const item = TRANSMITTER_DATA[type];
                              const isActive = activeType === type;
                              return (
                                <button
                                  key={type}
                                  id={`btn-${type}`}
                                  onClick={() => setActiveType(type)}
                                  className={`
                                    relative p-8 rounded-[2rem] border-2 transition-all duration-500 text-left cursor-pointer outline-none
                                    ${isActive ? `bg-slate-900 border-slate-900 shadow-2xl -translate-y-2` : 'bg-white border-slate-100 hover:border-slate-300'}
                                  `}
                                >
                                  <div className="flex justify-between items-start mb-6">
                                     <div className={`p-4 rounded-2xl ${isActive ? 'bg-white/10' : 'bg-slate-50'}`}>
                                       {type === TransmitterType.TWO_WIRE && <Zap className={`w-5 h-5 ${isActive ? 'text-red-400' : 'text-slate-400'}`} />}
                                       {type === TransmitterType.THREE_WIRE && <Layers className={`w-5 h-5 ${isActive ? 'text-orange-400' : 'text-slate-400'}`} />}
                                       {type === TransmitterType.FOUR_WIRE && <Cpu className={`w-5 h-5 ${isActive ? 'text-green-400' : 'text-slate-400'}`} />}
                                     </div>
                                     <span className={`text-[10px] font-black uppercase tracking-widest ${isActive ? 'text-slate-500' : 'text-slate-300'}`}>
                                       {item.loopPowered === 'LOOP POWERED' ? 'LP' : 'XP'}
                                     </span>
                                  </div>
                                  <h3 className={`text-4xl font-black uppercase italic tracking-tighter ${isActive ? 'text-white' : 'text-slate-900'}`}>{item.title}</h3>
                                  <p className={`text-[10px] font-black uppercase tracking-widest mt-2 ${isActive ? 'text-slate-400' : 'text-slate-400'}`}>{item.signalFlow}</p>
                                </button>
                              );
                            })}
                          </div>

                          <AnimatePresence mode="wait">
                            <motion.div
                              key={activeType}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="space-y-6"
                            >
                              <section className="bg-slate-900 p-8 rounded-3xl border border-slate-800 shadow-2xl relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-3xl -mr-16 -mt-16" />
                                <h4 className="text-[10px] font-black text-orange-500 uppercase tracking-[0.25em] mb-6 flex items-center">
                                  <Info className="w-4 h-4 mr-3" />
                                  Theory of Operation — {data.title}
                                </h4>
                                <div className="flex items-start space-x-6 relative z-10">
                                  <div className="p-3 rounded-2xl bg-orange-500/10 border border-orange-500/20">
                                    <Zap className="w-5 h-5 text-orange-500" />
                                  </div>
                                  <div className="space-y-6 text-slate-400 leading-relaxed font-medium">
                                      <p className="text-sm font-bold text-slate-200">{data.description}</p>
                                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 px-6 py-4 bg-slate-950/50 rounded-2xl border border-slate-800">
                                        {data.bullets.map((bullet, i) => (
                                          <li key={i} className="text-xs list-disc border-b border-slate-800/50 pb-2 last:border-0">{bullet}</li>
                                        ))}
                                      </ul>
                                  </div>
                                </div>
                              </section>

                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                {[
                                  { label: 'Power Input', value: data.wireInfo.power },
                                  { label: 'Signal Path', value: data.wireInfo.signal },
                                  { label: 'Energy Model', value: data.wireInfo.loopPoweredDesc },
                                  { label: 'Chassis Risk', value: data.wireInfo.groundRisk }
                                ].map((info, i) => (
                                  <div key={i} className="bg-[#0b0f1a] p-5 rounded-2xl border border-slate-800 shadow-xl group hover:border-slate-700 transition-colors">
                                    <p className="text-[9px] uppercase font-black text-slate-500 tracking-widest mb-2 font-mono">{info.label}</p>
                                    <p className="text-xs font-black text-white italic uppercase tracking-tight">{info.value}</p>
                                  </div>
                                ))}
                              </div>

                              <FaultMatrixTable 
                                faults={data.faultMatrix} 
                                title={data.title.toUpperCase()} 
                              />

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {SUMMARY_CARDS.map((card, i) => (
                                  <div key={i} className={`p-10 rounded-2xl border bg-[#0b0f1a] transition-all hover:scale-[1.02] flex flex-col items-center text-center ${
                                    card.title === 'FAULT RESOLVED' ? 'border-green-500/20' : 
                                    card.title === 'RECALIBRATION NEEDED' ? 'border-orange-500/20' : 
                                    'border-red-500/20'
                                  }`}>
                                    <div className="mb-6">
                                      {card.icon === 'CheckCircle2' && <CheckCircle2 className="w-8 h-8 text-green-500/80" strokeWidth={1.5} />}
                                      {card.icon === 'Settings' && <Settings className="w-8 h-8 text-orange-500/80" strokeWidth={1.5} />}
                                      {card.icon === 'X' && <X className="w-8 h-8 text-red-500/80" strokeWidth={1.5} />}
                                    </div>
                                    <div className="space-y-4">
                                      <h5 className={`text-[10px] font-black uppercase tracking-[0.25em] ${
                                        card.title === 'FAULT RESOLVED' ? 'text-green-500' : 
                                        card.title === 'RECALIBRATION NEEDED' ? 'text-orange-500' : 
                                        'text-red-500'
                                      }`}>
                                        {card.title}
                                      </h5>
                                      <p className="text-xs text-slate-400 font-medium leading-relaxed max-w-[240px]">
                                        {card.description}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          </AnimatePresence>
                        </motion.div>
                      ) : activeGuideSection === 'history' ? (
                        <motion.div
                          key="history-section"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="space-y-8"
                        >
                          <div className="text-center mb-10 space-y-3">
                            <h2 className="text-5xl font-black uppercase tracking-tight flex items-center justify-center gap-3">
                              <span className="text-[#002D5E]">Signal Standards & History</span>
                            </h2>
                            <p className="text-3xl font-black uppercase text-slate-600">
                              Evolution & <span className="text-blue-600">NAMUR NE43</span> Diagnostic Thresholds
                            </p>
                            <div className="inline-flex gap-2 justify-center mt-2">
                              <div className="px-3.5 py-1 bg-slate-100 rounded-full text-slate-500 font-bold uppercase text-[10px] tracking-widest">
                                3 - 15 psi
                              </div>
                              <div className="px-3.5 py-1 bg-slate-100 rounded-full text-slate-500 font-bold uppercase text-[10px] tracking-widest">
                                10 - 50 mA
                              </div>
                              <div className="px-3.5 py-1 bg-blue-100 text-blue-600 rounded-full font-bold uppercase text-[10px] tracking-widest">
                                4 - 20 mA Standard
                              </div>
                            </div>
                          </div>

                          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 grid md:grid-cols-2 gap-12 items-center shadow-2xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -mr-32 -mt-32" />
                            <div className="space-y-6 relative z-10">
                              <h3 className="text-3xl font-black uppercase italic italic flex items-center text-white tracking-tighter">
                                <History className="w-8 h-8 mr-4 text-blue-500" />
                                The Power of Live Zero
                              </h3>
                              <p className="text-slate-400 font-medium leading-relaxed italic pr-4">
                                All three standard ranges use a <span className="font-bold text-blue-400 italic underline decoration-blue-400/30">LIVE ZERO</span> (not absolute zero). 
                                Whether it's 3 - 15 psi or 4 - 20 mA, having a non-zero starting point allows the controller to distinguish between a "zero" reading and a faulty connection or wire break.
                              </p>
                              <div className="flex flex-wrap gap-3 pt-2">
                                <div className="px-4 py-1.5 bg-orange-500/10 text-orange-400 text-[9px] font-black uppercase rounded-lg border border-orange-500/20 tracking-widest">Fault Detection</div>
                                <div className="px-4 py-1.5 bg-blue-500/10 text-blue-400 text-[9px] font-black uppercase rounded-lg border border-blue-500/20 tracking-widest">Loop Powered</div>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4 relative z-10">
                              {[
                                { label: '3 - 15 psi', desc: 'Pneumatic Era (1950s)', id: 'pneumatic' },
                                { label: '10 - 50 mA', desc: 'Vacuum Tube Era', id: 'early-electronic' },
                                { label: '4 - 20 mA', desc: 'Transistor Era (Current)', id: 'modern' }
                              ].map((sig, i) => {
                                const isActive = activeSignalId === sig.id;
                                return (
                                <button 
                                  key={sig.id} 
                                  onClick={() => setActiveSignalId(sig.id)}
                                  className={`flex items-center justify-between p-6 rounded-2xl border-2 transition-all cursor-pointer outline-none ${isActive ? 'border-blue-500 bg-slate-950 shadow-[0_0_30px_-10px_rgba(59,130,246,0.3)] scale-102' : 'border-slate-800 bg-slate-800/30 hover:border-slate-700'}`}
                                >
                                    <div>
                                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">{sig.desc}</p>
                                      <p className={`text-2xl font-black italic tracking-tighter ${isActive ? 'text-white' : 'text-slate-400'}`}>{sig.label}</p>
                                    </div>
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isActive ? 'bg-blue-500/20' : 'bg-slate-900'}`}>
                                      <ChevronRight className={`w-5 h-5 ${isActive ? 'text-blue-400' : 'text-slate-700'}`} />
                                    </div>
                                </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {SIGNAL_HISTORY.map((sig, idx) => {
                              const isActive = activeSignalId === sig.id;
                              return (
                                <button 
                                  key={sig.id} 
                                  onClick={() => setActiveSignalId(sig.id)}
                                  className={`
                                    text-left relative p-8 rounded-[2.5rem] border-2 transition-all cursor-pointer outline-none
                                    ${isActive ? 'bg-[#0b0f1a] border-slate-700 shadow-2xl scale-102 z-10' : 'bg-white border-slate-100 hover:border-slate-200'}
                                  `}
                                >
                                  <div className="mb-6 flex items-center justify-between">
                                    <div className={`p-4 rounded-2xl ${isActive ? 'bg-slate-900 border border-slate-800' : 'bg-slate-50'}`}>
                                      {sig.icon === 'Wind' && <Wind className={`w-6 h-6 ${sig.color}`} />}
                                      {sig.icon === 'Zap' && <Zap className={`w-6 h-6 ${sig.color}`} />}
                                      {sig.icon === 'Cpu' && <Cpu className={`w-6 h-6 ${sig.color}`} />}
                                    </div>
                                    <span className={`text-[10px] font-black ${isActive ? 'text-slate-700' : 'text-slate-300'}`}>PHASE 0{idx + 1}</span>
                                  </div>
                                  <h4 className={`text-2xl font-black italic uppercase tracking-tight ${isActive ? 'text-white' : 'text-slate-800'}`}>{sig.title}</h4>
                                  <p className={`text-[10px] font-bold uppercase mb-6 ${isActive ? 'text-slate-500' : 'text-slate-400'}`}>{sig.type}</p>
                                  <div className={`p-4 rounded-xl border mb-6 transition-colors ${isActive ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
                                    <p className="text-[9px] font-black text-slate-500 uppercase mb-1 tracking-widest">Technology</p>
                                    <p className={`text-xs font-bold ${isActive ? 'text-slate-200' : 'text-slate-700'}`}>{sig.technology}</p>
                                  </div>
                                  <p className={`text-xs font-medium leading-relaxed italic ${isActive ? 'text-slate-400' : 'text-slate-500'}`}>{sig.description}</p>
                                </button>
                              );
                            })}
                          </div>

                          <AnimatePresence mode="wait">
                            <motion.div
                              key={activeSignalId}
                              initial={{ opacity: 0, scale: 0.98 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.98 }}
                              className="space-y-8"
                            >
                              {/* Quick Summary Cards (Bento Style) */}
                              <div className="bg-[#0b0f1a] border border-slate-800 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-[80px]" />
                                <div className="space-y-2 relative z-10">
                                  <span className="inline-flex items-center px-2.5 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-full text-[9px] font-black uppercase tracking-wider">
                                    Quick Comparison Digest
                                  </span>
                                  <h3 className="text-xl font-black uppercase italic tracking-tight text-white">
                                    {activeSignal.title} Overview
                                  </h3>
                                  <p className="text-xs text-slate-400 max-w-2xl font-medium leading-relaxed">
                                    {activeSignalId === 'pneumatic' && "A physical, electrical-free design ideal for hazardous high-torque machinery. Highly reliable but limited by air line lag and severe tube maintenance demands."}
                                    {activeSignalId === 'early-electronic' && "A heavy-duty solid-state system utilizing strong loop current. Resilient to connection defects but restricted by massive thermal output and spark dangers."}
                                    {activeSignalId === 'modern' && "The ultimate modern two-wire standard. Highly cost-effective; powers instruments directly over active signals, but requires careful shielding to prevent AC hum."}
                                  </p>
                                </div>
                                <div className="flex gap-3 shrink-0 relative z-10">
                                  <div className="bg-emerald-500/5 border border-emerald-500/15 p-4 rounded-2xl text-center min-w-[130px]">
                                    <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest block mb-1">Key Strengths</span>
                                    <span className="text-xs font-black text-emerald-300 uppercase tracking-tight">
                                      {activeSignalId === 'pneumatic' && "Intrinsically Safe"}
                                      {activeSignalId === 'early-electronic' && "High Penetration"}
                                      {activeSignalId === 'modern' && "Loop Power & HART"}
                                    </span>
                                  </div>
                                  <div className="bg-red-500/5 border border-red-500/15 p-4 rounded-2xl text-center min-w-[130px]">
                                    <span className="text-[9px] font-black text-red-400 uppercase tracking-widest block mb-1">Key Weakness</span>
                                    <span className="text-xs font-black text-red-300 uppercase tracking-tight">
                                      {activeSignalId === 'pneumatic' && "Signal Lag"}
                                      {activeSignalId === 'early-electronic' && "Excessive Heat"}
                                      {activeSignalId === 'modern' && "Ground Loops"}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Advantages & Disadvantages Analysis Grid */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                {/* Advantages section */}
                                <div className="bg-[#0b0f1a] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
                                  <div className="p-6 bg-emerald-500/5 border-b border-slate-800/80 flex items-center space-x-3">
                                    <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                                      <ThumbsUp className="w-4 h-4 text-emerald-400" />
                                    </div>
                                    <div>
                                      <h4 className="font-black text-xs uppercase tracking-wider text-emerald-400">
                                        Core Advantages
                                      </h4>
                                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Strength Profile</p>
                                    </div>
                                  </div>
                                  <div className="p-6 md:p-8 space-y-4 flex-1 bg-[#07090f]/40">
                                    {activeSignal.advantages?.map((adv, idx) => {
                                      const colonIndex = adv.indexOf(':');
                                      const title = colonIndex !== -1 ? adv.substring(0, colonIndex) : adv;
                                      const desc = colonIndex !== -1 ? adv.substring(colonIndex + 1).trim() : '';
                                      return (
                                        <div 
                                          key={idx} 
                                          className="p-4 rounded-2xl bg-slate-950/45 border border-slate-900 hover:border-emerald-500/25 hover:bg-emerald-500/[0.01] transition-all group flex items-start space-x-4"
                                        >
                                          <div className="mt-0.5 flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center transition-colors group-hover:bg-emerald-500/20">
                                            <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
                                          </div>
                                          <div className="space-y-1">
                                            <p className="text-xs font-black text-slate-100 uppercase tracking-tight group-hover:text-emerald-300 transition-colors">
                                              {title}
                                            </p>
                                            <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
                                              {desc}
                                            </p>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Disadvantages section */}
                                <div className="bg-[#0b0f1a] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
                                  <div className="p-6 bg-red-500/5 border-b border-slate-800/80 flex items-center space-x-3">
                                    <div className="p-2 bg-red-500/10 border border-red-500/20 rounded-xl">
                                      <AlertTriangle className="w-4 h-4 text-red-400" />
                                    </div>
                                    <div>
                                      <h4 className="font-black text-xs uppercase tracking-wider text-red-400">
                                        Core Disadvantages
                                      </h4>
                                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Challenge Profile</p>
                                    </div>
                                  </div>
                                  <div className="p-6 md:p-8 space-y-4 flex-1 bg-[#07090f]/40">
                                    {activeSignal.disadvantages?.map((disadv, idx) => {
                                      const colonIndex = disadv.indexOf(':');
                                      const title = colonIndex !== -1 ? disadv.substring(0, colonIndex) : disadv;
                                      const desc = colonIndex !== -1 ? disadv.substring(colonIndex + 1).trim() : '';
                                      return (
                                        <div 
                                          key={idx} 
                                          className="p-4 rounded-2xl bg-slate-950/45 border border-slate-900 hover:border-red-500/25 hover:bg-red-500/[0.01] transition-all group flex items-start space-x-4"
                                        >
                                          <div className="mt-0.5 flex-shrink-0 w-6 h-6 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center transition-colors group-hover:bg-red-500/20">
                                            <X className="w-3.5 h-3.5 text-red-400" />
                                          </div>
                                          <div className="space-y-1">
                                            <p className="text-xs font-black text-slate-100 uppercase tracking-tight group-hover:text-red-300 transition-colors">
                                              {title}
                                            </p>
                                            <p className="text-[11px] text-slate-400 font-medium leading-relaxed">
                                              {desc}
                                            </p>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>

                              <FaultMatrixTable 
                                faults={activeSignal.faultMatrix} 
                                title={activeSignal.title.toUpperCase()} 
                              />

                              {activeSignalId === 'modern' && (
                                <motion.div 
                                  initial={{ opacity: 0, y: 15 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: 0.1 }}
                                  className="bg-white rounded-[2rem] border-2 border-slate-100 p-8 space-y-8 shadow-sm font-sans text-left mt-8"
                                >
                                  {/* Custom header */}
                                  <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 pb-5 gap-4">
                                    <div className="space-y-1">
                                      <h3 className="text-3xl font-black uppercase text-[#002D5E] tracking-tight">
                                        NAMUR NE43 Standard
                                      </h3>
                                      <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                                        Standard Signal Levels for 4-20 mA Analog Loops
                                      </p>
                                    </div>
                                    <span className="self-start md:self-auto px-4 py-1.5 bg-[#002D5E]/5 text-[#002D5E] text-[10px] font-black uppercase tracking-wider rounded-full border border-[#002D5E]/10">
                                      IEC 60381-1 Harmonized
                                    </span>
                                  </div>

                                  <div className="bg-slate-50/50 rounded-2xl p-6 border border-slate-100/80 space-y-4">
                                    <h4 className="text-sm font-black uppercase tracking-wider text-slate-700">
                                      What is NAMUR NE43?
                                    </h4>
                                    <p className="text-xs text-slate-600 leading-relaxed font-normal">
                                      NAMUR NE43 is an international recommendation of the NAMUR association that defines standard analog signal ranges and fault thresholds for 2-wire transmitters. By creating specific current bands below <code className="font-mono bg-slate-100 px-1 rounded">4.0 mA</code> and above <code className="font-mono bg-slate-100 px-1 rounded">20.0 mA</code>, instruments can instantly communicate sensor hardware failure, wiring breakdown, and saturation states directly to host PLCs or DCS controllers without interrupting primary digital HART channels.
                                    </p>
                                  </div>

                                  {/* Interactive Range Overview Visualizer */}
                                  <div className="space-y-6">
                                    <div className="flex justify-between items-center">
                                      <h4 className="text-sm font-black uppercase tracking-wider text-[#002D5E] flex items-center gap-2">
                                        <Activity className="w-4 h-4 text-blue-500" />
                                        Interactive Signal Range Overview
                                      </h4>
                                      <span className="text-[10px] font-bold text-slate-400 uppercase">
                                        Click a region to inspect parameters
                                      </span>
                                    </div>

                                    {/* The Horizontal Colored Bar */}
                                    <div className="relative">
                                      <div className="grid grid-cols-12 gap-1 h-14 w-full rounded-2xl overflow-hidden bg-slate-100 p-1 border border-slate-200">
                                        
                                        {/* Segment 1: Low Hardware Fault (<= 3.6 mA) */}
                                        <button 
                                          onClick={() => setSelectedNamurRegion('low-fault')}
                                          className={`col-span-2 relative group focus:outline-none transition-all rounded-l-xl flex flex-col justify-center items-center cursor-pointer ${selectedNamurRegion === 'low-fault' ? 'bg-rose-500 shadow-inner scale-[0.98]' : 'bg-rose-500/90 hover:bg-rose-500'}`}
                                        >
                                          <span className="text-white text-[10px] font-black tracking-tighter uppercase">≤ 3.6 mA</span>
                                          <span className="text-[7.5px] text-rose-100 font-bold block scale-90">HARDWARE FAULT</span>
                                          {selectedNamurRegion === 'low-fault' && (
                                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-rose-500 rotate-45" />
                                          )}
                                        </button>

                                        {/* Segment 2: Saturation Low (3.6 - 4.0 mA) */}
                                        <button 
                                          onClick={() => setSelectedNamurRegion('low-sat')}
                                          className={`col-span-2 relative group focus:outline-none transition-all flex flex-col justify-center items-center cursor-pointer ${selectedNamurRegion === 'low-sat' ? 'bg-amber-500 shadow-inner scale-[0.98]' : 'bg-amber-500/80 hover:bg-amber-500'}`}
                                        >
                                          <span className="text-white text-[10px] font-black tracking-tighter uppercase">3.6 - 4.0 mA</span>
                                          <span className="text-[7.5px] text-amber-100/45 font-bold block scale-90 group-hover:text-amber-100 transition-colors">SATURATION</span>
                                          {selectedNamurRegion === 'low-sat' && (
                                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-amber-500 rotate-45" />
                                          )}
                                        </button>

                                        {/* Segment 3: Normal Operation (4.0 - 20.0 mA) */}
                                        <button 
                                          onClick={() => setSelectedNamurRegion('normal')}
                                          className={`col-span-4 relative group focus:outline-none transition-all flex flex-col justify-center items-center cursor-pointer ${selectedNamurRegion === 'normal' ? 'bg-emerald-600 shadow-inner scale-[0.98]' : 'bg-emerald-600/80 hover:bg-emerald-600'}`}
                                        >
                                          <span className="text-white text-[11px] font-black uppercase tracking-widest">Normal Operation</span>
                                          <span className="text-[8px] text-emerald-100 font-bold uppercase transition-colors">4.0 - 20.0 mA</span>
                                          {selectedNamurRegion === 'normal' && (
                                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-emerald-600 rotate-45" />
                                          )}
                                        </button>

                                        {/* Segment 4: Saturation High (20.0 - 20.5 mA) */}
                                        <button 
                                          onClick={() => setSelectedNamurRegion('high-sat')}
                                          className={`col-span-2 relative group focus:outline-none transition-all flex flex-col justify-center items-center cursor-pointer ${selectedNamurRegion === 'high-sat' ? 'bg-amber-500 shadow-inner scale-[0.98]' : 'bg-amber-500/80 hover:bg-amber-500'}`}
                                        >
                                          <span className="text-white text-[10px] font-black tracking-tighter uppercase">20.0-20.5 mA</span>
                                          <span className="text-[7.5px] text-amber-100/45 font-bold block scale-90 group-hover:text-amber-100 transition-colors">SATURATION</span>
                                          {selectedNamurRegion === 'high-sat' && (
                                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-amber-500 rotate-45" />
                                          )}
                                        </button>

                                        {/* Segment 5: High Hardware Fault (>= 21.0 mA) */}
                                        <button 
                                          onClick={() => setSelectedNamurRegion('high-fault')}
                                          className={`col-span-2 relative group focus:outline-none transition-all rounded-r-xl flex flex-col justify-center items-center cursor-pointer ${selectedNamurRegion === 'high-fault' ? 'bg-rose-500 shadow-inner scale-[0.98]' : 'bg-rose-500/90 hover:bg-rose-500'}`}
                                        >
                                          <span className="text-white text-[10px] font-black tracking-tighter uppercase">≥ 21.0 mA</span>
                                          <span className="text-[7.5px] text-rose-100 font-bold block scale-90">HARDWARE FAULT</span>
                                          {selectedNamurRegion === 'high-fault' && (
                                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-rose-500 rotate-45" />
                                          )}
                                        </button>

                                      </div>
                                    </div>

                                    {/* Selected Region Detailed Context Panel */}
                                    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 grid md:grid-cols-12 gap-4 items-center">
                                      <div className="md:col-span-4 flex items-center space-x-3.5 border-r border-slate-200/60 pr-4">
                                        <div className={`p-3 rounded-xl ${
                                          selectedNamurRegion.includes('fault') ? 'bg-rose-100 text-rose-600' :
                                          selectedNamurRegion.includes('sat') ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
                                        }`}>
                                          {selectedNamurRegion.includes('fault') ? <AlertOctagon className="w-5 h-5" /> :
                                           selectedNamurRegion.includes('sat') ? <AlertTriangle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                                        </div>
                                        <div>
                                          <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest leading-none mb-1">Current State</p>
                                          <h5 className={`text-sm font-black uppercase tracking-tight ${
                                            selectedNamurRegion.includes('fault') ? 'text-rose-600' :
                                            selectedNamurRegion.includes('sat') ? 'text-amber-600' : 'text-emerald-600'
                                          }`}>
                                            {selectedNamurRegion === 'low-fault' && "Hardware Fault (Low)"}
                                            {selectedNamurRegion === 'low-sat' && "Downscale Saturation"}
                                            {selectedNamurRegion === 'normal' && "Normal Operation"}
                                            {selectedNamurRegion === 'high-sat' && "Upscale Saturation"}
                                            {selectedNamurRegion === 'high-fault' && "Hardware Fault (High)"}
                                          </h5>
                                        </div>
                                      </div>

                                      <div className="md:col-span-8">
                                        <p className="text-xs text-slate-600 leading-relaxed font-medium">
                                          {selectedNamurRegion === 'low-fault' && "Indicates a critical hardware break or wiring disruption. In this downscale state (typically ≤ 3.6 mA), transmitter power is maintained but the circuit signal falls below the valid boundary. This signals immediate diagnostic alarms to shut down the process loop safely."}
                                          {selectedNamurRegion === 'low-sat' && "The physical process variable is slightly below the configuration's Lower Range Value (LRV / 0%). The signal saturation band is 3.8 mA to 4.0 mA. The loop is healthy, but the process limits are being exceeded."}
                                          {selectedNamurRegion === 'normal' && "Valid linear measurement status. Current output maps 1-to-1 linearly with physical process parameters (4.0 mA representing 0% LRV, and 20.0 mA representing 100% URV). High-reliability analog state."}
                                          {selectedNamurRegion === 'high-sat' && "The physical process parameter has exceeded 100% of the active Upper Range Value (URV). Saturation occurs between 20.0 mA and 20.5 mA, alerting systems of over-range without flagging immediate hardware failure."}
                                          {selectedNamurRegion === 'high-fault' && "A high-scale diagnostic fault triggered due to severe over-range conditions, internal electronic temperature constraints, chip failures, or sensor wiring failures. Thresholds typically scale up to ≥ 21.0 mA."}
                                        </p>
                                      </div>
                                    </div>

                                    {/* Legends (similar to the image) */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-1 text-[11px]">
                                      <div className="flex items-center space-x-2 bg-indigo-50/10 p-2.5 rounded-xl border border-indigo-100/40">
                                        <span className="w-3 h-3 rounded-full bg-rose-500 flex-shrink-0" />
                                        <div>
                                          <p className="font-bold text-slate-800 leading-tight">Hardware Fault</p>
                                          <p className="text-[9px] text-slate-400">Device/wiring fault indicator</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center space-x-2 bg-indigo-50/10 p-2.5 rounded-xl border border-indigo-100/40">
                                        <span className="w-3 h-3 rounded-full bg-amber-500 flex-shrink-0" />
                                        <div>
                                          <p className="font-bold text-slate-800 leading-tight">Saturation</p>
                                          <p className="text-[9px] text-slate-400">Process over active boundaries</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center space-x-2 bg-indigo-50/10 p-2.5 rounded-xl border border-indigo-100/40">
                                        <span className="w-3 h-3 rounded-full bg-emerald-600 flex-shrink-0" />
                                        <div>
                                          <p className="font-bold text-slate-800 leading-tight">Normal Operation</p>
                                          <p className="text-[9px] text-slate-400">Standard linear current range</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center space-x-2 bg-indigo-50/10 p-2.5 rounded-xl border border-indigo-100/40">
                                        <span className="w-3 h-3 rounded-full bg-slate-400 flex-shrink-0" />
                                        <div>
                                          <p className="font-bold text-slate-800 leading-tight">Vendor Specific</p>
                                          <p className="text-[9px] text-slate-400">Different alarm configurations</p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Alarm Threshold Levels Table */}
                                  <div className="space-y-4 pt-4 border-t border-slate-100">
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                                      <h4 className="text-sm font-black uppercase tracking-wider text-[#002D5E] flex items-center gap-2">
                                        <Server className="w-4 h-4 text-blue-500" />
                                        Manufacturer Alarm Threshold Levels (mA)
                                      </h4>
                                      <span className="text-[9px] font-black text-rose-500 bg-rose-50 px-2 py-0.5 rounded border border-rose-100 uppercase">
                                        Safety Compliance Data
                                      </span>
                                    </div>

                                    <div className="border border-slate-100 rounded-2xl overflow-hidden shadow-inner bg-[#07090f]/5">
                                      <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                          <tr className="bg-slate-900 border-b border-slate-800 text-slate-300">
                                            <th className="px-6 py-4 font-black uppercase tracking-wider">Manufacturer / Model</th>
                                            <th className="px-6 py-4 font-black uppercase tracking-wider text-rose-300">Downscale Failure (Low Alarm)</th>
                                            <th className="px-6 py-4 font-black uppercase tracking-wider text-[#00FF66]">Upscale Failure (High Alarm)</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200/60 font-medium text-slate-700 bg-white">
                                          <tr className="hover:bg-slate-50/80 transition-colors">
                                            <td className="px-6 py-4 font-bold text-slate-900">Rosemount 3051S</td>
                                            <td className="px-6 py-4 font-mono bg-rose-50/45 text-rose-700 font-bold">≤ 3.6 mA</td>
                                            <td className="px-6 py-4 font-mono bg-emerald-50/10 text-emerald-700 font-bold">≥ 22.5 mA</td>
                                          </tr>
                                          <tr className="hover:bg-slate-50/80 transition-colors">
                                            <td className="px-6 py-4 font-bold text-slate-900">Rosemount 3144P</td>
                                            <td className="px-6 py-4 font-mono bg-rose-50/45 text-rose-700 font-bold">≤ 3.6 mA</td>
                                            <td className="px-6 py-4 font-mono bg-emerald-50/10 text-emerald-700 font-bold">21.5 mA ≤ I ≤ 23.0 mA</td>
                                          </tr>
                                          <tr className="hover:bg-slate-50/80 transition-colors">
                                            <td className="px-6 py-4 font-bold text-slate-900">ABB (TTH300 / TTX300)</td>
                                            <td className="px-6 py-4 font-mono bg-rose-50/45 text-rose-700 font-bold">≤ 3.7 mA</td>
                                            <td className="px-6 py-4 font-mono bg-emerald-50/10 text-emerald-700 font-bold">≥ 22.0 mA</td>
                                          </tr>
                                          <tr className="hover:bg-slate-50/80 transition-colors">
                                            <td className="px-6 py-4 font-bold text-slate-900">Yokogawa (YTA610 / YTA710)</td>
                                            <td className="px-6 py-4 font-mono bg-rose-50/45 text-rose-700 font-bold">≤ 3.2 mA</td>
                                            <td className="px-6 py-4 font-mono bg-emerald-50/10 text-emerald-700 font-bold">≥ 21.6 mA</td>
                                          </tr>
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                </motion.div>
                              )}
                            </motion.div>
                          </AnimatePresence>
                        </motion.div>
                      ) : activeGuideSection === 'calibration' ? (
                        <motion.div
                          key="calibration-section"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="max-w-5xl mx-auto"
                        >
                          {/* Realistic Poster Display */}
                          <div className="relative group">
                            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/20 to-indigo-600/20 rounded-[2.5rem] blur opacity-25 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
                            <div className="relative bg-white border-2 border-slate-100 rounded-[2.5rem] overflow-hidden shadow-2xl">
                              <img 
                                src="/src/assets/images/calibration_poster_1779028429060.png" 
                                alt="Temperature Transmitter Calibration Poster" 
                                className="w-full h-auto object-cover"
                                referrerPolicy="no-referrer"
                              />
                              
                              <div className="absolute inset-x-0 bottom-0 p-8 bg-gradient-to-t from-slate-900/90 to-transparent flex items-end justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <div className="space-y-1">
                                  <p className="text-white font-black uppercase italic tracking-widest text-lg">Field Protocol v2.4</p>
                                  <p className="text-slate-300 text-xs font-bold uppercase tracking-widest">Official Calibration Standard</p>
                                </div>
                                <button className="bg-white text-slate-900 p-4 rounded-2xl shadow-xl hover:scale-110 active:scale-95 transition-all">
                                  <ExternalLink className="w-6 h-6" />
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div className="p-8 bg-white border-2 border-slate-100 rounded-[2rem] shadow-lg">
                              <ShieldCheck className="w-8 h-8 text-green-600 mb-4" />
                              <h4 className="text-sm font-black uppercase tracking-widest mb-2 italic">Accuracy First</h4>
                              <p className="text-xs text-slate-500 font-medium leading-relaxed">Follow every step of the NIST-traceable protocol precisely to ensure process safety.</p>
                            </div>
                            <div className="p-8 bg-white border-2 border-slate-100 rounded-[2rem] shadow-lg">
                              <Settings2 className="w-8 h-8 text-blue-600 mb-4" />
                              <h4 className="text-sm font-black uppercase tracking-widest mb-2 italic">Standard Gear</h4>
                              <p className="text-xs text-slate-500 font-medium leading-relaxed">Ensure your calibrator battery is at &gt;80% and probes are cleaned with 99% IPA before use.</p>
                            </div>
                            <div className="p-8 bg-white border-2 border-slate-100 rounded-[2rem] shadow-lg">
                              <ClipboardCheck className="w-8 h-8 text-indigo-600 mb-4" />
                              <h4 className="text-sm font-black uppercase tracking-widest mb-2 italic">Data Integrity</h4>
                              <p className="text-xs text-slate-500 font-medium leading-relaxed">Log all pre-calibration 'As-Found' values and post-calibration 'As-Left' results.</p>
                            </div>
                          </div>
                        </motion.div>
                      ) : activeGuideSection === 'reliability' ? (
                        <motion.div
                          key="reliability-section"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="max-w-4xl mx-auto bg-white shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-sm overflow-hidden border border-slate-200 relative"
                        >
                          {/* 1. Poster Header */}
                          <div className="p-8 pb-4">
                            <h2 className="text-[#002D5E] text-4xl md:text-6xl font-black tracking-tighter text-center leading-none">
                              HOW FAR CAN A <span className="text-[#15803D]">4-20 mA</span> SIGNAL TRAVEL RELIABLY?
                            </h2>
                            <div className="h-1 w-full bg-[#15803D] mt-6 flex items-center justify-center relative">
                               <div className="absolute bg-white px-8">
                                  <div className="w-12 h-12 rounded-full border-2 border-[#15803D] flex items-center justify-center bg-white shadow-sm">
                                     <Activity className="w-6 h-6 text-[#15803D]" />
                                  </div>
                               </div>
                            </div>
                            <div className="text-center mt-10 space-y-2">
                               <p className="text-lg md:text-xl font-bold text-slate-700">
                                 The 4-20 mA signal can be transmitted over long distances, limited primarily by the <span className="text-[#15803D]">loop resistance</span> and the <span className="text-[#15803D]">supply voltage</span>.
                               </p>
                            </div>
                          </div>

                          {/* 2. Top Section: Distance & Diagram */}
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 border-t border-slate-200">
                            {/* Left: Distance Estimate */}
                            <div className="lg:col-span-5 p-8 border-r border-slate-200">
                               <div className="flex items-start space-x-4 mb-6">
                                  <div className="bg-[#15803D] p-2 rounded-lg">
                                     <MapPin className="w-6 h-6 text-white" />
                                  </div>
                                  <h3 className="text-[#002D5E] text-xl font-black tracking-tight leading-tight uppercase font-sans">MAXIMUM DISTANCE ESTIMATE</h3>
                               </div>
                               <p className="text-sm font-bold text-slate-600 leading-relaxed">
                                 In most industrial settings using standard <span className="text-[#15803D]">18 AWG</span> or <span className="text-[#15803D]">16 AWG</span> wiring, the 4-20 mA signal can travel several kilometers (<span className="text-[#15803D] font-black">up to 5 km</span>), provided the minimum voltage requirements are met.
                               </p>
                            </div>

                            {/* Right: Diagram */}
                            <div className="lg:col-span-7 p-8 bg-slate-50/30">
                               <div className="flex justify-between items-center mb-4">
                                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">TYPICAL 4-20 mA LOOP</h4>
                               </div>
                               <div className="relative h-48 flex items-center justify-between px-4">
                               {/* Transmitter */}
                                  <div className="flex flex-col items-center space-y-2 z-10 relative">
                                     <p className="text-[10px] font-black uppercase text-slate-500">TRANSMITTER</p>
                                     <div className="w-16 h-16 bg-[#005CAD] rounded-full border-4 border-[#004A8A] flex items-center justify-center shadow-lg relative">
                                        <div className="w-10 h-6 bg-slate-900 rounded flex items-center justify-center">
                                           <span className="text-[10px] font-mono text-green-400">20.00</span>
                                        </div>
                                        {/* Polarity Symbols */}
                                        <div className="absolute -right-4 top-[14px] text-[12px] font-black text-[#CC0000]">+</div>
                                        <div className="absolute -right-4 bottom-[14px] text-[12px] font-black text-slate-900">−</div>
                                     </div>
                                  </div>

                                  {/* Receiver */}
                                  <div className="flex flex-col items-center space-y-2 z-10 relative">
                                     <div className="text-[10px] font-black uppercase text-slate-500 text-center">RECEIVER<br/>(PLC / DCS / INDICATOR)</div>
                                     <div className="w-16 h-20 bg-slate-800 rounded border-2 border-slate-700 flex flex-col p-1.5 space-y-2 shadow-lg relative">
                                        {/* Polarity Symbols */}
                                        <div className="absolute -left-4 top-[14px] text-[12px] font-black text-[#CC0000]">+</div>
                                        <div className="absolute -left-4 bottom-[14px] text-[12px] font-black text-slate-900">−</div>
                                        <div className="w-full h-8 bg-slate-900 rounded shadow-inner" />
                                        <div className="grid grid-cols-2 gap-1">
                                           {[...Array(4)].map((_, i) => <div key={i} className="w-full h-1 bg-slate-600 rounded-full" />)}
                                        </div>
                                     </div>
                                  </div>

                                  {/* Wiring Lines */}
                                  <svg className="absolute inset-0 w-full h-full pointer-events-none">
                                     {/* Red Path (+) */}
                                     <path d="M 120,95 L 300,95" fill="none" stroke="#CC0000" strokeWidth="2.5" />
                                     <circle cx="120" cy="95" r="3" fill="#CC0000" />
                                     <circle cx="300" cy="95" r="3" fill="#CC0000" />
                                     
                                     {/* Black Path (-) */}
                                     <path d="M 120,115 L 300,115" fill="none" stroke="#000000" strokeWidth="2.5" />
                                     <circle cx="120" cy="115" r="3" fill="#000000" />
                                     <circle cx="300" cy="115" r="3" fill="#000000" />

                                     <text x="210" y="85" textAnchor="middle" className="text-[10px] font-black fill-slate-500 italic">4–20 mA SIGNAL</text>
                                     <text x="210" y="145" textAnchor="middle" className="text-[10px] font-black fill-slate-500 italic">CABLE LENGTH (Up to 5 km)</text>
                                  </svg>

                                  {/* Loop Resistance RL Overlay */}
                                  <div className="absolute right-12 top-1/2 -translate-y-1/2 flex items-center">
                                     <div className="h-12 w-4 border-y border-r border-slate-300 flex items-center justify-end px-1">
                                        <div className="w-1.5 h-6 bg-slate-200 border border-slate-300" />
                                     </div>
                                     <div className="ml-2 flex flex-col items-start translate-y-8">
                                        <span className="text-[10px] font-black text-slate-400 italic">RL</span>
                                        <span className="text-[8px] font-bold text-slate-400 uppercase leading-none">LOOP<br/>RESISTANCE</span>
                                     </div>
                                  </div>
                               </div>
                            </div>
                         </div>

                          {/* 3. Middle Section: Key Factors */}
                          <div className="bg-[#002D5E] py-3 px-8">
                             <h3 className="text-white text-center font-black italic tracking-widest text-lg uppercase">KEY FACTORS THAT DETERMINE MAXIMUM DISTANCE</h3>
                          </div>

                          <div className="p-8 space-y-6">
                             {/* Factor 1: Loop Resistance */}
                             <div className="bg-white border-2 border-slate-100 rounded-[2rem] p-8 shadow-sm hover:shadow-md transition-shadow">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                                   <div className="lg:col-span-7 space-y-4">
                                      <div className="flex items-center space-x-3 text-[#002D5E]">
                                         <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                                            <Activity className="w-5 h-5 text-[#002D5E]" />
                                         </div>
                                         <h4 className="font-black text-lg uppercase tracking-tight">1. LOOP RESISTANCE (R<sub className="text-xs">L</sub>)</h4>
                                      </div>
                                      <p className="text-xs font-semibold text-slate-505 leading-relaxed italic text-slate-500">
                                         The total loop resistance includes cable resistance, receiver input impedance, intrinsic safety barriers, and any additional series devices. Higher resistance increases voltage drop across the loop, which reduces transmitter operating margin.
                                      </p>
                                      
                                      {/* Aligned Variable Explanations */}
                                      <div className="grid grid-cols-1 gap-2 pt-2">
                                         <div className="flex items-center space-x-3 text-[11px] font-bold text-slate-600 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                                            <span className="font-mono bg-blue-100/70 text-blue-800 px-2 py-0.5 rounded text-[10px] min-w-[50px] text-center">ΔV</span>
                                            <span>= Total Voltage Drop across the current loop (Volts)</span>
                                         </div>
                                         <div className="flex items-center space-x-3 text-[11px] font-bold text-slate-600 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                                            <span className="font-mono bg-blue-100/70 text-blue-800 px-2 py-0.5 rounded text-[10px] min-w-[50px] text-center">I</span>
                                            <span>= Loop Current (0.02 Amps / 20mA maximum signaling limit)</span>
                                         </div>
                                         <div className="flex items-center space-x-3 text-[11px] font-bold text-slate-600 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                                            <span className="font-mono bg-blue-100/70 text-blue-800 px-2 py-0.5 rounded text-[10px] min-w-[50px] text-center">R<sub>L</sub></span>
                                            <span>= Total Loop Resistance (Ohms Ω), sum of resistor load and cable</span>
                                         </div>
                                      </div>
                                   </div>
                                   
                                   <div className="lg:col-span-5">
                                      <div className="bg-slate-50 p-6 border-2 border-slate-200/60 rounded-2xl text-center relative overflow-hidden flex flex-col items-center justify-center min-h-[140px] shadow-inner">
                                         <span className="absolute top-2 right-4 text-[8px] font-black text-slate-400 tracking-widest uppercase">OHM'S LAW EQUATION</span>
                                         <div className="text-3xl font-black font-mono text-[#002D5E] py-4 select-none tracking-tight flex items-center space-x-2">
                                            <span>ΔV</span>
                                            <span className="text-[#15803D]">=</span>
                                            <span>I</span>
                                            <span className="text-slate-400 text-2xl">×</span>
                                            <span>R<sub className="text-lg font-sans font-bold text-[#15803D]">L</sub></span>
                                         </div>
                                         <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mt-1">Voltage Drop increases with Resistance</p>
                                      </div>
                                   </div>
                                </div>
                             </div>

                             {/* Factor 2: Supply Voltage */}
                             <div className="bg-white border-2 border-slate-100 rounded-[2rem] p-8 shadow-sm hover:shadow-md transition-shadow">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                                   <div className="lg:col-span-7 space-y-4">
                                      <div className="flex items-center space-x-3 text-[#002D5E]">
                                         <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                                            <Zap className="w-5 h-5 text-orange-600" />
                                         </div>
                                         <h4 className="font-black text-lg uppercase tracking-tight">2. SUPPLY VOLTAGE (V<sub className="text-xs">s</sub>)</h4>
                                      </div>
                                      <p className="text-xs font-semibold text-slate-500 leading-relaxed italic">
                                         The voltage supply must remain high enough for the loop transmitter to operate correctly. If the voltage drops below the transmitter's minimum operational voltage (V_min), the loop fails to signal up to 20mA.
                                      </p>
                                      
                                      {/* Aligned Variable Explanations */}
                                      <div className="grid grid-cols-1 gap-2 pt-2">
                                         <div className="flex items-center space-x-3 text-[11px] font-bold text-slate-600 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                                            <span className="font-mono bg-orange-100/70 text-orange-850 px-2 py-0.5 rounded text-[10px] min-w-[50px] text-center text-orange-800">R<sub>L(max)</sub></span>
                                            <span>= Maximum Allowable Loop Resistance (Ω) before failure</span>
                                         </div>
                                         <div className="flex items-center space-x-3 text-[11px] font-bold text-slate-600 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                                            <span className="font-mono bg-orange-100/70 text-orange-850 px-2 py-0.5 rounded text-[10px] min-w-[50px] text-center text-orange-800">V<sub>s</sub></span>
                                            <span>= Loop DC Power Supply Voltage (typically 24 Volts DC)</span>
                                         </div>
                                         <div className="flex items-center space-x-3 text-[11px] font-bold text-slate-600 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                                            <span className="font-mono bg-orange-100/70 text-orange-850 px-2 py-0.5 rounded text-[10px] min-w-[50px] text-center text-orange-800">V<sub>min</sub></span>
                                            <span>= Transmitter minimum operating terminal limit (typically 12V)</span>
                                         </div>
                                         <div className="flex items-center space-x-3 text-[11px] font-bold text-slate-600 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                                            <span className="font-mono bg-orange-100/70 text-orange-850 px-2 py-0.5 rounded text-[10px] min-w-[50px] text-center text-orange-800">0.02</span>
                                            <span>= Represents the 20 mA full scale current limit in Amps</span>
                                         </div>
                                      </div>
                                   </div>
                                   
                                   <div className="lg:col-span-5">
                                      <div className="bg-slate-50 p-6 border-2 border-slate-200/60 rounded-2xl text-center relative overflow-hidden flex flex-col items-center justify-center min-h-[160px] shadow-inner">
                                         <span className="absolute top-2 right-4 text-[8px] font-black text-slate-400 tracking-widest uppercase">FRACTIONAL LOOP FORMULA</span>
                                         <div className="py-2 flex items-center justify-center font-mono text-[#002D5E] font-black text-xl md:text-2xl space-x-3 select-none">
                                            <span className="font-bold relative">R<sub className="text-xs align-sub font-sans font-black">L(max)</sub></span>
                                            <span className="text-[#15803D]">=</span>
                                            <div className="flex flex-col items-center">
                                               <span className="border-b-2 border-slate-400 px-4 pb-1.5 font-black text-lg md:text-xl">V<sub className="text-xs font-sans">s</sub> − V<sub className="text-xs font-sans">min</sub></span>
                                               <span className="pt-1.5 font-black text-lg md:text-xl text-[#002D5E]">0.02</span>
                                            </div>
                                         </div>
                                         <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mt-3">Determines maximum permitted cable run</p>
                                      </div>
                                   </div>
                                </div>
                             </div>

                             {/* Factor 3: Cable Characteristics */}
                             <div className="bg-white border-2 border-slate-100 rounded-[2rem] p-8 shadow-sm hover:shadow-md transition-shadow">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                                   <div className="lg:col-span-7 space-y-4">
                                      <div className="flex items-center space-x-3 text-[#002D5E]">
                                         <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                                            <ShieldCheck className="w-5 h-5 text-emerald-600" />
                                         </div>
                                         <h4 className="font-black text-lg uppercase tracking-tight">3. CABLE CHARACTERISTICS</h4>
                                      </div>
                                      <p className="text-xs font-semibold text-slate-500 leading-relaxed italic">
                                         Wire diameter (AWG) directly dictates loop resistance per meter. Selecting the correct gauge, shielding, and termination standard is critical for long-range reliability on field loops.
                                      </p>
                                      
                                      <div className="space-y-3 pt-2">
                                         <div className="flex items-start space-x-3 text-xs text-slate-600">
                                            <div className="w-5 h-5 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                                               <Wind className="w-3 h-3 text-amber-600" />
                                            </div>
                                            <p className="font-medium"><strong>Wire Gauge Size</strong>: Use larger cross-sections (18 AWG or 16 AWG) to minimize cable resistance over long distances.</p>
                                         </div>
                                         <div className="flex items-start space-x-3 text-xs text-slate-600">
                                            <div className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                                               <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                            </div>
                                            <p className="font-medium"><strong>Shield & Drain</strong>: Use twisted-pair shielded conductors. Ground the drain wire strictly at the receiver panel side to prevent ground loops.</p>
                                         </div>
                                         <div className="flex items-start space-x-3 text-xs text-slate-600">
                                            <div className="w-5 h-5 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                                               <Activity className="w-3 h-3 text-blue-600" />
                                            </div>
                                            <p className="font-medium"><strong>External Noise Protection</strong>: Lower cable capacitance protects from fast-transient voltage surges and high electromagnetic interference.</p>
                                         </div>
                                      </div>
                                   </div>
                                   
                                   <div className="lg:col-span-5">
                                      <div className="bg-slate-905 hover:bg-slate-950 duration-500 p-6 rounded-2xl relative overflow-hidden flex flex-col items-center justify-center min-h-[160px] shadow-xl border border-slate-800 text-center text-white bg-slate-900">
                                         <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl" />
                                         <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-3">SHIELDED TWISTED PAIR (STP) CROSS-SECTION</p>
                                         <div className="flex items-center justify-center space-x-2 p-3 bg-slate-950 rounded-xl border border-slate-800/85">
                                            <div className="w-7 h-7 rounded-full bg-[#CC0000] border-2 border-white flex items-center justify-center text-[10px] font-black">+</div >
                                            <div className="w-7 h-7 rounded-full bg-slate-800 border-2 border-white flex items-center justify-center text-[10px] font-black">−</div >
                                            <div className="w-7 h-7 rounded-full bg-green-600 border border-dashed border-white flex items-center justify-center text-[9px] font-black">G</div>
                                         </div>
                                         <p className="text-[10px] font-bold text-slate-400 mt-3 italic text-center">Balanced signal rejection shields from local EMI</p>
                                      </div>
                                   </div>
                                </div>
                             </div>
                          </div>

                          {/* 4. Poster Footer */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-0 border-t border-slate-200">
                             <div className="p-8 border-r border-slate-200 flex items-center space-x-6">
                                <div className="w-12 h-12 flex items-center justify-center">
                                   <div className="relative">
                                      <div className="absolute inset-0 bg-yellow-400 blur-md opacity-30 animate-pulse" />
                                      <BookOpen className="w-10 h-10 text-yellow-600 relative z-10" />
                                   </div>
                                </div>
                                <div>
                                   <h5 className="text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">PRACTICAL INSIGHT</h5>
                                   <p className="text-xs font-bold text-slate-600 leading-relaxed italic">
                                      A properly engineered 4-20 mA loop is highly robust against electrical noise, making it the industry standard for process instrumentation in oil & gas, power plants, water treatment, and manufacturing facilities.
                                   </p>
                                </div>
                             </div>
                             <div className="p-8 flex items-center space-x-6">
                                <div className="w-12 h-12 flex items-center justify-center">
                                   <Target className="w-10 h-10 text-indigo-800" />
                                </div>
                                <p className="text-xs font-bold text-slate-500 leading-normal italic">
                                   Small design decisions — such as cable selection, loop calculations, and power supply sizing — can significantly impact <span className="text-[#002D5E] font-black uppercase">long-distance reliability.</span>
                                </p>
                             </div>
                          </div>
                        </motion.div>
                      ) : activeGuideSection === 'network' ? (
                        <motion.div
                          key="network-section"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500"
                        >
                          {/* Title Banner */}
                          <div className="bg-[#0b0f1a] rounded-[2.5rem] p-8 md:p-12 border-2 border-slate-800 text-white relative overflow-hidden shadow-2xl">
                             <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-[100px] -mr-40 -mt-40" />
                             <div className="relative z-10 space-y-4">
                                <div className="inline-flex items-center px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse">
                                   <Terminal className="w-4 h-4 mr-2" />
                                   Cisco Active Network Console & Reference Sheet
                                </div>
                                <h1 className="text-4xl md:text-5xl font-black uppercase italic tracking-tighter leading-none text-white">
                                   CONFIG SWITCH ROUTER / FIREWALL
                                 </h1>
                                <p className="text-slate-400 text-sm font-medium leading-relaxed max-w-2xl font-semibold">
                                   Industrial networks linking programmable controllers (PLCs), DCS nodes, and firewalls require managed Layer 2/3 switches and security appliances. Master Cisco IOS switch and ASA firewall syntax, prompt states, and diagnostics.
                                </p>
                             </div>
                          </div>

                          {/* Interactive Platform Selector Tabs */}
                          <div className="flex flex-col sm:flex-row gap-4 bg-slate-100 p-2 rounded-2xl border border-slate-200">
                             <button
                               type="button"
                               onClick={() => {
                                 setActiveCiscoTab('switch');
                                 setTerminalLogs(prev => [...prev, "--- CONSOLE REDIRECTED TO CISCO IOS SWITCH (C2960) ---", "Switch>"]);
                               }}
                               className={`flex-1 flex items-center justify-center space-x-3 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${activeCiscoTab === 'switch' ? 'bg-[#0b0f1a] text-white shadow-lg border border-slate-800' : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900 border border-transparent'}`}
                             >
                                <Server className="w-4 h-4" />
                                <span>Cisco IOS Switch (C2960)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveCiscoTab('router');
                                  setTerminalLogs(prev => [...prev, "--- CONSOLE REDIRECTED TO CISCO IOS ROUTER ---", "Router>"]);
                                }}
                                className={`flex-1 flex items-center justify-center space-x-3 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${activeCiscoTab === 'router' ? 'bg-[#0b0f1a] text-white shadow-lg border border-slate-800' : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900 border border-transparent'}`}
                              >
                                 <Network className="w-4 h-4" />
                                 <span>Cisco IOS Router</span>
                             </button>
                             <button
                               type="button"
                               onClick={() => {
                                 setActiveCiscoTab('firewall');
                                 setTerminalLogs(prev => [...prev, "--- CONSOLE REDIRECTED TO CISCO ASA FIREWALL ---", "ciscoasa>"]);
                               }}
                               className={`flex-1 flex items-center justify-center space-x-3 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${activeCiscoTab === 'firewall' ? 'bg-[#0b0f1a] text-white shadow-lg border border-slate-800' : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900 border border-transparent'}`}
                             >
                                <ShieldCheck className="w-4 h-4" />
                                <span>Cisco ASA Firewall</span>
                             </button>
                             <button
                               type="button"
                               onClick={() => {
                                 setActiveCiscoTab('topology');
                               }}
                               className={`flex-1 flex items-center justify-center space-x-3 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${activeCiscoTab === 'topology' ? 'bg-[#0b0f1a] text-white shadow-lg border border-slate-800' : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900 border border-transparent'}`}
                             >
                                <Globe className="w-4 h-4" />
                                <span>Industrial Topology</span>
                             </button>
                          </div>

                          {activeCiscoTab === 'topology' ? (
                              <IndustrialTopology />
                           ) : (
                              <>
                                 {/* Network Topology & Concept Architecture Explainer Note */}
                          <div className="bg-white rounded-[2rem] border-2 border-slate-100 p-8 space-y-6 shadow-sm font-sans text-left">
                             <div className="border-b border-slate-100 pb-5">
                                <span className="inline-flex items-center px-2.5 py-1 bg-indigo-50 text-indigo-850 border border-indigo-200 text-[10px] font-black uppercase tracking-widest rounded-md">
                                   <BookOpen className="w-3.5 h-3.5 mr-1.5 text-indigo-650" />
                                   Network Concept Hub
                                </span>
                                <h3 className="text-xl font-black uppercase tracking-tight text-slate-900 mt-2">
                                   Router, Firewall, & Switch Concept Reference
                                 </h3>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                   Brief educational guide explaining the differences and functional coordination between core hardware network layers.
                                </p>
                             </div>

                             <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                                {/* Left Side: Dynamic Topology Flow Map */}
                                <div className="lg:col-span-4 bg-[#05070f] p-6 rounded-2xl border-4 border-slate-900 font-mono text-xs text-slate-300 relative overflow-hidden flex flex-col justify-center items-center self-start w-full">
                                   <div className="absolute top-2 left-4 text-[8px] text-slate-500 font-black uppercase tracking-widest">
                                      Topology Diagram
                                   </div>
                                   
                                   <div className="space-y-3.5 w-full max-w-xs text-center py-2">
                                      {/* Internet */}
                                      <div className="flex flex-col items-center">
                                         <div className="bg-[#0b0f1a] border border-slate-800 text-slate-400 px-3.5 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider select-none shadow">
                                            🌐 Internet
                                         </div>
                                         <div className="h-4 w-0.5 bg-gradient-to-b from-blue-500 to-indigo-500 my-0.5" />
                                      </div>

                                      {/* Router */}
                                      <div className="flex flex-col items-center">
                                         <div className="bg-indigo-950/80 border-2 border-indigo-500 text-indigo-300 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest min-w-[150px] shadow">
                                            [Router]
                                            <div className="text-[7.5px] text-indigo-400 font-medium normal-case font-mono mt-0.5">Gateway & Routes</div>
                                         </div>
                                         <div className="h-4 w-0.5 bg-gradient-to-b from-indigo-500 to-rose-500 my-0.5" />
                                      </div>

                                      {/* Firewall */}
                                      <div className="flex flex-col items-center">
                                         <div className="bg-rose-950/80 border-2 border-rose-500 text-rose-300 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest min-w-[150px] shadow">
                                            [Firewall]
                                            <div className="text-[7.5px] text-rose-400 font-medium normal-case font-mono mt-0.5">Filter Guard Security</div>
                                         </div>
                                         <div className="h-4 w-0.5 bg-gradient-to-b from-rose-500 to-emerald-500 my-0.5" />
                                      </div>

                                      {/* Switch */}
                                      <div className="flex flex-col items-center">
                                         <div className="bg-emerald-950/80 border-2 border-emerald-500 text-emerald-300 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest min-w-[150px] shadow">
                                            [Switch]
                                            <div className="text-[7.5px] text-emerald-400 font-medium normal-case font-mono mt-0.5">Local LAN Distribution</div>
                                         </div>
                                         <div className="flex justify-center gap-6 mt-1 flex-row">
                                            <span className="w-0.5 h-3 bg-emerald-500/60" />
                                            <span className="w-0.5 h-3 bg-emerald-500/60" />
                                            <span className="w-0.5 h-3 bg-emerald-500/60" />
                                         </div>
                                      </div>

                                      {/* End Devices */}
                                      <div className="flex justify-center gap-1.5">
                                         <span className="bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded text-[8px] font-bold">💻 PC</span>
                                         <span className="bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded text-[8px] font-bold">⚙️ PLC</span>
                                         <span className="bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded text-[8px] font-bold">📺 HMI</span>
                                      </div>
                                   </div>
                                </div>

                                {/* Right Side: Explanation Cards Grid */}
                                <div className="lg:col-span-8 flex flex-col justify-between gap-4">
                                   {/* 1. Router */}
                                   <div className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/20 text-left">
                                      <div className="flex items-center space-x-2 mb-1.5">
                                         <div className="w-5 h-5 rounded bg-indigo-150 text-indigo-700 flex items-center justify-center font-black text-[10px]">1</div>
                                         <h4 className="text-xs font-black uppercase tracking-wide text-indigo-950 font-mono">1. Router (Gateway)</h4>
                                      </div>
                                      <div className="text-[11px] text-slate-600 space-y-1 font-semibold leading-relaxed">
                                         <p><span className="text-indigo-805 font-black text-indigo-800">Primary Function:</span> Connects different networks and intelligently routes data based on IP Addresses.</p>
                                         
                                         <p className="italic text-slate-500 mt-1"><span className="text-indigo-700 font-bold">Analogy:</span> Acts like a <strong className="text-indigo-900 font-sans">"Traffic Controller"</strong> directing data toward correct destination networks.</p>
                                      </div>
                                   </div>

                                   {/* 2. Firewall */}
                                   <div className="p-4 rounded-xl border border-rose-100 bg-rose-50/20 text-left">
                                      <div className="flex items-center space-x-2 mb-1.5">
                                         <div className="w-5 h-5 rounded bg-rose-150 text-rose-700 flex items-center justify-center font-black text-[10px]">2</div>
                                         <h4 className="text-xs font-black uppercase tracking-wide text-rose-950 font-mono">2. Firewall (Security Guard)</h4>
                                      </div>
                                      <div className="text-[11px] text-slate-600 space-y-1 font-semibold leading-relaxed">
                                         <p><span className="text-rose-805 font-black text-rose-800">Primary Function:</span> Safeguards the network by inspecting and filtering traffic to block unauthorized access and threats.</p>
                                         <p className="italic text-slate-500 mt-1"><span className="text-rose-700 font-bold">Analogy:</span> Acts as a <strong className="text-rose-900 font-sans">"Checkpoint Gate"</strong> verifying credentials before allowing any traffic inside.</p>
                                      </div>
                                   </div>

                                   {/* 3. Switch */}
                                   <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/20 text-left">
                                      <div className="flex items-center space-x-2 mb-1.5">
                                         <div className="w-5 h-5 rounded bg-emerald-150 text-emerald-700 flex items-center justify-center font-black text-[10px]">3</div>
                                         <h4 className="text-xs font-black uppercase tracking-wide text-emerald-950 font-mono">3. Network Switch</h4>
                                      </div>
                                      <div className="text-[11px] text-slate-600 space-y-1 font-semibold leading-relaxed">
                                         <p><span className="text-emerald-805 font-black text-emerald-800">Primary Function:</span> Connects multiple devices together within a single local network (LAN) using MAC Addresses.</p>
                                         
                                         <p className="italic text-slate-500 mt-1"><span className="text-emerald-700 font-bold">Analogy:</span> Acts like a local <strong className="text-emerald-900 font-sans">"Power Strip"</strong> delivering dedicated lines directly to specific devices inside a building.</p>
                                       </div>
                                    </div>

                                  </div>

                                  {/* Running-config vs Startup-config Comparison Section */}
                                    <div className="col-span-1 lg:col-span-12 border-t border-slate-100 pt-6 space-y-4">
                                       <div className="flex items-center space-x-2">
                                          <span className="inline-flex items-center px-2 py-0.5 bg-amber-50 text-amber-850 border border-amber-200 text-[9px] font-black uppercase tracking-widest rounded-md">
                                             💡 Memory States
                                          </span>
                                          <h4 className="text-sm font-black uppercase tracking-tight text-slate-900 font-mono">
                                             Cisco Configuration Memory States (RAM vs NVRAM)
                                          </h4>
                                       </div>
                                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                                          {/* Column 1: running-config */}
                                          <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/20 text-left space-y-3">
                                             <div className="flex items-center justify-between">
                                                <div className="flex items-center space-x-1">
                                                   <div className="w-4 h-4 rounded bg-blue-100 text-blue-700 flex items-center justify-center font-black text-[9px]">1</div>
                                                   <span className="text-xs font-black font-mono tracking-wide text-blue-950">
                                                      show running-config
                                                   </span>
                                                </div>
                                                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[8px] font-black uppercase tracking-wider rounded font-mono">
                                                   RAM (Active)
                                                </span>
                                             </div>
                                             
                                             <div className="text-[11px] text-slate-600 space-y-1.5 font-semibold leading-relaxed">
                                                <p><span className="text-blue-900 font-bold">Concept:</span> The active, real-time configuration currently running in memory.</p>
                                                <p><span className="text-blue-900 font-bold">Volatility:</span> <span className="text-rose-600 font-black">Temporary.</span> Lost immediately if the device reboots or loses power.</p>
                                                <p><span className="text-blue-900 font-bold">Analogy:</span> An unsaved document or draft open on your computer screen.</p>
                                             </div>

                                             <div className="bg-[#0b0f1a] p-2 rounded-lg border border-slate-800 font-mono text-[10px] text-slate-300">
                                                <span className="text-slate-500 font-bold">#</span> show running-config
                                             </div>
                                          </div>

                                          {/* Column 2: startup-config */}
                                          <div className="p-4 rounded-xl border border-purple-100 bg-purple-50/20 text-left space-y-3">
                                             <div className="flex items-center justify-between">
                                                <div className="flex items-center space-x-1 flex-1">
                                                   <div className="w-4 h-4 rounded bg-purple-100 text-purple-700 flex items-center justify-center font-black text-[9px]">2</div>
                                                   <span className="text-xs font-black font-mono tracking-wide text-purple-950">
                                                      show startup-config
                                                   </span>
                                                </div>
                                                <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-[8px] font-black uppercase tracking-wider rounded font-mono shrink-0">
                                                   NVRAM (Saved)
                                                </span>
                                             </div>

                                             <div className="text-[11px] text-slate-600 space-y-1.5 font-semibold leading-relaxed">
                                                <p><span className="text-purple-900 font-bold">Concept:</span> The static configuration loaded automatically during device boot.</p>
                                                <p><span className="text-purple-900 font-bold">Volatility:</span> <span className="text-emerald-700 font-black">Persistent.</span> Safe across reboots, power cuts, and restarts.</p>
                                                <p><span className="text-purple-900 font-bold">Analogy:</span> A file explicitly saved to a permanent hard disk or thumb drive.</p>
                                             </div>

                                             <div className="bg-[#0b0f1a] p-2 rounded-lg border border-slate-800 font-mono text-[10px] text-slate-300">
                                                <span className="text-slate-500 font-bold">#</span> show startup-config
                                             </div>
                                          </div>
                                       </div>

                                       {/* Unified Save Banner */}
                                       <div className="p-3.5 bg-amber-50/40 rounded-xl border border-amber-100 text-[11px] text-slate-700 font-semibold flex items-start space-x-2 mt-2">
                                          <span className="text-xs">💡</span>
                                          <p className="leading-relaxed">
                                             To persist changes, copy active configurations from RAM to NVRAM using <code className="font-mono bg-white px-1.5 py-0.5 border border-slate-200 rounded font-bold text-amber-900">write memory</code> or <code className="font-mono bg-white px-1.5 py-0.5 border border-slate-200 rounded font-bold text-amber-900">copy running-config startup-config</code>.
                                          </p>
                                       </div>
                                    </div>
                                 </div>
                              </div>

                          {/* Guided Learning Labs Interactive Workshop */}
                          <div className="bg-white rounded-[2rem] border-2 border-slate-100 p-8 space-y-6 shadow-sm font-sans text-left">
                             <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                                <div className="space-y-1 text-left">
                                   <div className="inline-flex items-center px-2.5 py-1 bg-amber-50 text-amber-850 border border-amber-200 text-[10px] font-black uppercase tracking-widest rounded-md">
                                      <Award className="w-3.5 h-3.5 mr-1.5 text-amber-600 animate-pulse" />
                                      Guided Network Learning Session
                                   </div>
                                   <h3 className="text-xl font-black uppercase tracking-tight text-slate-900 mt-2">
                                      Interactive Cisco Configuration Labs
                                   </h3>
                                   <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                      Perform tasks in the live terminal below. Commands are dynamically validated against target parameters.
                                   </p>
                                </div>
                                <div className="text-right">
                                   <button
                                      type="button"
                                      onClick={() => {
                                         const lab = CISCO_LEARNING_LABS.find(l => l.id === activeLabId);
                                         if (lab) {
                                            setLabStepsCompleted(prev => ({
                                               ...prev,
                                               [activeLabId]: lab.steps.map(() => false)
                                            }));
                                            setTerminalPromptState('user');
                                            setTerminalLogs(prev => [...prev, `--- Lab "${lab.title}" Progress Status Reset ---`, lab.device === 'switch' ? "Switch>" : "ciscoasa>"]);
                                         }
                                      }}
                                      className="px-3 py-1.5 border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-xl text-[10px] font-black uppercase tracking-tight transition-all cursor-pointer inline-flex items-center"
                                   >
                                      <RefreshCw className="w-3 h-3 mr-1.5" />
                                      Reset Lab Steps
                                   </button>
                                </div>
                             </div>

                             <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
                                {/* Selection subgrid list */}
                                <div className="lg:col-span-5 space-y-3">
                                   <h4 className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8] mb-1">SELECT LEARNING MODULE</h4>
                                   <div className="grid grid-cols-1 gap-2.5">
                                      {CISCO_LEARNING_LABS.map((lab) => {
                                         const steps = labStepsCompleted[lab.id] || [];
                                         const doneCount = steps.filter(Boolean).length;
                                         const isFullyComplete = steps.length > 0 && doneCount === steps.length;
                                         const active = activeLabId === lab.id;

                                         return (
                                            <div
                                               key={lab.id}
                                               onClick={() => {
                                                  setActiveLabId(lab.id);
                                                  setActiveCiscoTab(lab.device as 'switch' | 'firewall');
                                               }}
                                               className={`p-4 rounded-2xl border-2 text-left cursor-pointer transition-all ${
                                                  active 
                                                     ? 'border-indigo-600 bg-slate-50 shadow-sm' 
                                                     : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                                               }`}
                                            >
                                               <div className="flex items-center justify-between mb-1.5">
                                                  <span className={`px-2 py-0.5 text-[8px] rounded font-black uppercase tracking-wider ${
                                                     lab.difficulty === 'Basic' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                                  }`}>
                                                     {lab.difficulty}
                                                  </span>
                                                  <span className="text-[8px] font-black uppercase font-mono tracking-widest text-slate-400">
                                                     {lab.device === 'switch' ? 'IOS SWITCH' : 'ASA FIREWALL'}
                                                  </span>
                                               </div>
                                               <h5 className="font-extrabold text-[#002D5E] text-xs leading-snug font-sans">
                                                  {lab.title}
                                               </h5>
                                               
                                               {/* Progress indicator */}
                                               <div className="mt-3 flex items-center justify-between gap-4">
                                                  <div className="flex-1 bg-slate-205 h-1 rounded-full overflow-hidden">
                                                     <div 
                                                        className={`h-full transition-all duration-300 ${isFullyComplete ? 'bg-amber-500' : 'bg-indigo-600'}`}
                                                        style={{ width: `${(doneCount / steps.length) * 100}%` }}
                                                     />
                                                  </div>
                                                  <span className="text-[10px] font-black tracking-tighter text-slate-600 whitespace-nowrap font-mono">
                                                     {doneCount} / {steps.length} Tasks
                                                  </span>
                                               </div>
                                            </div>
                                         );
                                      })}
                                   </div>
                                </div>

                                {/* Focus Active lab information and checklists */}
                                <div className="lg:col-span-7 bg-slate-50/50 border border-slate-200/60 p-6 rounded-3xl space-y-6 flex flex-col justify-between text-left">
                                   {(() => {
                                      const lab = CISCO_LEARNING_LABS.find(l => l.id === activeLabId);
                                      if (!lab) return null;
                                      
                                      const steps = labStepsCompleted[lab.id] || [];
                                      const doneCount = steps.filter(Boolean).length;
                                      const isFullyComplete = steps.length > 0 && doneCount === steps.length;

                                      return (
                                         <div className="space-y-5 h-full flex flex-col justify-between text-left">
                                            <div className="space-y-4 text-left">
                                               <div className="flex items-start justify-between gap-4 border-b border-slate-250 pb-4">
                                                  <div className="text-left">
                                                     <span className="text-[9px] font-black uppercase text-[#94a3b8] tracking-widest">ACTIVE LAB OBJECTIVES</span>
                                                     <h4 className="font-black text-sm text-slate-800 leading-tight mt-0.5">
                                                        {lab.title}
                                                     </h4>
                                                  </div>
                                                  <button
                                                     type="button"
                                                     onClick={() => {
                                                        setActiveCiscoTab(lab.device as 'switch' | 'firewall');
                                                        setTerminalPromptState('user');
                                                        
                                                        // reset active terminal state variables corresponding to loaded simulation
                                                        if (lab.device === 'switch') {
                                                           setSwitchHostname('Switch');
                                                           setSecretPassword(null);
                                                           setSimulatedVlans([
                                                              { id: 10, name: 'PLC_NET', ports: 'Fa0/1' },
                                                              { id: 20, name: 'DCS_NET', ports: 'Fa0/2' },
                                                              { id: 30, name: 'FIELDBUS', ports: '' }
                                                           ]);
                                                           setPortSecurityLog(false);
                                                        } else {
                                                           setFirewallHostname('ciscoasa');
                                                           setIsInsideNameifSet(false);
                                                           setInsideLevel(100);
                                                           setInsideIp('192.168.1.1');
                                                           setInsideShut(false);
                                                           setObjectNetworkSegment(null);
                                                           setSubnetBoundSegment(null);
                                                           setDynamicNatEnabled(false);
                                                        }

                                                        // Reset completion stats
                                                        setLabStepsCompleted(prev => ({
                                                           ...prev,
                                                           [lab.id]: lab.steps.map(() => false)
                                                        }));

                                                        setTerminalLogs([
                                                           `--- Guided Scenario Reset: ${lab.title} ---`,
                                                           `Objective: ${lab.objective}`,
                                                           "Initial device systems booted. Port registers online.",
                                                           "Type instructions matching requirements in terminal input below.",
                                                           "",
                                                           lab.device === 'switch' ? "Switch>" : "ciscoasa>"
                                                        ]);
                                                     }}
                                                     className="px-3 py-1.5 bg-indigo-600 hover:bg-[#0b0f1a] border-0 text-white font-black text-[10px] rounded-lg tracking-tight uppercase transition-all shadow-sm cursor-pointer whitespace-nowrap"
                                                  >
                                                     Quick Boot Setup
                                                  </button>
                                               </div>

                                               <p className="text-xs font-medium text-slate-600 bg-white p-3.5 rounded-xl border border-slate-100 leading-relaxed italic text-left">
                                                  {lab.objective}
                                               </p>

                                               <div className="space-y-2.5 text-left">
                                                  <span className="text-[9px] font-black uppercase text-[#94a3b8] tracking-widest block mb-1">TASK MILESTONES PROGRESS</span>
                                                  {lab.steps.map((step, sIdx) => {
                                                     const isDone = steps[sIdx];
                                                     return (
                                                        <div 
                                                           key={step.id} 
                                                           className={`flex items-start space-x-3 p-2.5 rounded-xl border transition-colors ${
                                                              isDone 
                                                                 ? 'bg-emerald-50/50 border-emerald-100 text-slate-700' 
                                                                 : 'bg-white border-slate-100 text-slate-600'
                                                           }`}
                                                        >
                                                           <div className="mt-0.5">
                                                              {isDone ? (
                                                                 <CheckCircle2 className="w-4 h-4 text-emerald-600 fill-emerald-100 flex-shrink-0" />
                                                              ) : (
                                                                 <div className="w-4 h-4 rounded-full border-2 border-slate-200 flex-shrink-0 flex items-center justify-center text-[7px] font-bold text-slate-400">
                                                                    {sIdx + 1}
                                                                 </div>
                                                              )}
                                                           </div>
                                                           <div className="flex-1 min-w-0 text-left">
                                                              <p className={`text-xs ${isDone ? 'font-semibold line-through text-slate-400 text-left' : 'font-medium text-left'}`}>
                                                                 {step.text}
                                                              </p>
                                                           </div>
                                                        </div>
                                                     );
                                                  })}
                                               </div>
                                            </div>

                                            {/* Fully completed Reward panel */}
                                            {isFullyComplete && (
                                               <div className="bg-gradient-to-r from-amber-500/10 to-amber-600/10 border border-amber-200 p-4 rounded-2xl flex items-center space-x-4 animate-in fade-in duration-300">
                                                  <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-600 flex items-center justify-center flex-shrink-0">
                                                     <Award className="w-6 h-6 animate-bounce text-amber-600" />
                                                  </div>
                                                  <div className="text-left">
                                                     <h5 className="text-xs font-black uppercase text-amber-800 tracking-wide">
                                                        LAB ACCOMPLISHED!
                                                     </h5>
                                                     <p className="text-[10px] text-amber-700/80 font-bold leading-normal mt-0.5">
                                                        You have successfully completed this network simulation milestone! Try other modules or inspect configurations in real-time.
                                                     </p>
                                                  </div>
                                               </div>
                                            )}
                                         </div>
                                      );
                                   })()}
                                </div>
                             </div>
                          </div>

                          {/* Interactive Prompt State Flow Map */}
                          <div className="bg-white rounded-[2rem] border-2 border-slate-100 p-8 space-y-6 shadow-sm">
                             <div className="space-y-1">
                                <h3 className="text-sm font-black uppercase text-slate-400 tracking-wider">
                                   {activeCiscoTab === 'switch' ? 'Cisco IOS Switch Prompt States' : activeCiscoTab === 'router' ? 'Cisco IOS Router Prompt States' : 'Cisco ASA Firewall Prompt States'}
                                </h3>
                                <p className="text-xs font-bold text-slate-500 italic">Prompts progress from low privilege to direct security configuration. Click any stage card to override in the virtual live terminal.</p>
                             </div>
                             
                             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
                                {/* Stage 1 */}
                                <div 
                                  onClick={() => {
                                    setTerminalPromptState('user');
                                    setTerminalLogs([...terminalLogs, activeCiscoTab === 'switch' ? "Switch>" : activeCiscoTab === 'router' ? "Router>" : "ciscoasa>"]);
                                  }}
                                  className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${terminalPromptState === 'user' ? 'border-amber-500 bg-amber-50/50 scale-102 shadow-md' : 'border-slate-100 hover:border-slate-200'}`}
                                >
                                   <div className="flex items-center justify-between mb-2">
                                      <span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">STAGE 1</span>
                                      <span className="text-xs font-mono font-black text-amber-600">
                                         {activeCiscoTab === 'switch' ? 'Switch>' : activeCiscoTab === 'router' ? 'Router>' : 'ciscoasa>'}
                                      </span>
                                   </div>
                                   <h4 className="font-black hover:text-slate-900 text-slate-800 text-sm uppercase font-sans">
                                      {activeCiscoTab === 'switch' ? 'User EXEC Mode' : activeCiscoTab === 'router' ? 'Router User EXEC' : 'ASA User EXEC Mode'}
                                   </h4>
                                   <p className="text-[10px] text-slate-500 font-medium leading-normal mt-1">
                                      {activeCiscoTab === 'switch' ? 'Basic monitoring view. Only risk-free diagnostic checks permitted.' : activeCiscoTab === 'router' ? 'Router monitoring view. Run risk-free diagnostic and view checks.' : 'Unauthenticated read-only firewall gateway. Command checking.'}
                                   </p>
                                   <div className="mt-3 text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 inline-block px-2 py-0.5 rounded uppercase font-mono">
                                      Type "enable"
                                   </div>
                                </div>

                                {/* Stage 2 */}
                                <div 
                                  onClick={() => {
                                    setTerminalPromptState('privileged');
                                    setTerminalLogs([...terminalLogs, activeCiscoTab === 'switch' ? "Switch#" : activeCiscoTab === 'router' ? "Router#" : "ciscoasa#"]);
                                  }}
                                  className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${terminalPromptState === 'privileged' ? 'border-amber-500 bg-amber-50/50 scale-102 shadow-md' : 'border-slate-100 hover:border-slate-200'}`}
                                >
                                   <div className="flex items-center justify-between mb-2">
                                      <span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">STAGE 2</span>
                                      <span className="text-xs font-mono font-black text-amber-600">
                                         {activeCiscoTab === 'switch' ? 'Switch#' : activeCiscoTab === 'router' ? 'Router#' : 'ciscoasa#'}
                                      </span>
                                   </div>
                                   <h4 className="font-black hover:text-slate-900 text-slate-800 text-sm uppercase font-sans">
                                      {activeCiscoTab === 'switch' ? 'Privileged EXEC Mode' : activeCiscoTab === 'router' ? 'Router Privileged EXEC' : 'ASA Privileged EXEC'}
                                   </h4>
                                   <p className="text-[10px] text-slate-500 font-medium leading-normal mt-1">
                                      {activeCiscoTab === 'switch' ? 'Allows view checks, configurations download, backups, reloads, and diagnostics.' : activeCiscoTab === 'router' ? 'Allows deep configuration inspections, routing tables, backups, and interface diagnostics.' : 'Detailed administrative display. Inspect rules, stateful link records and trans tables.'}
                                   </p>
                                   <div className="mt-3 text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 inline-block px-2 py-0.5 rounded uppercase font-mono">
                                      Type "configure terminal"
                                   </div>
                                </div>

                                {/* Stage 3 */}
                                <div 
                                  onClick={() => {
                                    setTerminalPromptState('config');
                                    setTerminalLogs([...terminalLogs, activeCiscoTab === 'switch' ? "Switch(config)#" : activeCiscoTab === 'router' ? "Router(config)#" : "ciscoasa(config)#"]);
                                  }}
                                  className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${terminalPromptState === 'config' ? 'border-amber-500 bg-amber-50/50 scale-102 shadow-md' : 'border-slate-100 hover:border-slate-200'}`}
                                >
                                   <div className="flex items-center justify-between mb-2">
                                      <span className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8]">STAGE 3</span>
                                      <span className="text-xs font-mono font-black text-amber-600">
                                         {activeCiscoTab === 'switch' ? 'Switch(config)#' : activeCiscoTab === 'router' ? 'Router(config)#' : 'ciscoasa(config)#'}
                                      </span>
                                   </div>
                                   <h4 className="font-black hover:text-slate-900 text-slate-800 text-sm uppercase font-sans">
                                      {activeCiscoTab === 'switch' ? 'Global Configuration' : activeCiscoTab === 'router' ? 'Router Global Configuration' : 'ASA Global Configuration'}
                                   </h4>
                                   <p className="text-[10px] text-slate-500 font-medium leading-normal mt-1">
                                      {activeCiscoTab === 'switch' ? 'Command access to alter physical interface bindings and VLAN partitions.' : activeCiscoTab === 'router' ? 'Full interface IP bindings, routing rule creation, and gateway default pathways configuration.' : 'Policy writing level. Formulate dynamic NAT maps, interfaces, site-to-site VPNs, and ACL groups.'}
                                   </p>
                                   <div className="mt-3 text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 inline-block px-2 py-0.5 rounded uppercase font-mono">
                                      Type "exit" to back out
                                   </div>
                                </div>
                             </div>
                          </div>

                          {/* Cisco Command List & Table */}
                          <div className="bg-white rounded-[2rem] border-2 border-slate-100 p-8 space-y-6 shadow-sm">
                             <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="space-y-1">
                                   <h3 className="text-xl font-black uppercase tracking-tight text-slate-900">
                                      {activeCiscoTab === 'switch' ? 'Cisco IOS Switch Reference Sheet' : activeCiscoTab === 'router' ? 'Cisco IOS Router Reference Sheet' : 'Cisco ASA Firewall Reference Sheet'}
                                   </h3>
                                   <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                      {activeCiscoTab === 'switch' ? 'Standard and Intermediate Switch syntax matches for industrial LAN loops' : activeCiscoTab === 'router' ? 'Standard and Intermediate Router diagnostic syntax and interface configuration matches' : 'Integrated firewall rulesets, static/dynamic NAT mappings, and IPsec configurations'}
                                   </p>
                                </div>
                                <div className="relative max-w-sm w-full">
                                   <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                                      <Search className="w-4 h-4 text-slate-400" />
                                   </div>
                                   <input
                                      type="text"
                                      placeholder="Search commands, syntax, descriptions..."
                                      value={cliSearchText}
                                      onChange={(e) => setCliSearchText(e.target.value)}
                                      className="w-full pl-9 pr-4 py-2 border-2 border-slate-200 rounded-xl text-xs font-medium focus:border-slate-950 focus:outline-none transition-colors"
                                   />
                                </div>
                             </div>

                             <div className="overflow-x-auto border border-slate-150 rounded-2xl">
                                <table className="w-full text-left border-collapse text-xs">
                                   <thead>
                                      <tr className="bg-slate-50 border-b border-slate-150 text-slate-400 font-black uppercase tracking-widest text-[9px] select-none">
                                         <th className="p-4">Category & Topic</th>
                                         <th className="p-4">Syntax Command</th>
                                         <th className="p-4">Description / Operational Logic</th>
                                         <th className="p-4 text-right">Console Emulator</th>
                                      </tr>
                                   </thead>
                                   <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                                      {(activeCiscoTab === 'switch' ? CISCO_SWITCH_COMMANDS : activeCiscoTab === 'router' ? CISCO_ROUTER_COMMANDS : CISCO_FIREWALL_COMMANDS).filter(cmd => 
                                         cmd.syntax.toLowerCase().includes(cliSearchText.toLowerCase()) || 
                                         cmd.desc.toLowerCase().includes(cliSearchText.toLowerCase()) ||
                                         cmd.topic.toLowerCase().includes(cliSearchText.toLowerCase()) ||
                                         cmd.category.toLowerCase().includes(cliSearchText.toLowerCase())
                                      ).map((cmd, idx) => (
                                         <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="p-4 whitespace-nowrap space-y-1 max-w-[200px]">
                                               <div className="flex items-center space-x-1.5">
                                                  <span className={`px-2 py-0.5 text-[8px] rounded font-black uppercase tracking-widest select-none border ${cmd.category === 'Basic' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200'}`}>
                                                     {cmd.category}
                                                  </span>
                                               </div>
                                               <p className="text-[10px] font-black text-[#002D5E] uppercase tracking-wide truncate">{cmd.topic}</p>
                                            </td>
                                            <td className="p-4 font-mono font-black text-slate-900 text-[11px] select-text">
                                               <span className="bg-slate-50 select-text outline-none px-2 py-1 rounded inline-block border border-slate-100 whitespace-pre-wrap">{cmd.syntax}</span>
                                            </td>
                                            <td className="p-4 text-slate-500 italic leading-relaxed font-sans text-[11px]">
                                               {cmd.desc}
                                            </td>
                                            <td className="p-4 text-right whitespace-nowrap">
                                               <button
                                                 type="button"
                                                 onClick={() => executeCommand(cmd.syntax)}
                                                 className="px-3 py-1.5 text-[10px] font-black uppercase tracking-tight text-white bg-[#0b0f1a] hover:bg-amber-500 hover:text-black rounded-lg transition-all shadow-sm outline-none cursor-pointer hover:scale-105 active:scale-95"
                                               >
                                                  Run cmd
                                               </button>
                                            </td>
                                         </tr>
                                      ))}
                                   </tbody>
                                </table>
                             </div>
                          </div>

                          {/* Live Simulated CRT Console */}
                          <div className="bg-[#0b0f1a] rounded-[2.5rem] border-4 border-slate-800 p-6 md:p-8 shadow-2xl relative overflow-hidden flex flex-col space-y-4">
                             <div className="absolute top-0 right-12 w-64 h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-transparent rounded-full" />
                             
                             <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                                <div className="flex items-center space-x-3">
                                   <div className="flex space-x-1.5">
                                      <div className="w-3 h-3 rounded-full bg-red-500/80" />
                                      <div className="w-3 h-3 rounded-full bg-yellow-400/80" />
                                      <div className="w-3 h-3 rounded-full bg-green-500/80" />
                                   </div>
                                   <span className="font-mono text-xs text-slate-500 font-bold select-none px-2 uppercase tracking-widest">
                                      {activeCiscoTab === 'switch' ? 'Cisco IOS Switch CLI Console' : activeCiscoTab === 'router' ? 'Cisco IOS Router CLI Console' : 'Cisco ASA Firewall CLI Console'}
                                   </span>
                                </div>
                                <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 text-[10px] font-bold text-slate-400 px-3 py-1 rounded-full uppercase">
                                   <div className={`w-2 h-2 rounded-full ${terminalPromptState === 'config' ? 'bg-red-500 animate-pulse' : 'bg-[#15803D]'}`} />
                                   <span>Mode: {terminalPromptState === 'user' ? 'User EXEC' : terminalPromptState === 'privileged' ? 'Privileged' : 'Global Config'}</span>
                                </div>
                             </div>

                             {/* Console Logs Display */}
                             <div className="bg-[#05070f] rounded-2xl p-6 border border-slate-900/60 font-mono text-[11px] leading-relaxed text-[#00FF66] min-h-[280px] max-h-[360px] overflow-y-auto space-y-2 select-text shadow-inner">
                                {terminalLogs.map((log, idx) => (
                                   <div key={idx} className="whitespace-pre-wrap select-text selection:bg-green-500/30">
                                      {log}
                                   </div>
                                ))}
                             </div>

                             {/* Console Quick Command Row */}
                             <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/60 font-sans">
                                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider flex items-center pr-2 font-sans select-none">Quick Presets:</span>
                                {activeCiscoTab === 'switch' || activeCiscoTab === 'router' ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => executeCommand('show ip interface brief')}
                                      className="text-[10px] font-bold px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded border border-slate-800 transition-colors outline-none cursor-pointer"
                                    >
                                       ip interface brief
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => executeCommand(activeCiscoTab === 'switch' ? 'show vlan brief' : 'show ip route')}
                                      className="text-[10px] font-bold px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded border border-slate-800 transition-colors outline-none cursor-pointer"
                                    >
                                       {activeCiscoTab === 'switch' ? 'vlan brief' : 'routing table'}
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => executeCommand('show interface ip brief')}
                                      className="text-[10px] font-bold px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded border border-slate-800 transition-colors outline-none cursor-pointer"
                                    >
                                       interface ip brief
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => executeCommand('show access-list')}
                                      className="text-[10px] font-bold px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded border border-slate-800 transition-colors outline-none cursor-pointer"
                                    >
                                       access-lists
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => executeCommand('show running-config')}
                                  className="text-[10px] font-bold px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded border border-slate-800 transition-colors outline-none cursor-pointer"
                                >
                                   running-config
                                </button>
                                <button
                                  type="button"
                                  onClick={() => executeCommand('write memory')}
                                  className="text-[10px] font-bold px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded border border-slate-800 transition-colors outline-none cursor-pointer font-black text-amber-500 animate-pulse"
                                >
                                   write memory
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTerminalLogs([]);
                                  }}
                                  className="text-[10px] font-bold px-3 py-1 bg-slate-900 hover:bg-red-950/20 text-slate-300 hover:text-red-400 rounded border border-slate-800 transition-colors ml-auto outline-none cursor-pointer"
                                >
                                   Clear Screen
                                </button>
                             </div>

                             {/* Console Interactive Command Line input */}
                             <form 
                               onSubmit={(e) => {
                                 e.preventDefault();
                                 executeCommand(enteredCommand);
                                }}
                               className="flex items-center space-x-2 bg-[#05070f] border border-slate-800 px-4 py-2.5 rounded-xl text-xs"
                             >
                                <span className="font-mono text-[#00FF66] font-black select-none tracking-tight">
                                   {terminalPromptState === 'user' && (activeCiscoTab === 'switch' ? 'Switch>' : activeCiscoTab === 'router' ? `${routerHostname}>` : 'ciscoasa>')}
                                   {terminalPromptState === 'privileged' && (activeCiscoTab === 'switch' ? 'Switch#' : activeCiscoTab === 'router' ? `${routerHostname}#` : 'ciscoasa#')}
                                   {terminalPromptState === 'config' && (activeCiscoTab === 'switch' ? 'Switch(config)#' : activeCiscoTab === 'router' ? `${routerHostname}(config)#` : 'ciscoasa(config)#')}
                                </span>
                                <input
                                   type="text"
                                   placeholder={`Type ${activeCiscoTab === 'switch' ? 'switch' : activeCiscoTab === 'router' ? 'router' : 'firewall'} commands (e.g. enable, show running-config, help)...`}
                                   value={enteredCommand}
                                   onChange={(e) => setEnteredCommand(e.target.value)}
                                   className="flex-1 bg-transparent border-none text-[#00FF66] outline-none font-mono focus:ring-0 placeholder:text-slate-750 text-xs py-0"
                                />
                                <button
                                  type="submit"
                                  className="px-3 py-1 font-black bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-black border border-emerald-500/20 hover:border-transparent rounded uppercase tracking-wider text-[10px] transition-all outline-none cursor-pointer focus:outline-none"
                                >
                                   Submit
                                 </button>
                              </form>
                           </div>
                        </>
                     )}
                     {/*
                                </button>
                             </form>
                          </div>
                        </motion.div>
                    */}</motion.div>
                     ) : activeGuideSection === 'eds' ? (
                        <motion.div
                          key="eds-section"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500"
                        >
                          {/* Title Banner */}
                          <div className="bg-[#0f1123] rounded-[2.5rem] p-8 md:p-12 border-2 border-slate-800 text-white relative overflow-hidden shadow-2xl">
                             <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-[100px] -mr-40 -mt-40" />
                             <div className="relative z-10 space-y-4">
                                <div className="inline-flex items-center px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-full text-[10px] font-black uppercase tracking-widest">
                                   <Database className="w-4 h-4 mr-2" />
                                   Enterprise Data System (EDS) Guide
                                </div>
                                <h1 className="text-4xl md:text-5xl font-black uppercase italic tracking-tighter leading-none text-white">
                                   EDS DATABASE OPERATIONS & RESTORE
                                </h1>
                                <p className="text-slate-400 text-sm font-medium leading-relaxed max-w-2xl font-semibold">
                                   Master industrial database management. From standalone virtual hard disk cloning (using disk2vhd64) to relational MySQL dumps containing tag events, historian indexes, and SCADA schemas.
                                </p>
                             </div>
                          </div>

                          {/* Complex EDS Explanations / Knowledge Blocks */}
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                             {/* Tabs of EDS Knowledge topics */}
                             <div className="lg:col-span-12 bg-white rounded-[2rem] border-2 border-slate-100 p-8 space-y-6 shadow-sm">
                                <div className="space-y-1">
                                   <span className="text-[10px] font-black uppercase text-indigo-600 tracking-widest font-mono">EDS DEEP ARCHITECTURE</span>
                                   <h3 className="text-2xl font-black uppercase tracking-tight text-slate-900">What You Must Know About EDS Systems</h3>
                                   <p className="text-xs font-bold text-slate-500 italic">Click each category card to explore complex systems, installation pathways, telemetry pipelines, and backup processes.</p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                   <div className="p-6 rounded-2xl border-2 border-slate-100 hover:border-slate-300 transition-all bg-slate-50/50">
                                      <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mb-4">
                                         <Server className="w-5 h-5 text-orange-600" />
                                      </div>
                                      <h4 className="font-black text-sm uppercase text-slate-900 mb-1">1. Installation</h4>
                                      <ul className="text-[11px] text-slate-600 space-y-1 bg-white p-3 rounded-lg border border-slate-100 font-medium">
                                         <li>• OS: Win Server 2022 / 10 Pro</li>
                                         <li>• DB: MySQL Community 8.0+</li>
                                         <li>• Space: SSD with NTFS partition</li>
                                         <li>• Run CMD as Administrator</li>
                                      </ul>
                                   </div>

                                   <div className="p-6 rounded-2xl border-2 border-slate-100 hover:border-slate-300 transition-all bg-slate-50/50">
                                      <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-4">
                                         <Link2 className="w-5 h-5 text-blue-600" />
                                      </div>
                                      <h4 className="font-black text-sm uppercase text-slate-900 mb-1">2. Connection</h4>
                                      <ul className="text-[11px] text-slate-600 space-y-1 bg-white p-3 rounded-lg border border-slate-100 font-medium">
                                         <li>• Protocol: ODBC / TCP-IP 3306</li>
                                         <li>• PLC Sync: OPC-UA Data Access</li>
                                         <li>• Host: Dedicated LAN interface</li>
                                         <li>• Keep-Alives: 1000ms polling</li>
                                      </ul>
                                   </div>

                                   <div className="p-6 rounded-2xl border-2 border-slate-100 hover:border-slate-300 transition-all bg-slate-50/50">
                                      <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center mb-4">
                                         <Settings2 className="w-5 h-5 text-yellow-600" />
                                      </div>
                                      <h4 className="font-black text-sm uppercase text-slate-900 mb-1">3. Configuration</h4>
                                      <ul className="text-[11px] text-slate-600 space-y-1 bg-white p-3 rounded-lg border border-slate-100 font-medium font-semibold">
                                         <li>• Databases: <code className="bg-slate-100 px-1 rounded text-red-600 font-mono">eds</code>, <code className="bg-slate-100 px-1 rounded text-red-600 font-mono">historian</code></li>
                                         <li>• Engine: InnoDB (row-level locking)</li>
                                         <li>• Write Buffer: Tuned in <code className="bg-slate-100 text-[10px] font-mono">my.ini</code></li>
                                         <li>• Logs: Telemetry under <code className="bg-slate-100 font-mono">scada_db</code></li>
                                      </ul>
                                   </div>

                                   <div className="p-6 rounded-2xl border-2 border-indigo-250 hover:border-indigo-350 transition-all bg-indigo-50/20">
                                      <div className="w-10 h-10 rounded-xl bg-indigo-505/10 border border-indigo-500/20 flex items-center justify-center mb-4">
                                         <HardDrive className="w-5 h-5 text-indigo-600" />
                                      </div>
                                      <h4 className="font-black text-sm uppercase text-slate-900 mb-1">4. Disaster Recovery</h4>
                                      <ul className="text-[11px] text-slate-600 space-y-1 bg-white p-3 rounded-lg border border-slate-100 font-medium">
                                         <li>• File Image: <code className="bg-slate-100 font-mono text-indigo-600 font-black">disk2vhd64</code></li>
                                         <li>• CLI Backup: <code className="bg-slate-100 font-mono text-indigo-600 font-black">mysqldump</code> dumps</li>
                                         <li>• SQL Restore: mysql redirect inject</li>
                                         <li>• Off-site: Replicated D:\Backup</li>
                                      </ul>
                                   </div>
                                </div>
                             </div>
                          </div>

                          {/* Detailed Picture-linked Steps (Exact Match from Visual Prompt) */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                             {/* Section 1: Backup Protocol */}
                             <div className="bg-white rounded-[2rem] border-2 border-slate-100 p-8 space-y-6 shadow-sm flex flex-col justify-between">
                                <div className="space-y-4">
                                   <div className="flex items-center space-x-3 text-red-650">
                                      <HardDrive className="w-6 h-6" />
                                      <h3 className="text-xl font-black uppercase tracking-tight text-slate-900">Backup EDS Sequence</h3>
                                   </div>
                                   
                                   <div className="space-y-4 text-xs text-slate-600 leading-relaxed font-semibold">
                                      <div className="bg-slate-50 p-4 rounded-xl border border-dashed border-slate-200">
                                         <p className="text-[10px] font-mono uppercase text-slate-400 mb-1">1. BARE-METAL COMPRESSION</p>
                                         <p className="mb-2 italic text-slate-750">Get complete backup drive using Windows Sysinternals Disk2vhd executable to create Virtual Hard Disks (VHD) of partitions:</p>
                                         <a 
                                           href="https://learn.microsoft.com/id-id/sysinternals/downloads/disk2vhd" 
                                           target="_blank" 
                                           rel="noopener noreferrer"
                                           className="inline-flex items-center text-indigo-600 hover:underline font-black uppercase hover:text-indigo-800 text-[10.5px]"
                                         >
                                            official disk2vhd download <ExternalLink className="w-3.5 h-3.5 ml-1" />
                                         </a>
                                      </div>

                                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                                         <p className="text-[10px] font-mono uppercase text-slate-400">2. RUN ADMIN COMMAND PROMPT (CMD) & BACKUP SCHEMA</p>
                                         
                                         <div className="space-y-2">
                                            <p className="italic text-slate-500 font-semibold">A. Dump selective database <code className="bg-slate-200 font-mono px-1 rounded text-red-600">eds_db</code> containing SCADA events:</p>
                                            <button 
                                              onClick={() => {
                                                setEdsPromptState('cmd');
                                                setEdsCommand('mysqldump -u root -p --databases eds_db > D:\\Backup\\eds_backup.sql');
                                              }}
                                              className="w-full text-left font-mono bg-[#05070f] text-emerald-400 p-2.5 rounded-lg border border-slate-800 hover:border-indigo-500 active:scale-99 transition-all text-[11px] block select-none cursor-pointer"
                                            >
                                               mysqldump -u root -p --databases eds_db &gt; D:\Backup\eds_backup.sql
                                            </button>
                                         </div>

                                         <div className="space-y-1">
                                            <p className="italic text-slate-550 font-normal">Target SCADA Database registries:</p>
                                            <div className="flex flex-wrap gap-1.5 font-mono">
                                               {['eds', 'historian', 'scada_db'].map(db => (
                                                  <span key={db} className="px-2.5 py-0.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded text-[10px] uppercase font-black">{db}</span>
                                               ))}
                                            </div>
                                         </div>

                                         <div className="space-y-2 pt-2 border-t border-slate-200/60">
                                            <p className="italic text-slate-500 font-semibold">B. Check databases list directly in MySQL environment first:</p>
                                            <button
                                              onClick={() => {
                                                setEdsPromptState('cmd');
                                                setEdsCommand('mysql -u root -p');
                                              }}
                                              className="w-full text-left font-mono bg-[#05070f] text-emerald-400 p-2.5 rounded-lg border border-slate-800 hover:border-indigo-500 active:scale-99 transition-all text-[11px] block select-none cursor-pointer"
                                            >
                                               mysql -u root -p &rarr; show databases;
                                            </button>
                                         </div>

                                         <div className="space-y-2 pt-2 border-t border-slate-200/60">
                                            <p className="italic text-slate-500 font-semibold">C. Dump ALL database structures to backup directory:</p>
                                            <button
                                              onClick={() => {
                                                setEdsPromptState('cmd');
                                                setEdsCommand('mysqldump -u root -p all--databases > D:\\Backup\\eds_backup.sql');
                                              }}
                                              className="w-full text-left font-mono bg-[#05070f] text-emerald-400 p-2.5 rounded-lg border border-slate-800 hover:border-indigo-500 active:scale-99 transition-all text-[11px] block select-none cursor-pointer"
                                            >
                                               mysqldump -u root -p all--databases &gt; D:\Backup\eds_backup.sql
                                            </button>
                                         </div>
                                      </div>
                                   </div>
                                </div>
                                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight italic pt-4">
                                   * Note: Commands can be clicked to command-fill the simulator directly.
                                </div>
                             </div>

                             {/* Section 2: Restore Protocol */}
                             <div className="bg-white rounded-[2rem] border-2 border-slate-100 p-8 space-y-6 shadow-sm flex flex-col justify-between">
                                <div className="space-y-4">
                                   <div className="flex items-center space-x-3 text-indigo-650">
                                      <RefreshCw className="w-6 h-6 animate-spin-slow" />
                                      <h3 className="text-xl font-black uppercase tracking-tight text-slate-900">Restore & Rebuild Sequence</h3>
                                   </div>
                                   
                                   <div className="space-y-4 text-xs text-slate-600 leading-relaxed font-semibold">
                                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                                         <p className="text-[10px] font-mono uppercase text-slate-400 font-bold">RESTORE SYSTEM BACKUP SNAPSHOT</p>
                                         <p className="italic text-slate-750 font-normal">When data corruption, network drop, or server hardware failures happen, run the restore sequence inside Command Prompt (CMD) running as Administrator:</p>
                                         
                                         <button
                                           onClick={() => {
                                             setEdsPromptState('cmd');
                                             setEdsCommand('mysql -u root -p eds_db < D:\\Backup\\eds_backup.sql');
                                           }}
                                           className="w-full text-left font-mono bg-[#05070f] text-emerald-400 p-2.5 rounded-lg border border-slate-800 hover:border-indigo-500 active:scale-99 transition-all text-[11px] block select-none cursor-pointer"
                                         >
                                            mysql -u root -p eds_db &lt; D:\Backup\eds_backup.sql
                                         </button>

                                         <div className="bg-amber-50 rounded-xl p-4 border border-amber-200/60 space-y-2 mt-2">
                                            <p className="text-[10px] font-black uppercase text-amber-800 tracking-wider flex items-center">
                                               <AlertTriangle className="w-3.5 h-3.5 mr-1.5" /> CRITICAL DISASTER SAFEGUARDS
                                            </p>
                                            <ul className="text-[10.5px] text-amber-700 list-disc pl-4 space-y-1 font-medium">
                                               <li>Verify <code className="bg-white px-1 rounded font-mono">D:\Backup\eds_backup.sql</code> exists before initializing restore.</li>
                                               <li>Restoring will automatically overwrite active data inside the selected database engine! Ensure standard snapshot logs are saved.</li>
                                               <li>If importing big files, adjust <code className="bg-white px-1 rounded font-mono">max_allowed_packet</code> in database config to 512M!</li>
                                            </ul>
                                         </div>
                                      </div>
                                   </div>
                                </div>
                             </div>
                          </div>

                          {/* Command Line Simulator Terminal */}
                          <div className="bg-[#05060b] rounded-[2.5rem] border-4 border-slate-850 shadow-2xl p-6 md:p-8 space-y-6 relative overflow-hidden">
                             <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[80px]" />
                             
                             {/* Terminal Header Bar */}
                             <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
                                <div className="flex items-center space-x-2">
                                   <div className="w-3 h-3 rounded-full bg-red-500 shadow-lg" />
                                   <div className="w-3 h-3 rounded-full bg-yellow-500 shadow-lg" />
                                   <div className="w-3 h-3 rounded-full bg-green-500 shadow-lg" />
                                   <span className="text-[11px] font-mono font-bold text-slate-500 tracking-tight uppercase pl-2 flex items-center">
                                      {edsPromptState === 'cmd' ? (
                                         <>
                                            <Terminal className="w-3.5 h-3.5 mr-1.5 text-indigo-400" /> Administrative Command Prompt (CMD)
                                         </>
                                      ) : (
                                         <>
                                            <Database className="w-3.5 h-3.5 mr-1.5 text-emerald-400" /> MySQL CLI Monitor v8.0
                                         </>
                                      )}
                                   </span>
                                </div>
                                <div className="flex items-center space-x-2">
                                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                   <span className="text-[9px] font-mono uppercase text-slate-500 font-bold">EDS SERVER NODE: ACTIVE (3306)</span>
                                </div>
                             </div>

                             {/* Windows disk2vhd Visual representation inside CLI */}
                             {edsDisk2vhdProgress !== null && (
                                <motion.div 
                                  initial={{ opacity: 0, y: -10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="bg-[#0b0f19] border border-indigo-500/30 rounded-xl p-5 space-y-3 font-mono text-xs text-indigo-300 animate-pulse"
                                >
                                   <div className="flex justify-between items-center text-[11px] font-black uppercase">
                                      <span className="flex items-center"><HardDrive className="w-4 h-4 mr-2 text-indigo-400" /> SYSINTERNALS DISK2VHD64 EXECUTABLE</span>
                                      <span className="text-indigo-400">{edsDisk2vhdProgress}%</span>
                                   </div>
                                   <div className="w-full bg-slate-900 border border-slate-800 rounded-full h-3.5 overflow-hidden">
                                      <div 
                                        className="bg-indigo-600 h-full rounded-full transition-all duration-300" 
                                        style={{ width: `${edsDisk2vhdProgress}%` }}
                                      />
                                   </div>
                                   <p className="text-[10px] text-slate-400 italic font-mono leading-none">{edsDisk2vhdStatus}</p>
                                </motion.div>
                             )}

                             {/* Terminal Command Output Panel */}
                             <div className="bg-[#020306] border border-slate-850 rounded-2xl p-6 font-mono text-xs text-slate-300 min-h-[300px] max-h-[450px] overflow-y-auto space-y-1 custom-scrollbar">
                                {edsTerminalLogs.map((log, idx) => (
                                   <div key={idx} className="whitespace-pre-wrap select-text selection:bg-slate-700 font-mono">
                                      {log}
                                   </div>
                                ))}
                             </div>

                             {/* Quick Actions preset bar */}
                             <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-850 font-sans">
                                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider flex items-center pr-2 font-sans select-none">Preset Operations:</span>
                                
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEdsPromptState('cmd');
                                    setEdsCommand('disk2vhd64');
                                  }}
                                  className="text-[10px] font-bold px-3 py-1 bg-slate-900 hover:bg-slate-850 text-indigo-400 hover:text-indigo-200 rounded border border-slate-800 transition-colors cursor-pointer outline-none font-mono"
                                >
                                   disk2vhd64
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEdsPromptState('cmd');
                                    setEdsCommand('mysql -u root -p');
                                  }}
                                  className="text-[10px] font-bold px-3 py-1 bg-slate-900 hover:bg-slate-850 text-[#00FF55] rounded border border-slate-800 transition-colors cursor-pointer outline-none font-mono"
                                >
                                   mysql connect
                                </button>

                                {edsPromptState === 'mysql' && (
                                   <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEdsCommand('show databases;');
                                        }}
                                        className="text-[10px] font-bold px-3 py-1 bg-[#101222] hover:bg-slate-850 text-[#00CCD5] rounded border border-slate-850 transition-colors cursor-pointer outline-none font-mono"
                                      >
                                         show databases;
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEdsCommand('use eds;');
                                        }}
                                        className="text-[10px] font-bold px-3 py-1 bg-[#101222] hover:bg-slate-850 text-[#00CCD5] rounded border border-slate-850 transition-colors cursor-pointer outline-none font-mono"
                                      >
                                         use eds;
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEdsCommand('select * from plc_tag_events limit 5;');
                                        }}
                                        className="text-[10px] font-bold px-3 py-1 bg-[#101222] hover:bg-slate-850 text-[#00CCD5] rounded border border-slate-850 transition-colors cursor-pointer outline-none font-mono"
                                      >
                                         select tags
                                      </button>
                                   </>
                                )}

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEdsTerminalLogs([
                                      "Microsoft Windows [Version 10.0.19045.3693]",
                                      "C:\\Windows\\System32>"
                                    ]);
                                    setEdsPromptState('cmd');
                                    setEdsCommand('');
                                  }}
                                  className="text-[10px] font-bold px-3 py-1 bg-slate-900 hover:bg-red-950/20 text-slate-400 hover:text-red-400 border border-slate-800 transition-colors ml-auto cursor-pointer outline-none"
                                >
                                   Reset Terminal
                                </button>
                             </div>

                             {/* Console CMD Input Form */}
                             <form 
                               onSubmit={(e) => {
                                 e.preventDefault();
                                 if (!edsCommand) return;
                                 executeEdsCommand(edsCommand);
                               }}
                               className="flex items-center space-x-2 bg-[#020306] border border-slate-850 px-4 py-3 rounded-xl text-xs font-mono"
                             >
                                <span className="font-mono text-[#00FF66] font-black select-none tracking-tight">
                                   {edsPromptState === 'cmd' ? 'C:\\Windows\\System32> ' : 'mysql> '}
                                </span>
                                <input
                                   type="text"
                                   placeholder={edsPromptState === 'cmd' ? "Run mysqldump, mysql, disk2vhd64, dir..." : "Run show databases;, use eds;, select * from plc_tag_events limit 5;, exit..."}
                                   value={edsCommand}
                                   onChange={(e) => setEdsCommand(e.target.value)}
                                   className="flex-1 bg-transparent border-none text-[#00FF56] outline-none font-mono focus:ring-0 placeholder:text-slate-700 text-xs py-0"
                                />
                                <button
                                  type="submit"
                                  className="px-4 py-1.5 font-black bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-black border border-emerald-500/20 hover:border-transparent rounded uppercase tracking-wider text-[10px] transition-all cursor-pointer outline-none"
                                >
                                   Execute
                                </button>
                             </form>
                          </div>
                        </motion.div>
                      ) : activeGuideSection === 'vsd' ? (
                        <motion.div
                          key="vsd-section"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500"
                        >
                          {/* Title Banner */}
                          <div className="bg-[#0b0f1a] rounded-[2.5rem] p-8 md:p-12 border-2 border-slate-800 text-white relative overflow-hidden shadow-2xl">
                             <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/5 rounded-full blur-[100px] -mr-40 -mt-40 pointer-events-none" />
                             <div className="relative z-10 space-y-4">
                                <div className="inline-flex items-center px-3 py-1 bg-teal-500/10 border border-teal-500/20 text-teal-400 rounded-full text-[10px] font-black uppercase tracking-widest">
                                   <Cpu className="w-4 h-4 mr-2" />
                                   Variable Speed Drive (VSD / VFD) Interactive Sim
                                </div>
                                <h1 className="text-4xl md:text-5xl font-black uppercase italic tracking-tighter leading-none text-white">
                                   REAL-TIME VARIABLE SPEED DRIVE SIMULATOR
                               </h1>
                                <p className="text-slate-400 text-sm font-medium leading-relaxed max-w-2xl font-semibold">
                                   Experience modern shaft control. Learn power frequency mathematics, V/F constant ratios, and remote terminal automation presets. Switch brands instantly to match any industrial catalog.
                                </p>
                             </div>
                          </div>

                          <VsdSimulator />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="modbus-section"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500"
                        >
                          <ModbusSimulator />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="knowledge-tab"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-12 pb-20"
              >
                {/* Knowledge Hub Header */}
                <div className="text-center w-full space-y-4">
                  <h2 className="text-6xl font-black uppercase tracking-tighter italic">Knowledge Hub</h2>
                  <p className="text-slate-500 font-medium">Master the core principles of Instrument & Control systems through our interactive diagrams and focus on the topics that matter most.</p>
                </div>

                {/* Topic Navigator - NEW LIST MENU STYLE */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                  {/* Sidebar Menu */}
                  <div className="lg:col-span-1 space-y-2">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4 px-4">Topic Library</p>
                    {KNOWLEDGE_TOPICS.map((topic) => {
                      const isActive = activeTopicId === topic.id;
                      return (
                        <button
                          key={topic.id}
                          onClick={() => setActiveTopicId(topic.id)}
                          className={`
                            w-full text-left p-4 rounded-2xl border-2 transition-all group flex items-start space-x-3 outline-none cursor-pointer
                            ${isActive ? 'bg-white border-slate-900 shadow-lg scale-102 z-10' : 'bg-transparent border-transparent hover:bg-slate-100'}
                          `}
                        >
                          <div className={`p-2 rounded-xl transition-colors ${isActive ? topic.bgColor : 'bg-white'}`}>
                            {topic.icon === 'RefreshCw' && <RefreshCw className={`w-4 h-4 ${isActive ? topic.color : 'text-slate-400'}`} />}
                            {topic.icon === 'Layers' && <Layers className={`w-4 h-4 ${isActive ? topic.color : 'text-slate-400'}`} />}
                            {topic.icon === 'BookOpen' && <BookOpen className={`w-4 h-4 ${isActive ? topic.color : 'text-slate-400'}`} />}
                          </div>
                          <div>
                            <h4 className={`text-sm font-black uppercase italic tracking-tight ${isActive ? 'text-slate-900' : 'text-slate-500'}`}>{topic.title}</h4>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Explore Section</p>
                          </div>
                          {isActive && <ChevronRight className="w-4 h-4 ml-auto text-slate-900" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Main Detail Area */}
                  <div className="lg:col-span-3">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeTopicId}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="bg-white rounded-[2.5rem] p-8 md:p-12 border-2 border-slate-100 shadow-sm space-y-10"
                      >
                        <div className="space-y-6">
                           <div className={`inline-flex p-4 ${activeTopic.bgColor} rounded-3xl shadow-inner`}>
                              {activeTopic.icon === 'RefreshCw' && <RefreshCw className={`w-8 h-8 ${activeTopic.color}`} />}
                              {activeTopic.icon === 'Layers' && <Layers className={`w-8 h-8 ${activeTopic.color}`} />}
                              {activeTopic.icon === 'BookOpen' && <BookOpen className={`w-8 h-8 ${activeTopic.color}`} />}
                           </div>
                           <div className="space-y-2">
                             <h3 className="text-5xl font-black uppercase italic tracking-tight leading-none">{activeTopic.title}</h3>
                             <p className="text-lg text-slate-500 font-medium leading-relaxed w-full">{activeTopic.description}</p>
                           </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-12 border-t-2 border-slate-900">
                          {activeTopic.details.map((detail, dIdx) => (
                            <div key={dIdx} className="p-8 bg-white rounded-[2rem] border-2 border-slate-100 space-y-4 group hover:border-slate-900 hover:shadow-2xl transition-all">
                              <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center font-black text-xs text-slate-400 group-hover:bg-slate-900 group-hover:text-white transition-colors">
                                {dIdx + 1}
                              </div>
                              <div className="space-y-1">
                                <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">{detail.label}</p>
                                <p className="text-sm text-slate-900 font-bold leading-relaxed">{detail.content}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                {/* Control Loop Anatomy Study */}
                <section className="bg-slate-900 p-8 md:p-12 rounded-[3.5rem] border-2 border-slate-800 shadow-2xl overflow-hidden relative">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-[100px] -mr-40 -mt-40" />
                  <div className="flex flex-col md:flex-row items-start justify-between mb-12 relative z-10">
                    <div className="space-y-2">
                      <h3 className="text-3xl font-black uppercase tracking-tight flex items-center text-white italic">
                        <RefreshCw className="w-8 h-8 mr-3 text-blue-400" />
                        The Control Loop Anatomy
                      </h3>
                      <p className="text-sm font-medium text-slate-400 italic">Phase-by-phase breakdown of industrial automation cycles</p>
                    </div>
                    <div className="mt-4 md:mt-0 flex items-center space-x-1 bg-slate-800/50 backdrop-blur-md rounded-full px-4 py-2 border border-slate-700">
                      <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                      <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Advanced Systems Lab</span>
                    </div>
                  </div>

                  {/* Step Selection Track */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12 relative z-10">
                    {CONTROL_LOOP_STEPS.map((step, idx) => {
                      const isActive = (hoveredStep || CONTROL_LOOP_STEPS[0].id) === step.id;
                      return (
                        <button 
                          key={step.id}
                          onClick={() => setHoveredStep(step.id)}
                          className={`
                            relative p-6 rounded-[2rem] transition-all duration-300 text-left outline-none cursor-pointer border-2
                            ${isActive ? 'bg-white border-blue-500 shadow-[0_0_40px_-10px_rgba(59,130,246,0.3)] scale-105' : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'}
                          `}
                        >
                          <div className="space-y-1 relative z-10">
                            <span className={`text-[10px] font-black uppercase tracking-widest ${isActive ? 'text-blue-500' : 'text-slate-500'}`}>Step {idx + 1}</span>
                            <p className={`text-xl font-black uppercase italic leading-tight ${isActive ? 'text-slate-900' : 'text-white'}`}>{step.name}</p>
                            <p className={`text-[10px] font-bold uppercase ${isActive ? 'text-slate-400' : 'text-slate-500'}`}>{step.role}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Detail Panel */}
                  <div className="bg-slate-950/50 backdrop-blur-3xl rounded-[2.5rem] p-10 text-white relative border border-slate-800/50 shadow-inner z-10">
                    <div className="absolute top-0 left-12 w-24 h-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full" />
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={hoveredStep || CONTROL_LOOP_STEPS[0].id}
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        className="grid md:grid-cols-5 gap-12 items-center w-full"
                      >
                        <div className="md:col-span-3 space-y-6">
                           <div className="flex items-center space-x-4">
                              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center font-black italic text-2xl text-blue-400">
                                {CONTROL_LOOP_STEPS.findIndex(s => s.id === (hoveredStep || CONTROL_LOOP_STEPS[0].id)) + 1}
                              </div>
                              <h4 className="text-4xl font-black uppercase italic tracking-tighter leading-none">{CONTROL_LOOP_STEPS.find(s => s.id === (hoveredStep || CONTROL_LOOP_STEPS[0].id))?.name}</h4>
                           </div>
                           <p className="text-lg text-slate-400 font-medium leading-relaxed italic pr-4">
                              "{CONTROL_LOOP_STEPS.find(s => s.id === (hoveredStep || CONTROL_LOOP_STEPS[0].id))?.description}"
                           </p>
                        </div>
                        <div className="md:col-span-2 space-y-6 md:border-l md:border-slate-800 md:pl-12">
                           <div className="space-y-1">
                              <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest mb-1 font-mono">Industry Role</p>
                              <p className="text-lg font-black text-blue-400 uppercase tracking-tight italic bg-blue-500/10 px-3 py-1 rounded inline-block border border-blue-500/20">{CONTROL_LOOP_STEPS.find(s => s.id === (hoveredStep || CONTROL_LOOP_STEPS[0].id))?.role}</p>
                           </div>
                           <div className="space-y-1 pt-4 border-t border-slate-800">
                              <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest mb-2 font-mono">Example Hardware</p>
                              <div className="flex items-center text-2xl font-black uppercase italic text-green-400 group">
                                <ArrowRight className="w-6 h-6 mr-3 group-hover:translate-x-2 transition-transform text-slate-700" />
                                {CONTROL_LOOP_STEPS.find(s => s.id === (hoveredStep || CONTROL_LOOP_STEPS[0].id))?.example}
                              </div>
                           </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </section>

                {/* Expert Tip Section */}
                <section className="bg-slate-900 rounded-[2.5rem] p-10 text-white relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-blue-500/20 transition-all duration-700" />
                  <div className="relative z-10 sm:flex items-center justify-between gap-12">
                     <div className="space-y-6 flex-1">
                        <div className="inline-flex items-center px-3 py-1 bg-blue-500/20 rounded-full border border-blue-500/30">
                           <ShieldCheck className="w-4 h-4 text-blue-400 mr-2" />
                           <span className="text-[10px] font-black uppercase tracking-widest text-blue-300">Expert Insight</span>
                        </div>
                        <h3 className="text-4xl font-black uppercase italic leading-[0.9] tracking-tighter">
                          The key to reliability <br /> is isolation.
                        </h3>
                        <p className="text-slate-400 font-medium w-full lg:max-w-xl">
                          Whether it's physical galvanic isolation in a 4-wire transmitter or signal isolation in a control loop, separating noise-prone channels from critical measurements is what defines professional-grade I&C systems.
                        </p>
                        <button className="flex items-center space-x-2 text-blue-400 font-bold uppercase text-xs group/btn">
                           <span>Learn more about signal integrity</span>
                           <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                        </button>
                     </div>
                     <div className="hidden lg:grid grid-cols-2 gap-4 flex-shrink-0">
                        {[1, 2, 3, 4].map(n => (
                          <div key={n} className="w-16 h-16 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-sm flex items-center justify-center">
                             <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: `${n * 200}ms` }} />
                          </div>
                        ))}
                     </div>
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
          
        </div>
      </main>

      <footer className="bg-white border-t border-slate-100 py-12 px-8 md:px-16 lg:px-20">
        <div className="w-full flex flex-col md:flex-row items-center justify-between text-slate-400 text-xs font-medium space-y-4 md:space-y-0">
          <p>© 2026 Industrial Intelligence Tool • Interactive educational utility</p>
          <div className="flex items-center space-x-6">
            <a href="#" className="hover:text-slate-900 transition-colors uppercase font-bold tracking-widest">Documentation</a>
            <a href="#" className="hover:text-slate-900 transition-colors uppercase font-bold tracking-widest">Standards</a>
            <a href="#" className="hover:text-slate-900 transition-colors uppercase font-bold tracking-widest">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
