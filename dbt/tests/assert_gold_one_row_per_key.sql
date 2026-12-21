-- Une seule ligne par clé dans chaque table gold (0 ligne attendue).
select 'salary_by_role' as table_name, role_family, pay_type as key_part
from {{ ref('salary_by_role') }}
group by all having count(*) > 1
union all
select 'offers_by_role_month', role_family, month::varchar
from {{ ref('offers_by_role_month') }}
group by all having count(*) > 1
union all
select 'skills_by_role', role_family, skill
from {{ ref('skills_by_role') }}
group by all having count(*) > 1
