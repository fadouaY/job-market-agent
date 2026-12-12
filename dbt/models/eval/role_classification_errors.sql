/*
  eval.role_classification_errors — compare la classification par règles à l'annotation
  manuelle (seed relevance_labels). Une ligne par offre annotée, avec le verdict.
*/

select
    l.offer_key,
    l.title,
    l.expected_role,
    r.role_family                       as predicted_role,
    l.expected_role <> 'Hors sujet'     as expected_relevant,
    r.is_relevant                       as predicted_relevant,
    r.matched_rule,
    l.note,
    case
        when (l.expected_role <> 'Hors sujet') and r.is_relevant then 'vrai positif'
        when (l.expected_role = 'Hors sujet') and not r.is_relevant then 'vrai négatif'
        when r.is_relevant then 'faux positif (bruit gardé)'
        else 'faux négatif (offre perdue)'
    end                                 as relevance_verdict,
    l.expected_role = r.role_family     as role_correct
from {{ ref('relevance_labels') }} as l
join {{ ref('offer_roles') }} as r
    on l.offer_key = r.offer_key
