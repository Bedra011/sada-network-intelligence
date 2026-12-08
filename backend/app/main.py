import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from . import config, state
from .routes import areas, customers, dashboard, data_sources, diagnostics, infrastructure, network, predictions, reports, system



def warm_up():
    try:
        state.context()
    except Exception:
        pass


@asynccontextmanager
async def lifespan(_: FastAPI):
    threading.Thread(target=warm_up, daemon=True).start()
    yield


app = FastAPI(title='Sada Network Intelligence API', version='1.0.0', lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_methods=['GET', 'POST'],
    allow_headers=['*'],
)


@app.exception_handler(state.DataUnavailable)
async def data_unavailable(_: Request, exc: state.DataUnavailable):
    return JSONResponse(status_code=503, content={'detail': f'مصدر البيانات "{config.DATA_SOURCE}" غير جاهز: {exc}'})


@app.exception_handler(ValueError)
async def invalid_data(_: Request, exc: ValueError):
    return JSONResponse(status_code=422, content={'detail': str(exc)})


for module in (system, dashboard, areas, infrastructure, network, diagnostics, predictions, reports, data_sources, customers):
    app.include_router(module.router)

if config.FRONTEND_DIR.is_dir():
    app.mount('/', StaticFiles(directory=config.FRONTEND_DIR, html=True), name='frontend')
