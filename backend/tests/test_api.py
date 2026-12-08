import pytest


def test_health(client):
    r = client.get('/api/health')
    assert r.status_code == 200
    assert r.json() == {'status': 'ok', 'source': 'demo', 'ready': True}


def test_meta_exposes_privacy_settings(client):
    m = client.get('/api/meta').json()
    assert m['sites'] == 286
    assert m['minGroupSize'] >= 20
    assert m['customerLevelEnabled'] is False
    assert m['diagnosisMethod'] == 'random_forest'


def test_infrastructure_sites_are_the_real_dataset(client):
    fc = client.get('/api/infrastructure/sites').json()
    assert fc['type'] == 'FeatureCollection'
    assert len(fc['features']) == 286
    props = [f['properties'] for f in fc['features']]
    assert sum(1 for p in props if p['structure'] == 'Tower') == 222
    assert sum(1 for p in props if p['structure'] == 'Mast') == 64
    assert sum(1 for p in props if p['verification'] == 'Unverified') == 285
    lon, lat = fc['features'][0]['geometry']['coordinates']
    assert 46 < lon < 47.3 and 24.2 < lat < 25.3
    assert len(client.get('/api/infrastructure/sites', params={'eligible_only': True}).json()['features']) < 286


def test_infrastructure_quality_report(client):
    q = client.get('/api/infrastructure/quality').json()
    checks = {c['key']: c['value'] for c in q['checks']}
    assert checks['records'] == 286
    assert checks['duplicate_ids'] == 0
    assert checks['missing_coordinates'] == 0
    assert checks['unverified_owner'] == 285


def test_site_lookup(client):
    first = client.get('/api/infrastructure/sites').json()['features'][0]['properties']['siteId']
    assert client.get(f'/api/infrastructure/sites/{first}').status_code == 200
    assert client.get('/api/infrastructure/sites/1').status_code == 404


def test_areas_respect_minimum_group_size(client):
    k = client.get('/api/meta').json()['minGroupSize']
    items = client.get('/api/areas').json()['items']
    assert items
    assert all(x['customers'] >= k for x in items)
    hidden = client.get('/api/areas', params={'include_suppressed': True}).json()['items']
    suppressed = [x for x in hidden if x['suppressed']]
    assert suppressed
    assert all('avgScore' not in x and 'silent' not in x for x in suppressed)


def test_areas_sorted_by_priority_and_detail(client):
    items = client.get('/api/areas').json()['items']
    prios = [x['priority'] for x in items]
    assert prios == sorted(prios, reverse=True)
    d = client.get(f'/api/areas/{items[0]["id"]}').json()
    assert d['explanation']['evidence']
    assert d['explanation']['caveats']
    assert d['dataKind'] == 'simulated'
    assert len(d['series']) == 24
    assert client.get('/api/areas/999999').status_code == 404


def test_network_towers_hide_small_groups(client):
    k = client.get('/api/meta').json()['minGroupSize']
    towers = client.get('/api/network/towers').json()
    assert towers
    for t in towers:
        if t['suppressed']:
            assert t['avgScore'] is None and t['silent'] is None
        else:
            assert t['customers'] >= k
    site_ids = {f['properties']['siteId'] for f in client.get('/api/infrastructure/sites').json()['features']}
    assert all(t['siteId'] in site_ids for t in towers)


def test_customer_level_is_disabled_by_default(client):
    assert client.get('/api/customers/silent').status_code == 403
    assert client.get('/api/customers/1').status_code == 403


def test_dashboard_summary_labels_simulation(client):
    s = client.get('/api/dashboard/summary').json()
    assert s['totalSites'] == 286
    assert s['dataKind'] == 'simulated'
    assert s['monitoredAreas'] > 0


def test_kpis(client):
    k = client.get('/api/kpis').json()
    assert k['customers'] == 8000
    assert k['sadaSilent'] > k['tradSilent']
    assert k['netOpt'] > k['netUniform']


def test_diagnostics(client):
    s = client.get('/api/diagnostics/summary').json()
    assert len(s['byArea']) <= 12
    body = {
        'throughput_mbps': 18, 'latency_ms': 70, 'failure_pct': 4.5, 'rsrp_dbm': -113,
        'peak_failure_ratio': 0.4, 'tower_load': 0.4, 'device_age_years': 2,
        'cap_throttled': False, 'neighbors_degraded_pct': 8,
    }
    assert client.post('/api/diagnostics/analyze', json=body).json()['cause'] == 'indoor'
    body['rsrp_dbm'] = 10
    assert client.post('/api/diagnostics/analyze', json=body).status_code == 422


def test_predictions(client):
    c = client.get('/api/predictions/churn').json()
    assert c['silentChurn'] > c['overallChurn']
    assert all('customers' in a for a in c['topAtRiskAreas'])
    e = client.get('/api/predictions/economics').json()
    assert e['optimizer']['compensation'] < e['uniform']['compensation']


def test_reports_csv(client):
    r = client.get('/api/reports/areas.csv')
    assert r.status_code == 200
    assert r.headers['content-type'].startswith('text/csv')
    lines = r.text.strip().splitlines()
    assert 'data_kind' in lines[0] and 'simulated' in lines[1]
    assert len(client.get('/api/reports/infrastructure.csv').text.strip().splitlines()) == 287


def test_data_sources_separate_real_from_simulated(client):
    kinds = {s['kind'] for s in client.get('/api/data-sources').json()}
    assert {'real', 'simulated', 'reference'} <= kinds
