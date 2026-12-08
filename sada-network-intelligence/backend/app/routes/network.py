import numpy as np
from fastapi import APIRouter

from .. import config, state

router = APIRouter(prefix='/api/network', tags=['network'])


@router.get('/towers')
def towers():
    ctx = state.context()
    a = ctx.analysis
    counts = np.bincount(a.tower, minlength=a.n_towers)
    silent_counts = np.bincount(a.tower[a.silent], minlength=a.n_towers)
    out = []
    for t in range(a.n_towers):
        visible = int(counts[t]) >= config.MIN_GROUP_SIZE
        out.append({
            'id': t,
            'siteId': int(a.tower_site_id[t]) if a.tower_site_id is not None else None,
            'lat': round(float(a.tower_lat[t]), 6),
            'lon': round(float(a.tower_lon[t]), 6),
            'simulatedLoad': round(float(a.tower_load[t]), 2),
            'customers': int(counts[t]) if visible else None,
            'avgScore': round(float(a.tower_avg[t]), 1) if visible else None,
            'silent': int(silent_counts[t]) if visible else None,
            'alert': bool(a.tower_alert[t]) if visible else None,
            'suppressed': not visible,
        })
    return out
