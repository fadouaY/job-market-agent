/*
  silver.offers — une ligne propre par offre (dernière version connue).

  Entrée : bronze.raw_offers (JSON brut, éventuellement plusieurs versions par offre)
           bronze.offer_keyword_matches (mots-clés qui ont trouvé chaque offre)
  Sortie : colonnes typées, valeurs manquantes en NULL, sans champs techniques.

  Pas de filtre de pertinence ici : il est calculé à part (tâche 2.3) pour pouvoir
  le mesurer et l'ajuster sans toucher à ce modèle.
*/

with versions as (

    select
        source,
        source_id,
        payload,
        ingested_at,
        count(*) over (partition by source, source_id) as n_versions
    from {{ source('bronze', 'raw_offers') }}
    -- On garde la version la plus récente de chaque offre.
    qualify row_number() over (
        partition by source, source_id
        order by ingested_at desc, payload_hash
    ) = 1

),

keywords as (

    select
        source,
        source_id,
        list(keyword order by keyword) as matched_keywords
    from {{ source('bronze', 'offer_keyword_matches') }}
    group by all

),

parsed as (

    select
        v.source,
        v.source_id                                              as offer_id,
        v.source || ':' || v.source_id                           as offer_key,

        -- Poste et entreprise
        trim(v.payload ->> '$.title')                            as title,
        nullif(trim(v.payload ->> '$.company.display_name'), '') as company,
        v.payload ->> '$.description'                            as description,

        -- Localisation : `area` va du plus large au plus précis
        -- ex. ["France", "Ile-de-France", "Paris", "8ème Arrondissement"]
        v.payload ->> '$.location.area[1]'                       as region,
        v.payload ->> '$.location.area[2]'                       as department,
        v.payload ->> '$.location.area[3]'                       as city,
        v.payload ->> '$.location.display_name'                  as location_label,
        try_cast(v.payload ->> '$.latitude' as double)           as latitude,
        try_cast(v.payload ->> '$.longitude' as double)          as longitude,

        -- Date de publication : texte ISO en UTC ("2026-11-28T13:46:55Z") -> TIMESTAMP UTC
        strptime(v.payload ->> '$.created', '%Y-%m-%dT%H:%M:%SZ') as published_at,

        -- Contrat (codes Adzuna conservés tels quels ; NULL si non renseigné)
        v.payload ->> '$.contract_type'                          as contract_type,
        v.payload ->> '$.contract_time'                          as contract_time,

        -- Salaire brut : l'unité (heure, jour, mois, an) n'est pas fournie par Adzuna.
        -- La normalisation en salaire annuel se fera en aval.
        try_cast(v.payload ->> '$.salary_min' as double)         as salary_min,
        try_cast(v.payload ->> '$.salary_max' as double)         as salary_max,
        (v.payload ->> '$.salary_is_predicted') = '1'            as salary_is_predicted,

        -- Catégorie Adzuna : "Unknown" signifie absente
        nullif(v.payload ->> '$.category.label', 'Unknown')      as category,

        v.payload ->> '$.redirect_url'                           as url,

        coalesce(k.matched_keywords, [])                         as matched_keywords,
        v.n_versions,
        v.ingested_at

    from versions as v
    left join keywords as k
        on v.source = k.source
       and v.source_id = k.source_id

)

select * from parsed
