# Image du site en ligne (Render) : le front React compilé + l'API FastAPI.
#
# Au démarrage, le conteneur récupère la base depuis le dataset privé Hugging Face (`jm pull`,
# jeton HF_TOKEN en lecture seule, fourni par les secrets de l'hébergeur), puis lance le serveur
# sur le port donné par l'hébergeur (`PORT`), 8000 par défaut.

# 1. Compiler le front
FROM node:22-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# 2. L'application Python
FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.13 /uv /usr/local/bin/uv

# Un utilisateur sans droits d'administration exécute l'application.
RUN useradd -m -u 1000 user
USER user
ENV HOME=/home/user \
    PATH=/home/user/app/.venv/bin:$PATH \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy
WORKDIR /home/user/app

# Les dépendances d'abord (couche gardée en cache tant que uv.lock ne change pas), puis le code.
COPY --chown=user pyproject.toml uv.lock README.md ./
RUN uv sync --locked --no-dev --no-install-project
COPY --chown=user src ./src
RUN uv sync --locked --no-dev
COPY --chown=user --from=web /web/dist ./web/dist

ENV WEB_DIST=/home/user/app/web/dist \
    DUCKDB_PATH=/home/user/app/data/warehouse.duckdb
EXPOSE 8000
CMD ["sh", "-c", "jm pull && exec uvicorn job_market.api.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
