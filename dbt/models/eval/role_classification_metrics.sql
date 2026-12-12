/*
  eval.role_classification_metrics — qualité du filtre de pertinence, en une ligne.

  précision = parmi les offres gardées, part vraiment data/IA     (bruit restant)
  rappel    = parmi les offres vraiment data/IA, part gardée      (offres perdues)
*/

with e as (select * from {{ ref('role_classification_errors') }})

select
    count(*)                                                              as n_labelled,
    count(*) filter (relevance_verdict = 'vrai positif')                  as true_positives,
    count(*) filter (relevance_verdict = 'faux positif (bruit gardé)')    as false_positives,
    count(*) filter (relevance_verdict = 'faux négatif (offre perdue)')   as false_negatives,
    round(true_positives / nullif(true_positives + false_positives, 0), 3) as precision,
    round(true_positives / nullif(true_positives + false_negatives, 0), 3) as recall,
    round(avg(role_correct::int) filter (expected_relevant), 3)           as role_accuracy
from e
