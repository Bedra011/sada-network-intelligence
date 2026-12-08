from fastapi import APIRouter, HTTPException, Query

from models.aggregate import explain

from .. import state

router = APIRouter(prefix='/api/areas', tags=['areas'])


@router.get('')
def list_areas(
    include_suppressed: bool = False,
    min_priority: float = Query(0, ge=0, le=100),
    cause: int | None = None,
    sort: str = Query('priority', pattern='^(priority|silent|avgScore|customers)$'),
    limit: int = Query(200, ge=1, le=500),
    offset: int = Query(0, ge=0),
):
    items = state.areas()
    if not include_suppressed:
        items = [x for x in items if not x['suppressed']]
    if min_priority:
        items = [x for x in items if x.get('priority', 0) >= min_priority]
    if cause is not None:
        items = [x for x in items if x.get('topCause') == cause]
    reverse = sort != 'avgScore'
    items = sorted(items, key=lambda x: x.get(sort, 0), reverse=reverse)
    return {'total': len(items), 'items': items[offset:offset + limit]}


@router.get('/{area_id}')
def area_detail(area_id: int):
    area = next((x for x in state.areas() if x['id'] == area_id), None)
    if area is None:
        raise HTTPException(404, 'الخلية غير موجودة')
    out = dict(area)
    out['explanation'] = explain(area)
    out['dataKind'] = 'simulated' if state.context().source == 'demo' else 'real'
    return out
