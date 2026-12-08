import numpy as np
from fastapi import APIRouter, Depends, HTTPException, Query

from models.constants import ACTION_AR, CAUSE_AR, TIERS
from models.messages import customer_texts

from .. import config, state


def require_customer_level():
    if not config.CUSTOMER_LEVEL_ENABLED:
        raise HTTPException(403, 'العرض على مستوى العميل معطّل افتراضياً حمايةً للخصوصية. فعّله بـ SADA_CUSTOMER_LEVEL=true داخل بيئة المشغّل فقط.')


router = APIRouter(prefix='/api/customers', tags=['customers'], dependencies=[Depends(require_customer_level)])


def row(a, names, i):
    return {
        'id': int(a.customer_id[i]),
        'label': f'C-{1000 + int(a.customer_id[i])}',
        'area': int(a.area[i]),
        'areaName': names[int(a.area[i])],
        'tower': int(a.tower[i]),
        'score': round(float(a.score[i]), 1),
        'churn': round(float(a.churn_p[i]) * 100, 1),
        'value': round(float(a.value[i])),
        'priority': float(a.prio[i]),
        'cause': int(a.cause[i]),
        'causeName': CAUSE_AR[int(a.cause[i])],
        'tier': int(TIERS[a.tier_idx[i]]) if a.treat[i] else None,
        'complaints': int(a.complaints[i]),
        'silent': bool(a.silent[i]),
    }


@router.get('/silent')
def silent(limit: int = Query(25, ge=1, le=200), offset: int = Query(0, ge=0), area: int | None = None, cause: int | None = None):
    a = state.analysis()
    names = state.area_names()
    mask = a.silent.copy()
    if area is not None:
        mask &= a.area == area
    if cause is not None:
        mask &= a.cause == cause
    idx = np.where(mask)[0]
    idx = idx[np.argsort(-a.prio[idx], kind='stable')]
    return {'total': int(len(idx)), 'items': [row(a, names, int(i)) for i in idx[offset:offset + limit]]}


@router.get('/{customer_id}')
def detail(customer_id: int):
    a = state.analysis()
    names = state.area_names()
    hits = np.where(a.customer_id == customer_id)[0]
    if len(hits) == 0:
        raise HTTPException(404, 'العميل غير موجود')
    i = int(hits[0])
    out = row(a, names, i)
    out['series'] = np.round(a.series[i], 1).tolist()
    if a.sada_flag[i]:
        out.update(customer_texts(a, i, names))
        out['action'] = ACTION_AR[int(a.cause[i])]
    return out
