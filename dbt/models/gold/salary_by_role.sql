/*
  gold.salary_by_role — rémunération par métier, une ligne par (métier, type de rémunération).

  Entrée : silver.offer_salaries + silver.offer_roles
  Sortie : nombre d'offres, médiane et quartiles.

  Offres data/IA uniquement, hors stages et alternances. Salaires annuels et tarifs
  journaliers ne sont jamais mélangés. Médiane plutôt que moyenne : elle résiste aux extrêmes.
*/

with amounts as (

    select
        r.role_family,
        case when s.salary_unit = 'day' then 'daily_rate' else 'annual_salary' end as pay_type,
        coalesce(s.daily_rate, s.annual_salary) as amount
    from {{ ref('offer_salaries') }} as s
    join {{ ref('offer_roles') }} as r
        on s.offer_key = r.offer_key
    where r.is_relevant
      and not r.is_internship
      and not r.is_apprenticeship
      and s.salary_unit <> 'unknown'

)

select
    role_family,
    pay_type,
    count(*)                            as n_offers,
    round(quantile_cont(amount, 0.25))  as p25,
    round(median(amount))               as median,
    round(quantile_cont(amount, 0.75))  as p75,
    count(*) < 20                       as is_small_sample
from amounts
group by role_family, pay_type
