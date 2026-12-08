import pandas as pd
import pytest

from models import LineStats, analyze, diagnose
from scripts.generate_demo_data import generate


def test_diagnose_rules():
    cases = {
        'plan': LineStats(4.2, 40, 2.0, -92, 0.5, 0.5, 2, True, 5),
        'indoor': LineStats(18, 70, 4.5, -113, 0.4, 0.4, 2, False, 8),
        'congestion': LineStats(9, 120, 6.0, -92, 0.85, 0.92, 2, False, 55),
        'device': LineStats(14, 65, 4.0, -90, 0.5, 0.5, 6.5, False, 5),
        'manual_review': LineStats(30, 50, 1.5, -95, 0.5, 0.5, 2, False, 10),
    }
    for expected, stats in cases.items():
        assert diagnose(stats).cause == expected


def test_missing_columns_rejected():
    towers, customers, _, _ = generate(600)
    with pytest.raises(ValueError):
        analyze(customers.drop(columns=['rsrp_dbm']), towers)


def test_runs_without_labels_using_rules():
    towers, customers, _, _ = generate(1500)
    a = analyze(customers, towers)
    assert a.diag_method == 'rules'
    assert 'sadaSilent' not in a.kpi
    assert a.kpi['silent'] > 0
