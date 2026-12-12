/*
  silver.offer_salaries — unité devinée et montant comparable pour chaque offre avec salaire.

  Entrée : silver.offers (salaires bruts, sans unité) + silver.offer_roles (stage, alternance)
  Sortie : salary_unit (hour, day, month, year, unknown), puis soit un salaire annuel,
           soit un tarif journalier. Jamais les deux : un tarif journalier doit couvrir les
           charges et les jours sans mission, on ne le convertit pas en salaire.

  Méthode : l'unité est déduite de l'ordre de grandeur. Le minimum ET le maximum doivent
  tomber dans la même tranche, sinon l'unité est 'unknown' et l'offre sort des statistiques.
*/

with salaries as (

    select
        o.offer_key,
        coalesce(o.salary_min, o.salary_max) as salary_min,
        coalesce(o.salary_max, o.salary_min) as salary_max,
        r.is_internship or r.is_apprenticeship as is_trainee
    from {{ ref('offers') }} as o
    join {{ ref('offer_roles') }} as r
        on o.offer_key = r.offer_key
    where coalesce(o.salary_min, o.salary_max) is not null

),

with_unit as (

    select
        *,
        (salary_min + salary_max) / 2 as salary_mid,
        case
            -- Sous 11 €/h on serait sous le SMIC : donnée douteuse, donc 'unknown'.
            when salary_min >= 11 and salary_max < 100 then 'hour'
            -- Stage ou alternance : 300 à 1 500 € est une gratification mensuelle, pas un tarif/jour.
            when is_trainee and salary_min >= 300 and salary_max < 10000 then 'month'
            when salary_min >= 300 and salary_max < 1500 then 'day'
            when salary_min >= 1500 and salary_max < 10000 then 'month'
            when is_trainee and salary_min >= 10000 and salary_max <= 250000 then 'year'
            when salary_min >= 15000 and salary_max <= 250000 then 'year'
            else 'unknown'
        end as salary_unit
    from salaries

)

select
    offer_key,
    salary_min,
    salary_max,
    salary_unit,
    case salary_unit
        when 'hour' then salary_mid * 1607  -- durée légale annuelle du travail (35 h)
        when 'month' then salary_mid * 12
        when 'year' then salary_mid
    end as annual_salary,
    case when salary_unit = 'day' then salary_mid end as daily_rate
from with_unit
