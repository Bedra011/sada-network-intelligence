from fastapi import APIRouter, HTTPException, Query

from .. import state

router = APIRouter(prefix='/api/infrastructure', tags=['infrastructure'])


def feature(row):
    return {
        'type': 'Feature',
        'geometry': {'type': 'Point', 'coordinates': [round(float(row.lon), 6), round(float(row.lat), 6)]},
        'properties': {
            'siteId': int(row.site_id),
            'structure': row.structure,
            'name': row.name,
            'osmDistrict': row.osm_district,
            'osmCompanyTag': row.osm_company_tag,
            'owner': row.owner,
            'ownershipStatus': row.ownership_status,
            'services': row.services,
            'reviewNote': row.review_note,
            'assetReview': row.asset_review,
            'mobileEligible': bool(row.mobile_eligible),
            'source': row.coordinate_source or 'OSM node',
            'sourceUrl': row.osm_url,
            'verification': 'Publicly reported' if row.ownership_status == 'Publicly reported' else 'Unverified',
        },
    }


@router.get('/sites')
def sites(structure: str | None = Query(None, pattern='^(Tower|Mast)$'), eligible_only: bool = False):
    df = state.context().sites
    if structure:
        df = df[df['structure'] == structure]
    if eligible_only:
        df = df[df['mobile_eligible']]
    return {'type': 'FeatureCollection', 'features': [feature(r) for r in df.itertuples()]}


@router.get('/sites/{site_id}')
def site(site_id: int):
    df = state.context().sites
    hit = df[df['site_id'] == site_id]
    if hit.empty:
        raise HTTPException(404, 'الموقع غير موجود')
    return feature(next(hit.itertuples()))


@router.get('/quality')
def quality():
    return state.context().quality
