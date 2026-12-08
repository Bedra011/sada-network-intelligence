import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.app import config, state


def main():
    ctx = state.get_context(config.DATA_SOURCE, config.MIN_GROUP_SIZE)
    state.save_cache(ctx)
    print(f'cached analysis to {config.CACHE_PATH}')


if __name__ == '__main__':
    main()
