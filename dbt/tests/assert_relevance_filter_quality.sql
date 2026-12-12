-- Garde-fou : la requête renvoie une ligne (donc le test échoue) si la précision ou le
-- rappel du filtre de pertinence passe sous 95 % sur l'échantillon annoté à la main.
select *
from {{ ref('role_classification_metrics') }}
where precision < 0.95 or recall < 0.95
