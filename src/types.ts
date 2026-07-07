export enum TransmitterType {
  TWO_WIRE = '2-wire',
  THREE_WIRE = '3-wire',
  FOUR_WIRE = '4-wire',
}

export interface FaultItem {
  issue: string;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  isCritical?: boolean; // Keep for backward compatibility/legacy check
  analyze: {
    root: string;
    confirm?: string;
  };
  plan: {
    tools: string;
    details?: string;
  };
  solution: {
    fix: string;
  };
}

export interface TransmitterData {
  id: TransmitterType;
  title: string;
  loopPowered: string;
  signalFlow: string;
  description: string;
  bullets: string[];
  wireInfo: {
    power: string;
    signal: string;
    loopPoweredDesc: string;
    groundRisk: string;
  };
  faultMatrix: FaultItem[];
  color: string;
  bgColor: string;
}

export interface SignalHistoryItem {
  id: string;
  title: string;
  type: string;
  technology: string;
  description: string;
  icon: string;
  color: string;
  faultMatrix: FaultItem[];
  advantages: string[];
  disadvantages: string[];
}

export interface KnowledgeTopic {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  bgColor: string;
  details: {
    label: string;
    content: string;
  }[];
}

export interface ControlLoopStep {
  id: string;
  name: string;
  role: string;
  description: string;
  example: string;
}

export interface CalibrationStep {
  id: number;
  title: string;
  description: string;
  target?: string;
  checklist?: string[];
  technicalCommentary?: string;
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export interface CalibrationProtocol {
  title: string;
  purpose: string;
  requiredEquipment: string[];
  steps: CalibrationStep[];
  commonErrors: {
    issue: string;
    description: string;
  }[];
  finalDecision: {
    status: string;
    description: string;
    isOk: boolean;
  }[];
  fieldNotes?: {
    topic: string;
    note: string;
  }[];
}

export interface FactorItem {
  id: number;
  title: string;
  description: string;
  formula?: string;
  formulaLabel?: string;
  variables: {
    label: string;
    desc: string;
  }[];
  icon: string;
}

export interface LoopDistanceData {
  title: string;
  summary: string;
  maxDistanceEstimate: string;
  details: string;
  factors: FactorItem[];
  cableTips: string[];
  practicalInsight: string;
}

export interface CiscoCommand {
  category: 'Basic' | 'Intermediate';
  topic: string;
  syntax: string;
  desc: string;
  simulatedOutput?: string;
  expectedStateAfter?: 'user' | 'privileged' | 'config';
}

