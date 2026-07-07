import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Network, 
  ShieldCheck, 
  Server, 
  Activity, 
  Database, 
  Terminal, 
  ArrowRight, 
  Lock, 
  Unlock, 
  Clipboard, 
  Play, 
  CheckCircle2, 
  AlertCircle, 
  Globe, 
  RefreshCw,
  Search,
  Check,
  ChevronRight,
  Info,
  ServerCrash,
  BookOpen,
  Compass
} from 'lucide-react';

interface Device {
  id: string;
  name: string;
  ip: string;
  subnet: string;
  role: string;
  zone: string;
  status: 'online' | 'offline';
  x: number; // For SVG mapping
  y: number; // For SVG mapping
}

interface InterfaceTable {
  interface: string;
  nameif: string;
  securityLevel: number;
  ip: string;
  fungsi: string;
  status: 'UP' | 'DOWN';
}

interface RouteEntry {
  destination: string;
  nextHop: string;
  interface: string;
  descr: string;
}

interface AllowedComm {
  source: string;
  destination: string;
  ports: string;
  fungsi: string;
}

export default function IndustrialTopology() {
  const [activeSubTab, setActiveSubTab] = useState<'topology' | 'firewall-rules' | 'config-scripts' | 'pc-routes' | 'explanation'>('topology');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  
  // Dynamic Simulation States
  const [simSource, setSimSource] = useState<string>('OBJ_EDS_SERVER');
  const [simDest, setSimDest] = useState<string>('OBJ_OVATION_FEEDER');
  const [simStatus, setSimStatus] = useState<'idle' | 'transiting' | 'allowed' | 'blocked'>('idle');
  const [simLogs, setSimLogs] = useState<string[]>([]);
  const [activeConfigTab, setActiveConfigTab] = useState<'asa' | 'router' | 'customer' | 'hosts'>('asa');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedRouteCmd, setCopiedRouteCmd] = useState<string | null>(null);
  const [activeExpTab, setActiveExpTab] = useState<'all' | 'interfaces' | 'acls' | 'nat' | 'routing'>('all');

  // Dynamic SVG simulation path generator
  const simulationPath = useMemo(() => {
    const points: Record<string, { x: number; y: number }> = {
      OBJ_EDS_CLIENT: { x: 175, y: 150 },
      OBJ_EDS_SERVER: { x: 175, y: 400 },
      OBJ_OVATION_FEEDER: { x: 820, y: 97.5 },
      OBJ_BOP_IFIX_75: { x: 820, y: 167.5 },
      OBJ_ESP_NET: { x: 820, y: 237.5 },
      OBJ_ION_METER_8: { x: 820, y: 447.5 },
      OBJ_ION_METER_11: { x: 820, y: 517.5 },
    };

    const pSrc = points[simSource] || { x: 175, y: 400 };

    let path = `M ${pSrc.x} ${pSrc.y}`;

    // 1. From Source to Central Firewall (500, 312.5)
    if (simSource === 'OBJ_EDS_CLIENT') {
      path += ` L 175 290 L 380 290 L 500 312.5`;
    } else if (simSource === 'OBJ_EDS_SERVER') {
      path += ` L 175 335 L 380 335 L 500 312.5`;
    } else if (simSource === 'OBJ_OVATION_FEEDER') {
      path += ` L 620 97.5 L 500 120 L 500 312.5`;
    } else if (simSource === 'OBJ_BOP_IFIX_75') {
      path += ` L 620 167.5 L 500 120 L 500 312.5`;
    } else if (simSource === 'OBJ_ESP_NET') {
      path += ` L 670 237.5 L 670 150 L 620 150 L 500 120 L 500 312.5`;
    } else if (simSource === 'OBJ_ION_METER_8') {
      path += ` L 820 350 L 670 350 L 670 312 L 500 312.5`;
    } else if (simSource === 'OBJ_ION_METER_11') {
      path += ` L 820 350 L 670 350 L 670 312 L 500 312.5`;
    }

    // 2. From Firewall (500, 312.5) to Destination
    if (simDest === 'OBJ_EDS_CLIENT') {
      path += ` L 380 290 L 175 290 L 175 150`;
    } else if (simDest === 'OBJ_EDS_SERVER') {
      path += ` L 380 335 L 175 335 L 175 400`;
    } else if (simDest === 'OBJ_OVATION_FEEDER') {
      path += ` L 500 120 L 620 97.5 L 820 97.5`;
    } else if (simDest === 'OBJ_BOP_IFIX_75') {
      path += ` L 500 120 L 620 167.5 L 820 167.5`;
    } else if (simDest === 'OBJ_ESP_NET') {
      path += ` L 500 120 L 620 150 L 670 150 L 670 237.5 L 820 237.5`;
    } else if (simDest === 'OBJ_ION_METER_8') {
      path += ` L 670 312 L 670 350 L 820 350 L 820 447.5`;
    } else if (simDest === 'OBJ_ION_METER_11') {
      path += ` L 670 312 L 670 350 L 820 350 L 820 517.5`;
    }

    return path;
  }, [simSource, simDest]);

  // 1. Interfaces of Cisco ASA FPR-1120
  const interfaces: InterfaceTable[] = [
    { interface: 'Ethernet1/1', nameif: 'outside', securityLevel: 50, ip: '172.16.1.2/24', fungsi: 'Terhubung ke router/customer (jaringan transit)', status: 'UP' },
    { interface: 'Ethernet1/2', nameif: 'EDS20', securityLevel: 60, ip: '192.168.200.1/24', fungsi: 'Jaringan internal khusus EDS Server', status: 'UP' },
    { interface: 'Ethernet1/3', nameif: 'NET12', securityLevel: 70, ip: '192.168.12.1/29', fungsi: 'Jaringan Engineering / Workstation Client', status: 'UP' },
    { interface: 'Ethernet1/4', nameif: 'ION10', securityLevel: 40, ip: '192.168.10.2/29', fungsi: 'Jalur menuju router pelanggan (Meter ION)', status: 'UP' },
    { interface: 'Management1/1', nameif: 'management', securityLevel: 100, ip: '192.168.2.15/24 (DHCP)', fungsi: 'Segmen Management Out-of-Band (OOB)', status: 'UP' },
  ];

  // 2. Devices Directory
  const devices: Device[] = [
    { id: 'OBJ_EDS_SERVER', name: 'Server EDS', ip: '192.168.200.10', subnet: '192.168.200.0/24', role: 'Main Historian & Scada Server', zone: 'EDS20', status: 'online', x: 200, y: 350 },
    { id: 'OBJ_EDS_CLIENT', name: 'Engineering Client', ip: '192.168.12.2', subnet: '192.168.12.0/29', role: 'Workstation Engineer & Configurator', zone: 'NET12', status: 'online', x: 200, y: 150 },
    { id: 'OBJ_OVATION_FEEDER', name: 'Ovation Feeder', ip: '192.168.100.201', subnet: '192.168.100.0/24', role: 'DCS Ovation Feeder Unit', zone: 'outside', status: 'online', x: 800, y: 120 },
    { id: 'OBJ_BOP_IFIX_75', name: 'iFIX OPC Server', ip: '10.10.11.75', subnet: '10.10.11.0/24', role: 'BOP OPC Integration Server', zone: 'outside', status: 'online', x: 800, y: 220 },
    { id: 'OBJ_ESP_NET', name: 'ESP Modbus Devices', ip: '192.168.0.0/24', subnet: '192.168.0.0/24', role: 'Modbus Power Monitor Substation', zone: 'outside', status: 'online', x: 800, y: 320 },
    { id: 'OBJ_ION_METER_8', name: 'ION Meter S2P', ip: '192.168.35.8', subnet: '192.168.35.0/24', role: 'Electrical Billing Meter Unit 1', zone: 'ION10', status: 'online', x: 800, y: 480 },
    { id: 'OBJ_ION_METER_11', name: 'ION Meter SST', ip: '192.168.35.11', subnet: '192.168.35.0/24', role: 'Electrical Billing Meter Unit 2', zone: 'ION10', status: 'online', x: 800, y: 560 },
  ];

  // 3. Routing Paths
  const routes: RouteEntry[] = [
    { destination: 'Default (0.0.0.0/0)', nextHop: '172.16.1.1', interface: 'outside (Ethernet1/1)', descr: 'Jalur keluar umum ke internet / customer transit gateway' },
    { destination: '192.168.100.0/24', nextHop: '172.16.1.1', interface: 'outside (Ethernet1/1)', descr: 'Jalur khusus menuju segmen Ovation Feeder' },
    { destination: '192.168.0.0/24', nextHop: '172.16.1.1', interface: 'outside (Ethernet1/1)', descr: 'Jalur khusus menuju ESP Modbus Gateway' },
    { destination: '10.10.11.0/24', nextHop: '172.16.1.1', interface: 'outside (Ethernet1/1)', descr: 'Jalur khusus ke segment BOP iFIX OPC Server' },
    { destination: '192.168.35.0/24', nextHop: '192.168.10.1', interface: 'ION10 (Ethernet1/4)', descr: 'Jalur transit menuju segment ION Meter di sisi router customer' },
    { destination: '192.168.139.0/24', nextHop: '172.16.1.1', interface: 'outside (Ethernet1/1)', descr: 'Secondary transit/partner network segment' },
  ];

  // 4. Allowed Firewall Policy Rules
  const allowedComms: AllowedComm[] = [
    { source: 'EDS Server (192.168.200.10)', destination: 'Ovation Feeder (192.168.100.201)', ports: 'TCP/UDP 43000-43200', fungsi: 'Sinkronisasi Komunikasi Ovation DCS' },
    { source: 'EDS Server (192.168.200.10)', destination: 'ESP Modbus Devices (192.168.0.0/24)', ports: 'TCP 502', fungsi: 'Polled Pembacaan register Modbus TCP' },
    { source: 'EDS Server (192.168.200.10)', destination: 'iFIX OPC Server (10.10.11.75)', ports: 'TCP 135 + 49152-49200', fungsi: 'Koneksi OPC DCOM System Integration' },
    { source: 'EDS Server (192.168.200.10)', destination: 'ION Meter (192.168.35.0/24)', ports: 'IP (All Ports)', fungsi: 'Pembacaan real-time power meter & log billing' },
    { source: 'Engineering Client (192.168.12.2)', destination: 'EDS Server (192.168.200.10)', ports: 'IP (All Ports)', fungsi: 'Engineering database update, loading, & control' },
    { source: 'ION Meter (192.168.35.0/24)', destination: 'EDS Server (192.168.200.10)', ports: 'IP (All Ports)', fungsi: 'Reply komunikasi, transfer data log historis' },
    { source: 'Semua Jaringan Internal', destination: 'Semua IP Network', ports: 'ICMP (Ping)', fungsi: 'Diagnostik dan uji koneksi link network' },
  ];

  // 5. Network Subnet Functions Summary
  const networkFunctions = [
    { subnet: '172.16.1.0/24', name: 'TRANSIT outside', fungsi: 'Menyediakan interkoneksi transit dengan Router Customer utama untuk meneruskan paket global.' },
    { subnet: '192.168.200.0/24', name: 'EDS SERVER SEGMENT', fungsi: 'Zona aman internal (EDS20) sebagai rumah bagi SCADA Server EDS Historian.' },
    { subnet: '192.168.12.0/29', name: 'CLIENT ENG NET', fungsi: 'Segmen network restricted (NET12) khusus bagi laptop/PC workstation milik engineer pimpinan.' },
    { subnet: '192.168.10.0/29', name: 'METER ION TRANSIT', fungsi: 'Jaringan transit (ION10) yang menghubungkan port firewall Ethernet1/4 ke Customer Router.' },
    { subnet: '192.168.35.0/24', name: 'ION METER NETWORK', fungsi: 'Segmen downstream milik pelanggan tempat bernaungnya meter listrik ION S2P & SST.' },
    { subnet: '192.168.100.0/24', name: 'OVATION FEEDER SEGMENT', fungsi: 'Segmen eksternal yang dijangkau via outside router untuk menyuplai status gas/power feeder.' },
    { subnet: '192.168.0.0/24', name: 'ESP MODBUS TCP', fungsi: 'Area instrumen lapangan Modbus TCP yang dihubungkan melalui outside router gateway.' },
    { subnet: '10.10.11.0/24', name: 'iFIX OPC BACKBONE', fungsi: 'Infrastruktur SCADA iFIX utama untuk pertukaran tag register dengan historian.' },
  ];

  // Simulated configurations text files
  const configs = {
    asa: `: Serial Number: FJZ3011YLEL
: Hardware:   FPR-1120, 14336 MB RAM, CPU Atom C3000 series 2000 MHz, 1 CPU (12 cores)
:
ASA Version 9.20(3)
!
hostname EDS-FW
!
interface Ethernet1/1
 description *** OUTSIDE / Transit to Router (172.16.1.0/24) ***
 nameif outside
 security-level 50
 ip address 172.16.1.2 255.255.255.0
!
interface Ethernet1/2
 description *** EDS20 / EDS Server DMZ (192.168.200.0/24) ***
 nameif EDS20
 security-level 60
 ip address 192.168.200.1 255.255.255.0
!
interface Ethernet1/3
 description *** NET12 / EDS Client (192.168.12.0/29) ***
 nameif NET12
 security-level 70
 ip address 192.168.12.1 255.255.255.248
!
interface Ethernet1/4
 description *** ION10 / ION meter access via customer router (192.168.10.0/29) ***
 nameif ION10
 security-level 40
 ip address 192.168.10.2 255.255.255.248
!
interface Management1/1
 management-only
 nameif management
 security-level 100
 ip address dhcp setroute
!
object network OBJ_EDS_SERVER
 host 192.168.200.10
 description EDS Server (DMZ)
object network OBJ_OVATION_FEEDER
 host 192.168.100.201
 description Ovation Feeder Drop201
object network OBJ_BOP_IFIX_75
 host 10.10.11.75
 description BOP System Interface iFix OPC (10.10.11.75)
object network OBJ_ESP_NET
 subnet 192.168.0.0 255.255.255.0
 description ESP Modbus TCP devices
object network OBJ_OVATION_NET
 subnet 192.168.100.0 255.255.255.0
 description Ovation feeder network
object network OBJ_ION_METER_8
 host 192.168.35.8
 description ION meter .8 S2P
object network OBJ_ION_METER_11
 host 192.168.35.11
 description ION meter .11 SST
object network OBJ_ION_SUBNET
 subnet 192.168.35.0 255.255.255.0
 description ION meter subnet
object network OBJ_EDS_CLIENT
 host 192.168.12.2
 description EDS Client
object network OBJ_CLIENT_NET12
 subnet 192.168.12.0 255.255.255.248
 description EDS Client /29
!
object-group service SVC_EDS_RANGE tcp
 port-object range 43000 43200
object-group service SVC_TCP_443 tcp
 port-object eq https
object-group service SVC_TCP_22 tcp
 port-object eq ssh
object-group service SVC_MODBUS tcp
 port-object eq 502
object-group service SVC_OPC_DCOM tcp
 port-object eq 135
 port-object range 49152 49200
!
access-list ACL_IN_OUTSIDE remark === Ovation feeder -> EDS server (native UDP/TCP 43000 + range) ===
access-list ACL_IN_OUTSIDE extended permit tcp object OBJ_OVATION_FEEDER object OBJ_EDS_SERVER object-group SVC_EDS_RANGE
access-list ACL_IN_OUTSIDE remark === BOP iFix OPC (DCOM) replies -> EDS server ===
access-list ACL_IN_OUTSIDE extended permit tcp object OBJ_BOP_IFIX_75 object OBJ_EDS_SERVER object-group SVC_OPC_DCOM
access-list ACL_IN_OUTSIDE remark === ESP Modbus replies -> EDS server ===
access-list ACL_IN_OUTSIDE extended permit tcp object OBJ_ESP_NET object OBJ_EDS_SERVER object-group SVC_MODBUS
access-list ACL_IN_OUTSIDE extended permit icmp any any echo
access-list ACL_IN_OUTSIDE extended permit icmp any any echo-reply
access-list ACL_IN_OUTSIDE extended permit tcp object OBJ_OVATION_FEEDER object OBJ_EDS_SERVER eq 43000
access-list ACL_IN_OUTSIDE extended permit udp object OBJ_OVATION_FEEDER object OBJ_EDS_SERVER eq 43000
!
access-list ACL_IN_EDS20 remark === EDS server -> Ovation feeder (native) ===
access-list ACL_IN_EDS20 extended permit tcp object OBJ_EDS_SERVER object OBJ_OVATION_FEEDER object-group SVC_EDS_RANGE
access-list ACL_IN_EDS20 remark === EDS server -> BOP iFix OPC (DCOM) ===
access-list ACL_IN_EDS20 extended permit tcp object OBJ_EDS_SERVER object OBJ_BOP_IFIX_75 object-group SVC_OPC_DCOM
access-list ACL_IN_EDS20 remark === EDS server -> ESP Modbus poll ===
access-list ACL_IN_EDS20 extended permit tcp object OBJ_EDS_SERVER object OBJ_ESP_NET object-group SVC_MODBUS
access-list ACL_IN_EDS20 extended permit icmp any any echo
access-list ACL_IN_EDS20 extended permit icmp any any echo-reply
access-list ACL_IN_EDS20 extended permit tcp object OBJ_EDS_SERVER object OBJ_OVATION_FEEDER eq 43000
access-list ACL_IN_EDS20 extended permit udp object OBJ_EDS_SERVER object OBJ_OVATION_FEEDER eq 43000
access-list ACL_IN_EDS20 extended permit ip object OBJ_EDS_SERVER object OBJ_ION_SUBNET
access-list ACL_IN_EDS20 extended permit ip object OBJ_EDS_SERVER object OBJ_CLIENT_NET12
!
access-list ACL_IN_ION10 extended permit ip object OBJ_ION_SUBNET object OBJ_EDS_SERVER
access-list ACL_IN_ION10 extended permit icmp any any
access-list ACL_IN_NET12 extended permit ip object OBJ_CLIENT_NET12 object OBJ_EDS_SERVER
access-list ACL_IN_NET12 extended permit icmp any any
!
access-group ACL_IN_OUTSIDE in interface outside
access-group ACL_IN_EDS20 in interface EDS20
access-group ACL_IN_ION10 in interface ION10
access-group ACL_IN_NET12 in interface NET12
!
nat (EDS20,ION10) source dynamic OBJ_EDS_SERVER interface
object network INSIDE-NET
 subnet 172.16.1.0 255.255.255.0
 nat (EDS20,outside) dynamic interface
!
route outside 0.0.0.0 0.0.0.0 172.16.1.1 1
route outside 10.10.11.0 255.255.255.0 172.16.1.1 1
route outside 192.168.0.0 255.255.255.0 172.16.1.1 1
route ION10 192.168.35.0 255.255.255.0 192.168.10.1 1
route outside 192.168.100.0 255.255.255.0 172.16.1.1 1
route outside 192.168.139.0 255.255.255.0 172.16.1.1 1
!
write memory`,
    router: `! ==========================================================
! CISCO IOS CORE ROUTER (EDS-RTR) RUNNING-CONFIG
! ==========================================================
hostname EDS-RTR
!
service timestamps debug datetime msec
service timestamps log datetime msec
platform qfp utilization monitor load 80
!
interface GigabitEthernet0/0/0
 description *** BOP Network 10.10.11.0/24 ***
 ip address 10.10.11.1 255.255.255.0
 negotiation auto
!
interface GigabitEthernet0/0/1
 description *** Ovation Feeder Drop201 192.168.100.0/24 ***
 ip address 192.168.100.1 255.255.255.0
 negotiation auto
!
interface GigabitEthernet0/0/2
 description *** ESP Network 192.168.0.0/24 ***
 ip address 192.168.0.1 255.255.255.0
 ip nat outside
 negotiation auto
!
interface GigabitEthernet0/0/3
 description *** Transit to ASA outside (172.16.1.0/24) ***
 ip address 172.16.1.1 255.255.255.0
 ip nat inside
 negotiation auto
!
ip nat inside source list 101 interface GigabitEthernet0/0/2 overload
ip route 192.168.200.0 255.255.255.0 172.16.1.2
!
ip access-list extended 101
 10 permit ip host 192.168.200.10 192.168.0.0 0.0.0.255
 20 permit ip host 172.16.1.2 192.168.0.0 0.0.0.255
!
write memory`,
    customer: `! ==========================================================
! CUSTOMER ROUTER (192.168.10.1) CONFIGURATION SCRIPT
! ==========================================================
hostname CUSTOMER-RT

interface GigabitEthernet0/0
 description Link to Firewall (ION10 Interface)
 ip address 192.168.10.1 255.255.255.248
 no shutdown
!
interface GigabitEthernet0/1
 description Link to ION Meters Switch
 ip address 192.168.35.1 255.255.255.0
 no shutdown

! --- Default Gateway back to Firewall ---
ip route 0.0.0.0 0.0.0.0 192.168.10.2

write memory`,
    hosts: `# =========================================================================
# HOSTS & DEVICES CONFIGURATION: STATIC IP & ENDPOINT ROUTING (ROUTE ADD)
# =========================================================================

# --- OPERATIONAL INSIGHT: APAKAH PC/HOST PERLU "ROUTE ADD" MANUAL? ---
# 1. JIKA DEFAULT GATEWAY PC SUDAH MENGARAH KE INTERFACE FIREWALL MASING-MASING:
#    -> JAWABAN: TIDAK PERLU route add manual!
#    -> Penjelasan: PC EDS Client (192.168.12.2) default gateway-nya adalah 192.168.12.1 (NET12).
#       PC EDS Server (192.168.200.10) default gateway-nya adalah 192.168.200.1 (EDS20).
#       Karena default gateway mengarah ke Firewall, dan Firewall memiliki static route lengkap
#       ke luar (mengarah ke EDS-RTR 172.16.1.1 atau Customer-RT 192.168.10.1), maka Firewall
#       yang akan otomatis meneruskan semua paket data tersebut ke tujuan yang tepat.
#
# 2. KONDISI DI MANA PC/HOST *WAJIB* MENAMBAHKAN "ROUTE ADD" MANUAL:
#    -> Kasus A (PC Dual-Homed / 2 NIC): PC terhubung ke Jaringan Perkantoran biasa (Internet)
#       dan sekaligus terhubung ke Jaringan Industri (SCADA). PC memerlukan static route manual
#       agar trafik industri diarahkan ke Gateway Firewall, sedangkan trafik internet ke router kantor.
#    -> Kasus B (Tanpa Default Gateway): Host tidak dikonfigurasi Default Gateway demi alasan keamanan
#       (restricted server), namun tetap perlu berbicara dengan segmen server/instrumentasi tertentu.

# =========================================================================
# CONTOH SINTAKS ROUTE ADD PADA SISTEM OPERASI (HOST ENDPOINTS)
# =========================================================================

# -------------------------------------------------------------------------
# A. WINDOWS OS (Command Prompt - Run as Administrator)
# -------------------------------------------------------------------------
# Rumus: route add <IP_Tujuan> mask <Subnet_Mask> <Gateway_IP> -p
# Catatan: Parameter "-p" membuat rute permanen (tidak hilang saat restart).

# 1. Pada Engineering Client (192.168.12.2) jika ingin rute spesifik ke ION Meter (VLAN 35):
route add 192.168.35.0 mask 255.255.255.0 192.168.12.1 -p

# 2. Pada Engineering Client (192.168.12.2) jika ingin rute spesifik ke Ovation DCS (VLAN 100):
route add 192.168.100.0 mask 255.255.255.0 192.168.12.1 -p

# 3. Cara verifikasi rute terpasang di Windows:
route print
tracert 192.168.35.8

# -------------------------------------------------------------------------
# B. LINUX OS (Ubuntu Server / RHEL / Debian - Terminal bash)
# -------------------------------------------------------------------------
# Rumus: sudo ip route add <IP_Tujuan>/<CIDR> via <Gateway_IP>

# 1. Pada EDS Historian Server (192.168.200.10) jika default gateway bukan firewall:
#    Menambahkan rute ke segmen ION Meter (192.168.35.0/24) via firewall interface EDS20 (192.168.200.1)
sudo ip route add 192.168.35.0/24 via 192.168.200.1

# 2. Agar rute tersimpan secara permanen di Ubuntu (menggunakan Netplan):
sudo cat <<EOF > /etc/netplan/01-netcfg.yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    eth0:
      addresses:
        - 192.168.200.10/24
      routes:
        - to: 192.168.35.0/24
          via: 192.168.200.1
        - to: 192.168.100.0/24
          via: 192.168.200.1
EOF
sudo netplan apply

# 3. Cara verifikasi rute terpasang di Linux:
ip route show
traceroute 192.168.35.8

# -------------------------------------------------------------------------
# C. MACOS (Terminal CLI - UNIX Utility)
# -------------------------------------------------------------------------
# Rumus: sudo route -n add -net <IP_Tujuan>/<CIDR> <Gateway_IP>
sudo route -n add -net 192.168.35.0/24 192.168.200.1`
  };

  const handleCopy = (key: 'asa' | 'router' | 'customer' | 'hosts') => {
    navigator.clipboard.writeText(configs[key]);
    setCopiedText(key);
    setTimeout(() => setCopiedText(null), 2000);
  };

  // Run dynamic communication flow tracer simulation
  const handleRunSimulation = () => {
    setSimStatus('transiting');
    setSimLogs([
      `⚡ [INITIATED] Packet transmission starting from Source: ${devices.find(d => d.id === simSource)?.name} (${devices.find(d => d.id === simSource)?.ip})`,
      `📦 Framing protocol header fields... OK.`
    ]);

    let step = 0;
    const interval = setInterval(() => {
      step += 1;
      if (step === 1) {
        setSimLogs(prev => [
          ...prev,
          `🔍 Routing packet to nearest gateway link...`,
          `📍 Arrived at Firewall Interface ingress point.`
        ]);
      } else if (step === 2) {
        // Evaluate ASA Firewall access policies
        const srcNode = devices.find(d => d.id === simSource)!;
        const destNode = devices.find(d => d.id === simDest)!;
        
        let allowed = false;
        let reason = '';

        // Policy Checklist matching allowedComms
        if (srcNode.id === 'OBJ_EDS_SERVER' && destNode.id === 'OBJ_OVATION_FEEDER') {
          allowed = true;
          reason = 'Firewall Rule Match: Permit TCP/UDP ports 43000-43200 for Ovation DCS Sync';
        } else if (srcNode.id === 'OBJ_EDS_SERVER' && destNode.id === 'OBJ_ESP_NET') {
          allowed = true;
          reason = 'Firewall Rule Match: Permit TCP port 502 for Modbus TCP Polling';
        } else if (srcNode.id === 'OBJ_EDS_SERVER' && destNode.id === 'OBJ_BOP_IFIX_75') {
          allowed = true;
          reason = 'Firewall Rule Match: Permit TCP ports 135 & 49152-49200 for iFIX OPC DCOM';
        } else if (srcNode.id === 'OBJ_EDS_SERVER' && (destNode.id === 'OBJ_ION_METER_8' || destNode.id === 'OBJ_ION_METER_11')) {
          allowed = true;
          reason = 'Firewall Rule Match: Permit full IP transit from EDS Server to ION Meter subnet';
        } else if (srcNode.id === 'OBJ_EDS_CLIENT' && destNode.id === 'OBJ_EDS_SERVER') {
          allowed = true;
          reason = 'Firewall Rule Match: Permit unrestricted IP connection for secure Engineering Client Access';
        } else if ((srcNode.id === 'OBJ_ION_METER_8' || srcNode.id === 'OBJ_ION_METER_11') && destNode.id === 'OBJ_EDS_SERVER') {
          allowed = true;
          reason = 'Firewall Rule Match: Permit ION Meter feedback loops and logs uploading to EDS server';
        } else if (srcNode.id === destNode.id) {
          allowed = true;
          reason = 'Local Interface Loopback: Packets do not cross firewall security boundaries';
        } else {
          // General ICMP ping simulation
          allowed = false;
          reason = '❌ Firewall Security Breach Prevented: Explicit Implicit-Deny hit. No matching permit ACL found!';
        }

        setSimLogs(prev => [
          ...prev,
          `🛡️ [FIREWALL ENGINE] Evaluating ASA policy matrices matching:`,
          `   - Ingress interface: ${srcNode.zone}`,
          `   - Egress interface: ${destNode.zone}`,
          `   - ACL Policy Match checks...`
        ]);

        if (allowed) {
          setSimStatus('allowed');
          setSimLogs(prev => [
            ...prev,
            `✅ [PERMIT] ${reason}`,
            `📡 Forwarding packet frame to physical egress port...`,
            `🎯 SUCCESS: Packet successfully delivered to target destination: ${destNode.name} (${destNode.ip})!`
          ]);
        } else {
          setSimStatus('blocked');
          setSimLogs(prev => [
            ...prev,
            `🛑 [DENIED] ${reason}`,
            `💀 Drop Packet immediately. Logging breach details to syslog server.`
          ]);
        }
        clearInterval(interval);
      }
    }, 1200);
  };

  // Filtered allowed communications based on search query
  const filteredComms = useMemo(() => {
    if (!searchQuery) return allowedComms;
    return allowedComms.filter(
      c => c.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
           c.destination.toLowerCase().includes(searchQuery.toLowerCase()) ||
           c.fungsi.toLowerCase().includes(searchQuery.toLowerCase()) ||
           c.ports.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  return (
    <div className="space-y-8 text-left max-w-7xl mx-auto">
      {/* Topology Header Card */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-emerald-950 p-8 rounded-3xl border border-indigo-500/30 text-white relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-[100px] -mr-32 -mt-32" />
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center px-3 py-1 bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 rounded-full text-[10px] font-black uppercase tracking-widest font-mono">
            <Network className="w-3.5 h-3.5 mr-2 text-indigo-400" />
            Enterprise Network Architecture
          </div>
          <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tighter leading-none italic">
            CISCO ASA FPR-1120 INDUSTRIAL TOPOLOGY & CONTROL
          </h2>
          <p className="text-slate-400 text-xs font-semibold max-w-3xl leading-relaxed">
            Real-world Cisco ASA Firewall integration for SCADA, DCS, and electrical billing infrastructure. Observe how firewall security levels protect sensitive server clusters while enabling critical plant telemetry.
          </p>
        </div>
      </div>

      {/* Outer Dashboard Navigation Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
        <button
          onClick={() => setActiveSubTab('topology')}
          className={`py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeSubTab === 'topology' 
              ? 'bg-[#0b0f1a] text-white shadow-md' 
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          <Globe className="w-4 h-4" />
          Interactive System Topology Map
        </button>
        <button
          onClick={() => setActiveSubTab('firewall-rules')}
          className={`py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeSubTab === 'firewall-rules' 
              ? 'bg-[#0b0f1a] text-white shadow-md' 
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Firewall Policy Rules & Access Matrix
        </button>
        <button
          onClick={() => setActiveSubTab('config-scripts')}
          className={`py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeSubTab === 'config-scripts' 
              ? 'bg-[#0b0f1a] text-white shadow-md' 
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          <Terminal className="w-4 h-4" />
          Production Cisco Config Scripts
        </button>
        <button
          onClick={() => setActiveSubTab('pc-routes')}
          className={`py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeSubTab === 'pc-routes' 
              ? 'bg-[#0b0f1a] text-white shadow-md' 
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          <Activity className="w-4 h-4" />
          PC Static Routing Guide (Route Add)
        </button>
        <button
          onClick={() => setActiveSubTab('explanation')}
          className={`py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeSubTab === 'explanation' 
              ? 'bg-[#0b0f1a] text-white shadow-md' 
              : 'text-slate-600 hover:bg-slate-200/60'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Analisis & Penjelasan Skema
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeSubTab === 'topology' && (
          <motion.div
            key="topology-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-8"
          >
            {/* Full Width Topology Map Container */}
            <div className="bg-[#05070f] rounded-3xl border-2 border-slate-900 p-8 shadow-2xl relative overflow-hidden flex flex-col min-h-[550px] lg:min-h-[680px]">
              <div className="absolute top-4 left-6 text-[10px] text-slate-400 font-black uppercase tracking-widest font-mono flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
                Live Interactive Network Topology Map
              </div>

              <div className="absolute top-4 right-6 flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase">ASA-FPR1120: ACTIVE</span>
              </div>

              {/* Interactive SVG Workspace */}
              <div className="flex-1 w-full relative mt-10 flex items-center justify-center min-h-[450px] lg:min-h-[580px]">
                <svg className="w-full h-full min-h-[450px] lg:min-h-[580px] select-none" viewBox="0 0 1000 620">
                  <defs>
                    {/* CAD Technical Grid Backdrop */}
                    <pattern id="cadGrid" width="25" height="25" patternUnits="userSpaceOnUse">
                      <circle cx="1.5" cy="1.5" r="1" fill="#1e293b" opacity="0.6" />
                    </pattern>
                    
                    {/* Modern Arrow heads */}
                    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
                    </marker>
                    <marker id="arrowActive" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#6366f1" />
                    </marker>

                    {/* Gradient Definitions */}
                    <linearGradient id="flowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="50%" stopColor="#818cf8" />
                      <stop offset="100%" stopColor="#34d399" />
                    </linearGradient>

                    {/* Glowing Filter effects for selected nodes */}
                    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="6" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                  </defs>

                  {/* Native SVG animations */}
                  <style>{`
                    @keyframes flowDash {
                      to {
                        stroke-dashoffset: -30;
                      }
                    }
                    .animate-flow-inside {
                      stroke-dasharray: 8, 5;
                      animation: flowDash 1.8s linear infinite;
                    }
                    .animate-flow-outside {
                      stroke-dasharray: 6, 4;
                      animation: flowDash 2.4s linear infinite;
                    }
                    .animate-flow-customer {
                      stroke-dasharray: 7, 5;
                      animation: flowDash 2.0s linear infinite;
                    }
                    .interactive-node {
                      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    }
                    .interactive-node:hover {
                      transform: translate(-1px, -2px);
                      filter: brightness(1.15) drop-shadow(0 4px 12px rgba(99, 102, 241, 0.15));
                    }
                  `}</style>

                  {/* Render Technical CAD Grid */}
                  <rect width="1000" height="620" fill="url(#cadGrid)" rx="16" />

                  {/* ================= BACKGROUND SECURITY ZONES ================= */}
                  {/* Zone 1: Inside Protected Subnets */}
                  <g>
                    <rect x="25" y="20" width="310" height="580" rx="20" fill="#020617" fillOpacity="0.45" stroke="#1e293b" strokeWidth="1.5" strokeDasharray="6,4" />
                    <rect x="25" y="20" width="310" height="32" rx="20" fill="#0f172a" fillOpacity="0.8" />
                    <text x="40" y="41" fill="#38bdf8" fontSize="10.5" fontWeight="bold" fontFamily="monospace" letterSpacing="1">🔒 ZONA INTERNAL AMAN (LAN & DMZ)</text>
                  </g>

                  {/* Zone 2: Firewall & Core Routing Hub */}
                  <g>
                    <rect x="355" y="20" width="290" height="580" rx="20" fill="#030712" fillOpacity="0.5" stroke="#334155" strokeWidth="1.5" />
                    <rect x="355" y="20" width="290" height="32" rx="20" fill="#111827" fillOpacity="0.8" />
                    <text x="370" y="41" fill="#f87171" fontSize="10.5" fontWeight="bold" fontFamily="monospace" letterSpacing="1">🛡️ GERBANG TRANSIT & KEAMANAN</text>
                    
                    {/* Main Telecom Cabinet Rack-01 (Secure Enclosure Box) */}
                    <rect x="365" y="58" width="270" height="332" rx="14" fill="#080c16" fillOpacity="0.75" stroke="#475569" strokeWidth="1.5" strokeDasharray="5,3" />
                    <text x="375" y="66" fill="#64748b" fontSize="7.5" fontFamily="monospace" fontWeight="bold">🔒 MAIN TELECOM CABINET (RACK-01)</text>
                  </g>

                  {/* Zone 3: Process Control & Substation Field */}
                  <g>
                    <rect x="665" y="20" width="310" height="580" rx="20" fill="#020617" fillOpacity="0.45" stroke="#1e293b" strokeWidth="1.5" strokeDasharray="6,4" />
                    <rect x="665" y="20" width="310" height="32" rx="20" fill="#0f172a" fillOpacity="0.8" />
                    <text x="680" y="41" fill="#a78bfa" fontSize="10.5" fontWeight="bold" fontFamily="monospace" letterSpacing="1">⚙️ SEGMEN OT LAPANGAN / PROSES</text>

                    {/* Local Field Metering Cabinet Panel-02 (Secure Enclosure Box) */}
                    <rect x="675" y="295" width="290" height="270" rx="14" fill="#080811" fillOpacity="0.75" stroke="#d97706" strokeWidth="1.5" strokeDasharray="5,3" />
                    <text x="685" y="303" fill="#d97706" fontSize="7.5" fontFamily="monospace" fontWeight="bold">🔒 FIELD METERS & RTU CONTROL PANEL (PANEL-02)</text>
                  </g>

                  {/* ================= CONNECTING SCHEMATIC BUS LINES ================= */}
                  {/* Outside Router to ASA Outside Port (Transit Link) */}
                  <line x1="500" y1="170" x2="500" y2="250" stroke="#f87171" strokeWidth="4" className="animate-flow-inside" />
                  <text x="512" y="190" fill="#fca5a5" fontSize="8" fontFamily="monospace" fontWeight="bold">Gi0/0/3</text>
                  <text x="512" y="235" fill="#ef4444" fontSize="8" fontFamily="monospace" fontWeight="bold">Eth1/1 (Outside)</text>
                  
                  {/* Core Router (EDS-RTR) to Field networks connections */}
                  {/* Ovation DCS Feeder Link */}
                  <path d="M 620 97.5 L 710 97.5" fill="none" stroke="#64748b" strokeWidth="2" strokeDasharray="5,3" markerEnd="url(#arrow)" />
                  <text x="635" y="90" fill="#94a3b8" fontSize="8" fontFamily="monospace" fontWeight="bold">Gi0/0/1</text>
                  
                  {/* iFIX OPC Server Link */}
                  <path d="M 620 167.5 L 710 167.5" fill="none" stroke="#3b82f6" strokeWidth="2" className="animate-flow-outside" markerEnd="url(#arrowActive)" />
                  <text x="635" y="160" fill="#60a5fa" fontSize="8" fontFamily="monospace" fontWeight="bold">Gi0/0/0</text>
                  
                  {/* ESP Modbus Devices Link */}
                  <path d="M 620 150 L 670 150 L 670 237.5 L 710 237.5" fill="none" stroke="#f59e0b" strokeWidth="2" className="animate-flow-outside" markerEnd="url(#arrowActive)" />
                  <text x="635" y="143" fill="#fbbf24" fontSize="8" fontFamily="monospace" fontWeight="bold">Gi0/0/2</text>

                  {/* ASA Firewall (Eth1/3) to Engineering Client (NET12) */}
                  <path d="M 380 290 L 175 290 L 175 190" fill="none" stroke="#3b82f6" strokeWidth="2.5" className="animate-flow-inside" markerEnd="url(#arrowActive)" />
                  <text x="280" y="282" fill="#60a5fa" fontSize="8" fontFamily="monospace" fontWeight="bold">Eth1/3 (NET12)</text>
                  
                  {/* ASA Firewall (Eth1/2) to EDS Historian Server (EDS20) */}
                  <path d="M 380 335 L 175 335 L 175 360" fill="none" stroke="#10b981" strokeWidth="2.5" className="animate-flow-inside" markerEnd="url(#arrowActive)" />
                  <text x="280" y="347" fill="#34d399" fontSize="8" fontFamily="monospace" fontWeight="bold">Eth1/2 (EDS20)</text>

                  {/* ASA Firewall (Eth1/4) to Customer Router (ION10) */}
                  <path d="M 620 312 L 670 312 L 670 350 L 710 350" fill="none" stroke="#fbbf24" strokeWidth="2.5" className="animate-flow-customer" markerEnd="url(#arrowActive)" />
                  <text x="635" y="304" fill="#fde047" fontSize="8" fontFamily="monospace" fontWeight="bold">Eth1/4 (ION10)</text>
                  <text x="675" y="343" fill="#fbbf24" fontSize="8" fontFamily="monospace" fontWeight="bold">Gi0/0</text>

                  {/* Customer Router to downstream ION meters */}
                  <path d="M 820 385 L 820 420" fill="none" stroke="#fbbf24" strokeWidth="2" className="animate-flow-customer" markerEnd="url(#arrowActive)" />
                  <path d="M 820 475 L 820 490" fill="none" stroke="#a78bfa" strokeWidth="2" strokeDasharray="5,3" markerEnd="url(#arrow)" />


                  {/* ==================================== NETWORK NODES ==================================== */}

                  {/* Node: Industrial Core Router (EDS-RTR) */}
                  <g className="interactive-node cursor-pointer" onClick={() => setSelectedNode('GATEWAY')}>
                    {/* Glowing highlight on selected */}
                    {selectedNode === 'GATEWAY' && (
                      <rect x="375" y="65" width="250" height="110" rx="16" fill="none" stroke="#6366f1" strokeWidth="4" filter="url(#glow)" />
                    )}
                    <rect x="380" y="70" width="240" height="100" rx="14" fill="#0f172a" stroke="#4f46e5" strokeWidth="2" />
                    {/* Zone Sidebar color indicator (transit / outside router = indigo/slate) */}
                    <rect x="380" y="70" width="6" height="100" rx="3" fill="#4f46e5" />
                    
                    {/* Icon Header */}
                    <text x="392" y="96" fill="#e2e8f0" fontSize="9" fontWeight="black" fontFamily="sans-serif" letterSpacing="0.5">🌐 INDUSTRIAL ROUTER (EDS-RTR)</text>
                    <text x="392" y="116" fill="#818cf8" fontSize="8.5" fontFamily="monospace" fontWeight="bold">IP: 172.16.1.1 (Gi0/0/3)</text>
                    <text x="392" y="134" fill="#94a3b8" fontSize="8" fontFamily="monospace">Core Transit Route Engine</text>
                    
                    {/* Physical Ports Badge */}
                    <rect x="392" y="142" width="216" height="18" rx="4" fill="#1e293b" />
                    <text x="397" y="154" fill="#c7d2fe" fontSize="7.5" fontFamily="monospace" fontWeight="bold">Ports: Gi0/0/0, Gi0/0/1, Gi0/0/2</text>

                    {/* Status marker */}
                    <circle cx="595" cy="120" r="3" fill="#10b981" />
                  </g>


                  {/* Node: Cisco ASA Firewall */}
                  <g className="interactive-node cursor-pointer" onClick={() => setSelectedNode('ASA_FIREWALL')}>
                    {/* Glowing highlight on selected */}
                    {selectedNode === 'ASA_FIREWALL' && (
                      <rect x="375" y="245" width="250" height="135" rx="18" fill="none" stroke="#ef4444" strokeWidth="4" filter="url(#glow)" />
                    )}
                    <rect x="380" y="250" width="240" height="125" rx="16" fill="#1a0505" stroke="#ef4444" strokeWidth="2.5" />
                    {/* Red firewall sidebar indicator */}
                    <rect x="380" y="250" width="6" height="125" rx="3" fill="#ef4444" />
                    
                    {/* Firewall Title & Model */}
                    <text x="392" y="278" fill="#fca5a5" fontSize="10.5" fontWeight="black" fontFamily="sans-serif" letterSpacing="0.5">🛡️ CISCO ASA FIREWALL</text>
                    <text x="392" y="298" fill="#f87171" fontSize="9" fontFamily="monospace" fontWeight="black">FPR-1120 (EDS-FW)</text>
                    <text x="392" y="316" fill="#fbcfe8" fontSize="7.5" fontFamily="monospace">Zone Inspection: Multi-Context</text>
                    
                    {/* Details status pill */}
                    <rect x="392" y="326" width="216" height="16" rx="4" fill="#450a0a" />
                    <text x="398" y="337" fill="#fda4af" fontSize="7.5" fontFamily="monospace" fontWeight="black">Active interfaces: 4 Zone (Failsafe)</text>

                    {/* Status marker */}
                    <circle cx="585" cy="295" r="3.5" fill="#10b981" />
                    <circle cx="585" cy="295" r="3.5" fill="none" stroke="#10b981" strokeWidth="1.5">
                      <animate attributeName="r" values="3.5;10" dur="2s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="1;0" dur="2s" repeatCount="indefinite" />
                    </circle>
                  </g>


                  {/* Node: Engineering Client (NET12) */}
                  <g className="interactive-node cursor-pointer" onClick={() => setSelectedNode('OBJ_EDS_CLIENT')}>
                    {/* Glowing highlight on selected */}
                    {selectedNode === 'OBJ_EDS_CLIENT' && (
                      <rect x="65" y="105" width="220" height="90" rx="14" fill="none" stroke="#3b82f6" strokeWidth="4" filter="url(#glow)" />
                    )}
                    <rect x="70" y="110" width="210" height="80" rx="12" fill="#0f172a" stroke="#3b82f6" strokeWidth="2" />
                    {/* Blue sidebar indicator */}
                    <rect x="70" y="110" width="6" height="80" rx="3" fill="#3b82f6" />
                    
                    {/* Text Details */}
                    <text x="88" y="134" fill="#e2e8f0" fontSize="10.5" fontWeight="bold" fontFamily="sans-serif">🖥️ ENGINEERING CLIENT</text>
                    <text x="88" y="152" fill="#60a5fa" fontSize="9" fontFamily="monospace" fontWeight="bold">IP: 192.168.12.2</text>
                    <text x="88" y="168" fill="#94a3b8" fontSize="8" fontFamily="sans-serif">Zone: NET12 (Level 70 LAN)</text>

                    {/* Status marker */}
                    <circle cx="260" cy="150" r="3" fill="#10b981" />
                  </g>


                  {/* Node: EDS Historian Server (EDS20) */}
                  <g className="interactive-node cursor-pointer" onClick={() => setSelectedNode('OBJ_EDS_SERVER')}>
                    {/* Glowing highlight on selected */}
                    {selectedNode === 'OBJ_EDS_SERVER' && (
                      <rect x="65" y="355" width="220" height="90" rx="14" fill="none" stroke="#10b981" strokeWidth="4" filter="url(#glow)" />
                    )}
                    <rect x="70" y="360" width="210" height="80" rx="12" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
                    {/* Green sidebar indicator */}
                    <rect x="70" y="360" width="6" height="80" rx="3" fill="#10b981" />
                    
                    {/* Text Details */}
                    <text x="88" y="384" fill="#e2e8f0" fontSize="10.5" fontWeight="bold" fontFamily="sans-serif">🗄️ EDS HISTORIAN SERVER</text>
                    <text x="88" y="402" fill="#34d399" fontSize="9" fontFamily="monospace" fontWeight="bold">IP: 192.168.200.10</text>
                    <text x="88" y="418" fill="#94a3b8" fontSize="8" fontFamily="sans-serif">Zone: EDS20 (Level 60 Secure)</text>

                    {/* Status marker */}
                    <circle cx="260" cy="400" r="3" fill="#10b981" />
                  </g>


                  {/* ==================================== PROCESS & DEVICE NODES ==================================== */}

                  {/* Node: Ovation DCS Feeder */}
                  <g className="interactive-node cursor-pointer" onClick={() => setSelectedNode('OBJ_OVATION_FEEDER')}>
                    {selectedNode === 'OBJ_OVATION_FEEDER' && (
                      <rect x="705" y="65" width="230" height="65" rx="10" fill="none" stroke="#64748b" strokeWidth="3" filter="url(#glow)" />
                    )}
                    <rect x="710" y="70" width="220" height="55" rx="8" fill="#0b1329" stroke="#475569" strokeWidth="1.5" />
                    <rect x="710" y="70" width="5" height="55" rx="2" fill="#64748b" />
                    
                    <text x="726" y="89" fill="#e2e8f0" fontSize="9.5" fontWeight="bold" fontFamily="sans-serif">⚡ OVATION DCS FEEDER</text>
                    <text x="726" y="105" fill="#94a3b8" fontSize="8.5" fontFamily="monospace" fontWeight="bold">IP: 192.168.100.201</text>
                    
                    {/* Status marker */}
                    <circle cx="910" cy="97" r="3" fill="#10b981" />
                  </g>


                  {/* Node: iFIX OPC Server */}
                  <g className="interactive-node cursor-pointer" onClick={() => setSelectedNode('OBJ_BOP_IFIX_75')}>
                    {selectedNode === 'OBJ_BOP_IFIX_75' && (
                      <rect x="705" y="135" width="230" height="65" rx="10" fill="none" stroke="#3b82f6" strokeWidth="3" filter="url(#glow)" />
                    )}
                    <rect x="710" y="140" width="220" height="55" rx="8" fill="#0b1329" stroke="#3b82f6" strokeWidth="1.5" />
                    <rect x="710" y="140" width="5" height="55" rx="2" fill="#3b82f6" />
                    
                    <text x="726" y="159" fill="#e2e8f0" fontSize="9.5" fontWeight="bold" fontFamily="sans-serif">🧬 iFIX OPC SERVER</text>
                    <text x="726" y="175" fill="#60a5fa" fontSize="8.5" fontFamily="monospace" fontWeight="bold">IP: 10.10.11.75</text>

                    {/* Status marker */}
                    <circle cx="910" cy="167" r="3" fill="#10b981" />
                  </g>


                  {/* Node: ESP Modbus Devices */}
                  <g className="interactive-node cursor-pointer" onClick={() => setSelectedNode('OBJ_ESP_NET')}>
                    {selectedNode === 'OBJ_ESP_NET' && (
                      <rect x="705" y="205" width="230" height="65" rx="10" fill="none" stroke="#f59e0b" strokeWidth="3" filter="url(#glow)" />
                    )}
                    <rect x="710" y="210" width="220" height="55" rx="8" fill="#0b1329" stroke="#f59e0b" strokeWidth="1.5" />
                    <rect x="710" y="210" width="5" height="55" rx="2" fill="#f59e0b" />
                    
                    <text x="726" y="229" fill="#e2e8f0" fontSize="9.5" fontWeight="bold" fontFamily="sans-serif">📟 ESP MODBUS DEVICES</text>
                    <text x="726" y="245" fill="#f59e0b" fontSize="8.5" fontFamily="monospace" fontWeight="bold">IP: 192.168.0.0/24</text>

                    {/* Status marker */}
                    <circle cx="910" cy="237" r="3" fill="#10b981" />
                  </g>


                  {/* Node: Customer Router (VLAN ION) */}
                  <g className="interactive-node cursor-pointer" onClick={() => setSelectedNode('CUSTOMER_ROUTER')}>
                    {selectedNode === 'CUSTOMER_ROUTER' && (
                      <rect x="705" y="310" width="230" height="80" rx="12" fill="none" stroke="#fbbf24" strokeWidth="3" filter="url(#glow)" />
                    )}
                    <rect x="710" y="315" width="220" height="70" rx="10" fill="#1e1e30" stroke="#d97706" strokeWidth="2" />
                    <rect x="710" y="315" width="5" height="70" rx="2" fill="#fbbf24" />
                    
                    <text x="726" y="339" fill="#fde047" fontSize="10" fontWeight="bold" fontFamily="sans-serif">⚙️ CUSTOMER ROUTER</text>
                    <text x="726" y="355" fill="#fbbf24" fontSize="8.5" fontFamily="monospace" fontWeight="bold">IP: 192.168.10.1</text>
                    <text x="726" y="369" fill="#94a3b8" fontSize="8" fontFamily="sans-serif">Gateway Downstream VLAN</text>

                    {/* Status marker */}
                    <circle cx="910" cy="350" r="3" fill="#10b981" />
                  </g>


                  {/* Node: ION Meter S2P */}
                  <g className="interactive-node cursor-pointer" onClick={() => setSelectedNode('OBJ_ION_METER_8')}>
                    {selectedNode === 'OBJ_ION_METER_8' && (
                      <rect x="705" y="415" width="230" height="65" rx="10" fill="none" stroke="#a78bfa" strokeWidth="3" filter="url(#glow)" />
                    )}
                    <rect x="710" y="420" width="220" height="55" rx="8" fill="#0f0c1b" stroke="#7c3aed" strokeWidth="1.5" />
                    <rect x="710" y="420" width="5" height="55" rx="2" fill="#a78bfa" />
                    
                    <text x="726" y="439" fill="#e9d5ff" fontSize="9.5" fontWeight="bold" fontFamily="sans-serif">📊 ION METER S2P (.8)</text>
                    <text x="726" y="455" fill="#c084fc" fontSize="8.5" fontFamily="monospace" fontWeight="bold">IP: 192.168.35.8</text>

                    {/* Status marker */}
                    <circle cx="910" cy="447" r="3" fill="#10b981" />
                  </g>


                  {/* Node: ION Meter SST */}
                  <g className="interactive-node cursor-pointer" onClick={() => setSelectedNode('OBJ_ION_METER_11')}>
                    {selectedNode === 'OBJ_ION_METER_11' && (
                      <rect x="705" y="485" width="230" height="65" rx="10" fill="none" stroke="#a78bfa" strokeWidth="3" filter="url(#glow)" />
                    )}
                    <rect x="710" y="490" width="220" height="55" rx="8" fill="#0f0c1b" stroke="#7c3aed" strokeWidth="1.5" />
                    <rect x="710" y="490" width="5" height="55" rx="2" fill="#a78bfa" />
                    
                    <text x="726" y="509" fill="#e9d5ff" fontSize="9.5" fontWeight="bold" fontFamily="sans-serif">📊 ION METER SST (.11)</text>
                    <text x="726" y="525" fill="#c084fc" fontSize="8.5" fontFamily="monospace" fontWeight="bold">IP: 192.168.35.11</text>

                    {/* Status marker */}
                    <circle cx="910" cy="517" r="3" fill="#10b981" />
                  </g>


                  {/* ==================================== PACKET ANIMATION FLOW ==================================== */}
                  {/* Dynamic Transiting Animated Flow Packet Indicator */}
                  {simStatus === 'transiting' && (
                    <circle r="7.5" fill="url(#flowGrad)" filter="url(#glow)" className="animate-pulse">
                      <animateMotion 
                        dur="2.2s" 
                        repeatCount="indefinite"
                        path={simulationPath}
                      />
                    </circle>
                  )}
                </svg>
              </div>

              {/* Legend or Quick Tips */}
              <div className="flex flex-col sm:flex-row justify-between items-center bg-slate-900/60 p-5 rounded-2xl border border-slate-800 text-[11px] text-slate-400 font-mono gap-4">
                <span>💡 Tip: Click any network node above to inspect its IP gateway properties.</span>
                <div className="flex gap-4 flex-wrap">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> EDS Subnet</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Customer Gateway</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-purple-500" /> ION Meter Subnet</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Eng Client</span>
                </div>
              </div>
            </div>

            {/* Simulated Packet Engine & Route Logs Console Dashboard */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Simulated Packet Engine */}
              <div className="bg-[#0b0f1a] rounded-3xl border-2 border-slate-800 p-6 flex flex-col justify-between h-[300px] text-white">
                <div className="space-y-1">
                  <h4 className="text-xs font-black uppercase tracking-widest text-amber-500 flex items-center gap-2 font-mono">
                    <Activity className="w-4 h-4 text-amber-500" />
                    Stateful ACL Packet Simulator
                  </h4>
                  <p className="text-[10px] text-slate-400 font-medium">Verify Cisco Firewall access policies dynamically between physical assets.</p>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-3">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black uppercase text-slate-400 font-mono">Source Device</label>
                    <select 
                      value={simSource}
                      onChange={(e) => setSimSource(e.target.value)}
                      className="w-full bg-[#1e293b] border border-slate-800 text-xs rounded-xl p-2.5 text-white focus:outline-none"
                    >
                      {devices.map(d => (
                        <option key={d.id} value={d.id}>{d.name} ({d.ip})</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black uppercase text-slate-400 font-mono">Destination Target</label>
                    <select 
                      value={simDest}
                      onChange={(e) => setSimDest(e.target.value)}
                      className="w-full bg-[#1e293b] border border-slate-800 text-xs rounded-xl p-2.5 text-white focus:outline-none"
                    >
                      {devices.map(d => (
                        <option key={d.id} value={d.id}>{d.name} ({d.ip})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between gap-4">
                  <div className="flex-1">
                    {simStatus === 'allowed' ? (
                      <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-bold uppercase bg-emerald-500/10 px-3 py-2 rounded-xl border border-emerald-500/20">
                        <CheckCircle2 className="w-4 h-4" /> Allowed / Permit ACL
                      </div>
                    ) : simStatus === 'blocked' ? (
                      <div className="flex items-center gap-2 text-red-400 text-xs font-mono font-bold uppercase bg-red-500/10 px-3 py-2 rounded-xl border border-red-500/20">
                        <ServerCrash className="w-4 h-4" /> Blocked / Implicit Deny
                      </div>
                    ) : simStatus === 'transiting' ? (
                      <div className="flex items-center gap-2 text-amber-400 text-xs font-mono font-bold uppercase bg-amber-500/10 px-3 py-2 rounded-xl border border-amber-500/20 animate-pulse">
                        <RefreshCw className="w-4 h-4 animate-spin" /> In Transit...
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-500 font-mono font-bold">Configure source & target to test packet flows.</div>
                    )}
                  </div>

                  <button
                    onClick={handleRunSimulation}
                    disabled={simStatus === 'transiting'}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase rounded-xl transition-all shadow-md flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Play className="w-4 h-4" /> Run Route Trace
                  </button>
                </div>
              </div>

              {/* Packet Simulator logs */}
              <div className="bg-[#05070f] rounded-3xl border-2 border-slate-900 p-5 h-[300px] flex flex-col justify-between overflow-hidden shadow-inner">
                <div className="text-[10px] text-slate-500 font-mono font-black uppercase tracking-widest border-b border-slate-900 pb-2 flex justify-between items-center">
                  <span>CLI Route Logs Console</span>
                  {simLogs.length > 0 && (
                    <button 
                      onClick={() => { setSimLogs([]); setSimStatus('idle'); }}
                      className="text-slate-600 hover:text-slate-400 text-[9px] uppercase font-bold"
                    >
                      Clear logs
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto font-mono text-[10.5px] leading-relaxed text-[#00ebc7] space-y-1.5 mt-2 max-h-[220px] pr-2">
                  {simLogs.length === 0 ? (
                    <p className="text-slate-600 italic text-[10px]">Await Route Trace simulation commands...</p>
                  ) : (
                    simLogs.map((log, lIdx) => (
                      <div key={lIdx} className="whitespace-pre-wrap">{log}</div>
                    ))
                  )}
                </div>
              </div>

            </div>

            {/* Selected Node Inspector Pane */}
            {selectedNode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-slate-50 rounded-3xl border border-slate-200 p-6 shadow-md text-left"
              >
                {(() => {
                  if (selectedNode === 'GATEWAY') {
                    return (
                      <div className="space-y-3">
                        <h4 className="font-extrabold text-[#002D5E] text-sm uppercase flex items-center gap-2">
                          <Network className="w-5 h-5 text-indigo-700" />
                          INDUSTRIAL CORE ROUTER (EDS-RTR) - 172.16.1.1
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Core industrial routing unit establishing interconnection across physical process networks, OPC Servers, and DCS control loops. Configured with NAT Overload policies to safely map incoming historian inquiries to external substation instrument nodes.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
                          <div className="bg-white p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] uppercase font-mono font-black text-slate-400">GigabitEthernet0/0/0</span>
                            <p className="text-xs font-black text-slate-800">BOP Network</p>
                            <span className="text-[10px] font-mono font-semibold text-slate-500">10.10.11.1/24</span>
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] uppercase font-mono font-black text-slate-400">GigabitEthernet0/0/1</span>
                            <p className="text-xs font-black text-indigo-700">Ovation DCS</p>
                            <span className="text-[10px] font-mono font-semibold text-indigo-600">192.168.100.1/24</span>
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] uppercase font-mono font-black text-slate-400">GigabitEthernet0/0/2</span>
                            <p className="text-xs font-black text-amber-700">ESP Modbus</p>
                            <span className="text-[10px] font-mono font-semibold text-amber-600">192.168.0.1/24</span>
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] uppercase font-mono font-black text-slate-400">GigabitEthernet0/0/3</span>
                            <p className="text-xs font-black text-emerald-700">Transit to ASA</p>
                            <span className="text-[10px] font-mono font-semibold text-emerald-600">172.16.1.1/24</span>
                          </div>
                        </div>
                        <div className="bg-slate-100 p-3 rounded-xl border border-slate-200 text-[10.5px] text-slate-600 font-mono space-y-1">
                          <div><strong>NAT Policy:</strong> inside source list 101 interface Gi0/0/2 overload (Port Address Translation)</div>
                          <div><strong>Static Route:</strong> ip route 192.168.200.0 255.255.255.0 172.16.1.2 (Redirects EDS Server requests to ASA Firewall)</div>
                          <div><strong>Access-List 101:</strong> Permits IP transits between EDS Historian (192.168.200.10) and field instruments</div>
                        </div>
                      </div>
                    );
                  }
                  if (selectedNode === 'ASA_FIREWALL') {
                    return (
                      <div className="space-y-3">
                        <h4 className="font-extrabold text-red-900 text-sm uppercase">CISCO ASA FIREWALL FPR-1120 (EDS-FW)</h4>
                        <p className="text-xs text-slate-600">The stateful central defense core of the enterprise. Monitors and filters ingress and egress frames between four completely isolated network zones (outside, EDS20 server, NET12 Engineering, and ION10 meters).</p>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
                          <div className="bg-white p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] uppercase font-mono font-black text-slate-400">Ethernet1/1</span>
                            <p className="text-xs font-black text-slate-800">outside</p>
                            <span className="text-[10px] font-mono font-bold text-slate-500">Security: 50</span>
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] uppercase font-mono font-black text-slate-400">Ethernet1/2</span>
                            <p className="text-xs font-black text-[#10b981]">EDS20 (Server)</p>
                            <span className="text-[10px] font-mono font-bold text-[#10b981]">Security: 60</span>
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] uppercase font-mono font-black text-slate-400">Ethernet1/3</span>
                            <p className="text-xs font-black text-blue-600">NET12 (Client)</p>
                            <span className="text-[10px] font-mono font-bold text-blue-600">Security: 70</span>
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] uppercase font-mono font-black text-slate-400">Ethernet1/4</span>
                            <p className="text-xs font-black text-amber-600">ION10 (Meters)</p>
                            <span className="text-[10px] font-mono font-bold text-amber-600">Security: 40</span>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  if (selectedNode === 'CUSTOMER_ROUTER') {
                    return (
                      <div className="space-y-2">
                        <h4 className="font-extrabold text-amber-800 text-sm uppercase">CUSTOMER ROUTER S1P (192.168.10.1)</h4>
                        <p className="text-xs text-slate-600">Customer-managed routing gateway. Connects directly to firewall Ethernet1/4 transit interface and downstreams power registers to ION meter VLAN (192.168.35.0/24).</p>
                        <div className="grid grid-cols-2 gap-4 pt-2 text-[11px] text-slate-500 font-mono">
                          <div><strong>IP Address:</strong> 192.168.10.1/29</div>
                          <div><strong>Default route:</strong> 0.0.0.0/0 via 192.168.10.2 (Firewall ION10)</div>
                        </div>
                      </div>
                    );
                  }
                  
                  const device = devices.find(d => d.id === selectedNode);
                  if (device) {
                    return (
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <h4 className="font-black text-slate-850 text-sm uppercase">{device.name} IP HOST PROFILE</h4>
                          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase rounded-full">Device Status: Online</span>
                        </div>
                        <p className="text-xs text-slate-650 leading-relaxed">{device.role}. Integrated within safety VLAN zone "{device.zone}" with security level metric mappings.</p>
                        <div className="grid grid-cols-3 gap-4 pt-2 text-[11px] text-slate-500 font-mono">
                          <div><strong>IP Host address:</strong> {device.ip}</div>
                          <div><strong>Logical Network:</strong> {device.subnet}</div>
                          <div><strong>Isolated Zone:</strong> {device.zone}</div>
                        </div>
                      </div>
                    );
                  }
                  return null;
                })()}
              </motion.div>
            )}

            {/* Cisco ASA Firewall Interface Configuration Tables */}
            <section className="bg-white border-2 border-slate-100 rounded-3xl overflow-hidden shadow-sm text-left">
              <div className="p-6 bg-slate-50 border-b border-slate-100">
                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-[#002D5E] flex items-center">
                  <ShieldCheck className="w-5 h-5 mr-3 text-indigo-700" />
                  Cisco ASA FPR-1120 Interface Allocation Table
                </h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1 ml-8">Hardware and Security Level Assignments</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-500 font-black uppercase tracking-widest text-[9px]">
                      <th className="p-4 pl-8">ASA Port Interface</th>
                      <th className="p-4">Logical Nameif</th>
                      <th className="p-4 text-center">Security Level</th>
                      <th className="p-4">IP Address Assigned</th>
                      <th className="p-4">Functional Role & Subnet</th>
                      <th className="p-4 pr-8 text-center">Link State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 font-semibold text-slate-700">
                    {interfaces.map((intf, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4 pl-8 font-mono font-black text-slate-900">{intf.interface}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 font-mono text-[10px] rounded font-bold uppercase ${
                            intf.nameif === 'outside' ? 'bg-red-50 text-red-700 border border-red-200' :
                            intf.nameif === 'EDS20' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            intf.nameif === 'NET12' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                            intf.nameif === 'ION10' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                            'bg-slate-50 text-slate-700'
                          }`}>
                            {intf.nameif}
                          </span>
                        </td>
                        <td className="p-4 text-center font-mono font-bold text-slate-800">{intf.securityLevel}</td>
                        <td className="p-4 font-mono text-[11px] text-slate-900">{intf.ip}</td>
                        <td className="p-4 text-slate-500 italic font-medium">{intf.fungsi}</td>
                        <td className="p-4 pr-8 text-center">
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] rounded-full font-bold">
                            {intf.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Static routing path maps */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              {/* Static routes of Cisco ASA */}
              <div className="bg-white border-2 border-slate-100 rounded-3xl p-6 shadow-sm text-left">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2 mb-4">
                  <Network className="w-5 h-5 text-indigo-600" />
                  Cisco ASA FPR-1120 Static IP Routing Table
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-black uppercase text-[8px] select-none">
                        <th className="py-2.5 px-3">Destination Net</th>
                        <th className="py-2.5 px-3">Next-Hop Gateway</th>
                        <th className="py-2.5 px-3">Egress Interface</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-600 font-semibold font-mono">
                      {routes.map((rt, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-3 text-slate-950 font-bold">{rt.destination}</td>
                          <td className="py-2.5 px-3">{rt.nextHop}</td>
                          <td className="py-2.5 px-3 text-slate-500">{rt.interface}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Subnet Dynamic Functions Summary */}
              <div className="bg-white border-2 border-slate-100 rounded-3xl p-6 shadow-sm text-left">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2 mb-4">
                  <Info className="w-5 h-5 text-emerald-600" />
                  Plant Subnet Operational Functions Directory
                </h4>
                <div className="space-y-3 max-h-[220px] overflow-y-auto pr-2">
                  {networkFunctions.map((net, nIdx) => (
                    <div key={nIdx} className="flex gap-4 items-start text-xs border-b border-slate-50 pb-2.5">
                      <span className="font-mono text-[10px] font-black text-slate-800 bg-slate-100 px-2 py-0.5 rounded shrink-0">
                        {net.subnet}
                      </span>
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-black text-[#002D5E] uppercase tracking-wide">{net.name}</span>
                        <p className="text-slate-500 text-[11px] leading-relaxed font-semibold italic">{net.fungsi}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </motion.div>
        )}

        {activeSubTab === 'firewall-rules' && (
          <motion.div
            key="firewall-rules-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Search and Filters */}
            <div className="bg-white border-2 border-slate-100 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm uppercase">Cisco ASA Policy Access Control Matrix</h4>
                <p className="text-xs text-slate-400">Filtering allowed ingress packet flows based on enterprise industrial configuration guidelines.</p>
              </div>

              <div className="relative max-w-sm w-full">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                  <Search className="w-4 h-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  placeholder="Filter rules, IP hosts, categories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border-2 border-slate-200 rounded-xl text-xs font-semibold focus:border-slate-950 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Allowed Traffic Rules Matrix Table */}
            <div className="bg-white border-2 border-slate-100 rounded-3xl overflow-hidden shadow-sm text-left">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-black uppercase tracking-widest text-[9px] select-none border-b border-slate-150">
                      <th className="p-4 pl-8">Packet Source (Ingress)</th>
                      <th className="p-4">Destination Target (Egress)</th>
                      <th className="p-4">Allowed Protocols / Ports</th>
                      <th className="p-4">Industrial SCADA/DCS Function</th>
                      <th className="p-4 pr-8 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 font-semibold text-slate-700">
                    {filteredComms.map((comm, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4 pl-8 font-mono font-bold text-slate-950">{comm.source}</td>
                        <td className="p-4 font-mono font-bold text-slate-950">{comm.destination}</td>
                        <td className="p-4 font-mono">
                          <span className="bg-indigo-50 border border-indigo-100 text-indigo-800 px-2 py-0.5 rounded text-[10px] font-black uppercase">
                            {comm.ports}
                          </span>
                        </td>
                        <td className="p-4 text-slate-500 italic font-medium leading-relaxed">{comm.fungsi}</td>
                        <td className="p-4 pr-8 text-center">
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] rounded font-black uppercase tracking-wider select-none border border-emerald-300">
                            PERMIT
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quick Summary Banner of Communication Block Diagram */}
            <div className="bg-slate-900 rounded-[2rem] p-8 text-white relative overflow-hidden shadow-xl text-left space-y-6">
              <div className="border-b border-slate-800 pb-4">
                <h4 className="text-xs font-black uppercase tracking-widest text-emerald-400 font-mono">SCADA COMMUNICATION MAP FLOW</h4>
                <p className="text-[10px] text-slate-400 mt-1 uppercase">Directional data stream tracking through secure firewall segments.</p>
              </div>

              {/* Graphical flow boxes */}
              <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative">
                <div className="bg-slate-800 border border-slate-700 p-4 rounded-2xl text-center min-w-[160px]">
                  <span className="text-[9px] uppercase font-mono font-bold text-slate-400">Engineering Client</span>
                  <p className="text-xs font-black mt-1">192.168.12.2</p>
                </div>

                <ArrowRight className="w-5 h-5 text-slate-500 hidden md:block" />

                <div className="bg-slate-800 border border-slate-700 p-4 rounded-2xl text-center min-w-[160px]">
                  <span className="text-[9px] uppercase font-mono font-bold text-slate-400">Cisco ASA Firewall</span>
                  <p className="text-xs font-black mt-1 text-red-400">172.16.1.2</p>
                </div>

                <ArrowRight className="w-5 h-5 text-slate-500 hidden md:block" />

                <div className="bg-slate-800 border border-slate-700 p-4 rounded-2xl text-center min-w-[160px]">
                  <span className="text-[9px] uppercase font-mono font-bold text-slate-400">EDS Historian Server</span>
                  <p className="text-xs font-black mt-1 text-emerald-400">192.168.200.10</p>
                </div>

                <ArrowRight className="w-5 h-5 text-slate-500 hidden md:block" />

                <div className="bg-slate-800 border border-slate-700 p-4 rounded-2xl text-center min-w-[160px]">
                  <span className="text-[9px] uppercase font-mono font-bold text-slate-400">ION Meter Downstream</span>
                  <p className="text-xs font-black mt-1 text-purple-400">192.168.35.x</p>
                </div>
              </div>
            </div>

          </motion.div>
        )}

        {activeSubTab === 'config-scripts' && (
          <motion.div
            key="config-scripts-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Left Sub-navigation of scripts (4 cols) */}
              <div className="lg:col-span-4 bg-slate-50/50 rounded-2xl p-3 border border-slate-150 space-y-2 text-left">
                <span className="text-[9px] uppercase font-black tracking-widest text-slate-400 pl-2">Available configs</span>
                <div className="space-y-1">
                  <button
                    onClick={() => setActiveConfigTab('asa')}
                    className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between border cursor-pointer ${
                      activeConfigTab === 'asa' 
                        ? 'bg-white border-slate-200 shadow-sm text-indigo-900 font-extrabold' 
                        : 'border-transparent text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-indigo-600" />
                      <span className="text-xs uppercase font-mono font-bold">1. Cisco ASA FPR-1120</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setActiveConfigTab('router')}
                    className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between border cursor-pointer ${
                      activeConfigTab === 'router' 
                        ? 'bg-white border-slate-200 shadow-sm text-indigo-900 font-extrabold' 
                        : 'border-transparent text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Network className="w-4 h-4 text-indigo-600" />
                      <span className="text-xs uppercase font-mono font-bold">2. Transit Router (WAN)</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setActiveConfigTab('customer')}
                    className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between border cursor-pointer ${
                      activeConfigTab === 'customer' 
                        ? 'bg-white border-slate-200 shadow-sm text-indigo-900 font-extrabold' 
                        : 'border-transparent text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Server className="w-4 h-4 text-indigo-600" />
                      <span className="text-xs uppercase font-mono font-bold">3. Customer Router S1P</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setActiveConfigTab('hosts')}
                    className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between border cursor-pointer ${
                      activeConfigTab === 'hosts' 
                        ? 'bg-white border-slate-200 shadow-sm text-indigo-900 font-extrabold' 
                        : 'border-transparent text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-indigo-600" />
                      <span className="text-xs uppercase font-mono font-bold">4. Client / Server Hosts</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Right Code Display block (8 cols) */}
              <div className="lg:col-span-8 bg-[#0b0f1a] rounded-3xl border-2 border-slate-800 p-6 flex flex-col justify-between shadow-2xl relative min-h-[420px]">
                <div className="absolute top-0 right-12 w-64 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-transparent rounded-full" />
                
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex space-x-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                      <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/80" />
                      <div className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
                    </div>
                    <span className="font-mono text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                      {activeConfigTab === 'asa' ? 'eds-fw-config.txt' : activeConfigTab === 'router' ? 'transit-rt-config.txt' : activeConfigTab === 'customer' ? 'customer-rt-config.txt' : 'host-ip-settings.sh'}
                    </span>
                  </div>

                  <button
                    onClick={() => handleCopy(activeConfigTab)}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg border border-slate-800 transition-all text-[10px] font-black uppercase flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedText === activeConfigTab ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                      </>
                    ) : (
                      <>
                        <Clipboard className="w-3.5 h-3.5" /> Copy Code
                      </>
                    )}
                  </button>
                </div>

                <div className="flex-1 mt-4 overflow-auto max-h-[460px]">
                  <pre className="font-mono text-[10.5px] leading-relaxed text-[#00FF66] select-text selection:bg-emerald-500/20 text-left pr-4">
                    {configs[activeConfigTab]}
                  </pre>
                </div>
              </div>

            </div>
          </motion.div>
        )}

        {activeSubTab === 'pc-routes' && (
          <motion.div
            key="pc-routes-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-8"
          >
            {/* Introductory Explanation Card */}
            <div className="bg-white border-2 border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-indigo-50 text-indigo-700 rounded-2xl shrink-0">
                  <Info className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-extrabold text-[#002D5E] text-base uppercase">PANDUAN STATIC ROUTING HOST & ENDPOINT (PC ROUTE ADD)</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Bagian ini menjelaskan secara mendalam bagaimana dan kapan komputer host (seperti PC Engineering Client, Server EDS Historian, atau Laptop teknisi) memerlukan perintah konfigurasi route tambahan (<code className="bg-slate-100 px-1 py-0.5 rounded font-mono font-bold text-slate-800">route add</code>) agar dapat saling berkomunikasi melewati segmentasi jaringan Cisco ASA Firewall.
                  </p>
                </div>
              </div>

              {/* Analysis: Why/When is route add needed? */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                <div className="bg-emerald-50/40 border border-emerald-100 p-5 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs uppercase font-mono">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Kondisi A: Default Gateway Cukup (Tidak Butuh Route Add)
                  </div>
                  <p className="text-[11.5px] text-slate-600 leading-relaxed font-semibold">
                    Jika PC Anda hanya memiliki satu network interface (LAN/Wi-Fi) yang dikonfigurasi dengan IP Address dari switch lokal dan <strong>Default Gateway yang menunjuk ke IP Firewall</strong> (misalnya, PC Client menggunakan <code className="bg-white px-1 rounded border">192.168.12.1</code>):
                  </p>
                  <ul className="list-disc pl-4 text-[11px] text-slate-500 font-semibold space-y-1">
                    <li>Semua paket data dengan tujuan di luar subnet lokal otomatis dikirim ke Firewall.</li>
                    <li>Firewall membaca tabel routing internal miliknya lalu meneruskannya ke Router Transit.</li>
                    <li><strong>Kesimpulan:</strong> Cukup isi Default Gateway saja, tidak perlu repot mengetik perintah route add manual!</li>
                  </ul>
                </div>

                <div className="bg-amber-50/40 border border-amber-100 p-5 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-amber-800 font-bold text-xs uppercase font-mono">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    Kondisi B: Wajib Menambahkan "Route Add" Manual
                  </div>
                  <p className="text-[11.5px] text-slate-600 leading-relaxed font-semibold">
                    Anda <strong>HARUS</strong> mengetikkan perintah route manual pada komputer host jika:
                  </p>
                  <ul className="list-disc pl-4 text-[11px] text-slate-500 font-semibold space-y-1">
                    <li><strong>PC Dual-Homed (2 LAN Card):</strong> PC terhubung ke jaringan IT Perkantoran (untuk internet) dan sekaligus terhubung ke Jaringan Industri (SCADA/DCS) melalui switch yang berbeda.</li>
                    <li><strong>No Default Gateway Policy:</strong> Aturan cybersecurity melarang PC industri dikonfigurasi dengan default gateway (agar tidak bisa lari ke internet), namun tetap membutuhkan rute akses terbatas ke server data historian.</li>
                    <li>Rute default gateway Anda mengarah ke router internet umum, sehingga trafik industri harus didefinisikan secara khusus agar dibelokkan ke arah Firewall.</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Interactive Commands Showcase */}
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">Perintah Praktis Route Add Berdasarkan OS</h3>
                <p className="text-xs text-slate-400">Silakan pilih platform sistem operasi komputer Anda untuk menyalin sintaks routing yang tepat.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Windows OS Route Card */}
                <div className="bg-slate-900 text-white rounded-3xl p-6 border border-slate-800 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <span className="bg-blue-600/10 text-blue-400 border border-blue-500/20 px-2.5 py-1 rounded text-[9px] font-mono font-black uppercase">
                      Microsoft Windows OS
                    </span>
                    <h4 className="font-black text-sm text-slate-100 font-sans">Command Prompt (Administrator)</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                      Sintaks untuk menambahkan rute permanen (<code className="text-emerald-400 font-mono">-p</code>) agar rute tidak hilang setelah komputer di-restart atau mati lampu.
                    </p>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 font-mono text-[10px]">
                    <div>
                      <p className="text-slate-500 text-[9px] uppercase font-bold mb-1"># Rute ke ION Meter via Firewall NET12</p>
                      <div className="flex justify-between items-center gap-2 bg-slate-900 p-2 rounded border border-slate-800">
                        <span className="text-emerald-400 select-all overflow-x-auto whitespace-pre">route add 192.168.35.0 mask 255.255.255.0 192.168.12.1 -p</span>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText("route add 192.168.35.0 mask 255.255.255.0 192.168.12.1 -p");
                            setCopiedRouteCmd("win_ion");
                            setTimeout(() => setCopiedRouteCmd(null), 2000);
                          }}
                          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors shrink-0 cursor-pointer"
                        >
                          {copiedRouteCmd === 'win_ion' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Clipboard className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="text-slate-500 text-[9px] uppercase font-bold mb-1"># Rute ke Ovation DCS via Firewall NET12</p>
                      <div className="flex justify-between items-center gap-2 bg-slate-900 p-2 rounded border border-slate-800">
                        <span className="text-emerald-400 select-all overflow-x-auto whitespace-pre">route add 192.168.100.0 mask 255.255.255.0 192.168.12.1 -p</span>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText("route add 192.168.100.0 mask 255.255.255.0 192.168.12.1 -p");
                            setCopiedRouteCmd("win_ovation");
                            setTimeout(() => setCopiedRouteCmd(null), 2000);
                          }}
                          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors shrink-0 cursor-pointer"
                        >
                          {copiedRouteCmd === 'win_ovation' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Clipboard className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Linux OS Route Card */}
                <div className="bg-slate-900 text-white rounded-3xl p-6 border border-slate-800 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <span className="bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded text-[9px] font-mono font-black uppercase">
                      Linux / Unix Bash
                    </span>
                    <h4 className="font-black text-sm text-slate-100 font-sans">Linux Terminal Route Config</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                      Sintaks menggunakan utilitas modern <code className="text-amber-400 font-mono">ip route</code>. Jalankan perintah ini menggunakan hak akses administrator tertinggi (<code className="text-amber-400 font-mono">sudo</code>).
                    </p>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 font-mono text-[10px]">
                    <div>
                      <p className="text-slate-500 text-[9px] uppercase font-bold mb-1"># Tambah rute instan (sementara)</p>
                      <div className="flex justify-between items-center gap-2 bg-slate-900 p-2 rounded border border-slate-800">
                        <span className="text-emerald-400 select-all overflow-x-auto whitespace-pre">sudo ip route add 192.168.35.0/24 via 192.168.200.1</span>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText("sudo ip route add 192.168.35.0/24 via 192.168.200.1");
                            setCopiedRouteCmd("linux_inst");
                            setTimeout(() => setCopiedRouteCmd(null), 2000);
                          }}
                          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors shrink-0 cursor-pointer"
                        >
                          {copiedRouteCmd === 'linux_inst' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Clipboard className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="text-slate-500 text-[9px] uppercase font-bold mb-1"># Periksa tabel routing linux</p>
                      <div className="flex justify-between items-center gap-2 bg-slate-900 p-2 rounded border border-slate-800">
                        <span className="text-emerald-400 select-all overflow-x-auto whitespace-pre">ip route show</span>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText("ip route show");
                            setCopiedRouteCmd("linux_show");
                            setTimeout(() => setCopiedRouteCmd(null), 2000);
                          }}
                          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors shrink-0 cursor-pointer"
                        >
                          {copiedRouteCmd === 'linux_show' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Clipboard className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Apple macOS Route Card */}
                <div className="bg-slate-900 text-white rounded-3xl p-6 border border-slate-800 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <span className="bg-purple-600/10 text-purple-400 border border-purple-500/20 px-2.5 py-1 rounded text-[9px] font-mono font-black uppercase">
                      Apple macOS (BSD UNIX)
                    </span>
                    <h4 className="font-black text-sm text-slate-100 font-sans">macOS Terminal Utility</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                      Menggunakan program bawaan BSD routing suite. Perlu di-prefix dengan sudo dan menyertakan bendera <code className="text-emerald-400 font-mono">-n</code> untuk resolusi numerik yang cepat.
                    </p>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 font-mono text-[10px]">
                    <div>
                      <p className="text-slate-500 text-[9px] uppercase font-bold mb-1"># Tambah rute manual jaringan meteran</p>
                      <div className="flex justify-between items-center gap-2 bg-slate-900 p-2 rounded border border-slate-800">
                        <span className="text-emerald-400 select-all overflow-x-auto whitespace-pre">sudo route -n add -net 192.168.35.0/24 192.168.12.1</span>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText("sudo route -n add -net 192.168.35.0/24 192.168.12.1");
                            setCopiedRouteCmd("mac_route");
                            setTimeout(() => setCopiedRouteCmd(null), 2000);
                          }}
                          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors shrink-0 cursor-pointer"
                        >
                          {copiedRouteCmd === 'mac_route' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Clipboard className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="text-slate-500 text-[9px] uppercase font-bold mb-1"># Hapus rute jaringan jika sudah selesai</p>
                      <div className="flex justify-between items-center gap-2 bg-slate-900 p-2 rounded border border-slate-800">
                        <span className="text-emerald-400 select-all overflow-x-auto whitespace-pre">sudo route -n delete -net 192.168.35.0/24</span>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText("sudo route -n delete -net 192.168.35.0/24");
                            setCopiedRouteCmd("mac_del");
                            setTimeout(() => setCopiedRouteCmd(null), 2000);
                          }}
                          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors shrink-0 cursor-pointer"
                        >
                          {copiedRouteCmd === 'mac_del' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Clipboard className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Visual Trace of Routing Process */}
            <div className="bg-slate-50 border-2 border-slate-100 rounded-3xl p-6 shadow-sm space-y-4 text-left">
              <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-2">
                <Network className="w-5 h-5 text-indigo-700" />
                Alur Paket Data Ketika PC Melakukan Pengiriman Trafik
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 text-xs">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative">
                  <div className="absolute top-3 right-3 w-6 h-6 bg-indigo-50 rounded-full flex items-center justify-center text-[10px] font-black text-indigo-600 font-mono">1</div>
                  <h5 className="font-black text-[#002D5E] uppercase tracking-wide">Pencarian Routing Lokal (Host PC)</h5>
                  <p className="text-slate-500 text-[11px] leading-relaxed mt-1 font-semibold">
                    Saat PC Engineering Client (<code className="text-indigo-600 bg-slate-50 px-1 rounded font-mono font-bold">192.168.12.2</code>) memicu koneksi ke ION Meter S2P (<code className="text-purple-600 bg-slate-50 px-1 rounded font-mono font-bold">192.168.35.8</code>), sistem operasi PC memeriksa tabel rutenya terlebih dahulu.
                  </p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative">
                  <div className="absolute top-3 right-3 w-6 h-6 bg-indigo-50 rounded-full flex items-center justify-center text-[10px] font-black text-indigo-600 font-mono">2</div>
                  <h5 className="font-black text-[#002D5E] uppercase tracking-wide">Penerusan ke Gateway Firewall</h5>
                  <p className="text-slate-500 text-[11px] leading-relaxed mt-1 font-semibold">
                    Karena rute IP <code className="font-mono">192.168.35.0</code> terdaftar melewati <code className="font-mono">192.168.12.1</code> (atau ditangani oleh default gateway), PC membungkus ethernet frame ke interface MAC Firewall. Firewall menerima paket, mengevaluasi kebijakan security level (NET12:70 ke outside:50 / ION10:40) dan mengecek Rules Access-List.
                  </p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative">
                  <div className="absolute top-3 right-3 w-6 h-6 bg-indigo-50 rounded-full flex items-center justify-center text-[10px] font-black text-indigo-600 font-mono">3</div>
                  <h5 className="font-black text-[#002D5E] uppercase tracking-wide">Interkoneksi End-to-End</h5>
                  <p className="text-slate-500 text-[11px] leading-relaxed mt-1 font-semibold">
                    Firewall meneruskan paket ke Router Customer (<code className="font-mono">192.168.10.1</code>) melewati port ION10, lalu Router Customer langsung mengirimkannya ke switch downstream tempat meteran bernaung. Komunikasi berhasil terjalin dua arah!
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeSubTab === 'explanation' && (
          <motion.div
            key="explanation-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-8 text-left text-slate-800"
          >
            {/* Header Card */}
            <div className="bg-gradient-to-r from-slate-900 to-[#002D5E] text-white rounded-3xl p-8 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-8 -mt-8" />
              <div className="relative space-y-3">
                <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-3 py-1 rounded-full text-[10px] font-mono font-black uppercase tracking-wider">
                  Industrial Cybersecurity Deep-Dive
                </span>
                <h3 className="text-2xl font-black uppercase tracking-tight italic">
                  ANALISIS & PENJELASAN KONFIGURASI JARINGAN OT
                </h3>
                <p className="text-xs text-slate-300 max-w-4xl leading-relaxed">
                  Bagian ini menyajikan bedah tuntas (deep-dive) dari file konfigurasi Cisco ASA Firewall (FPR-1120), Cisco Core Router (EDS-RTR), dan Customer Router (CUSTOMER-RT) yang tertera pada tab <strong>Production Cisco Config Scripts</strong>. Pilih sub-kategori analisis di bawah untuk mempelajari implementasi segmentasi zona, keamanan akses, port, NAT, dan routing statis.
                </p>
              </div>
            </div>

            {/* Explanation Navigation Subtabs */}
            <div className="flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
              <button
                onClick={() => setActiveExpTab('all')}
                className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeExpTab === 'all'
                    ? 'bg-[#002D5E] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                📊 Ringkasan Analisis
              </button>
              <button
                onClick={() => setActiveExpTab('interfaces')}
                className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeExpTab === 'interfaces'
                    ? 'bg-[#002D5E] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                🌐 Zona & Interface
              </button>
              <button
                onClick={() => setActiveExpTab('acls')}
                className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeExpTab === 'acls'
                    ? 'bg-[#002D5E] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                🛡️ Aturan Akses (ACL)
              </button>
              <button
                onClick={() => setActiveExpTab('nat')}
                className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeExpTab === 'nat'
                    ? 'bg-[#002D5E] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                🔄 Translasi IP (NAT/PAT)
              </button>
              <button
                onClick={() => setActiveExpTab('routing')}
                className={`py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeExpTab === 'routing'
                    ? 'bg-[#002D5E] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                🛣️ Skema Rute Statis
              </button>
            </div>

            {/* Sub-tab 1: All / Overview */}
            {activeExpTab === 'all' && (
              <div className="space-y-6">
                {/* 3 Zone Highlight Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white border-2 border-slate-100 p-6 rounded-3xl shadow-sm space-y-2">
                    <span className="text-[10px] font-black text-indigo-600 font-mono uppercase bg-indigo-50 px-2 py-0.5 rounded">Zona 1: DMZ (EDS Server)</span>
                    <h4 className="font-bold text-slate-900 text-sm">Cisco ASA Port Ethernet1/2</h4>
                    <p className="text-[11.5px] text-slate-500 leading-relaxed font-semibold">
                      Interface <strong>EDS20</strong> dengan IP 192.168.200.1, Security Level 60. Menyimpan EDS Server utama. Server ini dapat menginisiasi koneksi ke luar, namun akses masuk dari luar sangat dibatasi oleh access list ketat untuk mengamankan data SCADA.
                    </p>
                  </div>

                  <div className="bg-white border-2 border-slate-100 p-6 rounded-3xl shadow-sm space-y-2">
                    <span className="text-[10px] font-black text-emerald-600 font-mono uppercase bg-emerald-50 px-2 py-0.5 rounded">Zona 2: Client NET12</span>
                    <h4 className="font-bold text-slate-900 text-sm">Cisco ASA Port Ethernet1/3</h4>
                    <p className="text-[11.5px] text-slate-500 leading-relaxed font-semibold">
                      Interface <strong>NET12</strong> dengan IP 192.168.12.1, Security Level 70. Zona engineering workstation. Memiliki security level tertinggi dibanding DMZ dan Outside Router, memungkinkan administrator mengelola server tanpa bisa ditembus dari luar.
                    </p>
                  </div>

                  <div className="bg-white border-2 border-slate-100 p-6 rounded-3xl shadow-sm space-y-2">
                    <span className="text-[10px] font-black text-amber-600 font-mono uppercase bg-amber-50 px-2 py-0.5 rounded">Zona 3: Transit Outside</span>
                    <h4 className="font-bold text-slate-900 text-sm">Cisco ASA Port Ethernet1/1</h4>
                    <p className="text-[11.5px] text-slate-500 leading-relaxed font-semibold">
                      Interface <strong>outside</strong> dengan IP 172.16.1.2, Security Level 50. Port yang menghubungkan Firewall dengan Core Router Industri (EDS-RTR). Merupakan jalur utama lalu lintas data inter-sistem (Transit Link).
                    </p>
                  </div>
                </div>

                {/* IEC 62443 Security Compliance Card */}
                <div className="bg-slate-50 border-2 border-slate-100 rounded-3xl p-6 shadow-sm space-y-4 text-left">
                  <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-indigo-700" />
                    Kepatuhan Keamanan Siber OT (Standard Compliance Matrix)
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1">
                      <h5 className="font-black text-slate-900 uppercase">A. Segmentasi Zona (Purdue Model)</h5>
                      <p className="text-slate-500 text-[11px] leading-relaxed font-semibold">
                        Memisahkan Jaringan SCADA/DCS (Level 2), Server Historian (Level 3), dan Workstation Admin (Level 3) ke dalam interface firewall yang berbeda untuk mengisolasi kegagalan keamanan.
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1">
                      <h5 className="font-black text-slate-900 uppercase">B. Hak Akses Terendah (Least Privilege)</h5>
                      <p className="text-slate-500 text-[11px] leading-relaxed font-semibold">
                        Access-List membatasi port komunikasi secara ketat. Tidak ada protokol diizinkan lewat secara bebas (any-any) selain protokol operasional esensial seperti Modbus (TCP 502) dan OPC (DCOM).
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1">
                      <h5 className="font-black text-slate-900 uppercase">C. Pelindung IP Asli (NAT Obfuscation)</h5>
                      <p className="text-slate-500 text-[11px] leading-relaxed font-semibold">
                        Perangkat luar atau jaringan pelanggan tidak dapat mengetahui skema IP workstation internal yang asli, meminimalisir risiko penargetan eksploitasi langsung pada mesin penting.
                      </p>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1">
                      <h5 className="font-black text-slate-900 uppercase">D. Ketahanan Rute (Route Isolation)</h5>
                      <p className="text-slate-500 text-[11px] leading-relaxed font-semibold">
                        Rute lalu lintas data didefinisikan secara statis dan persisten pada host maupun firewall. Ini memotong celah serangan ARP spoofing atau dynamic route poisoning di lingkungan industri yang sensitif.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 2: Interfaces */}
            {activeExpTab === 'interfaces' && (
              <div className="space-y-6">
                <div className="bg-white border-2 border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                  <h4 className="font-extrabold text-[#002D5E] text-sm uppercase flex items-center gap-2">
                    <Server className="w-5 h-5 text-indigo-700" />
                    Penjelasan Detail Interface & Security Level
                  </h4>
                  <p className="text-xs text-slate-500">
                    Sistem Cisco ASA Firewall menyematkan parameter <code className="bg-slate-100 px-1 py-0.5 rounded font-mono font-bold text-slate-800">security-level</code> (0 s.d 100). Trafik dari interface dengan security level tinggi secara otomatis diizinkan menuju security level rendah tanpa ACL tambahan, sedangkan sebaliknya mutlak diblokir kecuali diatur dalam access-list.
                  </p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                    {/* ASA interfaces */}
                    <div className="space-y-4">
                      <h5 className="font-bold text-xs text-indigo-700 uppercase tracking-wider font-mono">
                        # Cisco ASA 1120 Interfaces Setup
                      </h5>

                      <div className="space-y-3">
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs text-indigo-800 font-bold">Ethernet1/1 (outside)</span>
                            <span className="bg-slate-200 text-slate-800 text-[9px] font-mono font-bold px-2 py-0.5 rounded">Security-Level 50</span>
                          </div>
                          <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto">
{`interface Ethernet1/1
 description *** OUTSIDE / Transit to Router (172.16.1.0/24) ***
 nameif outside
 security-level 50
 ip address 172.16.1.2 255.255.255.0`}
                          </pre>
                          <p className="text-[11px] text-slate-600 font-semibold">
                            Interface transit luar menuju core router industri. Semua komunikasi dikoordinasikan lewat subnet ini.
                          </p>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs text-indigo-800 font-bold">Ethernet1/2 (EDS20)</span>
                            <span className="bg-slate-200 text-slate-800 text-[9px] font-mono font-bold px-2 py-0.5 rounded">Security-Level 60</span>
                          </div>
                          <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto">
{`interface Ethernet1/2
 description *** EDS20 / EDS Server DMZ (192.168.200.0/24) ***
 nameif EDS20
 security-level 60
 ip address 192.168.200.1 255.255.255.0`}
                          </pre>
                          <p className="text-[11px] text-slate-600 font-semibold">
                            Zona server EDS utama (Historian Server). Dilindungi sangat ketat agar tidak sembarang perangkat luar menyusup ke database historian.
                          </p>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs text-indigo-800 font-bold">Ethernet1/3 (NET12)</span>
                            <span className="bg-slate-200 text-slate-800 text-[9px] font-mono font-bold px-2 py-0.5 rounded">Security-Level 70</span>
                          </div>
                          <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto">
{`interface Ethernet1/3
 description *** NET12 / EDS Client (192.168.12.0/29) ***
 nameif NET12
 security-level 70
 ip address 192.168.12.1 255.255.255.248`}
                          </pre>
                          <p className="text-[11px] text-slate-600 font-semibold">
                            Zona klien workstation / laptop engineering. Karena memiliki security level lebih tinggi (70) dibanding server (60) dan luar (50), klien ini dapat menginisiasi koneksi monitoring ke server secara default.
                          </p>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs text-indigo-800 font-bold">Ethernet1/4 (ION10)</span>
                            <span className="bg-slate-200 text-slate-800 text-[9px] font-mono font-bold px-2 py-0.5 rounded">Security-Level 40</span>
                          </div>
                          <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto">
{`interface Ethernet1/4
 description *** ION10 / ION meter access via customer router (192.168.10.0/29) ***
 nameif ION10
 security-level 40
 ip address 192.168.10.2 255.255.255.248`}
                          </pre>
                          <p className="text-[11px] text-slate-600 font-semibold">
                            Zona interkoneksi ke Router Pelanggan demi membaca meteran ION. Memiliki level terendah (40) sehingga tidak diizinkan mengakses jaringan dalam kecuali data meteran spesifik yang dialirkan ke server.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Router interfaces */}
                    <div className="space-y-4">
                      <h5 className="font-bold text-xs text-[#002D5E] uppercase tracking-wider font-mono">
                        # Cisco IOS Core Router (EDS-RTR) Interfaces
                      </h5>

                      <div className="space-y-3">
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                          <span className="font-mono text-xs text-slate-800 font-bold block">GigabitEthernet0/0/0 (BOP Network)</span>
                          <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto">
{`interface GigabitEthernet0/0/0
 description *** BOP Network 10.10.11.0/24 ***
 ip address 10.10.11.1 255.255.255.0`}
                          </pre>
                          <p className="text-[11px] text-slate-600 font-semibold">
                            Menampung segmen data Balance of Plant (BOP) seperti iFIX OPC Server (.75) agar terdistribusi dengan baik ke port router.
                          </p>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                          <span className="font-mono text-xs text-slate-800 font-bold block">GigabitEthernet0/0/1 (Ovation Feeder)</span>
                          <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto">
{`interface GigabitEthernet0/0/1
 description *** Ovation Feeder Drop201 192.168.100.0/24 ***
 ip address 192.168.100.1 255.255.255.0`}
                          </pre>
                          <p className="text-[11px] text-slate-600 font-semibold">
                            Menampung segmen DCS Ovation Feeder Drop201 (.201) untuk mengirimkan data operasional ke server.
                          </p>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                          <span className="font-mono text-xs text-slate-800 font-bold block">GigabitEthernet0/0/2 (ESP Network)</span>
                          <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto">
{`interface GigabitEthernet0/0/2
 description *** ESP Network 192.168.0.0/24 ***
 ip address 192.168.0.1 255.255.255.0
 ip nat outside`}
                          </pre>
                          <p className="text-[11px] text-slate-600 font-semibold">
                            Subnet khusus instrumen ESP Modbus TCP. Parameter <code className="font-mono">ip nat outside</code> menandakan port ini adalah jalur keluar untuk proses translasi NAT.
                          </p>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                          <span className="font-mono text-xs text-slate-800 font-bold block">GigabitEthernet0/0/3 (Transit Link to ASA)</span>
                          <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto">
{`interface GigabitEthernet0/0/3
 description *** Transit to ASA outside (172.16.1.0/24) ***
 ip address 172.16.1.1 255.255.255.0
 ip nat inside`}
                          </pre>
                          <p className="text-[11px] text-slate-600 font-semibold">
                            Gerbang interkoneksi langsung ke luar firewall (172.16.1.2). Parameter <code className="font-mono">ip nat inside</code> bertindak sebagai pemicu translasi NAT dari jaringan dalam.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 3: ACLs */}
            {activeExpTab === 'acls' && (
              <div className="space-y-6">
                <div className="bg-white border-2 border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                  <h4 className="font-extrabold text-[#002D5E] text-sm uppercase flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-indigo-700" />
                    Analisis Mendalam Access-List (ACL) Kebijakan Keamanan
                  </h4>
                  <p className="text-xs text-slate-500">
                    Berikut adalah rincian fungsional dari baris-baris Access-List di dalam Cisco ASA Firewall yang menjaga jaringan industri tetap aman.
                  </p>

                  <div className="space-y-6 pt-4 border-t border-slate-100 text-xs">
                    {/* ACL outside */}
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 uppercase">A. ACL_IN_OUTSIDE (Lalu Lintas Masuk Dari Luar / Core Router)</span>
                        <span className="bg-indigo-100 text-indigo-800 font-mono font-bold text-[9px] px-2 py-0.5 rounded">Applied on Interface outside IN</span>
                      </div>
                      <pre className="bg-slate-900 text-indigo-300 p-3 rounded-lg font-mono text-[10px] overflow-x-auto whitespace-pre">
{`access-list ACL_IN_OUTSIDE remark === Ovation feeder -> EDS server (native UDP/TCP 43000 + range) ===
access-list ACL_IN_OUTSIDE extended permit tcp object OBJ_OVATION_FEEDER object OBJ_EDS_SERVER object-group SVC_EDS_RANGE
access-list ACL_IN_OUTSIDE remark === BOP iFix OPC (DCOM) replies -> EDS server ===
access-list ACL_IN_OUTSIDE extended permit tcp object OBJ_BOP_IFIX_75 object OBJ_EDS_SERVER object-group SVC_OPC_DCOM
access-list ACL_IN_OUTSIDE remark === ESP Modbus replies -> EDS server ===
access-list ACL_IN_OUTSIDE extended permit tcp object OBJ_ESP_NET object OBJ_EDS_SERVER object-group SVC_MODBUS
access-list ACL_IN_OUTSIDE extended permit icmp any any echo
access-list ACL_IN_OUTSIDE extended permit icmp any any echo-reply
access-list ACL_IN_OUTSIDE extended permit tcp object OBJ_OVATION_FEEDER object OBJ_EDS_SERVER eq 43000
access-list ACL_IN_OUTSIDE extended permit udp object OBJ_OVATION_FEEDER object OBJ_EDS_SERVER eq 43000`}
                      </pre>
                      <ul className="list-disc pl-5 text-[11px] text-slate-600 font-semibold space-y-1">
                        <li><strong>Ovation Feeder ke Server:</strong> Diizinkan mengirim data native port TCP/UDP 43000 dan rentang port 43000-43200 ke EDS Server (DMZ).</li>
                        <li><strong>BOP iFix ke Server:</strong> Mengizinkan respon OPC DCOM (port 135 & 49152-49200) dari iFIX iOPC server (.75) kembali masuk menuju EDS Server.</li>
                        <li><strong>ESP Modbus ke Server:</strong> Mengizinkan balasan Modbus TCP (port 502) dari segmen lapangan ESP (.0/24) diterima oleh EDS Server.</li>
                        <li><strong>ICMP (Ping):</strong> Paket ping (echo & reply) diizinkan melintasi transit link untuk verifikasi troubleshoot jaringan.</li>
                      </ul>
                    </div>

                    {/* ACL EDS20 */}
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 uppercase">B. ACL_IN_EDS20 (Lalu Lintas Keluar Dari EDS Server DMZ)</span>
                        <span className="bg-indigo-100 text-indigo-800 font-mono font-bold text-[9px] px-2 py-0.5 rounded">Applied on Interface EDS20 IN</span>
                      </div>
                      <pre className="bg-slate-900 text-indigo-300 p-3 rounded-lg font-mono text-[10px] overflow-x-auto whitespace-pre">
{`access-list ACL_IN_EDS20 remark === EDS server -> Ovation feeder (native) ===
access-list ACL_IN_EDS20 extended permit tcp object OBJ_EDS_SERVER object OBJ_OVATION_FEEDER object-group SVC_EDS_RANGE
access-list ACL_IN_EDS20 remark === EDS server -> BOP iFix OPC (DCOM) ===
access-list ACL_IN_EDS20 extended permit tcp object OBJ_EDS_SERVER object OBJ_BOP_IFIX_75 object-group SVC_OPC_DCOM
access-list ACL_IN_EDS20 remark === EDS server -> ESP Modbus poll ===
access-list ACL_IN_EDS20 extended permit tcp object OBJ_EDS_SERVER object OBJ_ESP_NET object-group SVC_MODBUS
access-list ACL_IN_EDS20 extended permit icmp any any echo
access-list ACL_IN_EDS20 extended permit icmp any any echo-reply
access-list ACL_IN_EDS20 extended permit tcp object OBJ_EDS_SERVER object OBJ_OVATION_FEEDER eq 43000
access-list ACL_IN_EDS20 extended permit udp object OBJ_EDS_SERVER object OBJ_OVATION_FEEDER eq 43000
access-list ACL_IN_EDS20 extended permit ip object OBJ_EDS_SERVER object OBJ_ION_SUBNET
access-list ACL_IN_EDS20 extended permit ip object OBJ_EDS_SERVER object OBJ_CLIENT_NET12`}
                      </pre>
                      <ul className="list-disc pl-5 text-[11px] text-slate-600 font-semibold space-y-1">
                        <li>Mengizinkan EDS Server memicu interkoneksi request (polling) ke perangkat luar seperti Ovation Feeder (port 43000 / range), iFIX OPC (DCOM), dan Modbus TCP (port 502) ke ESP Network.</li>
                        <li>Mengizinkan EDS Server mengirimkan data ke segmen ION Meter (<code className="font-mono">192.168.35.0/24</code>).</li>
                        <li>Mengizinkan EDS Server memberikan respon balik ke Workstation Client NET12 (<code className="font-mono">192.168.12.0/29</code>).</li>
                      </ul>
                    </div>

                    {/* ACL ION10 & NET12 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-3">
                        <span className="font-bold text-slate-900 uppercase block">C. ACL_IN_ION10 (Meteran Listrik)</span>
                        <pre className="bg-slate-900 text-indigo-300 p-3 rounded-lg font-mono text-[10px] overflow-x-auto whitespace-pre">
{`access-list ACL_IN_ION10 extended permit ip object OBJ_ION_SUBNET object OBJ_EDS_SERVER
access-list ACL_IN_ION10 extended permit icmp any any`}
                        </pre>
                        <p className="text-[11px] text-slate-600 font-semibold leading-relaxed">
                          <strong>Penjelasan:</strong> Mengizinkan segmen meteran listrik ION (192.168.35.x) berbicara hanya ke arah EDS Server (192.168.200.10) guna melaporkan tag daya listrik, dan mematikan akses ke segmen internal penting lainnya.
                        </p>
                      </div>

                      <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-3">
                        <span className="font-bold text-slate-900 uppercase block">D. ACL_IN_NET12 (Engineering Workstation)</span>
                        <pre className="bg-slate-900 text-indigo-300 p-3 rounded-lg font-mono text-[10px] overflow-x-auto whitespace-pre">
{`access-list ACL_IN_NET12 extended permit ip object OBJ_CLIENT_NET12 object OBJ_EDS_SERVER
access-list ACL_IN_NET12 extended permit icmp any any`}
                        </pre>
                        <p className="text-[11px] text-slate-600 font-semibold leading-relaxed">
                          <strong>Penjelasan:</strong> Mengizinkan komputer Engineering Client (192.168.12.2) terhubung penuh menuju EDS Server (192.168.200.10) untuk memonitor data historian atau konfigurasi database.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 4: NAT */}
            {activeExpTab === 'nat' && (
              <div className="space-y-6">
                <div className="bg-white border-2 border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                  <h4 className="font-extrabold text-[#002D5E] text-sm uppercase flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 text-indigo-700" />
                    Penjelasan Translasi Alamat (NAT & PAT)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Cisco ASA Firewall dan Cisco Core Router menerapkan teknik translasi IP (NAT/PAT) guna mereduksi kebutuhan routing rumit pada router luar serta melindungi arsitektur IP lokal dari pemindaian eksternal.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 text-xs">
                    {/* Firewall NAT */}
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-3">
                      <span className="font-bold text-indigo-800 uppercase block"># Kebijakan NAT pada Cisco ASA (configs.asa)</span>
                      
                      <div className="space-y-4">
                        <div className="space-y-1">
                          <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px]">
{`nat (EDS20,ION10) source dynamic OBJ_EDS_SERVER interface`}
                          </pre>
                          <p className="text-[11px] text-slate-600 font-semibold leading-relaxed">
                            <strong>Dynamic NAT (PAT):</strong> Ketika EDS Server (<code className="font-mono">192.168.200.10</code>) mengirim paket ke segmen meteran listrik ION, IP-nya ditranslasikan secara dinamis menggunakan IP interface <code className="font-mono">ION10</code> dari firewall (<code className="font-mono">192.168.10.2</code>). Ini memudahkan interkoneksi karena Router Pelanggan tidak perlu mendefinisikan rute balik ke segmen <code className="font-mono">192.168.200.0/24</code>, melainkan cukup melempar respon kembali ke IP interface link firewall.
                          </p>
                        </div>

                        <div className="space-y-1">
                          <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px]">
{`object network INSIDE-NET
 subnet 172.16.1.0 255.255.255.0
 nat (EDS20,outside) dynamic interface`}
                          </pre>
                          <p className="text-[11px] text-slate-600 font-semibold leading-relaxed">
                            <strong>Dynamic PAT to Outside:</strong> Memetakan semua lalu lintas keluar dari jaringan dalam melewati transit link interface luar (<code className="font-mono">outside</code>) menggunakan IP <code className="font-mono">172.16.1.2</code>.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Router NAT */}
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-3">
                      <span className="font-bold text-[#002D5E] uppercase block"># Kebijakan NAT pada Core Router (configs.router)</span>
                      
                      <div className="space-y-4">
                        <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto whitespace-pre">
{`interface GigabitEthernet0/0/2
 ip nat outside
!
interface GigabitEthernet0/0/3
 ip nat inside
!
ip nat inside source list 101 interface GigabitEthernet0/0/2 overload
!
ip access-list extended 101
 10 permit ip host 192.168.200.10 192.168.0.0 0.0.0.255
 20 permit ip host 172.16.1.2 192.168.0.0 0.0.0.255`}
                        </pre>
                        <p className="text-[11px] text-slate-600 font-semibold leading-relaxed">
                          <strong>Dynamic PAT (Overload):</strong> Core Router melakukan pemetaan IP (PAT Overload) di interface luar GigabitEthernet0/0/2 (ESP Network).
                          <br /><br />
                          Trafik dari EDS Server (<code className="font-mono">192.168.200.10</code>) dan IP firewall luar (<code className="font-mono">172.16.1.2</code>) yang mengarah ke segmen Modbus ESP (<code className="font-mono">192.168.0.0/24</code>) akan ditranslasikan seolah-olah dipicu dari IP interface Router itu sendiri (<code className="font-mono">192.168.0.1</code>). Hal ini melancarkan komunikasi Modbus TCP dari server ke instrumen lapangan tanpa konfigurasi gateway balik di switch ESP.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 5: Routing */}
            {activeExpTab === 'routing' && (
              <div className="space-y-6">
                <div className="bg-white border-2 border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
                  <h4 className="font-extrabold text-[#002D5E] text-sm uppercase flex items-center gap-2">
                    <Compass className="w-5 h-5 text-indigo-700" />
                    Penjelasan Skema Routing Statis (Static Routing)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Routing statis didefinisikan secara eksplisit pada Cisco ASA, Core Router, dan Customer Router agar lalu lintas data tidak asimetris (tersesat di tengah jalan). Berikut rincian analisis rutenya sesuai baris script notepad:
                  </p>

                  <div className="space-y-4 pt-4 border-t border-slate-100 text-xs">
                    {/* Routing ASA */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                      <span className="font-bold text-indigo-800 uppercase font-mono text-[11px] block"># Rute Statis pada Cisco ASA (configs.asa)</span>
                      <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto whitespace-pre">
{`route outside 0.0.0.0 0.0.0.0 172.16.1.1 1
route outside 10.10.11.0 255.255.255.0 172.16.1.1 1
route outside 192.168.0.0 255.255.255.0 172.16.1.1 1
route ION10 192.168.35.0 255.255.255.0 192.168.10.1 1
route outside 192.168.100.0 255.255.255.0 172.16.1.1 1
route outside 192.168.139.0 255.255.255.0 172.16.1.1 1`}
                      </pre>
                      <ul className="list-disc pl-5 text-[11px] text-slate-600 font-semibold space-y-1">
                        <li><code className="font-mono">route outside 0.0.0.0 0.0.0.0 172.16.1.1</code>: Default Gateway firewall mengarah ke Core Router.</li>
                        <li><code className="font-mono">route outside 10.10.11.0 255.255.255.0 172.16.1.1</code>: Paket ke jaringan BOP iFIX dilemparkan ke Core Router.</li>
                        <li><code className="font-mono">route outside 192.168.0.0 255.255.255.0 172.16.1.1</code>: Paket ke jaringan instrumen ESP dilemparkan ke Core Router.</li>
                        <li><code className="font-mono">route ION10 192.168.35.0 255.255.255.0 192.168.10.1</code>: Menginstruksikan Firewall untuk melempar trafik tujuan ION Meter (<code className="font-mono">192.168.35.0/24</code>) secara khusus ke IP Router Pelanggan (<code className="font-mono">192.168.10.1</code>) melalui port <code className="font-mono">ION10</code>.</li>
                        <li><code className="font-mono">route outside 192.168.100.0 255.255.255.0 172.16.1.1</code>: Paket ke Ovation Feeder dilemparkan ke Core Router.</li>
                      </ul>
                    </div>

                    {/* Routing Core Router */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                      <span className="font-bold text-[#002D5E] uppercase font-mono text-[11px] block"># Rute Balik pada Cisco Core Router (configs.router)</span>
                      <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto">
{`ip route 192.168.200.0 255.255.255.0 172.16.1.2`}
                      </pre>
                      <p className="text-[11px] text-slate-600 font-semibold leading-relaxed">
                        <strong>Analisis Rute Balik:</strong> Agar Core Router mengetahui ke mana harus merespon paket yang ditujukan bagi EDS Server (<code className="font-mono">192.168.200.x</code>), router dikonfigurasi static route statis yang menginstruksikan untuk melemparkan semua paket tujuan segmen server ke alamat luar firewall (<code className="font-mono">172.16.1.2</code>) melintasi link transit.
                      </p>
                    </div>

                    {/* Routing Customer Router */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                      <span className="font-bold text-slate-700 uppercase font-mono text-[11px] block"># Rute Default pada Customer Router (configs.customer)</span>
                      <pre className="bg-slate-900 text-indigo-300 p-2.5 rounded-lg font-mono text-[10px] overflow-x-auto">
{`ip route 0.0.0.0 0.0.0.0 192.168.10.2`}
                      </pre>
                      <p className="text-[11px] text-slate-600 font-semibold leading-relaxed">
                        <strong>Analisis Rute Default:</strong> Router Pelanggan mengarahkan default route (0.0.0.0) ke arah IP interface <code className="font-mono">ION10</code> milik Firewall (<code className="font-mono">192.168.10.2</code>). Ini berarti semua lalu lintas data operasional meteran listrik yang ingin dikoordinasikan ke server akan otomatis dialirkan ke gerbang Firewall untuk disaring keselamatannya.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Visual Trace of Routing Process (Backbone of all tabs) */}
            <div className="bg-slate-50 border-2 border-slate-100 rounded-3xl p-6 shadow-sm space-y-4 text-left">
              <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-2">
                <Network className="w-5 h-5 text-indigo-700" />
                Alur Pengiriman Paket Data Konkrit (Tracing End-to-End)
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 text-xs">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative">
                  <div className="absolute top-3 right-3 w-6 h-6 bg-indigo-50 rounded-full flex items-center justify-center text-[10px] font-black text-indigo-600 font-mono">1</div>
                  <h5 className="font-black text-[#002D5E] uppercase tracking-wide">Pencarian Routing Lokal (Host PC)</h5>
                  <p className="text-slate-500 text-[11px] leading-relaxed mt-1 font-semibold">
                    Saat PC Engineering Client (<code className="text-indigo-600 bg-slate-50 px-1 rounded font-mono font-bold">192.168.12.2</code>) memicu koneksi ke ION Meter S2P (<code className="text-purple-600 bg-slate-50 px-1 rounded font-mono font-bold">192.168.35.8</code>), sistem operasi PC memeriksa tabel rutenya terlebih dahulu.
                  </p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative">
                  <div className="absolute top-3 right-3 w-6 h-6 bg-indigo-50 rounded-full flex items-center justify-center text-[10px] font-black text-indigo-600 font-mono">2</div>
                  <h5 className="font-black text-[#002D5E] uppercase tracking-wide">Penerusan ke Gateway Firewall</h5>
                  <p className="text-slate-500 text-[11px] leading-relaxed mt-1 font-semibold">
                    Karena rute IP <code className="font-mono">192.168.35.0</code> terdaftar melewati <code className="font-mono">192.168.12.1</code> (atau ditangani oleh default gateway), PC membungkus ethernet frame ke interface MAC Firewall. Firewall menerima paket, mengevaluasi kebijakan security level (NET12:70 ke outside:50 / ION10:40) dan mengecek Rules Access-List.
                  </p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative">
                  <div className="absolute top-3 right-3 w-6 h-6 bg-indigo-50 rounded-full flex items-center justify-center text-[10px] font-black text-indigo-600 font-mono">3</div>
                  <h5 className="font-black text-[#002D5E] uppercase tracking-wide">Interkoneksi End-to-End</h5>
                  <p className="text-slate-500 text-[11px] leading-relaxed mt-1 font-semibold">
                    Firewall meneruskan paket ke Router Customer (<code className="font-mono">192.168.10.1</code>) melewati port ION10, lalu Router Customer langsung mengirimkannya ke switch downstream tempat meteran bernaung. Komunikasi berhasil terjalin dua arah!
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
