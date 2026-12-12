/*
  gold.offers_by_role_month — nombre d'offres data/IA par métier et par mois de publication.

  Entrée : silver.offers (date) + silver.offer_roles (métier, stage, alternance)
  Sortie : une ligne par (métier, mois).

  Attention : c'est le nombre d'offres COLLECTÉES. Tant que la collecte a des trous, un écart
  entre deux mois ne dit rien du marché (voir n_days_covered).
*/

with relevant as (

    select
        r.role_family,
        r.is_internship,
        r.is_apprenticeship,
        o.published_at::date                      as published_on,
        date_trunc('month', o.published_at)::date as month
    from {{ ref('offers') }} as o
    join {{ ref('offer_roles') }} as r
        on o.offer_key = r.offer_key
    where r.is_relevant

),

coverage as (

    select month, count(distinct published_on) as n_days_covered
    from relevant
    group by month

)

select
    v.role_family,
    v.month,
    count(*)                                                          as n_offers,
    count(*) filter (v.is_internship)                                 as n_internships,
    count(*) filter (v.is_apprenticeship and not v.is_internship)     as n_apprenticeships,
    count(*) filter (not v.is_internship and not v.is_apprenticeship) as n_jobs,
    any_value(c.n_days_covered)                                       as n_days_covered
from relevant as v
join coverage as c
    on v.month = c.month
group by v.role_family, v.month
