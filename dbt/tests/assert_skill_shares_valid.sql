-- Parts des compétences cohérentes (0 ligne attendue) :
-- 0 < part <= 1, et la part sur toutes les annonces ne dépasse pas l'autre.
select role_family, skill, share_of_offers_with_skills, share_of_all_offers
from {{ ref('skills_by_role') }}
where share_of_offers_with_skills <= 0
   or share_of_offers_with_skills > 1
   or share_of_all_offers > share_of_offers_with_skills
   or n_role_offers_with_skills > n_role_offers
