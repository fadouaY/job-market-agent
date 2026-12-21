/*
  gold.skills_by_role — compétences les plus citées par métier (tâche 4.5), base de la roadmap.

  Entrée : silver.offer_skills + silver.offer_roles + silver.offers + seeds.skill_rules
  Sortie : une ligne par (métier, compétence) : nombre d'annonces qui la citent, effectifs de
           référence et deux parts.

  Choix :
  - Offres data/IA uniquement, stages et alternances compris (portes d'entrée en reconversion).
  - Une même annonce republiée (même entreprise, titre et description) compte une seule fois :
    l'unité de comptage est l'« annonce », pas l'offre collectée.
  - Méthode 'dictionary' seulement : l'extraction par LLM aura sa propre comparaison.
  - Deux parts : parmi les annonces qui citent au moins une compétence (la description
    tronquée en cache souvent), et parmi toutes les annonces du métier.
  - `level` vient du seed : c'est un choix pédagogique, pas un résultat statistique.
*/

with postings as (

    select
        r.role_family,
        o.offer_key,
        md5(
            coalesce(o.company, '') || '|' || coalesce(o.title, '') || '|'
            || coalesce(o.description, '')
        ) as posting_id
    from {{ ref('offers') }} as o
    join {{ ref('offer_roles') }} as r
        on o.offer_key = r.offer_key
    where r.is_relevant

),

role_totals as (

    select role_family, count(distinct posting_id) as n_role_offers
    from postings
    group by role_family

),

posting_skills as (

    select distinct
        p.role_family,
        p.posting_id,
        s.skill
    from postings as p
    join {{ ref('offer_skills') }} as s
        on p.offer_key = s.offer_key
    where s.extractor = 'dictionary'

),

with_skills as (

    select role_family, count(distinct posting_id) as n_role_offers_with_skills
    from posting_skills
    group by role_family

),

skill_counts as (

    select role_family, skill, count(*) as n_offers
    from posting_skills
    group by role_family, skill

)

select
    c.role_family,
    c.skill,
    k.category,
    k.level,
    c.n_offers,
    t.n_role_offers,
    w.n_role_offers_with_skills,
    round(c.n_offers / w.n_role_offers_with_skills, 3) as share_of_offers_with_skills,
    round(c.n_offers / t.n_role_offers, 3)             as share_of_all_offers,
    w.n_role_offers_with_skills < 20                    as is_small_sample
from skill_counts as c
join role_totals as t
    on c.role_family = t.role_family
join with_skills as w
    on c.role_family = w.role_family
join {{ ref('skill_rules') }} as k
    on c.skill = k.skill
