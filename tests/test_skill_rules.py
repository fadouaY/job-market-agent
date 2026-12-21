"""Le dictionnaire des compétences (dbt/seeds/skill_rules.csv) testé sur des phrases d'exemple.

Les motifs sont appliqués par DuckDB, le même moteur que dbt : un motif qui marche ici marche
dans le modèle. Chaque compétence doit avoir au moins un exemple positif ci-dessous.
"""

from pathlib import Path

import duckdb
import pytest

SEED = Path(__file__).parents[1] / "dbt" / "seeds" / "skill_rules.csv"

# Phrase -> compétence qui doit être trouvée.
POSITIVE = {
    "Python": "Maîtrise de Python et de ses librairies",
    "SQL": "Bonne connaissance du SQL",
    "Java": "Développement en Java / Spring",
    "Scala": "Spark en Scala",
    "Git": "Versionnement sur GitLab",
    "Linux": "Environnement Linux",
    "Excel": "Maîtrise d'Excel",
    "Anglais": "Anglais courant",
    "Statistiques": "Solides bases en statistiques",
    "ETL / ELT": "Conception de pipelines ETL",
    "Modélisation de données": "Modélisation des données en étoile",
    "Spark": "Traitements distribués avec PySpark",
    "Airflow": "Orchestration avec Airflow",
    "dbt": "Transformations avec dbt",
    "Kafka": "Flux temps réel avec Kafka",
    "Pandas": "Manipulation de données avec Pandas",
    "PostgreSQL": "Base PostgreSQL",
    "MongoDB": "Stockage MongoDB",
    "NoSQL": "Bases NoSQL",
    "Snowflake": "Entrepôt Snowflake",
    "BigQuery": "Requêtes BigQuery",
    "Databricks": "Plateforme Databricks",
    "AWS": "Déploiement sur AWS",
    "Azure": "Cloud Microsoft Azure",
    "GCP": "Environnement Google Cloud",
    "Docker": "Conteneurisation Docker",
    "Kubernetes": "Orchestration k8s",
    "Terraform": "Infrastructure as code avec Terraform",
    "CI/CD": "Chaînes CI/CD",
    "API REST": "Conception d'APIs",
    "FastAPI": "Services FastAPI",
    "Power BI": "Tableaux de bord Power BI",
    "Tableau": "Outils de dataviz : Power BI ou Tableau",
    "Qlik": "Reporting sous Qlik Sense",
    "Looker": "Dashboards Looker",
    "Machine learning": "Modèles de machine learning",
    "Deep learning": "Réseaux de neurones",
    "scikit-learn": "scikit-learn et XGBoost",
    "PyTorch": "Entraînement avec PyTorch",
    "TensorFlow": "Modèles TensorFlow",
    "NLP": "Traitement automatique du langage",
    "Computer vision": "Vision par ordinateur",
    "MLOps": "Pratiques MLOps et MLflow",
    "IA générative": "Projets d'IA générative",
    "LLM": "Intégration de LLMs",
    "RAG": "Architecture RAG",
    "LangChain": "Agents avec LangGraph",
    "Agents IA": "Conception d'agents IA",
    "Prompt engineering": "Prompt engineering avancé",
    "Hugging Face": "Modèles Hugging Face",
    "Agile / Scrum": "Méthodologie Agile",
}

# Pièges : phrase -> compétence qui ne doit PAS être trouvée.
NEGATIVE = [
    ("Vous suivez le tableau de bord commercial", "Tableau"),
    ("Bases MySQL et NoSQL", "SQL"),
    ("Développement JavaScript", "Java"),
    ("Un parcours excellent", "Excel"),
    ("Le reste de l'équipe", "API REST"),
    ("Un garage automobile", "RAG"),
]


def matches(text: str) -> set[str]:
    sql = """
        SELECT skill
        FROM read_csv(?, header = true, all_varchar = true)
        WHERE regexp_matches(lower(strip_accents(?)), pattern)
    """
    return {row[0] for row in duckdb.execute(sql, [str(SEED), text]).fetchall()}


def all_skills() -> set[str]:
    sql = "SELECT skill FROM read_csv(?, header = true, all_varchar = true)"
    return {row[0] for row in duckdb.execute(sql, [str(SEED)]).fetchall()}


def test_every_skill_has_an_example():
    assert all_skills() == set(POSITIVE)


@pytest.mark.parametrize(("skill", "text"), POSITIVE.items())
def test_positive(skill, text):
    assert skill in matches(text)


@pytest.mark.parametrize(("text", "skill"), NEGATIVE)
def test_negative(text, skill):
    assert skill not in matches(text)
