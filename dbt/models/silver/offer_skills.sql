/*
  silver.offer_skills — compétences citées par chaque offre (tâche 4.3, version dictionnaire).

  Entrée : silver.offers (titre + description) + seeds.skill_rules (le dictionnaire)
  Sortie : une ligne par (offre, compétence trouvée), avec l'endroit où elle a été trouvée.

  Méthode : titre et description sont mis en minuscules et sans accents, puis chaque motif du
  dictionnaire est testé. Une offre peut citer plusieurs compétences, ou aucune.

  Limites : Adzuna tronque la description à ~500 caractères ; une compétence absente ici peut
  être demandée plus loin dans l'annonce. Le titre sert aussi au classement par métier :
  `in_title` permet de mesurer cet effet.

  `extractor` vaut 'dictionary' ; l'extraction par LLM (tâches 4.1 à 4.3) ajoutera ses
  propres lignes avec 'llm', pour comparer les deux méthodes.
*/

with offers as (

    select
        offer_key,
        lower(strip_accents(coalesce(title, '')))       as title_norm,
        lower(strip_accents(coalesce(description, ''))) as description_norm
    from {{ ref('offers') }}

),

matches as (

    select
        o.offer_key,
        k.skill,
        regexp_matches(o.title_norm, k.pattern)       as in_title,
        regexp_matches(o.description_norm, k.pattern) as in_description
    from offers as o
    cross join {{ ref('skill_rules') }} as k

)

select
    offer_key,
    skill,
    in_title,
    in_description,
    'dictionary' as extractor
from matches
where in_title or in_description
