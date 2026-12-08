import type {
  Area, AreaDetail, AreaPage, ChurnPrediction, DataSource, DiagnosisResult, DiagnosticsSummary, Economics,
  Hourly, Kpis, LineStatsInput, Meta, QualityReport, SimTower, SiteCollection, Summary,
} from '@/types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { cache: 'no-store', ...init });
  } catch {
    throw new ApiError('تعذّر الاتصال بالخادم. تأكد من تشغيل الـ API على المنفذ 8000.', 0);
  }
  if (!res.ok) {
    let detail = 'حدث خطأ غير متوقع';
    try {
      const body = await res.json();
      if (typeof body.detail === 'string') detail = body.detail;
    } catch {}
    throw new ApiError(detail, res.status);
  }
  return res.json() as Promise<T>;
}

export interface AreaQuery {
  minPriority?: number;
  cause?: number | null;
  sort?: 'priority' | 'silent' | 'avgScore' | 'customers';
  limit?: number;
  offset?: number;
}

function query(params: Record<string, string | number | null | undefined>) {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined) p.set(k, String(v));
  });
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const api = {
  meta: () => request<Meta>('/meta'),
  summary: () => request<Summary>('/dashboard/summary'),
  kpis: () => request<Kpis>('/kpis'),
  insights: () => request<{ items: string[] }>('/insights'),
  hourly: () => request<Hourly>('/dashboard/hourly'),
  areas: (q: AreaQuery = {}) =>
    request<AreaPage>(`/areas${query({ min_priority: q.minPriority, cause: q.cause, sort: q.sort, limit: q.limit, offset: q.offset })}`),
  area: (id: number) => request<AreaDetail>(`/areas/${id}`),
  sites: () => request<SiteCollection>('/infrastructure/sites'),
  quality: () => request<QualityReport>('/infrastructure/quality'),
  simTowers: () => request<SimTower[]>('/network/towers'),
  dataSources: () => request<DataSource[]>('/data-sources'),
  diagnosticsSummary: () => request<DiagnosticsSummary>('/diagnostics/summary'),
  diagnose: (body: LineStatsInput) =>
    request<DiagnosisResult>('/diagnostics/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  churn: () => request<ChurnPrediction>('/predictions/churn'),
  economics: () => request<Economics>('/predictions/economics'),
};

export type { Area };
