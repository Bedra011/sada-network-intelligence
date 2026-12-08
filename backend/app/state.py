import pickle
import threading
from dataclasses import dataclass
from datetime import datetime, timezone
from functools import lru_cache

import pandas as pd

from models import Analysis, analyze
from models.aggregate import aggregate_areas
from models.infrastructure import load_sites, quality_report

from . import config


class DataUnavailable(Exception):
    pass


@dataclass
class Context:
    analysis: Analysis
    areas: list[dict]
    sites: pd.DataFrame
    quality: dict
    source: str
    generated_at: str
    infrastructure_updated_at: str | None


def read_required(path):
    if not path.exists():
        raise DataUnavailable(f'{path.name} غير موجود في {path.parent}')
    return pd.read_csv(path)


def iso_mtime(path) -> str | None:
    if not path.exists():
        return None
    return datetime.fromtimestamp(path.stat().st_mtime, tz=timezone.utc).isoformat()


@lru_cache(maxsize=2)
def get_context(source: str, min_group: int) -> Context:
    folder = config.DATA_DIR / source
    customers = read_required(folder / 'customers.csv')
    towers = read_required(folder / 'towers.csv')
    areas = read_required(folder / 'areas.csv')
    labels_path = folder / 'labels.csv'
    labels = pd.read_csv(labels_path) if labels_path.exists() else None
    if not config.INFRASTRUCTURE_PATH.exists():
        raise DataUnavailable(f'ملف مواقع الأبراج غير موجود: {config.INFRASTRUCTURE_PATH.name}')
    sites = load_sites(config.INFRASTRUCTURE_PATH)
    analysis = analyze(customers, towers, labels)
    analysis.tower_site_id = towers.sort_values('tower_id')['site_id'].to_numpy(int) if 'site_id' in towers.columns else None
    return Context(
        analysis=analysis,
        areas=aggregate_areas(analysis, areas.sort_values('area_id'), min_group),
        sites=sites,
        quality=quality_report(sites),
        source=source,
        generated_at=iso_mtime(folder / 'customers.csv') or '',
        infrastructure_updated_at=iso_mtime(config.INFRASTRUCTURE_PATH),
    )


_lock = threading.Lock()
_loaded: Context | None = None


def load_cached() -> Context | None:
    path = config.CACHE_PATH
    if path is None or not path.exists():
        return None
    with path.open('rb') as f:
        ctx = pickle.load(f)
    if ctx.source != config.DATA_SOURCE:
        return None
    return ctx


def save_cache(ctx: Context) -> None:
    path = config.CACHE_PATH
    if path is None:
        raise RuntimeError('SADA_CACHE_PATH غير محدد')
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('wb') as f:
        pickle.dump(ctx, f)


def context() -> Context:
    global _loaded
    if _loaded is not None:
        return _loaded
    with _lock:
        if _loaded is None:
            _loaded = load_cached() or get_context(config.DATA_SOURCE, config.MIN_GROUP_SIZE)
        return _loaded


def analysis() -> Analysis:
    return context().analysis


def areas() -> list[dict]:
    return context().areas


def area_names() -> list[str]:
    return [a['name'] for a in context().areas]
