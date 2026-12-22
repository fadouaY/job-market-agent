/**
 * Textes de l'interface en trois langues. Le français est la référence : l'anglais et l'arabe
 * doivent avoir exactement les mêmes clés (TypeScript le vérifie avec `Messages`).
 *
 * Les intitulés de métiers (AI Engineer, Data Engineer…) restent en anglais dans toutes les
 * langues : ce sont les titres employés dans les annonces elles-mêmes.
 */

import type { ReactNode } from 'react'

const fr = {
  brandSub: 'Métiers IA & Data',
  language: 'Langue',
  nav: {
    label: 'Rubriques',
    overview: "Vue d'ensemble",
    offers: 'Offres',
    salaries: 'Salaires',
    hiring: 'Recrutement',
    trend: 'Tendances',
    regions: 'Régions',
    skills: 'Compétences',
    soon: 'bientôt',
  },
  colophon: 'Un projet de Fadoua Yaakoubi. Source des offres : Adzuna.',
  loading: 'Chargement des données…',
  apiDown:
    'Les données ne répondent pas pour le moment. Le serveur se réveille peut-être : réessayez dans une minute.',

  dashboard: {
    title: "Le marché de l'IA et de la data",
    subtitle: 'Salaires et recrutements, relevés chaque jour sur les offres françaises.',
    country: 'France',
    payGroup: 'Type de rémunération',
    payAnnual: 'Annuel brut',
    payDaily: 'TJM freelance',
    salariesTitle: 'Salaires par métier',
    salariesSub:
      'La bande couvre la moitié des offres, le trait marque la médiane. Hors stages et alternances.',
    hiringTitle: 'Qui recrute',
    hiringSub: 'Offres par métier depuis le début des relevés.',
    trendTitle: 'Tendance des offres',
    trendText: "Le nombre d'offres publiées chaque jour sur les 30 derniers jours, par métier.",
    regionsTitle: 'Carte des régions',
    regionsText: 'Où se trouvent les offres en France, région par région.',
    soonBadge: 'Bientôt disponible',
  },

  kpi: {
    offers: 'Offres analysées',
    offersHint: (month: string) => `depuis ${month}`,
    aiSalary: 'Salaire médian AI Engineer',
    aiSalaryHint: (n: string) => `brut annuel, ${n} offres`,
    notEnough: 'pas encore assez d’offres',
    topRole: 'Métier le plus recherché',
    topRoleHint: (n: string) => `${n} offres`,
    internShare: 'Part de stages',
    internHint: (n: string, total: string) => `${n} stages sur ${total} offres`,
  },

  spectrum: {
    offers: (n: string) => `${n} offres`,
    smallSample: ', échantillon faible',
    empty: "Pas encore assez d'offres avec ce type de rémunération.",
  },

  volumes: {
    legend: 'Légende',
    jobs: 'Emplois',
    internships: 'Stages',
    apprenticeships: 'Alternances',
    detail: (jobs: string, internships: string, apprenticeships: string) =>
      ` offres, dont ${jobs} emplois, ${internships} stages et ${apprenticeships} alternances`,
  },

  skillsCard: {
    title: 'Compétences demandées',
    sub: 'Les outils les plus cités dans les annonces, par métier.',
    subFor: (n: string, role: string) =>
      `Les plus citées dans ${n} annonces ${role} qui en mentionnent.`,
    unavailable: "Les compétences ne sont pas disponibles pour l'instant.",
    roleGroup: 'Métier',
    cta: (role: string) => `Voir la roadmap ${role}`,
  },

  offers: {
    title: "Offres d'emploi",
    subtitle: 'Les offres data et IA, les plus récentes d’abord.',
    subtitleCount: (n: string) => `${n} offres data et IA, les plus récentes d'abord.`,
    search: 'Rechercher',
    searchPlaceholder: 'Poste ou entreprise : Spark, LLM, Thales…',
    filters: 'Filtres',
    removeFilter: 'Retirer ce filtre',
    list: 'Liste des offres',
    empty: 'Aucune offre ne correspond à ces filtres.',
    clearFilters: 'Effacer les filtres',
    pages: 'Pages',
    previous: 'Précédente',
    next: 'Suivante',
    pageOf: (page: string, pages: string) => `Page ${page} sur ${pages}`,
    from: (amount: string) => `Dès ${amount}`,
    upTo: (amount: string) => `Jusqu'à ${amount}`,
    attribution: (adzuna: ReactNode) => (
      <>Offres fournies par {adzuna}. Chaque bouton ouvre l'annonce d'origine.</>
    ),
  },

  promo: {
    title: 'Combien vaut ton profil ?',
    text: "Compare le salaire d'une offre à la médiane de son métier avant de postuler.",
    cta: 'Voir les salaires par métier',
  },

  offer: {
    salaryNone: 'Salaire non indiqué',
    companyNone: 'Entreprise non communiquée',
    published: (age: string) => `Publiée ${age}`,
    tags: 'Caractéristiques',
    cta: "Voir l'offre",
    opensOn: "s'ouvre sur Adzuna",
  },

  units: { hour: '/ heure', day: '/ jour', month: '/ mois', year: '/ an' },
  kinds: { job: 'Emploi', internship: 'Stage', apprenticeship: 'Alternance' },
  contracts: { permanent: 'CDI', contract: 'CDD ou mission' },

  filters: {
    title: 'Filtres',
    clear: 'Tout effacer',
    role: 'Métier',
    kind: "Type d'offre",
    date: 'Date de publication',
    contract: 'Contrat',
    salary: 'Salaire annuel brut',
    salaryMin: 'Salaire minimum',
    salaryMax: 'Salaire maximum',
    andMore: (amount: string) => `${amount} et plus`,
    note: "Le filtre de salaire écarte les offres qui n'en indiquent pas.",
  },

  dates: {
    '1': "Aujourd'hui",
    '3': '3 derniers jours',
    '7': '7 derniers jours',
    '30': '30 derniers jours',
  } as Record<string, string>,
  lastDays: (n: string) => `${n} derniers jours`,

  skills: {
    title: 'Compétences à apprendre',
    subtitle:
      'Choisissez un métier : la roadmap vient des compétences citées dans les vraies annonces.',
    roleGroup: 'Métier visé',
    summary: (withSkills: ReactNode, role: string, total: string) => (
      <>
        {withSkills} annonces {role} citent au moins une compétence, sur {total} collectées. Les
        parts ci-dessous sont calculées sur ces annonces.
      </>
    ),
    progressLabel: 'Compétences déjà acquises',
    progress: (known: number, total: number) =>
      known < total
        ? `${known} sur ${total} déjà acquises : il en reste ${total - known} à apprendre.`
        : `${known} sur ${total} déjà acquises. Bravo !`,
    smallSample: 'Moins de 20 annonces avec compétences : ces chiffres sont fragiles.',
    steps: {
      1: 'Bases',
      2: 'Cœur du métier',
      3: 'Pour aller plus loin',
    } as Record<number, string>,
    stepHints: {
      1: 'Les fondations, utiles à tous les métiers de la data.',
      2: 'Les outils qui reviennent le plus dans les annonces de ce métier.',
      3: 'Des spécialisations, moins citées : à ajouter une fois le cœur acquis.',
    } as Record<number, string>,
    emptyStep: (min: number) =>
      `Aucune compétence de cette étape n'est citée dans au moins ${min} annonces de ce métier.`,
    figures: (share: string, n: string, category: string) =>
      `${share} · ${n} annonces · ${category}`,
    limitsTitle: 'Comment lire cette roadmap',
    limits: (min: number) => [
      "Adzuna ne fournit que les 500 premiers caractères de chaque annonce, souvent la présentation de l'entreprise. On compte ce qui y est cité, pas tout ce qui est demandé.",
      'Les compétences sont repérées dans le titre et la description par une liste de mots-clés. Une compétence absente de la liste n’apparaît pas.',
      `Une annonce republiée plusieurs fois compte une seule fois. Les compétences citées dans moins de ${min} annonces sont masquées.`,
      "L'ordre des étapes est un choix pédagogique, pas un résultat statistique. Les annonces disent quoi apprendre ; l'ordre dit par où commencer.",
      'Adzuna ne couvre pas tout le marché : c’est un échantillon, pas un recensement.',
    ],
  },

  /** Noms affichés des valeurs venues des données, quand elles ne sont pas des noms propres. */
  roles: { 'Autre data/IA': 'Autre data/IA' } as Record<string, string>,
  skillNames: {} as Record<string, string>,
  categories: {} as Record<string, string>,
}

export type Messages = typeof fr

const en: Messages = {
  brandSub: 'AI & Data careers',
  language: 'Language',
  nav: {
    label: 'Sections',
    overview: 'Overview',
    offers: 'Jobs',
    salaries: 'Salaries',
    hiring: 'Hiring',
    trend: 'Trends',
    regions: 'Regions',
    skills: 'Skills',
    soon: 'soon',
  },
  colophon: 'A project by Fadoua Yaakoubi. Job ads source: Adzuna.',
  loading: 'Loading data…',
  apiDown:
    'The data is not responding right now. The server may be waking up: try again in a minute.',

  dashboard: {
    title: 'The AI and data job market',
    subtitle: 'Salaries and hiring, tracked daily from job ads in France.',
    country: 'France',
    payGroup: 'Pay type',
    payAnnual: 'Annual gross',
    payDaily: 'Freelance day rate',
    salariesTitle: 'Salaries by role',
    salariesSub:
      'The band covers the middle half of the ads; the line marks the median. Internships and apprenticeships excluded.',
    hiringTitle: 'Who is hiring',
    hiringSub: 'Job ads by role since tracking began.',
    trendTitle: 'Job ad trend',
    trendText: 'The number of ads posted each day over the last 30 days, by role.',
    regionsTitle: 'Regional map',
    regionsText: 'Where the jobs are in France, region by region.',
    soonBadge: 'Coming soon',
  },

  kpi: {
    offers: 'Job ads analysed',
    offersHint: (month) => `since ${month}`,
    aiSalary: 'Median AI Engineer salary',
    aiSalaryHint: (n) => `annual gross, ${n} ads`,
    notEnough: 'not enough ads yet',
    topRole: 'Most in-demand role',
    topRoleHint: (n) => `${n} ads`,
    internShare: 'Share of internships',
    internHint: (n, total) => `${n} internships out of ${total} ads`,
  },

  spectrum: {
    offers: (n) => `${n} ads`,
    smallSample: ', small sample',
    empty: 'Not enough ads with this pay type yet.',
  },

  volumes: {
    legend: 'Legend',
    jobs: 'Jobs',
    internships: 'Internships',
    apprenticeships: 'Apprenticeships',
    detail: (jobs, internships, apprenticeships) =>
      ` ads, including ${jobs} jobs, ${internships} internships and ${apprenticeships} apprenticeships`,
  },

  skillsCard: {
    title: 'Skills in demand',
    sub: 'The tools most often mentioned in job ads, by role.',
    subFor: (n, role) => `Most mentioned in ${n} ${role} ads that list skills.`,
    unavailable: 'Skills are not available right now.',
    roleGroup: 'Role',
    cta: (role) => `See the ${role} roadmap`,
  },

  offers: {
    title: 'Job ads',
    subtitle: 'Data and AI job ads, newest first.',
    subtitleCount: (n) => `${n} data and AI job ads, newest first.`,
    search: 'Search',
    searchPlaceholder: 'Job title or company: Spark, LLM, Thales…',
    filters: 'Filters',
    removeFilter: 'Remove this filter',
    list: 'Job ads list',
    empty: 'No job ads match these filters.',
    clearFilters: 'Clear filters',
    pages: 'Pages',
    previous: 'Previous',
    next: 'Next',
    pageOf: (page, pages) => `Page ${page} of ${pages}`,
    from: (amount) => `From ${amount}`,
    upTo: (amount) => `Up to ${amount}`,
    attribution: (adzuna) => (
      <>Job ads provided by {adzuna}. Each button opens the original ad.</>
    ),
  },

  promo: {
    title: 'What is your profile worth?',
    text: "Compare an ad's salary with its role's median before you apply.",
    cta: 'See salaries by role',
  },

  offer: {
    salaryNone: 'Salary not stated',
    companyNone: 'Company not disclosed',
    published: (age) => `Posted ${age}`,
    tags: 'Details',
    cta: 'View the ad',
    opensOn: 'opens on Adzuna',
  },

  units: { hour: '/ hour', day: '/ day', month: '/ month', year: '/ year' },
  kinds: { job: 'Job', internship: 'Internship', apprenticeship: 'Apprenticeship' },
  contracts: { permanent: 'Permanent', contract: 'Fixed-term or freelance' },

  filters: {
    title: 'Filters',
    clear: 'Clear all',
    role: 'Role',
    kind: 'Ad type',
    date: 'Date posted',
    contract: 'Contract',
    salary: 'Annual gross salary',
    salaryMin: 'Minimum salary',
    salaryMax: 'Maximum salary',
    andMore: (amount) => `${amount} and above`,
    note: 'The salary filter leaves out ads that do not state one.',
  },

  dates: { '1': 'Today', '3': 'Last 3 days', '7': 'Last 7 days', '30': 'Last 30 days' },
  lastDays: (n) => `Last ${n} days`,

  skills: {
    title: 'Skills to learn',
    subtitle: 'Pick a role: the roadmap comes from the skills mentioned in real job ads.',
    roleGroup: 'Target role',
    summary: (withSkills, role, total) => (
      <>
        {withSkills} {role} ads mention at least one skill, out of {total} collected. The shares
        below are computed on those ads.
      </>
    ),
    progressLabel: 'Skills already acquired',
    progress: (known, total) =>
      known < total
        ? `${known} of ${total} already acquired: ${total - known} left to learn.`
        : `${known} of ${total} already acquired. Well done!`,
    smallSample: 'Fewer than 20 ads with skills: treat these figures with caution.',
    steps: { 1: 'Foundations', 2: 'Core of the role', 3: 'Going further' },
    stepHints: {
      1: 'The basics, useful for every data role.',
      2: 'The tools that come up most often in ads for this role.',
      3: 'Specialisations, mentioned less often: add them once the core is in place.',
    },
    emptyStep: (min) => `No skill from this step appears in at least ${min} ads for this role.`,
    figures: (share, n, category) => `${share} · ${n} ads · ${category}`,
    limitsTitle: 'How to read this roadmap',
    limits: (min) => [
      "Adzuna only provides the first 500 characters of each ad, often the company introduction. We count what is mentioned there, not everything that is required.",
      'Skills are detected in the title and description with a keyword list. A skill missing from the list does not appear.',
      `An ad reposted several times counts once. Skills mentioned in fewer than ${min} ads are hidden.`,
      'The order of the steps is a teaching choice, not a statistical result. The ads say what to learn; the order says where to start.',
      'Adzuna does not cover the whole market: this is a sample, not a census.',
    ],
  },

  roles: { 'Autre data/IA': 'Other data/AI' },
  skillNames: {
    Anglais: 'English',
    Statistiques: 'Statistics',
    'Modélisation de données': 'Data modelling',
    'IA générative': 'Generative AI',
    'Agents IA': 'AI agents',
  },
  categories: {
    Langage: 'Language',
    'Outils de base': 'Core tools',
    Langue: 'Spoken language',
    Mathématiques: 'Mathematics',
    'Base de données': 'Database',
    'Entrepôt de données': 'Data warehouse',
    Développement: 'Development',
    'IA générative': 'Generative AI',
    Méthode: 'Method',
  },
}

const ar: Messages = {
  brandSub: 'مهن الذكاء الاصطناعي والبيانات',
  language: 'اللغة',
  nav: {
    label: 'الأقسام',
    overview: 'نظرة عامة',
    offers: 'الوظائف',
    salaries: 'الرواتب',
    hiring: 'التوظيف',
    trend: 'الاتجاهات',
    regions: 'المناطق',
    skills: 'المهارات',
    soon: 'قريبًا',
  },
  colophon: 'مشروع من إنجاز فدوى يعقوبي. مصدر العروض: Adzuna.',
  loading: 'جارٍ تحميل البيانات…',
  apiDown: 'البيانات لا تستجيب حاليًا. ربما يستيقظ الخادم: أعد المحاولة بعد دقيقة.',

  dashboard: {
    title: 'سوق عمل الذكاء الاصطناعي والبيانات',
    subtitle: 'الرواتب والتوظيف، تُرصد يوميًا من عروض العمل في فرنسا.',
    country: 'فرنسا',
    payGroup: 'نوع الأجر',
    payAnnual: 'سنوي إجمالي',
    payDaily: 'أجر يومي (عمل حر)',
    salariesTitle: 'الرواتب حسب المهنة',
    salariesSub: 'يغطي الشريط نصف العروض الأوسط، ويشير الخط إلى الوسيط. دون التدريب والتناوب.',
    hiringTitle: 'من يوظّف',
    hiringSub: 'العروض حسب المهنة منذ بدء الرصد.',
    trendTitle: 'اتجاه العروض',
    trendText: 'عدد العروض المنشورة يوميًا خلال آخر 30 يومًا، حسب المهنة.',
    regionsTitle: 'خريطة المناطق',
    regionsText: 'أين تتركز العروض في فرنسا، منطقة بمنطقة.',
    soonBadge: 'قريبًا',
  },

  kpi: {
    offers: 'العروض المحلَّلة',
    offersHint: (month) => `منذ ${month}`,
    aiSalary: 'الراتب الوسيط لـ AI Engineer',
    aiSalaryHint: (n) => `إجمالي سنوي، ${n} عرضًا`,
    notEnough: 'لا توجد عروض كافية بعد',
    topRole: 'المهنة الأكثر طلبًا',
    topRoleHint: (n) => `${n} عرضًا`,
    internShare: 'نسبة التدريب',
    internHint: (n, total) => `${n} عرض تدريب من أصل ${total}`,
  },

  spectrum: {
    offers: (n) => `${n} عرضًا`,
    smallSample: '، عيّنة صغيرة',
    empty: 'لا توجد بعد عروض كافية بهذا النوع من الأجر.',
  },

  volumes: {
    legend: 'مفتاح الألوان',
    jobs: 'وظائف',
    internships: 'تدريب',
    apprenticeships: 'تناوب',
    detail: (jobs, internships, apprenticeships) =>
      ` عرضًا، منها ${jobs} وظيفة و${internships} تدريب و${apprenticeships} تناوب`,
  },

  skillsCard: {
    title: 'المهارات المطلوبة',
    sub: 'الأدوات الأكثر ذكرًا في العروض، حسب المهنة.',
    subFor: (n, role) => `الأكثر ذكرًا في ${n} عرض ${role} يذكر مهارات.`,
    unavailable: 'المهارات غير متاحة حاليًا.',
    roleGroup: 'المهنة',
    cta: (role) => `عرض خارطة طريق ${role}`,
  },

  offers: {
    title: 'عروض العمل',
    subtitle: 'عروض البيانات والذكاء الاصطناعي، الأحدث أولًا.',
    subtitleCount: (n) => `${n} عرضًا في البيانات والذكاء الاصطناعي، الأحدث أولًا.`,
    search: 'بحث',
    searchPlaceholder: 'المسمى أو الشركة: Spark، LLM، Thales…',
    filters: 'التصفية',
    removeFilter: 'إزالة هذا الشرط',
    list: 'قائمة العروض',
    empty: 'لا توجد عروض تطابق هذه الشروط.',
    clearFilters: 'مسح الشروط',
    pages: 'الصفحات',
    previous: 'السابقة',
    next: 'التالية',
    pageOf: (page, pages) => `الصفحة ${page} من ${pages}`,
    from: (amount) => `من ${amount}`,
    upTo: (amount) => `حتى ${amount}`,
    attribution: (adzuna) => <>العروض مقدَّمة من {adzuna}. كل زر يفتح الإعلان الأصلي.</>,
  },

  promo: {
    title: 'كم يساوي ملفك المهني؟',
    text: 'قارن راتب العرض بالوسيط في مهنته قبل أن تتقدّم.',
    cta: 'عرض الرواتب حسب المهنة',
  },

  offer: {
    salaryNone: 'الراتب غير مذكور',
    companyNone: 'الشركة غير معلنة',
    published: (age) => `نُشر ${age}`,
    tags: 'الخصائص',
    cta: 'عرض الإعلان',
    opensOn: 'يُفتح على Adzuna',
  },

  units: { hour: '/ ساعة', day: '/ يوم', month: '/ شهر', year: '/ سنة' },
  kinds: { job: 'وظيفة', internship: 'تدريب', apprenticeship: 'تناوب' },
  contracts: { permanent: 'عقد دائم', contract: 'عقد محدد المدة أو مهمة' },

  filters: {
    title: 'التصفية',
    clear: 'مسح الكل',
    role: 'المهنة',
    kind: 'نوع العرض',
    date: 'تاريخ النشر',
    contract: 'العقد',
    salary: 'الراتب السنوي الإجمالي',
    salaryMin: 'الحد الأدنى للراتب',
    salaryMax: 'الحد الأقصى للراتب',
    andMore: (amount) => `${amount} فأكثر`,
    note: 'تصفية الراتب تستبعد العروض التي لا تذكره.',
  },

  dates: { '1': 'اليوم', '3': 'آخر 3 أيام', '7': 'آخر 7 أيام', '30': 'آخر 30 يومًا' },
  lastDays: (n) => `آخر ${n} يومًا`,

  skills: {
    title: 'المهارات الواجب تعلّمها',
    subtitle: 'اختر مهنة: خارطة الطريق مستخرجة من المهارات المذكورة في عروض عمل حقيقية.',
    roleGroup: 'المهنة المستهدفة',
    summary: (withSkills, role, total) => (
      <>
        {withSkills} عرض {role} يذكر مهارة واحدة على الأقل، من أصل {total} عرضًا. النسب أدناه
        محسوبة على هذه العروض.
      </>
    ),
    progressLabel: 'المهارات المكتسبة',
    progress: (known, total) =>
      known < total
        ? `${known} من ${total} مكتسبة: بقي ${total - known} للتعلّم.`
        : `${known} من ${total} مكتسبة. أحسنت!`,
    smallSample: 'أقل من 20 عرضًا يذكر مهارات: هذه الأرقام غير مستقرة.',
    steps: { 1: 'الأساسيات', 2: 'جوهر المهنة', 3: 'للتعمّق أكثر' },
    stepHints: {
      1: 'الركائز المفيدة لكل مهن البيانات.',
      2: 'الأدوات الأكثر تكرارًا في عروض هذه المهنة.',
      3: 'تخصصات أقل ذكرًا: تُضاف بعد إتقان الجوهر.',
    },
    emptyStep: (min) => `لا تُذكر أي مهارة من هذه المرحلة في ${min} عروض على الأقل لهذه المهنة.`,
    figures: (share, n, category) => `${share} · ${n} عرضًا · ${category}`,
    limitsTitle: 'كيف تقرأ خارطة الطريق هذه',
    limits: (min) => [
      'لا يوفّر Adzuna إلا أول 500 حرف من كل إعلان، وغالبًا ما تكون تقديمًا للشركة. نحسب ما ذُكر فيها، لا كل ما هو مطلوب.',
      'تُرصد المهارات في العنوان والوصف عبر قائمة كلمات مفتاحية. المهارة الغائبة عن القائمة لا تظهر.',
      `الإعلان المعاد نشره يُحسب مرة واحدة. تُخفى المهارات المذكورة في أقل من ${min} عروض.`,
      'ترتيب المراحل اختيار تعليمي، لا نتيجة إحصائية. العروض تقول ماذا تتعلّم، والترتيب يقول من أين تبدأ.',
      'لا يغطي Adzuna السوق كلها: إنها عيّنة، لا إحصاء شامل.',
    ],
  },

  roles: { 'Autre data/IA': 'مهن أخرى' },
  skillNames: {
    Anglais: 'الإنجليزية',
    Statistiques: 'الإحصاء',
    'Modélisation de données': 'نمذجة البيانات',
    'IA générative': 'الذكاء الاصطناعي التوليدي',
    'Agents IA': 'وكلاء الذكاء الاصطناعي',
  },
  categories: {
    Langage: 'لغة برمجة',
    'Outils de base': 'أدوات أساسية',
    Langue: 'لغة',
    Mathématiques: 'رياضيات',
    'Data engineering': 'هندسة البيانات',
    'Base de données': 'قاعدة بيانات',
    'Entrepôt de données': 'مستودع بيانات',
    Développement: 'تطوير',
    'Machine learning': 'تعلّم الآلة',
    'IA générative': 'الذكاء الاصطناعي التوليدي',
    Méthode: 'منهجية',
  },
}

export const MESSAGES = { fr, en, ar }
