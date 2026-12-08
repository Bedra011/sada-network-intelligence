from dataclasses import dataclass, field

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, IsolationForest, RandomForestClassifier
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.preprocessing import StandardScaler

from .constants import (
    ALERT_PERCENTILE, CAUSE_AR, COMP_EFFECT, FIX_COST, FIX_EFFECT, MARGIN, N_CAUSES,
    SEVERE_SCORE_CUTOFF, SILENT_SCORE_CUTOFF, TIERS, UNIFORM_TIER,
)
from .diagnose import LineStats, diagnose

DIAG_FEATURES = ['drop', 'fail', 'thr', 'lat', 'rsrp', 'device_age', 'peak_ratio', 'throttled', 'inc', 'score']
REQUIRED_CUSTOMER_COLUMNS = [
    'customer_id', 'lat', 'lon', 'tower_id', 'area_id', 'drop_pct', 'fail_pct', 'throughput_mbps',
    'latency_ms', 'rsrp_dbm', 'incidents', 'peak_ratio', 'cap_throttled', 'tenure_months', 'arpu',
    'complaints', 'device_age_years', 'churned', 'peak_sensitivity',
]
REQUIRED_TOWER_COLUMNS = ['tower_id', 'lat', 'lon', 'load']
RULE_CAUSE_INDEX = {'congestion': 0, 'indoor': 1, 'device': 2, 'plan': 3, 'manual_review': 4}


@dataclass
class Analysis:
    n: int
    n_towers: int
    customer_id: np.ndarray
    geo_lat: np.ndarray
    geo_lon: np.ndarray
    tower: np.ndarray
    area: np.ndarray
    drop: np.ndarray
    fail: np.ndarray
    thr: np.ndarray
    lat: np.ndarray
    rsrp: np.ndarray
    inc: np.ndarray
    peak_ratio: np.ndarray
    throttled: np.ndarray
    tenure: np.ndarray
    arpu: np.ndarray
    complaints: np.ndarray
    device_age: np.ndarray
    sensitivity: np.ndarray
    tower_lat: np.ndarray
    tower_lon: np.ndarray
    tower_load: np.ndarray
    score: np.ndarray
    churn_p: np.ndarray
    anom: np.ndarray
    sada_flag: np.ndarray
    silent: np.ndarray
    cause: np.ndarray
    cause_proba: np.ndarray
    value: np.ndarray
    tier_idx: np.ndarray
    treat: np.ndarray
    prio: np.ndarray
    tower_avg: np.ndarray
    tower_alert: np.ndarray
    alert_threshold: float
    peak_curve: np.ndarray
    series: np.ndarray
    diag_method: str
    kpi: dict = field(default_factory=dict)
    feature_importance: dict = field(default_factory=dict)


def validate(customers: pd.DataFrame, towers: pd.DataFrame):
    missing_c = [c for c in REQUIRED_CUSTOMER_COLUMNS if c not in customers.columns]
    missing_t = [c for c in REQUIRED_TOWER_COLUMNS if c not in towers.columns]
    if missing_c or missing_t:
        raise ValueError(f'missing columns customers={missing_c} towers={missing_t}')


def prf(flag, truth):
    tp = (flag & truth).sum()
    return tp / max(flag.sum(), 1), tp / max(truth.sum(), 1)


def peak_curve():
    hours = np.arange(24)
    return 0.55 + 0.4 * np.exp(-((hours - 21) ** 2) / (2 * 2.2 ** 2)) + 0.18 * np.exp(-((hours - 13) ** 2) / (2 * 1.6 ** 2))


def analyze(customers: pd.DataFrame, towers: pd.DataFrame, labels: pd.DataFrame | None = None) -> Analysis:
    validate(customers, towers)
    customers = customers.sort_values('customer_id').reset_index(drop=True)
    towers = towers.sort_values('tower_id').reset_index(drop=True)
    n = len(customers)
    n_towers = len(towers)

    drop = customers['drop_pct'].to_numpy(float)
    fail = customers['fail_pct'].to_numpy(float)
    thr = customers['throughput_mbps'].to_numpy(float)
    lat = customers['latency_ms'].to_numpy(float)
    rsrp = customers['rsrp_dbm'].to_numpy(float)
    inc = customers['incidents'].to_numpy(float)
    peak_ratio = customers['peak_ratio'].to_numpy(float)
    throttled = customers['cap_throttled'].to_numpy(int)
    tenure = customers['tenure_months'].to_numpy(float)
    arpu = customers['arpu'].to_numpy(float)
    complaints = customers['complaints'].to_numpy(int)
    dev_age = customers['device_age_years'].to_numpy(float)
    sensitivity = customers['peak_sensitivity'].to_numpy(float)
    churned = customers['churned'].to_numpy(int)
    tower = customers['tower_id'].to_numpy(int)

    pen = 9 * drop + 4.2 * fail + np.maximum(0, 30 - thr) * 0.9 + np.maximum(0, lat - 45) * 0.22 + np.maximum(0, -98 - rsrp) * 0.8 + inc * 2.0
    score = np.clip(100 * np.exp(-pen / 70), 6, 100)

    features = np.stack([score, drop, fail, thr, lat, rsrp, inc, tenure, arpu, complaints, dev_age, peak_ratio], 1)
    gbc = GradientBoostingClassifier(n_estimators=120, max_depth=3, learning_rate=0.08, random_state=0)
    churn_p = cross_val_predict(gbc, features, churned, cv=StratifiedKFold(5, shuffle=True, random_state=0), method='predict_proba')[:, 1]
    auc = roc_auc_score(churned, churn_p)

    scaled = StandardScaler().fit_transform(np.stack([drop, fail, thr, lat, rsrp, inc], 1))
    iso = IsolationForest(n_estimators=200, contamination=0.15, random_state=0).fit(scaled)
    raw = -iso.score_samples(scaled)
    anom = (raw - raw.min()) / (raw.max() - raw.min())
    anom_flag = iso.predict(scaled) == -1

    sada_flag = (anom_flag & (score < SILENT_SCORE_CUTOFF)) | (score < SEVERE_SCORE_CUTOFF)
    silent = sada_flag & (complaints == 0)

    tower_avg = np.array([score[tower == t].mean() if (tower == t).any() else 100 for t in range(n_towers)])
    alert_threshold = float(np.percentile(tower_avg, ALERT_PERCENTILE))
    tower_alert = tower_avg < alert_threshold
    trad_flag = (complaints > 0) | tower_alert[tower]

    diag_x = np.stack([drop, fail, thr, lat, rsrp, dev_age, peak_ratio, throttled, inc, score], 1)
    diag_acc = None
    importance: dict = {}
    harmed_truth = None
    if labels is not None:
        labels = labels.sort_values('customer_id').reset_index(drop=True)
        harmed_truth = labels['harmed'].to_numpy(bool)
        main_cause = labels['cause'].to_numpy(int)
        hm = np.where(harmed_truth)[0]
        tr, te = train_test_split(hm, test_size=0.2, random_state=0, stratify=main_cause[hm])
        rf = RandomForestClassifier(n_estimators=200, max_depth=8, random_state=0).fit(diag_x[tr], main_cause[tr])
        diag_acc = accuracy_score(main_cause[te], rf.predict(diag_x[te]))
        cause = rf.predict(diag_x).astype(int)
        proba = np.zeros((n, N_CAUSES + 1))
        proba[:, rf.classes_] = rf.predict_proba(diag_x)
        importance = dict(sorted(zip(DIAG_FEATURES, map(float, rf.feature_importances_)), key=lambda kv: -kv[1]))
        method = 'random_forest'
    else:
        neighbors = np.array([(score[tower == t] < 60).mean() * 100 if (tower == t).any() else 0 for t in range(n_towers)])
        cause = np.zeros(n, dtype=int)
        proba = np.zeros((n, N_CAUSES + 1))
        for i in range(n):
            stats = LineStats(thr[i], lat[i], fail[i], rsrp[i], peak_ratio[i], float(towers['load'].iloc[tower[i]]),
                              dev_age[i], bool(throttled[i]), float(neighbors[tower[i]]))
            cause[i] = RULE_CAUSE_INDEX[diagnose(stats).cause]
            proba[i, cause[i]] = 1.0
        method = 'rules'

    value = arpu * 12 * MARGIN
    tier_idx = np.zeros(n, dtype=int)
    net_best = np.full(n, -1e9)
    for k in range(len(TIERS)):
        red = 1 - (1 - FIX_EFFECT[cause]) * (1 - COMP_EFFECT[k])
        net = churn_p * value * red - TIERS[k] - FIX_COST[cause]
        better = net > net_best
        tier_idx[better] = k
        net_best[better] = net[better]
    treat = sada_flag & (net_best > 0)
    red_opt = 1 - (1 - FIX_EFFECT[cause]) * (1 - COMP_EFFECT[tier_idx])
    saved_opt = (churn_p * red_opt)[treat].sum()
    rev_opt = (churn_p * value * red_opt)[treat].sum()
    cost_opt = (TIERS[tier_idx] + FIX_COST[cause])[treat].sum()
    comp_opt = TIERS[tier_idx][treat].sum()

    red_uni = 1 - (1 - FIX_EFFECT[cause]) * (1 - COMP_EFFECT[UNIFORM_TIER])
    saved_uni = (churn_p * red_uni)[sada_flag].sum()
    rev_uni = (churn_p * value * red_uni)[sada_flag].sum()
    cost_uni = (TIERS[UNIFORM_TIER] + FIX_COST[cause])[sada_flag].sum()
    comp_uni = TIERS[UNIFORM_TIER] * sada_flag.sum()

    severity = (100 - score) / 100
    prio_raw = np.where(sada_flag, severity * churn_p * value, 0)
    prio = np.zeros(n)
    idx_f = np.where(sada_flag)[0]
    prio[idx_f] = np.round(100 * (prio_raw[idx_f] / prio_raw[idx_f].max()) ** 0.3, 1)

    curve = peak_curve()
    series = np.clip(score[:, None] - 90 * sensitivity[:, None] * (curve[None, :] - 0.72), 3, 100)

    kpi = {
        'customers': n,
        'towers': n_towers,
        'sadaFlagged': int(sada_flag.sum()),
        'silent': int(silent.sum()),
        'treated': int(treat.sum()),
        'aucChurn': round(float(auc), 3),
        'retained': round(float(saved_opt), 1),
        'revenueSaved': round(float(rev_opt)),
        'compOpt': int(comp_opt),
        'compUniform': int(comp_uni),
        'compSavingPct': round(100 * (1 - comp_opt / comp_uni), 1),
        'netOpt': round(float(rev_opt - cost_opt)),
        'netUniform': round(float(rev_uni - cost_uni)),
        'retainedUniform': round(float(saved_uni), 1),
        'alertedTowers': int(tower_alert.sum()),
        'causeCounts': np.bincount(cause[sada_flag], minlength=N_CAUSES + 1).tolist(),
        'avgScore': round(float(score.mean()), 1),
        'silentAvgScore': round(float(score[silent].mean()), 1),
        'silentChurn': round(float(churn_p[silent].mean() * 100), 1),
        'overallChurn': round(float(churn_p.mean() * 100), 1),
        'diagnosisMethod': method,
    }
    if harmed_truth is not None:
        p_trad, r_trad = prf(trad_flag, harmed_truth)
        p_sada, r_sada = prf(sada_flag, harmed_truth)
        silent_truth = harmed_truth & (complaints == 0)
        _, r_trad_silent = prf(tower_alert[tower] & (complaints == 0), silent_truth)
        _, r_sada_silent = prf(sada_flag & (complaints == 0), silent_truth)
        kpi.update({
            'harmed': int(harmed_truth.sum()),
            'tradDetectedAll': round(float(r_trad) * 100, 1),
            'sadaDetectedAll': round(float(r_sada) * 100, 1),
            'tradPrecision': round(float(p_trad) * 100, 1),
            'sadaPrecision': round(float(p_sada) * 100, 1),
            'tradSilent': round(float(r_trad_silent) * 100, 1),
            'sadaSilent': round(float(r_sada_silent) * 100, 1),
            'diagAcc': round(float(diag_acc) * 100, 1),
        })

    return Analysis(
        n=n, n_towers=n_towers,
        customer_id=customers['customer_id'].to_numpy(int),
        geo_lat=customers['lat'].to_numpy(float), geo_lon=customers['lon'].to_numpy(float),
        tower=tower, area=customers['area_id'].to_numpy(int),
        drop=drop, fail=fail, thr=thr, lat=lat, rsrp=rsrp, inc=inc.astype(int), peak_ratio=peak_ratio,
        throttled=throttled, tenure=tenure, arpu=arpu, complaints=complaints, device_age=dev_age,
        sensitivity=sensitivity,
        tower_lat=towers['lat'].to_numpy(float), tower_lon=towers['lon'].to_numpy(float), tower_load=towers['load'].to_numpy(float),
        score=score, churn_p=churn_p, anom=anom, sada_flag=sada_flag, silent=silent, cause=cause, cause_proba=proba,
        value=value, tier_idx=tier_idx, treat=treat, prio=prio, tower_avg=tower_avg, tower_alert=tower_alert,
        alert_threshold=alert_threshold, peak_curve=curve, series=series, diag_method=method,
        kpi=kpi, feature_importance=importance,
    )
