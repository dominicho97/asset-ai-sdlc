FROM node:24-bookworm-slim AS frontend-build
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/package.json
RUN npm ci --ignore-scripts
COPY frontend frontend
RUN npm run build

FROM python:3.12-slim-bookworm
COPY --from=ghcr.io/astral-sh/uv:0.11.14 /uv /usr/local/bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev
COPY backend/app backend/app
COPY backend/migrations backend/migrations
COPY alembic.ini .
COPY --from=frontend-build /app/frontend/dist frontend/dist
ENV UV_NO_SYNC=1 PYTHONUNBUFFERED=1
CMD ["sh", "-c", "exec uv run --offline --no-sync python -m uvicorn backend.app.main:app --host 0.0.0.0 --port \"${PORT:-8000}\""]
