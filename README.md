# Pivot

[![CI](https://github.com/fadouaY/job-market-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/fadouaY/job-market-agent/actions/workflows/ci.yml)
[![Collecte quotidienne](https://github.com/fadouaY/job-market-agent/actions/workflows/daily.yml/badge.svg)](https://github.com/fadouaY/job-market-agent/actions/workflows/daily.yml)

**Pivot** aide à se reconvertir vers les métiers de l'IA et de la data : salaires, offres et
compétences à apprendre, d'après le marché réel. Site : https://job-market-agent-vqys.onrender.com

Observatoire du marché de l'emploi **IA & Data** en France : un pipeline de données qui collecte
les offres d'emploi depuis des API publiques, puis un agent IA capable de répondre à des
questions comme *« Quelles compétences sont les plus demandées pour un AI Engineer ce trimestre ? »*

Projet 100 % basé sur des outils et API **gratuits** et des sources **légales et documentées**.

## Architecture (en construction)

```
 API Adzuna ─► Ingestion ─► Bronze (JSON brut) ─► Silver (normalisé) ─► Gold (analytique)
               (Python)        DuckDB               dbt                    dbt
                                                                            │
                                         Agent IA (SQL + RAG) ◄─────────────┘
```

| Étape | Statut |
|---|---|
| 1. Ingestion incrémentale et idempotente (Adzuna) | ✅ |
| 2. Modélisation bronze / silver / gold avec dbt | ✅ |
| 3. Orchestration (Dagster) et tests de qualité | ⏳ |
| 4. Extraction des compétences par LLM | ⏳ |
| 5. Recherche sémantique (embeddings, pgvector) | ⏳ |
| 6. Agent (SQL, recherche, graphiques) | ⏳ |
| 7. Évaluations automatiques | ⏳ |
| 8. API (FastAPI), interface React, Docker, CI | ⏳ |
| Bonus. Fine-tuning d'un petit modèle (Unsloth) | ⏳ |

## Démarrage

Prérequis : [uv](https://docs.astral.sh/uv/).

```bash
uv sync                      # crée l'environnement et installe les dépendances
cp .env.example .env         # puis remplis tes clés d'API
uv run jm ingest --days 1    # collecte les offres des dernières 24 h
uv run jm stats              # résumé de ce qui est stocké
uv run dbt build --project-dir dbt --profiles-dir dbt   # construit silver/gold + tests
uv run pytest                # tests (aucune clé nécessaire, les API sont simulées)
```

## Choix techniques

- **Bronze = JSON brut, jamais modifié.** Si une transformation est fausse, on peut tout
  recalculer sans rappeler les API.
- **Ingestion idempotente.** Chaque offre est identifiée par `(source, id, hash du contenu)` :
  relancer une collecte ne crée pas de doublons, mais une offre modifiée est historisée.
- **Ingestion incrémentale.** Chaque exécution est journalisée dans `ingestion_runs` ;
  la suivante reprend là où la précédente s'est arrêtée (*watermark*), mot-clé par mot-clé. Une
  fenêtre tronquée par la limite d'appels est signalée, et redemandée à la collecte suivante.
- **Interface commune aux sources** (`JobSource`). Ajouter une source ne touche ni au
  stockage ni à l'orchestration.
- **Une seule source pour l'instant : Adzuna.** L'API « Offres d'emploi » de France Travail
  n'est plus en accès libre (licence requise) ; LinkedIn et Welcome to the Jungle interdisent
  le scraping. Données d'offres : [Adzuna](https://www.adzuna.fr).
- **Transformations en SQL avec dbt.** Chaque table silver/gold est un `SELECT` versionné, testé
  (unicité, valeurs nulles, cohérence) et relié aux autres par `ref()`.
- **Retries avec backoff exponentiel** sur les erreurs temporaires (429, 5xx).
