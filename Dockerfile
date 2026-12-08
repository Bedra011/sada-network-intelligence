FROM node:20-slim AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY next.config.mjs tsconfig.json ./
COPY src ./src
COPY public ./public
RUN SADA_EXPORT=1 npx next build

FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 SADA_CACHE_PATH=/app/cache/context.pkl
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY models ./models
COPY backend ./backend
COPY scripts ./scripts
COPY data ./data
RUN python scripts/generate_demo_data.py && python scripts/build_cache.py
COPY --from=web /app/out ./out
EXPOSE 8000
CMD ["sh", "-c", "uvicorn backend.app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
