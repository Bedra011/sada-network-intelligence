'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import AnalyticsPlot from '@/components/AnalyticsPlot';
import { AreaDetailCard } from '@/components/AreaDetailCard';
import type { Focus, MapLayers } from '@/components/MapCanvas';
import { Async, ConfidenceBadge, DataBadge, Num } from '@/components/ui';
import { CAUSE_COLORS } from '@/lib/colors';
import { dateTime, hourLabel } from '@/lib/format';
import { HAS_SATELLITE, METRICS, Metric } from '@/lib/map';
import { useApi } from '@/lib/useApi';
import { api } from '@/services/api';
import type { Area, AreaDetail, SimTower, SiteCollection, SiteProperties, Summary } from '@/types';

const MapCanvas = dynamic(() => import('@/components/MapCanvas'), {
  ssr: false,
  loading: () => <div className="state">جارٍ تحميل الخريطة…</div>,
});

const CAUSES = ['ازدحام', 'تغطية داخلية', 'جهاز قديم', 'قيود باقة'];

export function NetworkMapView() {
  const data = useApi(() => Promise.all([api.areas({ limit: 500 }), api.sites(), api.simTowers(), api.summary()]));
  return (
    <Async state={data}>
      {([areas, sites, towers, summary]) => <Workspace areas={areas.items} sites={sites} towers={towers} summary={summary} />}
    </Async>
  );
}

function Workspace({ areas, sites, towers, summary }: { areas: Area[]; sites: SiteCollection; towers: SimTower[]; summary: Summary }) {
  const [mode, setMode] = useState<'geo' | 'analytics'>('geo');
  const [layers, setLayers] = useState<MapLayers>({ sites: true, clusters: true, cells: true, heat: false, basemap: 'dark' });
  const [metric, setMetric] = useState<Metric>('priority');
  const [hour, setHour] = useState(21);
  const [playing, setPlaying] = useState(false);
  const [cause, setCause] = useState<number | null>(null);
  const [minPriority, setMinPriority] = useState(0);
  const [selectedArea, setSelectedArea] = useState<number | null>(null);
  const [site, setSite] = useState<SiteProperties | null>(null);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [resetNonce, setResetNonce] = useState(0);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get('area'));
    const a = Number.isFinite(id) ? areas.find((x) => x.id === id && !x.suppressed) : undefined;
    if (a) {
      setSelectedArea(a.id);
      setFocus({ lon: a.lon, lat: a.lat, zoom: 11.8, nonce: Date.now() });
    }
  }, [areas]);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => setHour((h) => (h + 1) % 24), 900);
    return () => window.clearInterval(t);
  }, [playing]);

  const filtered = useMemo(
    () => areas.filter((a) => (cause === null || a.topCause === cause) && (a.priority ?? 0) >= minPriority),
    [areas, cause, minPriority],
  );
  const ranked = useMemo(() => [...filtered].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0)), [filtered]);

  const detail = useApi<AreaDetail | null>(() => (selectedArea === null ? Promise.resolve(null) : api.area(selectedArea)), [selectedArea]);

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q.length < 1) return [];
    const byArea = areas.filter((a) => !a.suppressed && (a.name.includes(q) || a.osmHint.toLowerCase().includes(q))).slice(0, 4).map((a) => ({ kind: 'area' as const, key: `a${a.id}`, label: a.name, hint: a.osmHint, area: a }));
    const bySite = sites.features.filter((f) => String(f.properties.siteId).includes(q) || f.properties.name.toLowerCase().includes(q)).slice(0, 4).map((f) => ({ kind: 'site' as const, key: `s${f.properties.siteId}`, label: `موقع ${f.properties.siteId}`, hint: f.properties.name || f.properties.osmDistrict, feature: f }));
    return [...byArea, ...bySite];
  }, [search, areas, sites]);

  const flyTo = (lon: number, lat: number, zoom = 12.5) => setFocus({ lon, lat, zoom, nonce: Date.now() });
  const pickArea = (a: Area, fly = true) => {
    setSite(null);
    setSelectedArea(a.id);
    if (fly) flyTo(a.lon, a.lat, 11.8);
  };
  const reset = () => {
    setSelectedArea(null);
    setSite(null);
    setSearch('');
    setResetNonce((n) => n + 1);
  };

  const simTower = site ? towers.find((t) => t.siteId === site.siteId) : undefined;
  const selectedSiteId = site?.siteId ?? null;

  return (
    <div className="workspace">
      <aside className="panel panel-left" aria-label="القائمة والتفاصيل">
        {site ? (
          <SiteCard site={site} sim={simTower} updatedAt={summary.infrastructureUpdatedAt} onClose={() => setSite(null)} />
        ) : selectedArea !== null ? (
          <Async state={detail}>{(d) => (d ? <AreaDetailCard area={d} onClose={() => setSelectedArea(null)} /> : null)}</Async>
        ) : (
          <>
            <div className="panel-head">
              <h2>الخلايا الأعلى أولوية</h2>
              <span className="muted small"><Num>{ranked.length}</Num> خلية</span>
            </div>
            <p className="hint">كل خلية مربع تحليل مساحته نحو 5 كم، وتُعرض فقط إذا ضمّت <Num>30</Num> عميلاً أو أكثر. اضغط خلية لعرض سبب أولويتها.</p>
            <ul className="rank-list">
              {ranked.slice(0, 40).map((a, i) => (
                <li key={a.id}>
                  <button onClick={() => pickArea(a)} className="rank-item">
                    <span className="rank-no"><Num>{i + 1}</Num></span>
                    <span className="rank-main">
                      <strong>{a.name}</strong>
                      <small className="muted">{a.topCauseName} · <Num>{a.silent}</Num> صامت</small>
                    </span>
                    <span className="rank-score"><Num>{a.priority?.toFixed(0)}</Num></span>
                  </button>
                </li>
              ))}
              {ranked.length === 0 && <li className="muted center">لا توجد خلايا بهذه التصفية</li>}
            </ul>
          </>
        )}
      </aside>

      <section className="stage" aria-label="الخريطة">
        <div className="stage-top">
          <div className="segmented" role="tablist" aria-label="وضع العرض">
            <button role="tab" aria-selected={mode === 'geo'} className={mode === 'geo' ? 'on' : ''} onClick={() => setMode('geo')}>جغرافي</button>
            <button role="tab" aria-selected={mode === 'analytics'} className={mode === 'analytics' ? 'on' : ''} onClick={() => setMode('analytics')}>تحليلي</button>
          </div>
          <div className="search">
            <input type="search" placeholder="ابحث عن خلية أو رقم موقع" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="بحث" />
            {results.length > 0 && (
              <ul className="search-results">
                {results.map((r) => (
                  <li key={r.key}>
                    <button
                      onClick={() => {
                        setSearch('');
                        if (r.kind === 'area') pickArea(r.area);
                        else {
                          setSelectedArea(null);
                          setSite({ ...r.feature.properties, lon: r.feature.geometry.coordinates[0], lat: r.feature.geometry.coordinates[1] });
                          flyTo(r.feature.geometry.coordinates[0], r.feature.geometry.coordinates[1], 14);
                        }
                      }}
                    >
                      <strong>{r.label}</strong> <small className="muted">{r.hint}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button className="btn" onClick={reset}>إعادة ضبط</button>
        </div>

        <div className="kpi-strip">
          <div><span>مواقع الأبراج</span><strong><Num>{summary.totalSites}</Num></strong><DataBadge kind="real" /></div>
          <div><span>خلايا مرصودة</span><strong><Num>{summary.monitoredAreas}</Num></strong><DataBadge kind="simulated" /></div>
          <div><span>خلايا عالية الأولوية</span><strong><Num>{summary.highPrioritySignals}</Num></strong><DataBadge kind="simulated" /></div>
          <div><span>مؤشر جودة الشبكة</span><strong><Num>{summary.networkQualityIndex}</Num></strong><DataBadge kind="simulated" /></div>
        </div>

        <div className="map-frame">
          {mode === 'geo' ? (
            <MapCanvas
              sites={sites}
              simTowers={towers}
              areas={filtered}
              layers={layers}
              metric={metric}
              hour={hour}
              selectedArea={selectedArea}
              selectedSite={selectedSiteId}
              focus={focus}
              resetNonce={resetNonce}
              onSelectArea={(id) => {
                setSite(null);
                setSelectedArea(id);
              }}
              onSelectSite={(p) => {
                if (p) setSelectedArea(null);
                setSite(p);
              }}
            />
          ) : (
            <>
              <div className="mode-banner">وضع تحليلي مجرد: كل دائرة خلية تحليل موضوعة حسب قيمها، وليست موقعاً جغرافياً.</div>
              <AnalyticsPlot areas={filtered} metric={metric} hour={hour} selectedArea={selectedArea} onSelectArea={(id) => { setSite(null); setSelectedArea(id); }} />
            </>
          )}
          <div className="map-legend" aria-hidden>
            <div className="legend-ramp"><i /><span>أقل خطورة</span><span>أعلى خطورة</span></div>
            {mode === 'geo' && <div className="legend-points"><span><i className="dot tower" />برج</span><span><i className="dot mast" />صاري</span><span><i className="dot alert" />تنبيه محاكى</span></div>}
          </div>
        </div>

        <div className="timebar">
          <button className="btn primary" onClick={() => setPlaying((p) => !p)}>{playing ? 'إيقاف' : 'تشغيل'}</button>
          <input type="range" min={0} max={23} value={hour} onChange={(e) => { setPlaying(false); setHour(Number(e.target.value)); }} aria-label="الساعة" disabled={metric !== 'score'} />
          <strong className="clock"><Num>{hourLabel(hour)}</Num></strong>
          <span className="muted small">{metric === 'score' ? 'الساعة تغيّر تجربة العملاء في الخلايا' : 'اختر «تجربة العملاء» لتفعيل المقياس الزمني'}</span>
        </div>
      </section>

      <aside className="panel panel-right" aria-label="أدوات التحكم">
        {HAS_SATELLITE && (
          <>
            <h2>الخلفية</h2>
            <div className="segmented full" role="radiogroup" aria-label="خلفية الخريطة">
              <button role="radio" aria-checked={layers.basemap === 'dark'} className={layers.basemap === 'dark' ? 'on' : ''} onClick={() => setLayers({ ...layers, basemap: 'dark' })} disabled={mode !== 'geo'}>داكنة</button>
              <button role="radio" aria-checked={layers.basemap === 'satellite'} className={layers.basemap === 'satellite' ? 'on' : ''} onClick={() => setLayers({ ...layers, basemap: 'satellite' })} disabled={mode !== 'geo'}>قمر صناعي</button>
            </div>
            {layers.basemap === 'satellite' && <p className="hint">قرّب على خلية لرؤية البيوت والمباني. الصور الجوية قد تكون أقدم من الواقع في الأحياء الجديدة.</p>}
          </>
        )}
        <h2>الطبقات</h2>
        {mode === 'analytics' && <p className="hint">الطبقات الجغرافية تعمل في الوضع الجغرافي فقط.</p>}
        <div className="toggles">
          <Toggle label="مواقع الأبراج (حقيقية)" checked={layers.sites} onChange={(v) => setLayers({ ...layers, sites: v })} />
          <Toggle label="تجميع المواقع (Clustering)" checked={layers.clusters} onChange={(v) => setLayers({ ...layers, clusters: v })} />
          <Toggle label="خلايا التحليل" checked={layers.cells} onChange={(v) => setLayers({ ...layers, cells: v })} />
          <Toggle label="خريطة حرارية" checked={layers.heat} onChange={(v) => setLayers({ ...layers, heat: v })} />
        </div>

        <h2>المؤشر المعروض</h2>
        <select value={metric} onChange={(e) => setMetric(e.target.value as Metric)} aria-label="المؤشر">
          {METRICS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
        </select>
        <p className="hint">{METRICS.find((m) => m.key === metric)?.hint}. كل مؤشر يُعرض منفصلاً ولا يُدمج مع غيره.</p>

        <h2>تصفية حسب السبب</h2>
        <div className="chips">
          <button className={cause === null ? 'chip on' : 'chip'} onClick={() => setCause(null)}>الكل</button>
          {CAUSES.map((c, i) => (
            <button key={c} className={cause === i ? 'chip on' : 'chip'} onClick={() => setCause(cause === i ? null : i)}>
              <i className="dot" style={{ background: CAUSE_COLORS[i] }} />{c}
            </button>
          ))}
        </div>

        <h2>الحد الأدنى للأولوية <bdi className="num">{minPriority}</bdi></h2>
        <input type="range" min={0} max={90} step={5} value={minPriority} onChange={(e) => setMinPriority(Number(e.target.value))} aria-label="الحد الأدنى للأولوية" />

        <div className="provenance">
          <strong>مصدر ما تراه</strong>
          <p><DataBadge kind="real" /> مواقع الأبراج من OpenStreetMap، والملكية غير موثّقة.</p>
          <p><DataBadge kind="simulated" /> الخلايا والحرارة والتنبيهات محاكاة فوق هذه المواقع.</p>
        </div>
      </aside>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-ui" aria-hidden />
      <span>{label}</span>
    </label>
  );
}

function SiteCard({ site, sim, updatedAt, onClose }: { site: SiteProperties; sim?: SimTower; updatedAt: string | null; onClose: () => void }) {
  return (
    <div className="detail">
      <div className="detail-top">
        <strong className="detail-title">موقع <Num>{site.siteId}</Num></strong>
        <button className="link-btn" onClick={onClose}>رجوع إلى القائمة</button>
      </div>
      <div className="badge-row">
        <DataBadge kind="real" />
        <span className={site.verification === 'Unverified' ? 'conf-badge conf-low' : 'conf-badge conf-high'}>{site.verification === 'Unverified' ? 'ملكية غير موثّقة' : 'مُبلَّغ علناً'}</span>
      </div>
      <dl className="facts">
        <div><dt>النوع</dt><dd>{site.structure === 'Tower' ? 'برج' : 'صاري'}</dd></div>
        <div><dt>الإحداثيات</dt><dd><Num>{site.lat?.toFixed(5)}, {site.lon?.toFixed(5)}</Num></dd></div>
        <div><dt>المصدر</dt><dd>{site.source}{site.sourceUrl && <> · <a href={site.sourceUrl} target="_blank" rel="noreferrer">OSM</a></>}</dd></div>
        <div><dt>آخر تحديث للملف</dt><dd>{dateTime(updatedAt)}</dd></div>
        {site.name && <div><dt>الاسم في OSM</dt><dd><bdi>{site.name}</bdi></dd></div>}
        {site.osmDistrict && <div><dt>المنطقة في OSM</dt><dd><bdi>{site.osmDistrict}</bdi></dd></div>}
        {site.osmCompanyTag && <div><dt>وسم الشركة في OSM</dt><dd><bdi>{site.osmCompanyTag}</bdi> <span className="muted small">(وسم غير موثّق)</span></dd></div>}
        {site.services && <div><dt>الخدمات المذكورة</dt><dd><bdi>{site.services}</bdi></dd></div>}
      </dl>
      {site.assetReview && <div className="block warn"><span className="muted">تنبيه تصنيف</span><p>قد يكون هذا عمود كهرباء وليس برج اتصالات، ولذلك استُبعد من المحاكاة.</p></div>}
      {site.reviewNote && <div className="block"><span className="muted">ملاحظة مراجعة الإحداثيات</span><p dir="ltr">{site.reviewNote}</p></div>}
      <div className="block accent">
        <span className="muted">قياسات محاكاة لهذا الموقع</span>
        {sim && !sim.suppressed ? (
          <ul className="plain-list">
            <li>حمل محاكى: <Num>{Math.round(sim.simulatedLoad * 100)}%</Num></li>
            <li>عملاء محاكون: <Num>{sim.customers}</Num> (صامتون <Num>{sim.silent}</Num>)</li>
            <li>متوسط التجربة: <Num>{sim.avgScore}</Num>{sim.alert ? ' · برج منبَّه عند النظام التقليدي' : ''}</li>
          </ul>
        ) : sim ? (
          <p>عدد العملاء المحاكين أقل من حد الخصوصية، فلا تُعرض أرقامه.</p>
        ) : (
          <p>الموقع غير مشمول في المحاكاة (استُبعد لأنه غير مؤهل كبرج اتصال متنقل).</p>
        )}
      </div>
    </div>
  );
}
