-- Test « singulier » : la requête doit renvoyer 0 ligne.
-- Une offre dont le salaire minimum dépasse le maximum signale une erreur de parsing.
select offer_key, salary_min, salary_max
from {{ ref('offers') }}
where salary_min > salary_max
