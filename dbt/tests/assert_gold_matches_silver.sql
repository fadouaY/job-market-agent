-- Aucune offre perdue ni comptée deux fois entre silver et gold (0 ligne attendue).
with gold as (
    select
        sum(n_offers) as n,
        sum(n_internships + n_apprenticeships + n_jobs) as n_parts
    from {{ ref('offers_by_role_month') }}
),

silver as (
    select count(*) as n from {{ ref('offer_roles') }} where is_relevant
)

select gold.n as gold_n, gold.n_parts, silver.n as silver_n
from gold, silver
where gold.n <> silver.n or gold.n_parts <> silver.n
