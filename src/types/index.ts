export type DataKind = 'real' | 'simulated' | 'reference';
export type Confidence = 'high' | 'medium' | 'low';

export interface Meta {
  source: string;
  customers: number;
  towers: number;
  sites: number;
  areas: number;
  minGroupSize: number;
  customerLevelEnabled: boolean;
  causes: string[];
  actions: string[];
  tiers: number[];
  diagnosisMethod: string;
  alertThreshold: number;
  generatedAt: string;
  infrastructureUpdatedAt: string | null;
}

export interface Summary {
  totalSites: number;
  simulatedSites: number;
  monitoredAreas: number;
  suppressedAreas: number;
  areasRequiringReview: number;
  highPrioritySignals: number;
  networkQualityIndex: number;
  generatedAt: string;
  infrastructureUpdatedAt: string | null;
  dataKind: 'real' | 'simulated';
}

export interface Kpis {
  customers: number;
  towers: number;
  sadaFlagged: number;
  silent: number;
  treated: number;
  aucChurn: number;
  retained: number;
  revenueSaved: number;
  compOpt: number;
  compUniform: number;
  compSavingPct: number;
  netOpt: number;
  netUniform: number;
  causeCounts: number[];
  avgScore: number;
  silentAvgScore: number;
  silentChurn: number;
  overallChurn: number;
  diagnosisMethod: string;
  tradDetectedAll?: number;
  sadaDetectedAll?: number;
  tradPrecision?: number;
  sadaPrecision?: number;
  tradSilent?: number;
  sadaSilent?: number;
  diagAcc?: number;
}

export interface Hourly {
  hours: number[];
  silentScore: number[];
  allScore: number[];
  loadCurve: number[];
  worstHour: number;
}

export interface Area {
  id: number;
  name: string;
  lat: number;
  lon: number;
  cellDeg: number;
  osmHint: string;
  customers: number;
  suppressed: boolean;
  flagged?: number;
  silent?: number;
  silentShare?: number;
  avgScore?: number;
  avgChurn?: number;
  complaintRate?: number;
  avgDropPct?: number;
  avgFailPct?: number;
  avgThroughputMbps?: number;
  avgLatencyMs?: number;
  avgRsrpDbm?: number;
  causeCounts?: number[];
  topCause?: number;
  topCauseName?: string | null;
  signalType?: string | null;
  suggestedReview?: string | null;
  priority?: number;
  confidence?: Confidence;
  series?: number[];
  worstHour?: number;
  towers?: number;
  alertTowers?: number;
}

export interface AreaDetail extends Area {
  explanation: { summary: string; evidence: string[]; caveats: string[] };
  dataKind: 'real' | 'simulated';
}

export interface AreaPage {
  total: number;
  items: Area[];
}

export interface SiteProperties {
  siteId: number;
  structure: 'Tower' | 'Mast';
  name: string;
  osmDistrict: string;
  osmCompanyTag: string;
  owner: string;
  ownershipStatus: string;
  services: string;
  reviewNote: string;
  assetReview: string;
  mobileEligible: boolean;
  source: string;
  sourceUrl: string;
  verification: 'Unverified' | 'Publicly reported';
  lat?: number;
  lon?: number;
  simulated?: boolean;
  simAlert?: boolean;
}

export interface SiteCollection {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    geometry: { type: 'Point'; coordinates: [number, number] };
    properties: SiteProperties;
  }[];
}

export interface SimTower {
  id: number;
  siteId: number | null;
  lat: number;
  lon: number;
  simulatedLoad: number;
  customers: number | null;
  avgScore: number | null;
  silent: number | null;
  alert: boolean | null;
  suppressed: boolean;
}

export interface QualityReport {
  checks: { key: string; label: string; value: number; status: 'ok' | 'warn' | 'info' }[];
  byStructure: Record<string, number>;
  byOwnership: Record<string, number>;
  bounds: { minLat: number; maxLat: number; minLon: number; maxLon: number };
}

export interface DataSource {
  id: string;
  name: string;
  kind: DataKind;
  status: string;
  records: number | null;
  description: string;
  verification: string;
  updatedAt: string | null;
  path: string;
  license?: string;
}

export interface DiagnosticsSummary {
  method: string;
  accuracy: number | null;
  causes: string[];
  counts: number[];
  manualReview: number;
  byArea: { area: string; counts: number[] }[];
  importance: Record<string, number>;
  avgConfidence: number | null;
}

export interface LineStatsInput {
  throughput_mbps: number;
  latency_ms: number;
  failure_pct: number;
  rsrp_dbm: number;
  peak_failure_ratio: number;
  tower_load: number;
  device_age_years: number;
  cap_throttled: boolean;
  neighbors_degraded_pct: number;
}

export interface DiagnosisResult {
  cause: string;
  cause_ar: string;
  reason: string;
}

export interface ChurnPrediction {
  auc: number;
  overallChurn: number;
  silentChurn: number;
  buckets: { range: string; customers: number; avgChurn: number }[];
  topAtRiskAreas: { id: number; name: string; customers: number; avgScore: number; avgChurn: number; silent: number; topCauseName: string | null; confidence: Confidence }[];
}

export interface Economics {
  optimizer: { net: number; compensation: number; retained: number; treated: number };
  uniform: { net: number; compensation: number; retained: number; treated: number };
  compSavingPct: number;
  tiers: { amount: number; customers: number }[];
  causeCounts: { cause: string; count: number }[];
}
