import argparse
import math
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from models.infrastructure import load_sites

REF_LAT = 24.75
KM_PER_LAT = 110.57
KM_PER_LON = 111.32 * math.cos(math.radians(REF_LAT))
CELL_DEG = 0.05
HOT_SHARE = 0.12
SITES_PATH = Path(__file__).resolve().parent.parent / 'data' / 'real' / 'infrastructure' / 'riyadh-communication-towers.csv'


def generate(n: int = 8000, seed: int = 2026):
    rng = np.random.default_rng(seed)

    sites = load_sites(SITES_PATH)
    sites = sites[sites['mobile_eligible']].reset_index(drop=True)
    t = len(sites)
    t_lat = sites['lat'].to_numpy()
    t_lon = sites['lon'].to_numpy()

    weights = rng.dirichlet(np.ones(t) * 1.5)
    anchor = rng.choice(t, n, p=weights)
    r = np.abs(rng.normal(0, 0.55, n))
    theta = rng.uniform(0, 2 * np.pi, n)
    c_lat = t_lat[anchor] + (r * np.sin(theta)) / KM_PER_LAT
    c_lon = t_lon[anchor] + (r * np.cos(theta)) / KM_PER_LON

    dx = (c_lon[:, None] - t_lon[None, :]) * KM_PER_LON
    dy = (c_lat[:, None] - t_lat[None, :]) * KM_PER_LAT
    dist = np.sqrt(dx ** 2 + dy ** 2)
    tower = dist.argmin(1)
    d = dist.min(1)
    served = np.bincount(tower, minlength=t)

    load = rng.uniform(0.25, 0.65, t)
    hot_n = max(1, int(round(t * HOT_SHARE)))
    hot = rng.choice(t, hot_n, replace=False, p=(served + 1) / (served + 1).sum())
    load[hot] = rng.uniform(0.82, 1.0, hot_n)
    stress = np.clip((load - 0.55) * 1.5, 0, 0.7)

    row = np.floor(c_lat / CELL_DEG).astype(int)
    col = np.floor(c_lon / CELL_DEG).astype(int)
    keys = row * 100000 + col
    uniq, area = np.unique(keys, return_inverse=True)
    a_row = uniq // 100000
    a_col = uniq % 100000
    a_lat = (a_row + 0.5) * CELL_DEG
    a_lon = (a_col + 0.5) * CELL_DEG
    hint = []
    for i in range(len(uniq)):
        near = np.argmin(((t_lat - a_lat[i]) * KM_PER_LAT) ** 2 + ((t_lon - a_lon[i]) * KM_PER_LON) ** 2)
        hint.append(sites['osm_district'].iloc[near])

    sector = rng.random(n) < 0.42
    h_cong = np.clip(stress[tower] * rng.uniform(0.5, 1.5, n) * (0.6 + 3 * d) * sector, 0, 1.2) + rng.random(n) * 0.02
    deep = rng.random(n) < 0.05
    h_indoor = deep * rng.uniform(0.5, 1.0, n)
    dev_age = np.clip(rng.gamma(2.2, 1.4, n), 0.3, 9)
    h_dev = (dev_age > 5) * rng.uniform(0.35, 0.9, n) * (rng.random(n) < 0.35)
    capped = rng.random(n) < 0.035
    h_plan = capped * rng.uniform(0.5, 1.0, n)

    comps = np.stack([h_cong, h_indoor, h_dev, h_plan], 1)
    true_harm = comps.sum(1)
    harmed = true_harm > 0.4
    main_cause = comps.argmax(1)

    drop = np.clip(0.6 + 4.2 * h_cong + 3.2 * h_indoor + 1.4 * h_dev + 0.3 * h_plan + rng.gamma(2, 0.12, n), 0.1, 14)
    fail = np.clip(1.0 + 6.5 * h_cong + 3.6 * h_indoor + 2.2 * h_dev + 1.6 * h_plan + rng.gamma(2, 0.25, n), 0.2, 30)
    thr = np.clip(42 * (1 - 0.62 * h_cong - 0.30 * h_indoor - 0.22 * h_dev) * (1 - 0.78 * h_plan) * rng.uniform(0.85, 1.15, n), 1.5, 80)
    lat = 28 + 95 * h_cong + 28 * h_indoor + 16 * h_dev + 6 * h_plan + rng.gamma(2, 4, n)
    rsrp = -86 - 24 * h_indoor - 9 * h_cong - 5 * h_dev + rng.normal(0, 4, n)
    inc = rng.poisson(0.5 + 3.5 * true_harm)
    peak_ratio = np.clip(0.45 + 0.5 * (h_cong / (true_harm + 0.05)) + rng.normal(0, 0.07, n), 0, 1)
    throttled = ((h_plan > 0.3) ^ (rng.random(n) < 0.05)).astype(int)
    tenure = np.clip(rng.gamma(2.5, 14, n) + 2, 1, 150)
    arpu = np.clip(rng.lognormal(math.log(135), 0.45, n), 45, 520)

    loud = rng.random(n) < 0.12
    lam = np.where(loud, 0.15 + 2.4 * true_harm, 0.01 + 0.06 * true_harm)
    complaints = rng.poisson(lam)

    pen = 9 * drop + 4.2 * fail + np.maximum(0, 30 - thr) * 0.9 + np.maximum(0, lat - 45) * 0.22 + np.maximum(0, -98 - rsrp) * 0.8 + inc * 2.0
    score = np.clip(100 * np.exp(-pen / 70), 6, 100)

    offer = rng.random(n) < 0.22
    z = -3.5 + 0.062 * (82 - score) + 0.35 * np.minimum(complaints, 3) - 0.012 * tenure + 0.55 * offer + rng.normal(0, 0.25, n)
    churned = (rng.random(n) < 1 / (1 + np.exp(-z))).astype(int)

    towers = pd.DataFrame({
        'tower_id': np.arange(t),
        'site_id': sites['site_id'].to_numpy(),
        'lat': t_lat,
        'lon': t_lon,
        'structure': sites['structure'].to_numpy(),
        'load': load,
    })
    customers = pd.DataFrame({
        'customer_id': np.arange(n),
        'lat': c_lat,
        'lon': c_lon,
        'tower_id': tower,
        'area_id': area,
        'drop_pct': drop,
        'fail_pct': fail,
        'throughput_mbps': thr,
        'latency_ms': lat,
        'rsrp_dbm': rsrp,
        'incidents': inc,
        'peak_ratio': peak_ratio,
        'cap_throttled': throttled,
        'tenure_months': tenure,
        'arpu': arpu,
        'complaints': complaints,
        'device_age_years': dev_age,
        'got_offer': offer.astype(int),
        'churned': churned,
        'peak_sensitivity': h_cong,
    })
    labels = pd.DataFrame({'customer_id': np.arange(n), 'harmed': harmed.astype(int), 'cause': main_cause})
    areas = pd.DataFrame({
        'area_id': np.arange(len(uniq)),
        'name': [f'خلية {i + 1:03d}' for i in range(len(uniq))],
        'lat': a_lat,
        'lon': a_lon,
        'cell_deg': CELL_DEG,
        'osm_hint': hint,
    })
    return towers, customers, labels, areas


def main():
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', default=str(root / 'data' / 'demo'))
    parser.add_argument('--customers', type=int, default=8000)
    parser.add_argument('--seed', type=int, default=2026)
    args = parser.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    towers, customers, labels, areas = generate(args.customers, args.seed)
    towers.to_csv(out / 'towers.csv', index=False)
    customers.to_csv(out / 'customers.csv', index=False)
    labels.to_csv(out / 'labels.csv', index=False)
    areas.to_csv(out / 'areas.csv', index=False)
    print(f'wrote {len(customers)} customers, {len(towers)} towers to {out}')


if __name__ == '__main__':
    main()
