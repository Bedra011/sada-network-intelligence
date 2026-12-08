from pathlib import Path

import numpy as np
import pandas as pd

BBOX = (24.2, 25.3, 46.0, 47.3)
VALID_STRUCTURES = {'Tower', 'Mast'}
REQUIRED = ['latitude', 'longitude', 'structure', 'osm_id', 'ownership_status']


def load_sites(path: Path) -> pd.DataFrame:
    raw = pd.read_csv(path, encoding='utf-8-sig')
    missing = [c for c in REQUIRED if c not in raw.columns]
    if missing:
        raise ValueError(f'missing columns in infrastructure file: {missing}')
    text = lambda c: raw[c].fillna('').astype(str).str.strip() if c in raw.columns else pd.Series('', index=raw.index)
    sites = pd.DataFrame({
        'site_id': raw['osm_id'].astype(int),
        'lat': raw['latitude'].astype(float),
        'lon': raw['longitude'].astype(float),
        'structure': text('structure'),
        'name': text('name'),
        'osm_district': text('district'),
        'osm_company_tag': text('osm_company'),
        'owner': text('tower_owner'),
        'ownership_status': text('ownership_status'),
        'services': text('services'),
        'review_note': text('coordinate_review_notes'),
        'asset_review': text('asset_type_review'),
        'osm_url': text('osm_url'),
        'coordinate_source': text('coordinate_source'),
    })
    sites['mobile_eligible'] = (
        sites['structure'].isin(VALID_STRUCTURES)
        & ~sites['asset_review'].str.contains('power-line', case=False)
        & ~(sites['services'].str.strip().eq('radio=yes'))
    )
    return sites


def quality_report(sites: pd.DataFrame) -> dict:
    lat, lon = sites['lat'], sites['lon']
    inside = lat.between(BBOX[0], BBOX[1]) & lon.between(BBOX[2], BBOX[3])
    checks = [
        {'key': 'records', 'label': 'عدد السجلات', 'value': int(len(sites)), 'status': 'ok'},
        {'key': 'missing_coordinates', 'label': 'سجلات بإحداثيات ناقصة', 'value': int(lat.isna().sum() + lon.isna().sum()), 'status': 'ok'},
        {'key': 'duplicate_ids', 'label': 'معرّفات مكررة', 'value': int(sites['site_id'].duplicated().sum()), 'status': 'ok'},
        {'key': 'duplicate_coordinates', 'label': 'إحداثيات مكررة', 'value': int(sites.duplicated(['lat', 'lon']).sum()), 'status': 'ok'},
        {'key': 'outside_bbox', 'label': 'خارج نطاق الرياض الكبرى', 'value': int((~inside).sum()), 'status': 'ok' if (~inside).sum() == 0 else 'warn'},
        {'key': 'unverified_owner', 'label': 'ملكية غير موثّقة', 'value': int((sites['ownership_status'] == 'Unverified').sum()), 'status': 'warn'},
        {'key': 'missing_district', 'label': 'بدون اسم منطقة', 'value': int((sites['osm_district'] == '').sum()), 'status': 'warn'},
        {'key': 'asset_review', 'label': 'تحتاج مراجعة تصنيف (احتمال عمود كهرباء)', 'value': int((sites['asset_review'] != '').sum()), 'status': 'warn'},
        {'key': 'review_notes', 'label': 'عليها ملاحظات مراجعة', 'value': int((sites['review_note'] != '').sum()), 'status': 'info'},
        {'key': 'no_service_tags', 'label': 'بدون وسوم خدمة', 'value': int((sites['services'] == '').sum()), 'status': 'info'},
        {'key': 'mobile_eligible', 'label': 'مواقع مؤهلة لمحاكاة الاتصال المتنقل', 'value': int(sites['mobile_eligible'].sum()), 'status': 'info'},
    ]
    return {
        'checks': checks,
        'byStructure': sites['structure'].value_counts().to_dict(),
        'byOwnership': sites['ownership_status'].value_counts().to_dict(),
        'bounds': {'minLat': float(lat.min()), 'maxLat': float(lat.max()), 'minLon': float(lon.min()), 'maxLon': float(lon.max())},
    }
