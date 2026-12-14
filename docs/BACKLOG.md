# Backlog

Chaque tâche indique ce qu'elle **prend en entrée**, ce qu'elle **produit**, et le critère qui
permet de dire qu'elle est **terminée**. Les étapes s'enchaînent : la sortie de l'une est l'entrée
de la suivante.

Statuts : ✅ fait · 🔄 en cours · ⏳ à faire

```
1 Ingestion ─► 2 dbt ─► 3 Dagster ─► 4 LLM ─► 5 Embeddings ─► 6 Agent ─► 7 Évals ─► 8 Appli ─► Bonus
```

---

## Étape 1 — Ingestion (couche bronze)

| ID | Statut | Tâche |
|---|---|---|
| 1.0 | ✅ | Ingestion Adzuna idempotente, versionnée et incrémentale |
| 1.1 | ✅ | Enregistrer le mot-clé qui a trouvé chaque offre |
| 1.2 | ✅ | Exclure les champs volatils du hash de version |
| 1.3 | 🔄 | Mesurer le bruit par mot-clé et ajuster la liste |
| 1.4 | ✅ | Garantir une collecte complète malgré le plafond de pages |
| 1.5 | ⏳ | Base en ligne (MotherDuck, à tester ; sinon fichier privé Hugging Face) |
| 1.6 | ⏳ | Collecte quotidienne avec GitHub Actions, sans PC allumé |

### 1.1 — Enregistrer le mot-clé qui a trouvé chaque offre
Aujourd'hui, une offre trouvée par plusieurs mots-clés n'est rattachée qu'au premier.
- **Entrée :** les résultats d'Adzuna pour chaque mot-clé.
- **Sortie :** table `bronze.offer_keyword_matches (source, source_id, keyword, first_seen_at, run_id)`,
  une ligne par couple (offre, mot-clé). `bronze.raw_offers` ne change pas.
- **Terminé quand :** une offre trouvée par 2 mots-clés donne 1 ligne dans `raw_offers` et 2 dans
  `offer_keyword_matches` ; relancer la collecte n'ajoute rien ; les 532 offres existantes sont
  rattachées à leurs mots-clés (recollecte sur 12 jours).
- **Résultat (2026-12-09) :** recollecte sur 12 jours → 1 830 offres. 513 offres du 28/11 restent
  sans mot-clé : le plafond de 5 pages par mot-clé ne permet pas de remonter aussi loin (voir 1.4).

### 1.2 — Exclure les champs volatils du hash de version
Les champs Adzuna `adref` (jeton JWT) et `redirect_url` (paramètre de session `se=`) changent d'une
requête à l'autre, même si l'offre ne change pas. Inclus dans le hash, il ferait croire à une nouvelle version de l'offre à chaque collecte.
- **Entrée :** le JSON brut d'une offre.
- **Sortie :** un `payload_hash` calculé sans les champs déclarés volatils par le connecteur. Le JSON
  stocké reste complet.
- **Terminé quand :** la même offre avec un `adref` différent ne crée pas de nouvelle version ; les
  hash des offres déjà stockées sont recalculés.

### 1.3 — Mesurer le bruit par mot-clé
- **Entrée :** `offer_keyword_matches` + titres des offres.
- **Sortie :** pour chaque mot-clé, nombre d'offres et part hors sujet ; liste de mots-clés ajustée.
- **Terminé quand :** les mots-clés qui ramènent surtout du bruit sont retirés ou reformulés, et le
  choix est documenté.
- **Mesure du 2026-12-09** (bruit = titre sans aucun terme data/IA) :

  | Mot-clé | Offres | % bruit |
  |---|---|---|
  | intelligence artificielle | 248 | 65 % |
  | machine learning | 250 | 37 % |
  | LLM | 249 | 32 % |
  | data scientist | 250 | 13 % |
  | MLOps | 201 | 11 % |
  | data engineer | 250 | 8 % |
  | data analyst | 250 | 8 % |

- **Décision (2026-12-09) : on garde les 7 mots-clés.** « intelligence artificielle » a 65 % de bruit,
  mais 34 de ses offres pertinentes ne sont trouvées par aucun autre mot-clé (postes IA rédigés en
  français). Le bruit est filtré en silver (2.3). Des formulations plus précises pourront être
  testées plus tard, en mesurant à la fois le bruit et les offres uniques perdues.

### 1.4 — Collecte complète malgré le plafond de pages
**Mise à jour du 2026-12-12 :** « intelligence artificielle » a rempli ses 5 pages avec environ 3 h
d'offres. Une collecte quotidienne ne suffit pas pour ce mot-clé. À traiter avant Dagster (étape 3).

Adzuna renvoie au plus 50 offres par page, et on limite à 5 pages par mot-clé pour préserver le quota
gratuit. Six mots-clés sur sept atteignent ce plafond de 250 : les offres plus anciennes de la
fenêtre ne sont pas collectées. Une collecte quotidienne reste sous le plafond pour la plupart des
mots-clés, sauf « intelligence artificielle » (~250 offres en un seul jour).
- **Entrée :** la fenêtre de collecte et le quota.
- **Sortie :** un indicateur « fenêtre tronquée » enregistré dans `ingestion_runs`, et une collecte
  planifiée assez fréquente (étape 3) pour rester sous le plafond.
- **Terminé quand :** une collecte tronquée est visible dans les journaux au lieu d'être silencieuse.
- **Volume mesuré (2026-12-12), offres par jour :** intelligence artificielle 746, LLM 145, machine
  learning 113, data scientist 78, data engineer 76, data analyst 74, MLOps 38.
- **Réalisé (2026-12-12) :** limite portée à 20 pages ; table `bronze.keyword_coverage` ; date de
  reprise par mot-clé, calculée sur les fenêtres complètes et sans trou ; statut `partial` et
  avertissement quand une fenêtre est tronquée ; option `--max-pages` pour un rattrapage. Les
  messages d'erreur HTTP ne contiennent plus l'URL complète, donc plus la clé.
- **Limite connue :** la collecte du 12/12 à 07:38 (avant ce correctif) est tronquée pour
  « intelligence artificielle » et « LLM ». Rattrapage : `jm ingest --days 3 --max-pages 40`.

### 1.5 — Base en ligne
- **Entrée :** `data/warehouse.duckdb`.
- **Sortie :** la même base, accessible depuis le PC et depuis GitHub Actions, jamais publique.
- **Terminé quand :** `jm ingest` et `dbt build` passent sur la base en ligne, avec les mêmes totaux.

### 1.6 — Collecte quotidienne avec GitHub Actions
- **Entrée :** un horaire, et les clés dans les Secrets GitHub.
- **Sortie :** `jm ingest` puis `dbt build` chaque jour, sans PC allumé.
- **Terminé quand :** deux exécutions planifiées de suite réussissent, sans clé dans les journaux.

---

## Étape 2 — Modélisation avec dbt (silver, gold)

| ID | Statut | Tâche |
|---|---|---|
| 2.1 | ✅ | Installer et configurer dbt-duckdb |
| 2.2 | ✅ | `silver.offers` : une ligne propre par offre |
| 2.3 | ✅ | Filtrer les offres hors sujet (`is_relevant`) |
| 2.4 | ✅ | Normaliser les métiers (`role_family`) |
| 2.4b | ⏳ | Améliorer l'exactitude du métier (88 % → 95 %) |
| 2.5 | ✅ | Tests de qualité dbt |
| 2.6 | ✅ | Premières tables gold (volumes, salaires) |
| 2.7 | ⏳ | Repérer les annonces republiées |
| 2.8 | ⏳ | Repérer les stages dont le titre ne dit pas « stage » |

### 2.1 — Installer et configurer dbt
- **Entrée :** `data/warehouse.duckdb`.
- **Sortie :** un projet `dbt/` qui lit `bronze` et écrit dans les schémas `silver` et `gold`.
- **Terminé quand :** `dbt debug` et un premier `dbt build` passent.

### 2.2 — `silver.offers`
- **Entrée :** `bronze.raw_offers` (JSON, plusieurs versions possibles par offre).
- **Sortie :** une ligne par offre, dernière version uniquement : titre, entreprise, région,
  département, date de publication, salaires min/max, type de contrat, description, URL.
  `"Unknown"` devient `NULL`, les champs techniques (`__CLASS__`, `adref`) disparaissent.
- **Terminé quand :** clé `(source, offer_id)` unique et non nulle, dates typées.

### 2.3 — Filtrer le hors-sujet
- **Entrée :** `silver.offers`.
- **Sortie :** colonne `is_relevant` calculée par règles sur le titre (environ 58 % de bruit mesuré
  le 2026-12-09, dont 199 offres d'un seul annonceur).
- **Terminé quand :** un échantillon vérifié à la main donne moins de 5 % d'erreurs.
- **Réalisé (2026-12-09) :** `silver.offer_roles`, règles dans la seed `role_rules.csv`, stages et
  alternances signalés (`is_internship`, `is_apprenticeship`) mais gardés. Mesure sur 150 offres
  annotées (`relevance_labels.csv`) : **précision 98,9 %, rappel 97,9 %**. Un test dbt échoue si
  l'une passe sous 95 %. Les annotations sont à relire par Fadoua.

### 2.4 — Normaliser les métiers
- **Entrée :** titres bruts (« Data Engineer H/F », « Ingénieur Data Senior »…).
- **Sortie :** colonne `role_family` : Data Engineer, Data Scientist, ML Engineer, AI Engineer,
  Data Analyst, Autre data/IA.
- **Terminé quand :** chaque offre pertinente a une famille, règles documentées.
- **Réalisé :** exactitude du métier 88,5 % sur l'échantillon (erreurs surtout sur les architectes,
  « Data Ops », « Data Ingénieur / BI » et les titres hybrides).

### 2.4b — Améliorer l'exactitude du métier
- **Entrée :** les 9 erreurs de métier de `eval.role_classification_errors`.
- **Sortie :** règles corrigées (ex. famille dédiée aux architectes, « data ops », « data ingénieur »).
- **Terminé quand :** exactitude ≥ 95 %, vérifiée sur un **second échantillon neuf** (les règles
  corrigées en regardant le premier échantillon y seraient sur-ajustées).

### 2.5 — Tests de qualité dbt
- **Entrée :** tables silver.
- **Sortie :** tests `unique`, `not_null`, `accepted_values`, cohérence salaire min ≤ max.
- **Terminé quand :** `dbt test` passe et échoue bien sur une donnée volontairement fausse.

### 2.6 — Premières tables gold
- **Entrée :** `silver.offers`.
- **Sortie :** `gold.offers_by_role_month` (volumes) et `gold.salary_by_role` (salaires).
- **Terminé quand :** les chiffres correspondent à une requête faite à la main sur silver.
- **Réalisé (2026-12-12) :** l'unité des salaires est déduite de l'ordre de grandeur dans
  `silver.offer_salaries`. Salaires annuels et tarifs journaliers restent séparés. Chiffres
  recalculés en Python : aucun écart.
- **Limite :** les volumes sont ceux des offres collectées. Pas de comparaison entre mois tant que
  la collecte a des trous (`n_days_covered`).

### 2.7 — Repérer les annonces republiées
- **Entrée :** `silver.offers`. Environ 130 offres data/IA partagent titre, entreprise et région
  avec une autre.
- **Sortie :** un indicateur de doublon probable, sans supprimer d'offre.
- **Terminé quand :** un échantillon relu à la main distingue republications et vrais postes.

### 2.8 — Repérer les stages dont le titre ne dit pas « stage »
- **Entrée :** offres à salaire très bas, ex. « IA Générative & TAL… » à 15 000 €/an.
- **Sortie :** `is_internship` complété par la description (règles, ou LLM à l'étape 4).
- **Terminé quand :** ces offres ne comptent plus dans `gold.salary_by_role`.

---

## Étape 3 — Orchestration avec Dagster

| ID | Statut | Tâche |
|---|---|---|
| 3.1 | ⏳ | Déclarer ingestion + modèles dbt comme assets |
| 3.2 | ⏳ | Planification quotidienne |
| 3.3 | ⏳ | Contrôles qualité et alertes |

- **3.1 — Entrée :** l'ingestion Python et le projet dbt. **Sortie :** un graphe d'assets visible
  dans l'interface Dagster (bronze → silver → gold). **Terminé quand :** un clic matérialise tout.
- **3.2 — Entrée :** un horaire. **Sortie :** le pipeline tourne seul chaque jour.
  **Terminé quand :** deux exécutions planifiées réussies d'affilée.
- **3.3 — Entrée :** les tables produites. **Sortie :** contrôles (ex. « 0 offre aujourd'hui »,
  « plus de 80 % hors sujet »). **Terminé quand :** un contrôle échoue visiblement sur un cas simulé.

---

## Étape 4 — Extraction des compétences par LLM

| ID | Statut | Tâche |
|---|---|---|
| 4.1 | ⏳ | Couche d'abstraction LLM (LiteLLM : Gemini / Ollama) |
| 4.2 | ⏳ | Schéma d'extraction validé par Pydantic |
| 4.3 | ⏳ | Extraction par lots, incrémentale |
| 4.4 | ⏳ | Référentiel de compétences (normalisation) |
| 4.5 | ⏳ | `gold.skills_by_role` |

- **4.1 — Entrée :** un prompt. **Sortie :** une réponse de Gemini (gratuit) ou d'Ollama (local),
  sans changer le code appelant. **Terminé quand :** les deux fournisseurs répondent au même appel.
- **4.2 — Entrée :** une description d'offre. **Sortie :** JSON validé
  `{skills, seniority, remote, contract}`. **Terminé quand :** une réponse invalide est rejetée et
  relancée.
- **4.3 — Entrée :** les offres pertinentes pas encore traitées. **Sortie :** `silver.offer_skills`
  (une ligne par offre × compétence) + version du prompt et du modèle. **Terminé quand :** relancer
  ne retraite pas les offres déjà faites.
- **4.4 — Entrée :** « python3 », « Py », « Python ». **Sortie :** « Python ». **Terminé quand :**
  les 50 compétences les plus fréquentes sont normalisées.
- **4.5 — Entrée :** `silver.offer_skills` + `silver.offers`. **Sortie :** part des offres qui
  demandent chaque compétence, par métier et par mois.

---

## Étape 5 — Recherche sémantique

| ID | Statut | Tâche |
|---|---|---|
| 5.1 | ⏳ | Calcul des embeddings (sentence-transformers, local) |
| 5.2 | ⏳ | Stockage vectoriel (pgvector ou extension DuckDB, à décider) |
| 5.3 | ⏳ | Fonction de recherche |

- **5.1 — Entrée :** titre + description. **Sortie :** un vecteur par offre, recalculé seulement
  pour les nouvelles offres.
- **5.2 — Entrée :** les vecteurs. **Sortie :** un index interrogeable. Choix argumenté au début de
  l'étape.
- **5.3 — Entrée :** « poste MLOps en télétravail à Lyon ». **Sortie :** les 10 offres les plus
  proches. **Terminé quand :** les résultats sont pertinents sur 10 requêtes de test.

---

## Étape 6 — Agent (LangGraph)

| ID | Statut | Tâche |
|---|---|---|
| 6.1 | ⏳ | Outil SQL en lecture seule sur gold |
| 6.2 | ⏳ | Outil de recherche sémantique |
| 6.3 | ⏳ | Outil de graphique |
| 6.4 | ⏳ | Graphe de l'agent |

- **6.1 — Entrée :** une question en français. **Sortie :** une requête SQL validée (lecture seule,
  tables autorisées) et son résultat.
- **6.2 — Entrée :** une description de poste. **Sortie :** des offres similaires.
- **6.3 — Entrée :** un tableau de résultats. **Sortie :** une spécification de graphique pour React.
- **6.4 — Entrée :** la question de l'utilisateur. **Sortie :** une réponse qui cite les chiffres
  utilisés. **Terminé quand :** l'agent répond à 10 questions types.

---

## Étape 7 — Évaluations

| ID | Statut | Tâche |
|---|---|---|
| 7.1 | ⏳ | Jeu annoté pour l'extraction (50 offres) |
| 7.2 | ⏳ | Jeu de questions pour l'agent (~30) |
| 7.3 | ⏳ | Traçage avec Langfuse |

- **7.1 — Entrée :** 50 offres annotées à la main. **Sortie :** précision et rappel de l'extraction.
- **7.2 — Entrée :** questions + réponses attendues. **Sortie :** taux de bonnes réponses, taux de
  SQL valide.
- **7.3 — Entrée :** chaque appel LLM. **Sortie :** traces (coût, latence, étapes de l'agent).

---

## Étape 8 — Application

| ID | Statut | Tâche |
|---|---|---|
| 8.1 | ⏳ | API FastAPI (`/chat` en streaming, `/stats`, `/offers`) |
| 8.2 | ⏳ | Interface React (chat + tableau de bord) |
| 8.3 | ⏳ | Docker Compose |
| 8.4 | ⏳ | CI GitHub Actions (tests, ruff, dbt test) |

- **8.1 — Entrée :** requêtes HTTP. **Sortie :** réponses JSON / flux SSE de l'agent.
- **8.2 — Entrée :** l'API. **Sortie :** une page de chat et un tableau de bord avec graphiques.
- **8.3 — Entrée :** le code. **Sortie :** `docker compose up` lance tout.
- **8.4 — Entrée :** chaque push / pull request. **Sortie :** contrôles automatiques verts ou rouges.

---

## Bonus — Fine-tuning avec Unsloth

| ID | Statut | Tâche |
|---|---|---|
| B.1 | ⏳ | Jeu d'entraînement à partir des extractions validées |
| B.2 | ⏳ | Fine-tuning d'un petit modèle (Colab / Kaggle) |
| B.3 | ⏳ | Comparaison avec le LLM généraliste |

- **B.1 — Entrée :** extractions validées de l'étape 4. **Sortie :** paires (offre → JSON attendu).
- **B.2 — Entrée :** un modèle de 1 à 3 milliards de paramètres + les paires. **Sortie :** modèle
  GGUF utilisable dans Ollama.
- **B.3 — Entrée :** le jeu d'évaluation 7.1. **Sortie :** « petit modèle local : X % ; Gemini : Y % ».

---

## Hors périmètre (décisions)

- **France Travail :** API « Offres d'emploi » sous licence, connecteur supprimé le 2026-12-09.
- **LinkedIn, Welcome to the Jungle :** scraping interdit par leurs conditions d'utilisation.
- **Tous les métiers :** périmètre volontairement limité à l'IA et la data (quotas gratuits des
  LLM, évaluation possible, cohérence du positionnement). Élargir = modifier les mots-clés.
