import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA_SOURCE = os.environ.get('SADA_DATA_SOURCE', 'demo')
DATA_DIR = Path(os.environ.get('SADA_DATA_DIR', ROOT / 'data'))
INFRASTRUCTURE_PATH = Path(os.environ.get('SADA_INFRASTRUCTURE_PATH', DATA_DIR / 'real' / 'infrastructure' / 'riyadh-communication-towers.csv'))
MIN_GROUP_SIZE = int(os.environ.get('SADA_MIN_GROUP_SIZE', '30'))
CUSTOMER_LEVEL_ENABLED = os.environ.get('SADA_CUSTOMER_LEVEL', 'false').lower() == 'true'
ALLOWED_ORIGINS = [o.strip() for o in os.environ.get('SADA_ALLOWED_ORIGINS', 'http://localhost:3000').split(',') if o.strip()]
FRONTEND_DIR = Path(os.environ.get('SADA_FRONTEND_DIR', ROOT / 'out'))
CACHE_PATH = Path(os.environ['SADA_CACHE_PATH']) if os.environ.get('SADA_CACHE_PATH') else None
