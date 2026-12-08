from fastapi import APIRouter

from models.constants import ACTION_AR, CAUSE_AR, TIERS

from .. import config, state

router = APIRouter(prefix='/api', tags=['system'])


@router.get('/health')
def health():
    try:
        state.context()
        ready = True
    except state.DataUnavailable:
        ready = False
    return {'status': 'ok', 'source': config.DATA_SOURCE, 'ready': ready}


@router.get('/meta')
def meta():
    ctx = state.context()
    a = ctx.analysis
    return {
        'source': config.DATA_SOURCE,
        'customers': a.n,
        'towers': a.n_towers,
        'sites': int(len(ctx.sites)),
        'areas': sum(1 for x in ctx.areas if not x['suppressed']),
        'minGroupSize': config.MIN_GROUP_SIZE,
        'customerLevelEnabled': config.CUSTOMER_LEVEL_ENABLED,
        'causes': CAUSE_AR,
        'actions': ACTION_AR,
        'tiers': TIERS.tolist(),
        'diagnosisMethod': a.diag_method,
        'alertThreshold': round(a.alert_threshold, 1),
        'generatedAt': ctx.generated_at,
        'infrastructureUpdatedAt': ctx.infrastructure_updated_at,
    }
