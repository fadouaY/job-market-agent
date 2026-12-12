/*
  silver.offer_roles — famille de métier et pertinence de chaque offre (tâches 2.3 et 2.4).

  Entrée : silver.offers (le titre) + seeds.role_rules (les règles, dans un CSV versionné)
  Sortie : une ligne par offre : role_family, is_relevant, la règle qui a décidé,
           et des indicateurs stage / alternance.

  Méthode : le titre est normalisé (minuscules, sans accents), puis comparé aux règles
  par ordre de priorité croissante. La première règle qui correspond décide ; si aucune
  ne correspond, l'offre est « Hors sujet ».
*/

with offers as (

    select
        offer_key,
        lower(strip_accents(title)) as title_norm
    from {{ ref('offers') }}

),

first_match as (

    select
        o.offer_key,
        r.role_family,
        r.priority,
        r.pattern
    from offers as o
    join {{ ref('role_rules') }} as r
        on regexp_matches(o.title_norm, r.pattern)
    qualify row_number() over (partition by o.offer_key order by r.priority) = 1

)

select
    o.offer_key,
    coalesce(m.role_family, 'Hors sujet')                 as role_family,
    coalesce(m.role_family, 'Hors sujet') <> 'Hors sujet' as is_relevant,
    m.priority                                            as matched_priority,
    m.pattern                                             as matched_rule,
    regexp_matches(o.title_norm, '\bstages?\b|stagiaire|\binterns?\b|internship|fin d.etudes')
                                                          as is_internship,
    regexp_matches(o.title_norm, 'alternan|apprenti')     as is_apprenticeship
from offers as o
left join first_match as m
    on o.offer_key = m.offer_key
