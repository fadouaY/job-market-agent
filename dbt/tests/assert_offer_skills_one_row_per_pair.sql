-- Une seule ligne par (offre, compétence, méthode), et au moins un endroit où elle a été trouvée.
-- Le test échoue s'il renvoie des lignes.

select offer_key, skill, extractor, count(*) as n_rows
from {{ ref('offer_skills') }}
group by all
having count(*) > 1

union all

select offer_key, skill, extractor, 0 as n_rows
from {{ ref('offer_skills') }}
where not (in_title or in_description)
