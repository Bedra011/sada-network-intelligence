import csv
import io
from datetime import datetime, timezone

from fastapi import APIRouter
from fastapi.responses import Response

from .. import state

router = APIRouter(prefix='/api/reports', tags=['reports'])


def csv_response(rows: list[list], header: list[str], name: str) -> Response:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(header)
    writer.writerows(rows)
    return Response(
        content='﻿' + buf.getvalue(),
        media_type='text/csv; charset=utf-8',
        headers={'Content-Disposition': f'attachment; filename="{name}"'},
    )


@router.get('/areas.csv')
def areas_report():
    ctx = state.context()
    kind = 'simulated' if ctx.source == 'demo' else 'real'
    stamp = datetime.now(timezone.utc).isoformat(timespec='seconds')
    items = sorted((x for x in ctx.areas if not x['suppressed']), key=lambda x: -x['priority'])
    header = ['area_id', 'name', 'lat', 'lon', 'customers', 'silent', 'silent_share_pct', 'avg_score', 'top_cause', 'signal_type', 'priority', 'confidence', 'suggested_review', 'data_kind', 'generated_at']
    rows = [[x['id'], x['name'], x['lat'], x['lon'], x['customers'], x['silent'], x['silentShare'], x['avgScore'], x['topCauseName'], x['signalType'], x['priority'], x['confidence'], x['suggestedReview'], kind, stamp] for x in items]
    return csv_response(rows, header, 'sada-priority-areas.csv')


@router.get('/infrastructure.csv')
def infrastructure_report():
    sites = state.context().sites
    header = ['site_id', 'lat', 'lon', 'structure', 'name', 'osm_district', 'ownership_status', 'source', 'verification']
    rows = [[r.site_id, r.lat, r.lon, r.structure, r.name, r.osm_district, r.ownership_status, r.coordinate_source or 'OSM node', 'Unverified' if r.ownership_status != 'Publicly reported' else 'Publicly reported'] for r in sites.itertuples()]
    return csv_response(rows, header, 'sada-infrastructure-sites.csv')
