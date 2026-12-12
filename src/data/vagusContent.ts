import {
  AnatomyBranch,
  DailyWellnessEntry,
  FaqItem,
  GutBrainStep,
  MethodItem,
  MythItem,
  NutritionPillar,
  PlanDailyRatingsMap,
  PlanProgressMap,
  PolyvagalState,
  QuizQuestion,
  RoutineItem,
  VfcEntry,
  Vision360Pillar,
} from '../types/vagus';

export const BOOK_PILLARS_PROCESS = [
  'Comprendre',
  'Évaluer',
  'Décider',
  'Agir',
  'Mesurer',
  'Adapter',
] as const;

export const BOOK_PILLARS_ETHOS = [
  'Science',
  'Rigueur',
  'Pratique',
  'Résultats',
] as const;

export const ROUTINE_ITEMS: RoutineItem[] = [
  {
    id: 'matin-lumiere',
    period: 'matin',
    label: 'Lumière naturelle dès le réveil',
    timing: '5 min',
    protocol: 'Exposition directe à la lumière du jour (sans lunettes de soleil ni vitre si possible) dans l’heure suivant le réveil.',
    mechanism: 'Synchronisation du noyau suprachiasmatique, régulation du rythme circadien cortisol/mélatonine et soutien du tonus autonome.',
  },
  {
    id: 'matin-hydratation',
    period: 'matin',
    label: 'Hydratation + aliment fermenté (si toléré)',
    timing: '2 min',
    protocol: 'Grand verre d’eau au réveil, suivi selon tolérance digestive d’une petite portion d’aliment fermenté (kéfir, yaourt fermenté, choucroute crue).',
    mechanism: 'Soutien de l’axe microbiote-intestin-cerveau via les afférences vagales entériques (80 % des fibres sont ascendantes).',
  },
  {
    id: 'matin-froid',
    period: 'matin',
    label: 'Exposition au froid modérée',
    timing: '1 à 3 min (dont 30–90 s eau froide)',
    protocol: 'Finir la douche par 30 à 90 secondes d’eau fraîche/froide sur le corps tout en maintenant une expiration lente et contrôlée.',
    mechanism: 'Activation adrénergique contrôlée suivie d’un rebond parasympathique ; entraînement progressif de la flexibilité vagale sans hyperventilation.',
  },
  {
    id: 'journee-soupir',
    period: 'journee',
    label: 'Soupir physiologique (3x/jour)',
    timing: '10h · 14h · 17h',
    protocol: 'Effectuer 2 à 3 cycles à chaque créneau : double inspiration nasale (longue + courte) puis expiration très lente par la bouche.',
    mechanism: 'Réouverture des alvéoles pulmonaires, optimisation du retour veineux et frein cardiaque immédiat par le nerf vague.',
  },
  {
    id: 'journee-voix',
    period: 'journee',
    label: 'Pause vocale (fredonnement / « Om » / gargarismes)',
    timing: '1x/jour · 2 min',
    protocol: 'Vocalisation grave continue, chant doux, « Om » prolongé ou gargarismes vigoureux à l’eau tiède pendant 2 minutes.',
    mechanism: 'Sollicitation mécanique et motrice de la branche pharyngée et laryngée du nerf vague (innervation du larynx et du voile du palais).',
  },
  {
    id: 'soir-coherence',
    period: 'soir',
    label: 'Cohérence cardiaque (6 respirations/min)',
    timing: '5 à 10 min',
    protocol: 'Respiration rythmée à 0,1 Hz : 5 secondes d’inspiration nasale calme suivies de 5 secondes d’expiration fluide, sans forcer l’amplitude.',
    mechanism: 'Maximisation de l’arythmie sinusale respiratoire (ASR), couplage baroréflexe et stimulation soutenue de la branche vagale ventrale.',
  },
  {
    id: 'soir-detente',
    period: 'soir',
    label: 'Détente abdominale, cou et mâchoire',
    timing: '3 min',
    protocol: 'Relâchement conscient des trapèzes et de la mâchoire, puis massage abdominal doux et lent dans le sens des aiguilles d’une montre.',
    mechanism: 'Baisse du tonus musculaire de défense sympathique et confort mécanique du péristaltisme colique.',
  },
  {
    id: 'soir-digital-sunset',
    period: 'soir',
    label: 'Digital Sunset (coupure des écrans)',
    timing: '1h avant le sommeil',
    protocol: 'Extinction des écrans lumineux et notifications 60 minutes avant le coucher ; privilégier lumière chaude faible et lecture calme.',
    mechanism: 'Préservation de la sécrétion nocturne de mélatonine et bascule vers la récupération parasympathique nocturne.',
  },
];

export const METHODS_CATALOG: MethodItem[] = [
  {
    id: 'respiration-lente',
    title: 'Respiration lente (0,1 Hz / Cohérence cardiaque)',
    objective: 'Fond / VFC',
    evidenceLevel: 'eleve',
    effectType: 'Trait (neuroplasticité)',
    mechanism: 'Synchronise l’arythmie sinusale respiratoire et le baroréflexe artériel, augmentant la libération phasique d’acétylcholine sur le nœud sinusal.',
    protocol: '5 à 10 min, 1 à 2 fois par jour, à raison de 6 cycles/min (5s inspiration / 5s expiration).',
    cautions: 'Éviter l’hyperventilation ou la rétention forcée en cas d’anxiété aiguë ; privilégier une expiration douce et non crispée.',
  },
  {
    id: 'soupir-physiologique',
    title: 'Soupir physiologique (Physiological Sigh)',
    objective: 'Reset Rapide',
    evidenceLevel: 'eleve',
    effectType: 'État (temporaire)',
    mechanism: 'La double inspiration ré-ouvre les alvéoles collabées et optimise l’évacuation du CO₂ ; la longue expiration active le frein vagal cardiaque.',
    protocol: '3 à 5 cycles consécutifs : 2 inspirations par le nez + 1 expiration très longue par la bouche.',
    cautions: 'S’arrêter si sensation d’étourdissement léger ; pratiquer assis lors d’un pic émotionnel.',
  },
  {
    id: 'froid-immersion',
    title: 'Réflexe d’immersion faciale au froid (Dive Reflex)',
    objective: 'Reset Rapide',
    evidenceLevel: 'eleve',
    effectType: 'État (temporaire)',
    mechanism: 'La stimulation thermique des récepteurs du nerf trijumeau (V) en apnée brève déclenche une bradycardie réflexe médiée par le nerf vague.',
    protocol: 'Visage dans l’eau froide (15–30 s) ou compresse glacée sur le contour des yeux et les pommettes en apnée confortable.',
    cautions: 'Contre-indiqué sans avis médical en cas de trouble du rythme cardiaque, syndrome de Raynaud sévère, coronaropathie ou HTA non contrôlée.',
  },
  {
    id: 'froid-douche',
    title: 'Exposition modérée au froid (douche fraîche régulière)',
    objective: 'Fond / VFC',
    evidenceLevel: 'eleve',
    effectType: 'Trait (neuroplasticité)',
    mechanism: 'Le choc thermique modéré entraîne d’abord une réponse sympathique maîtrisée, suivie d’une adaptation autonome et d’un rebond vagal si la respiration reste calme.',
    protocol: '30 à 90 secondes d’eau froide en fin de douche, 3 à 7 fois/semaine, sans bloquer la respiration.',
    cautions: 'Contre-indiqué en cas de pathologie cardiovasculaire instable ; ne jamais forcer une exposition extrême.',
  },
  {
    id: 'vns-invasive',
    title: 'VNS invasive (neurostimulateur vagal implanté)',
    objective: 'Pathologie médicale',
    evidenceLevel: 'eleve',
    effectType: 'Clinique ciblé',
    mechanism: 'Stimulation électrique directe du nerf vague cervical gauche par électrode chirurgicale et générateur sous-claviculaire.',
    protocol: 'Uniquement sur indication neurologique ou psychiatrique stricte (épilepsie pharmaco-résistante, dépression majeure résistante).',
    cautions: 'Acte chirurgical hospitalier avec suivi spécialisé (risques : dysphonie, toux, paresthésies, apnées).',
  },
  {
    id: 'tvns-medicale',
    title: 'tVNS médicale (stimulation transcutanée auriculaire validée)',
    objective: 'Pathologie médicale',
    evidenceLevel: 'eleve',
    effectType: 'Clinique ciblé',
    mechanism: 'Cible la branche auriculaire du nerf vague (conque de l’oreille / tragus) avec des paramètres de fréquence et de largeur d’impulsion calibrés.',
    protocol: 'Dispositifs médicaux certifiés et protocolés dans le cadre d’études cliniques ou de suivis spécialisés.',
    cautions: 'Ne pas confondre avec les appareils TENS grand public détournés ; contre-indiqué avec implants cardiaques ou grossesse.',
  },
  {
    id: 'vocalisation',
    title: 'Vocalisation, fredonnement (« Om ») et gargarismes',
    objective: 'Détente / Complément',
    evidenceLevel: 'modere',
    effectType: 'État (temporaire)',
    mechanism: 'Active les efférences motrices pharyngo-laryngées du nerf vague et allonge mécaniquement la phase expiratoire.',
    protocol: '2 minutes par jour de fredonnement grave, chant ou gargarismes doux.',
    cautions: 'Effet complémentaire utile au quotidien ; ne remplace pas les leviers respiratoires ou métaboliques majeurs.',
  },
  {
    id: 'wayne-cook',
    title: 'Technique de Wayne Cook (Posture croisée + respiration lente)',
    objective: 'Détente / Complément',
    evidenceLevel: 'modere',
    effectType: 'État (temporaire)',
    mechanism: 'Aide complémentaire de gestion du stress par recentrage proprioceptif croisé et ralentissement moteur. Cette posture n’intervient pas directement dans la stimulation du nerf vague, mais son cumul avec les techniques vagales directes (respiration lente, soupir, froid facial) améliore sensiblement le résultat global.',
    protocol: 'Asseyez-vous le dos droit : cheville droite sur le genou gauche (3 cycles 4 s / 6 s), puis changez de côté avec la cheville gauche sur le genou droit (3 cycles 4 s / 6 s), avant de poser les deux pieds au sol.',
    cautions: 'Technique complémentaire (ne remplace pas les leviers vagaux directs) ; adapter ou éviter le croisement en cas de douleur de hanche ou de genou.',
  },
  {
    id: 'neuro-vasculaire-front',
    title: 'Toucher léger des points neuro-vasculaires des éminences du front',
    objective: 'Détente / Complément',
    evidenceLevel: 'modere',
    effectType: 'État (temporaire)',
    mechanism: 'Aide complémentaire sur la gestion du stress par effleurement cutané doux et relâchement des tensions frontales et de la mâchoire. Ce geste n’intervient pas directement dans la stimulation du nerf vague, mais proposé en cumul avec les techniques directes, il améliore sensiblement l’apaisement obtenu.',
    protocol: 'Poser très légèrement la pulpe de 2 ou 3 doigts (ou la paume à plat) sur les deux bosses du front, à mi-chemin entre sourcils et racine des cheveux à la verticale des pupilles, pendant 60 à 120 secondes.',
    cautions: 'Ne jamais appuyer ni masser fortement ; technique complémentaire de gestion du stress à cumuler avec les leviers respiratoires ou vagaux directs.',
  },
  {
    id: 'axe-intestin',
    title: 'Axe intestin-cerveau : fibres prébiotiques & aliments fermentés',
    objective: 'Intestin & Humeur',
    evidenceLevel: 'modere',
    effectType: 'Trait (neuroplasticité)',
    mechanism: 'Production d’acides gras à chaîne courte (butyrate) et de métabolites modulant les chémorécepteurs et mécanorécepteurs vagaux afférents.',
    protocol: 'Apport quotidien progressif de fibres diversifiées et petite dose d’aliments fermentés (kéfir, yaourt, légumes lacto-fermentés) si bien tolérés.',
    cautions: 'Introduire très progressivement en cas de SII / SIBO ou d’intolérance à l’histamine.',
  },
  {
    id: 'psychobiotiques',
    title: 'Psychobiotiques ciblés (souches probiotiques documentées)',
    objective: 'Intestin & Humeur',
    evidenceLevel: 'modere',
    effectType: 'Trait (neuroplasticité)',
    mechanism: 'Certaines souches (ex. Lactobacillus, Bifidobacterium spécifiques) modulent l’inflammation de bas grade et la signalisation vagale entérique.',
    protocol: 'Cures encadrées par un professionnel de santé avec souches identifiées, associées à l’hygiène de vie globale.',
    cautions: 'Preuves encore hétérogènes selon les souches ; aucune souche ne constitue un traitement autonome des troubles anxio-dépressifs.',
  },
  {
    id: 'massage-superficiel',
    title: 'Massage superficiel derrière l’oreille ou sous le pied',
    objective: 'Détente / Complément',
    evidenceLevel: 'faible',
    effectType: 'Non démontré',
    mechanism: 'Aucune fibre vagale n’innerve la plante du pied ; la friction cutanée rétro-auriculaire n’atteint pas le tronc profond du nerf vague.',
    protocol: 'Peut être apprécié uniquement comme geste de relaxation tactile (voie ocytocinergique/plaisir), sans prétention vagale directe.',
    cautions: 'Rejeter les promesses de « déblocage instantané du nerf vague » par simple massage cutané.',
  },
  {
    id: 'gadgets-tens',
    title: 'Gadgets électriques « nerf vague » à bas coût (TENS détournés)',
    objective: 'Détente / Complément',
    evidenceLevel: 'faible',
    effectType: 'Non démontré',
    mechanism: 'Courants non calibrés ciblant souvent des nerfs cutanés aléatoires ou le plexus cervical sans validation électrophysiologique.',
    protocol: 'À éviter : préférer les techniques comportementales gratuites et validées (respiration lente, froid maîtrisé).',
    cautions: 'Risque d’irritation, de stimulation du sinus carotidien (chute tensionnelle/syncope) ou de contractions musculaires parasites.',
  },
];

export const ANATOMY_BRANCHES: AnatomyBranch[] = [
  {
    id: 'tronc',
    title: 'Tronc cérébral (Noyau ambigu & Noyau dorsal moteur)',
    segment: 'Origine crânienne — 10e paire de nerfs crâniens (X)',
    afferentRole: 'Reçoit 80 % des signaux viscéraux via le noyau du tractus solitaire (NTS) pour informer le cerveau de l’état interne.',
    efferentRole: 'Émet les commandes motrices et parasympathiques (20 %) vers le cœur, les poumons, le larynx et le tube digestif.',
    clinicalNote: 'Le terme « vague » vient du latin vagus (« vagabond ») en raison de son trajet étendu du crâne jusqu’à l’abdomen.',
  },
  {
    id: 'pharynge',
    title: 'Branche pharyngée & laryngée',
    segment: 'Gorge, voile du palais, cordes vocales, oreille interne',
    afferentRole: 'Sensibilité de la muqueuse pharyngée, laryngée et d’une zone de la conque auriculaire (branche d’Arnold).',
    efferentRole: 'Contrôle des muscles du larynx et du pharynx (phonation, déglutition, prosodie vocale liée à la sécurité sociale).',
    clinicalNote: 'C’est la cible indirecte des pauses vocales (fredonnement, chant, gargarismes) et de la tVNS auriculaire médicale.',
  },
  {
    id: 'cardio',
    title: 'Plexus cardio-pulmonaire',
    segment: 'Cœur (nœud sinusal, nœud AV) et arbre bronchique',
    afferentRole: 'Barorécepteurs et récepteurs d’étirement pulmonaire informant en continu sur la pression artérielle et le cycle respiratoire.',
    efferentRole: 'Frein parasympathique rapide via l’acétylcholine : ralentit la fréquence cardiaque à l’expiration (arythmie sinusale respiratoire).',
    clinicalNote: 'La VFC (HRV) reflète indirectement la qualité de ce frein vagal sur le nœud sinusal — jamais une mesure directe du nerf lui-même.',
  },
  {
    id: 'enterique',
    title: 'Plexus œsophagien, gastrique & axe intestin-cerveau',
    segment: 'Œsophage, estomac, foie, pancréas, intestin grêle et côlon proximal',
    afferentRole: 'Détecte les nutriments, les métabolites microbiens, l’inflammation locale et la distension gastrique.',
    efferentRole: 'Régule la sécrétion acide, la motilité digestive et la voie anti-inflammatoire cholinergique (réflexe inflammatoire).',
    clinicalNote: 'Environ 80 % des fibres de cet axe remontent de l’intestin vers le cerveau : l’alimentation et la digestion influencent directement l’humeur.',
  },
];

export const POLYVAGAL_STATES: PolyvagalState[] = [
  {
    id: 'ventral',
    name: 'Branche ventrale myélinisée (Engagement social)',
    pathway: 'Noyau ambigu → fibres myélinisées rapides vers le cœur, le visage et le larynx',
    neurobiology: 'Régulation fine et rapide du rythme cardiaque (frein vagal actif), disponibilité cognitive, prosodie vocale et sentiment de sécurité.',
    signs: [
      'Respiration fluide et amplitude cardiaque adaptable (VFC stable)',
      'Capacité d’écoute, de nuance émotionnelle et de récupération après effort',
      'Digestion paisible et sommeil réparateur',
    ],
    objective: 'État de référence à cultiver par la régularité et la flexibilité autonome.',
  },
  {
    id: 'sympathique',
    name: 'Système sympathique (Mobilisation / Alerte)',
    pathway: 'Chaîne ganglionnaire thoraco-lombaire → noradrénaline & adrénaline',
    neurobiology: 'Accélération cardiaque, redistribution sanguine vers les muscles, vigilance accrue pour agir, performer ou fuir/lutter.',
    signs: [
      'Utile et sain à court terme (sport, exposition au froid contrôlée, défi ponctuel)',
      'Problématique uniquement s’il devient chronique sans retour vers l’état ventral',
      'Tensions nuque/mâchoire, respiration haute et rapide, rumination',
    ],
    objective: 'Non pas supprimer le sympathique, mais retrouver la capacité de redescendre efficacement.',
  },
  {
    id: 'dorsal',
    name: 'Branche dorsale primitive (Shutdown / Figement)',
    pathway: 'Noyau moteur dorsal du vague → fibres non myélinisées anciennes',
    neurobiology: 'Réaction de conservation énergétique extrême face à un stress perçu comme écrasant ou lors d’une sur-stimulation vagale brutale.',
    signs: [
      'Léthargie soudaine, sensation de brouillard ou de déconnexion émotionnelle',
      'Bradycardie marquée, chute tensionnelle, étourdissement ou nausées',
      'Repli, épuisement immobile plutôt que calme serein',
    ],
    objective: 'Prévenir la bascule par la progressivité : ne jamais confondre figement dorsal et sérénité.',
  },
];

export const DEBUNK_MYTHS: MythItem[] = [
  {
    id: 'myth-massage',
    myth: '« Masser derrière l’oreille ou sous le pied réactive instantanément le nerf vague »',
    verdict: 'Faux sur le plan anatomique',
    neurobiology: 'Le nerf vague ne descend pas dans les membres inférieurs et n’innerve pas la plante du pied. Au niveau du cou et de la région rétro-auriculaire, la pression manuelle superficielle reste trop diffuse pour recruter sélectivement les fibres vagales profondes protégées dans la gaine carotidienne.',
    originOfConfusion: 'Une relaxation agréable peut survenir lors d’un massage doux, mais elle s’explique par la stimulation des mécanorécepteurs cutanés, la baisse du tonus musculaire, l’ocytocine et l’attente positive (effet placebo) — non par un « interrupteur vagal » sous le pied.',
    safetyNote: 'Appréciez un massage pour la détente générale qu’il procure, sans croire à une reprogrammation vagale directe.',
  },
  {
    id: 'myth-watch',
    myth: '« Les montres connectées mesurent directement l’activité du nerf vague »',
    verdict: 'Faux — mesure strictement indirecte',
    neurobiology: 'Les montres et bagues utilisent la photopléthysmographie (PPG) pour estimer les intervalles entre battements cardiaques et calculer la VFC (HRV). La VFC est un marqueur composite du système nerveux autonome, influencé par la respiration, l’hydratation, l’effort de la veille, la fièvre, l’alcool et le sommeil.',
    originOfConfusion: 'Le marketing des objets connectés raccourcit « variabilité de la fréquence cardiaque modulée en partie par le tonus parasympathique » en « score du nerf vague ».',
    safetyNote: 'Observez uniquement la tendance hebdomadaire au repos (le dimanche), jamais un chiffre quotidien isolé ni une comparaison à un « score idéal universel ».',
  },
  {
    id: 'myth-gadgets',
    myth: '« Les gadgets à 30 € valent les dispositifs médicaux de neurostimulation »',
    verdict: 'Faux et potentiellement risqué',
    neurobiology: 'Les dispositifs de tVNS évalués en recherche clinique utilisent des électrodes calibrées pour la conque de l’oreille, des courants monophasiques/biphasiques précis et des fréquences validées. Les appareils grand public bon marché sont souvent des boîtiers TENS musculaires détournés sans contrôle d’impédance.',
    originOfConfusion: 'Confusion volontaire entre les publications sur la VNS/tVNS médicale et des accessoires bien-être non homologués.',
    safetyNote: 'Ne jamais appliquer d’électrodes improvisées sur le cou (risque sur le sinus carotidien et le rythme cardiaque). Les outils gratuits validés (respiration 0,1 Hz, soupir, froid modéré) suffisent largement en prévention.',
  },
  {
    id: 'myth-more',
    myth: '« Plus on stimule le nerf vague, mieux c’est »',
    verdict: 'Faux et contre-productif',
    neurobiology: 'Le système nerveux autonome fonctionne par équilibre dynamique, pas par maximisation linéaire. Un excès de stimulation (froid extrême répété, apnées forcées, stimulations électriques excessives) ou un stress intense peut provoquer une bascule vers la branche dorsale primitive (shutdown) : bradycardie excessive, hypotension, nausées, léthargie ou déconnexion.',
    originOfConfusion: 'Logique de performance appliquée à la neurobiologie (« toujours plus »), à l’opposé de la notion d’homéostasie.',
    safetyNote: 'L’objectif du Livre 5 est la flexibilité vagale : savoir activer le système pour agir et récupérer efficacement ensuite, avec régularité et mesure.',
  },
];

export const SHUTDOWN_SIGNS = [
  {
    label: 'Léthargie et lourdeur soudaine',
    detail: 'Fatigue écrasante ou envie de s’effondrer après une exposition thermique ou respiratoire trop intense.',
  },
  {
    label: 'Déconnexion / brouillard mental',
    detail: 'Sentiment d’absence, d’engourdissement émotionnel ou d’incapacité à réagir (figement dorsal, pas relaxation ventrale).',
  },
  {
    label: 'Bradycardie marquée / malaise vagal',
    detail: 'Chute brutale du pouls ou de la pression artérielle, vision trouble, sueurs froides ou vertiges.',
  },
  {
    label: 'Nausées ou malaise digestif aigu',
    detail: 'Signe d’hyper-activation réflexe des efférences gastriques dorsales : stopper immédiatement le protocole.',
  },
];

export const DEBUNK_QUIZ: QuizQuestion[] = [
  {
    id: 'q1',
    statement: 'Un score VFC bas un matin isolé prouve que votre nerf vague est dysfonctionnel.',
    isTrue: false,
    explanation: 'Faux : un score isolé reflète souvent une nuit courte, un entraînement intense ou une digestion tardive. Seule la tendance hebdomadaire au repos est interprétable.',
  },
  {
    id: 'q2',
    statement: 'Environ 80 % des fibres du nerf vague acheminent des informations des organes vers le cerveau.',
    isTrue: true,
    explanation: 'Exact : le nerf vague est majoritairement un nerf sensoriel afférent (80 % ascendant / 20 % descendant).',
  },
  {
    id: 'q3',
    statement: 'Le protocole Reset Rapide Froid + Soupir modifie durablement l’architecture neuronale dès la première minute.',
    isTrue: false,
    explanation: 'Faux : il agit sur l’État (soulagement aigu de 30 min à 2 h). Le Trait durable vient de la répétition régulière sur plusieurs semaines (neuroplasticité).',
  },
  {
    id: 'q4',
    statement: 'En cas de vertiges, nausées ou léthargie pendant un exercice vagal, il faut arrêter et revenir à une respiration naturelle.',
    isTrue: true,
    explanation: 'Exact : ces signes évoquent une bascule dorsale ou un malaise vasovagal. L’objectif est la flexibilité, jamais le forçage.',
  },
];

export const VAGUS_FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-anatomie-trajet',
    category: 'Anatomie & Rôle Général',
    question: 'Qu’est-ce que le nerf vague exactement et quel est son rôle dans le corps ?',
    answer:
      'Le nerf vague (10e nerf crânien, ou nerf pneumogastrique) est le nerf le plus étendu du système nerveux parasympathique. Issu du tronc cérébral (bulbe rachidien), il descend de chaque côté du cou puis innerve le larynx, le pharynx, le cœur, les poumons et la majorité des organes digestifs jusqu’au côlon. Il agit comme une autoroute bidirectionnelle (80 % de fibres sensitives remontant des organes vers le cerveau, 20 % de fibres motrices régulatrices) qui pilote la fréquence cardiaque au repos, la digestion, l’inflammation et le retour au calme après un stress.',
    keyPrinciple: 'Le nerf vague n’est pas un simple « interrupteur de détente » : c’est un réseau de communication corps-cerveau bidirectionnel.',
  },
  {
    id: 'faq-signes-activation',
    category: 'Pratique & Ressenti',
    question: 'À quels signes concrets reconnaît-on qu’un exercice active le frein vagal ?',
    answer:
      'Une régulation vagale ventrale s’observe par des signaux physiologiques doux et progressifs : allongement naturel de l’expiration, baisse modérée de la fréquence cardiaque au repos, déglutition ou bâillement spontané, relâchement des épaules et de la mâchoire, voix plus posée et sensation de clarté mentale sans somnolence lourde. À l’inverse, des étourdissements, des nausées ou une sensation de coupure brutale signalent un excès d’intensité à interrompre.',
    keyPrinciple: 'Rechercher des signes de sécurité et de fluidité corporelle (branche ventrale), jamais un choc physiologique.',
  },
  {
    id: 'faq-ventral-dorsal',
    category: 'Théorie Polyvagale',
    question: 'Quelles sont les différences entre la branche ventrale et la branche dorsale du nerf vague ?',
    answer:
      'Selon le modèle polyvagal présenté dans le Livre 5, le nerf vague comporte deux circuits distincts. La branche ventrale (issue du noyau ambigu) est myélinisée et rapide : elle assure l’engagement social, la prosodie vocale, le sentiment de sécurité et le frein cardiaque fin. La branche dorsale (issue du noyau moteur dorsal) est primitive et non myélinisée : face à un danger écrasant ou une sur-stimulation brutale, elle déclenche une réaction d’économie d’énergie extrême (shutdown / figement : léthargie, déconnexion, bradycardie marquée, nausées).',
    keyPrinciple: 'Ne jamais confondre le calme serein de la branche ventrale avec le figement ou l’apathie de la branche dorsale.',
  },
  {
    id: 'faq-acetylcholine',
    category: 'Neurobiologie · Médiateurs',
    question: 'Quel est le rôle exact de l’acétylcholine dans l’action du nerf vague ?',
    answer:
      'L’acétylcholine est le neurotransmetteur clé libéré par les fibres efférentes parasympathiques du nerf vague. Au niveau du cœur (nœud sinusal), elle agit en quelques centaines de millisecondes comme un frein naturel pour ralentir la fréquence cardiaque à l’expiration, contrebalançant l’accélérateur sympathique (adrénaline et noradrénaline). Au niveau viscéral et immunitaire, elle participe également à la voie anti-inflammatoire cholinergique qui modère les réponses inflammatoires excessives.',
    keyPrinciple: 'L’acétylcholine agit comme un frein physiologique rapide et réversible, garant de l’homéostasie.',
  },
  {
    id: 'faq-vfc-definition',
    category: 'Définition & Variations · VFC',
    question: 'Qu’est-ce que la VFC (Variabilité de la Fréquence Cardiaque) et pourquoi varie-t-elle ?',
    answer:
      'La VFC (HRV) mesure en millisecondes (souvent via le RMSSD) les micro-variations de durée entre deux battements cardiaques consécutifs. Elle varie naturellement d’un jour à l’autre car elle reflète la balance entre le système sympathique et le frein vagal : elle baisse lors d’un stress aigu, d’une nuit courte, d’un entraînement intense, d’une digestion lourde, d’alcool ou d’une infection débutante (le sympathique domine), puis remonte lorsque la récupération nocturne et les routines régulières restaurent la flexibilité vagale.',
    keyPrinciple: 'La VFC varie à court terme selon la charge globale : interprétez uniquement sa tendance hebdomadaire au repos.',
  },
  {
    id: 'faq-delais',
    category: 'Neuroplasticité & Délais',
    question: 'Combien de temps faut-il pour obtenir des résultats durables sur le nerf vague ?',
    answer:
      'Il faut distinguer l’effet d’État et l’effet de Trait. Le protocole Reset Rapide « Froid + Soupir » procure un apaisement temporaire (30 min à 2 h). Pour transformer votre réactivité de fond (le Trait, lié à la neuroplasticité), le Livre 5 décrit trois paliers : la Semaine 1 sert à l’adaptation et à la prise de conscience ; les Semaines 2 à 4 amorcent l’ajustement du sommeil, de la digestion et de la VFC ; à partir de la Semaine 8+, la répétition quotidienne consolide une véritable flexibilité vagale.',
    keyPrinciple: 'La régularité bat l’intensité : 10 minutes quotidiennes valent mieux qu’une séance extrême isolée.',
  },
  {
    id: 'faq-vfc-score',
    category: 'Mesure & VFC (HRV)',
    question: 'Quel est le « bon » score de VFC à atteindre sur ma montre ou ma bague connectée ?',
    answer:
      'Il n’existe aucun chiffre universel absolu. La VFC dépend fortement de l’âge, de la génétique, du niveau d’entraînement et du rythme cardiaque basal. De plus, les capteurs optiques (PPG) mesurent indirectement la variabilité entre battements cardiaques, pas l’activité électrique directe du nerf vague. Ne comparez jamais votre score quotidien à celui d’autrui : suivez uniquement votre moyenne hebdomadaire au repos (le dimanche) pour observer votre propre tendance.',
    keyPrinciple: 'Observer la tendance hebdomadaire sur 4 à 8 semaines plutôt qu’un chiffre quotidien isolé.',
  },
  {
    id: 'faq-froid',
    category: 'Exposition au froid',
    question: 'Faut-il prendre des bains glacés extrêmes pour stimuler efficacement le nerf vague ?',
    answer:
      'Non. L’exposition au froid doit rester modérée et contrôlée : 1 à 3 minutes sous la douche, dont 30 à 90 secondes d’eau fraîche/froide en maintenant une expiration calme et sans bloquer la respiration. Un froid extrême brutal sans maîtrise respiratoire génère une réponse adrénergique excessive ou un stress contre-productif. En Reset Rapide, la stimulation du nerf trijumeau sur le visage (contour des yeux et pommettes, 15 à 30 s) suffit à déclencher le réflexe d’immersion.',
    keyPrinciple: 'Prudence médicale obligatoire en cas de trouble du rythme, coronaropathie ou HTA non contrôlée.',
  },
  {
    id: 'faq-sympathique',
    category: 'Physiologie autonome',
    question: 'Le système nerveux sympathique est-il néfaste et faut-il être « en parasympathique » en permanence ?',
    answer:
      'Non. Le système sympathique est indispensable pour se lever, réfléchir, faire du sport et réagir face à un défi. Le problème n’est pas son activation, mais l’incapacité à redescendre ensuite vers la branche vagale ventrale myélinisée. L’objectif neurobiologique n’est pas un calme plat permanent, mais la flexibilité autonome : savoir mobiliser son énergie puis activer efficacement le frein cholinergique de récupération.',
    keyPrinciple: 'Équilibre dynamique et flexibilité vagale plutôt que recherche d’un « bouton reset » permanent.',
  },
  {
    id: 'faq-intestin',
    category: 'Axe intestin-cerveau',
    question: 'Pourquoi l’alimentation et la digestion jouent-elles un rôle central dans la régulation du stress ?',
    answer:
      'Selon la règle anatomique des 80/20, environ 80 % des fibres du nerf vague sont afférentes : elles remontent des organes vers le cerveau. Les récepteurs vagaux de l’intestin détectent l’état inflammatoire local, la distension et les métabolites produits par le microbiote (comme les acides gras à chaîne courte). Soutenir le microbiote par des fibres prébiotiques et des aliments fermentés (si tolérés) améliore la qualité des signaux envoyés au tronc cérébral.',
    keyPrinciple: 'Introduire les aliments fermentés progressivement selon votre tolérance digestive individuelle.',
  },
  {
    id: 'faq-gadgets',
    category: 'Dispositifs & Preuves',
    question: 'Les stimulateurs électriques grand public ou massages ciblés remplacent-ils les routines quotidiennes ?',
    answer:
      'Non. La VNS invasive (implantée) et la tVNS auriculaire médicale utilisent des protocoles cliniques précis pour des pathologies documentées (épilepsie, dépression résistante). Les gadgets électriques à bas coût sont souvent des TENS musculaires détournés sans validation ni sécurité cervicale. Quant aux massages derrière l’oreille ou sous le pied, ils n’atteignent pas le tronc vagal profond. Les pratiques comportementales (respiration 0,1 Hz, soupir, pause vocale, froid modéré) restent les fondations les plus sûres et accessibles.',
    keyPrinciple: 'Priorité aux méthodes à niveau de preuve élevé (respiration lente, soupir, froid maîtrisé) avant tout accessoire.',
  },
  {
    id: 'faq-malaise',
    category: 'Sécurité & Limites',
    question: 'Que faire si un exercice déclenche des nausées, des vertiges ou une fatigue soudaine ?',
    answer:
      'Arrêtez immédiatement l’exercice en cours, asseyez-vous ou allongez-vous et reprenez une respiration naturelle sans forcer l’amplitude. Ces symptômes (léthargie, déconnexion, chute tensionnelle, bradycardie ou nausées) signalent une bascule vers la branche dorsale primitive (shutdown) ou un réflexe vasovagal excessif. Ils rappellent qu’en neurobiologie autonome, « plus » ne signifie jamais « mieux ».',
    keyPrinciple: 'Respecter les signaux corporels d’arrêt et privilégier la progressivité.',
  },
];

export const SLEEP_STRESS_VAGAL_FAQ: FaqItem[] = [
  {
    id: 'ssv-nuit-courte',
    category: 'Sommeil & Frein Vagal',
    question:
      'Pourquoi une nuit courte ou fragmentée réduit-elle le tonus vagal et augmente-t-elle le stress dès le réveil ?',
    answer:
      'Pendant un sommeil continu et réparateur, le système nerveux bascule naturellement sous dominance parasympathique : la fréquence cardiaque ralentit, le frein vagal cholinergique se restaure et la VFC nocturne atteint ses valeurs les plus hautes. Lorsqu’une nuit est écourtée ou hachée par des micro-éveils, cette phase de récupération autonome est interrompue : le tonus sympathique reste anormalement élevé au matin, le seuil de réactivité émotionnelle baisse et le moindre imprévu est perçu comme plus stressant.',
    keyPrinciple:
      'Une baisse ponctuelle de VFC après une mauvaise nuit traduit un besoin de récupération, pas une défaillance du nerf vague.',
  },
  {
    id: 'ssv-stress-sommeil',
    category: 'Stress Chronique & Architecture Nocturne',
    question:
      'Comment le stress accumulé en journée perturbe-t-il l’endormissement et le sommeil profond ?',
    answer:
      'Un stress professionnel ou émotionnel prolongé maintient une sécrétion résiduelle de catécholamines (noradrénaline, adrénaline) et de cortisol en fin de journée. Tant que le système d’alerte sympathique reste activé, la branche vagale ventrale peine à prendre le relais au moment du coucher : l’endormissement tarde, le sommeil reste léger et la part de sommeil lent profond — pourtant indispensable à la réparation tissulaire et neuronale — diminue.',
    keyPrinciple:
      'Le sommeil profond exige une transition calme préalable : on ne s’endort pas sur commande, on abaisse d’abord le niveau d’alerte.',
  },
  {
    id: 'ssv-correlation-scores',
    category: 'Croisement des Indicateurs',
    question:
      'Pourquoi croiser l’échelle quotidienne Sommeil / Stress (1–10) avec le suivi VFC hebdomadaire ?',
    answer:
      'Un chiffre isolé de VFC est difficile à interpréter hors contexte. En relevant chaque jour votre qualité de sommeil et votre stress ressenti sur 10, puis en les comparant à la moyenne hebdomadaire de VFC mesurée par un appareil externe, vous identifiez vos déclencheurs personnels : par exemple, un dîner tardif ou deux nuits à 4/10 précèdent souvent un recul de la VFC le dimanche, tandis que 2 à 4 semaines de régularité circadienne se traduisent par une remontée parallèle du sommeil et du tonus vagal.',
    keyPrinciple:
      'Croiser ressenti subjectif quotidien et tendance VFC hebdomadaire sur 4 à 8 semaines révèle la vraie trajectoire autonome.',
  },
  {
    id: 'ssv-routines-soir',
    category: 'Routines du Soir & Circadien',
    question:
      'Quelles habitudes du soir favorisent concrètement la corrélation positive entre sommeil et tonus vagal ?',
    answer:
      'Trois leviers agissent en synergie selon le Livre 5 : 1) achever le repas du soir 2 à 3 heures avant le coucher afin d’éviter qu’une digestion lourde ne mobilise inutilement la réponse autonome nocturne ; 2) couper les écrans et la lumière bleue 45 à 60 minutes avant de dormir pour laisser la mélatonine s’élever ; 3) pratiquer 5 minutes de cohérence cardiaque (5 s / 5 s) ou de respiration à expiration prolongée (4 s / 6 s), complétée dès le matin par 10 à 15 minutes de lumière naturelle pour stabiliser l’horloge circadienne.',
    keyPrinciple:
      'Le sommeil de qualité commence dès l’exposition lumineuse du matin et la sobriété digestive du soir.',
  },
  {
    id: 'ssv-insomnie-prudence',
    category: 'Limites & Prudence',
    question:
      'Que faire si les exercices respiratoires ne suffisent pas face à une insomnie ou une anxiété persistante ?',
    answer:
      'Ne transformez jamais la respiration du soir en épreuve de performance (forcer l’inspiration ou retenir le souffle accentue la vigilance). Privilégiez une pratique très douce sans objectif de résultat (toucher léger frontal ou respiration libre en mode Ancrage pur). Si les troubles du sommeil, les réveils nocturnes répétés, les ronflements sévères ou l’anxiété persistent malgré l’hygiène circadienne, consultez un médecin pour écarter une cause organique (apnée du sommeil, trouble endocrinien ou anxieux).',
    keyPrinciple:
      'La régulation vagale accompagne l’hygiène de vie mais ne remplace jamais un avis médical en cas d’insomnie chronique.',
  },
];

// Données d'exemple réalistes sur 8 semaines et 14 jours de routine pour tester immédiatement les graphiques
export const SAMPLE_VFC_ENTRIES: VfcEntry[] = [
  {
    id: 'sample-w1',
    weekNumber: 1,
    date: '2026-10-04',
    restingVfcMs: 38,
    stressLevel: 7,
    sleepQuality: 5,
    note: 'Semaine de référence : sommeil fragmenté, démarrage de la lumière matinale et du Digital Sunset.',
  },
  {
    id: 'sample-w2',
    weekNumber: 2,
    date: '2026-10-11',
    restingVfcMs: 40,
    stressLevel: 6,
    sleepQuality: 6,
    note: 'Prise de conscience des pics de stress à 14h ; soupir physiologique adopté en réunion.',
  },
  {
    id: 'sample-w3',
    weekNumber: 3,
    date: '2026-10-18',
    restingVfcMs: 43,
    stressLevel: 5,
    sleepQuality: 7,
    note: 'Endormissement plus rapide avec la cohérence cardiaque du soir (5s/5s).',
  },
  {
    id: 'sample-w4',
    weekNumber: 4,
    date: '2026-10-25',
    restingVfcMs: 46,
    stressLevel: 5,
    sleepQuality: 7,
    note: 'Digestion plus confortable après introduction graduelle de kéfir et légumes fermentés.',
  },
  {
    id: 'sample-w5',
    weekNumber: 5,
    date: '2026-11-01',
    restingVfcMs: 48,
    stressLevel: 4,
    sleepQuality: 8,
    note: 'Douche froide de 45s bien tolérée sans bloquer l’expiration.',
  },
  {
    id: 'sample-w6',
    weekNumber: 6,
    date: '2026-11-08',
    restingVfcMs: 51,
    stressLevel: 4,
    sleepQuality: 8,
    note: 'Récupération plus rapide après une semaine professionnelle chargée.',
  },
  {
    id: 'sample-w7',
    weekNumber: 7,
    date: '2026-11-15',
    restingVfcMs: 53,
    stressLevel: 3,
    sleepQuality: 8,
    note: 'Bonne régularité (6 jours sur 7) ; pause vocale intégrée dans le trajet du matin.',
  },
  {
    id: 'sample-w8',
    weekNumber: 8,
    date: '2026-11-22',
    restingVfcMs: 56,
    stressLevel: 3,
    sleepQuality: 9,
    note: 'Cap des 8 semaines : meilleure flexibilité face aux imprévus et stabilité nocturne.',
  },
];

export function buildSamplePlanProgress(): PlanProgressMap {
  const progress: PlanProgressMap = {};
  const allIds = ROUTINE_ITEMS.map((r) => r.id);
  for (let day = 1; day <= 14; day++) {
    progress[day] = {};
    allIds.forEach((id, idx) => {
      // Régularité réaliste (~85% sur les 14 premiers jours, montrant que la constance prime sur la perfection)
      const skip = (day === 4 && idx === 2) || (day === 9 && idx === 4) || (day === 12 && idx === 7);
      progress[day][id] = !skip;
    });
  }
  return progress;
}

export const VISION_360_PILLARS: Vision360Pillar[] = [
  {
    id: 'neuro-vagal',
    code: 'AXE 01',
    title: 'Système nerveux & frein vagal',
    summary:
      'Le nerf vague orchestre la bascule entre mobilisation (sympathique) et récupération (parasympathique ventral). Sans régulation nerveuse, aucun autre effort physique ou alimentaire ne tient dans la durée.',
    after40Focus:
      'Passé 40 ans, la charge professionnelle et familiale maintient souvent un bruit de fond adrénergique. Le Reset Rapide (< 60 s) et la respiration lente restaurent l’élasticité du frein vagal.',
    applicationLink: 'urgence',
    applicationLabel: 'Ouvrir le Reset Rapide',
  },
  {
    id: 'condition-physique',
    code: 'AXE 02',
    title: 'Condition physique & mobilité durable',
    summary:
      'Maintenir la force musculaire, la capacité cardiorespiratoire et la mobilité articulaire sans tomber dans le surentraînement qui épuise la récupération.',
    after40Focus:
      'Après 40 ans, le corps répond mieux à la régularité dosée qu’aux à-coups extrêmes : doser l’effort selon l’état de récupération évite blessures et stagnation.',
    applicationLink: 'plan30',
    applicationLabel: 'Voir le Plan 30 Jours',
  },
  {
    id: 'sommeil-circadien',
    code: 'AXE 03',
    title: 'Horloge circadienne & récupération nocturne',
    summary:
      'Lumière naturelle le matin, baisse d’activation le soir et coupure des écrans préparent l’architecture du sommeil profond, moment clé de la réparation tissulaire et neuronale.',
    after40Focus:
      'Les réveils nocturnes et la dette de sommeil pèsent directement sur l’énergie et la VFC. La discipline circadienne protège le capital de récupération.',
    applicationLink: 'plan30',
    applicationLabel: 'Routines matin & soir',
  },
  {
    id: 'intestin-energie',
    code: 'AXE 04',
    title: 'Axe intestin-cerveau & énergie métabolique',
    summary:
      '80 % des fibres vagales remontent des viscères vers le cerveau : digestion, inflammation silencieuse et microbiote influencent directement l’humeur, l’immunité et la vitalité.',
    after40Focus:
      'Simplifier l’alimentation, limiter les pics glycémiques et intégrer progressivement des aliments fermentés tolérés allège la charge inflammatoire quotidienne.',
    applicationLink: 'preuves',
    applicationLabel: 'Explorer l’axe 80/20',
  },
  {
    id: 'clarte-mentale',
    code: 'AXE 05',
    title: 'Clarté mentale & maîtrise émotionnelle',
    summary:
      'Une biologie stabilisée réduit la réactivité émotionnelle, restaure la capacité de concentration et redonne de la hauteur face aux décisions exigeantes.',
    after40Focus:
      'Reprendre le contrôle mental ne passe pas par la pensée magique mais par la maîtrise physiologique de l’état interne et la suppression des mythes anxiogènes.',
    applicationLink: 'debunk',
    applicationLabel: 'Consulter le Débunking',
  },
  {
    id: 'pilotage-mesure',
    code: 'AXE 06',
    title: 'Pilotage objectif & constance',
    summary:
      'Mesurer hebdomadairement ses indicateurs clés (VFC matinale, stress ressenti, qualité du sommeil) permet de savoir ce qui fonctionne réellement pour soi.',
    after40Focus:
      'Au lieu de subir les variations de forme, l’individu devient le pilote lucide de sa santé : on observe la tendance sur 4 à 8 semaines et on ajuste calmement.',
    applicationLink: 'vfc',
    applicationLabel: 'Accéder au Suivi VFC',
  },
];

export const CSD_METHOD_LOOP: { step: string; title: string; detail: string }[] = [
  {
    step: '01',
    title: 'Comprendre',
    detail: 'Saisir les mécanismes réels (anatomie, système nerveux autonome, biologie) sans jargon inutile.',
  },
  {
    step: '02',
    title: 'Évaluer',
    detail: 'Faire un état des lieux honnête de son niveau de stress, de sommeil, de récupération et de condition.',
  },
  {
    step: '03',
    title: 'Décider',
    detail: 'Choisir des leviers ciblés et réalistes plutôt que de tout bouleverser pendant trois jours.',
  },
  {
    step: '04',
    title: 'Agir',
    detail: 'Exécuter des routines courtes et structurées (matin, journée, soir) compatibles avec une vie active.',
  },
  {
    step: '05',
    title: 'Mesurer',
    detail: 'Suivre les données hebdomadaires (VFC, sommeil, régularité sur 30 jours) avec objectivité.',
  },
  {
    step: '06',
    title: 'Adapter',
    detail: 'Ajuster l’intensité selon les réponses de son organisme pour construire des résultats durables.',
  },
];

export const AUTHOR_CSD_BIO = {
  name: 'Serge Dessel',
  role: 'Créateur du Code Serge Dessel® (CSD40°) · Auteur de la série CSD40°',
  headline: 'Redonner aux plus de 40 ans les clés concrètes de leur autonomie physique et mentale',
  manifestoQuote:
    '« Passé 40 ans, votre corps ne vous demande ni des miracles ni des extrêmes : il exige de la cohérence, de la régularité et un pilotage lucide à 360°. »',
  paragraphs: [
    'Créateur du Code Serge Dessel® (CSD40°) et auteur d’une collection de livres dédiés à la maîtrise de la santé globale — dont le Livre 5 consacré au Nerf Vague — Serge Dessel bâtit des ponts concrets entre la physiologie moderne, le conditionnement physique et la gestion lucide du stress.',
    'Son travail s’adresse directement aux femmes et aux hommes de plus de 40 ans qui refusent le déclin passif, l’épuisement professionnel ou la dispersion mentale, et qui veulent reprendre les commandes de leur condition physique, de leur récupération et de leur clarté d’esprit.',
    'À contre-courant des solutions miracles et des programmes extrêmes impossibles à tenir dans une vie active, il a conçu une philosophie de gestion globale de la personne « style 360° » : relier le système nerveux, le mouvement, le sommeil, l’alimentation et le mental dans un tableau de bord simple, mesurable et durable.',
  ],
  commitments: [
    {
      label: 'Public cible (40+)',
      value:
        'Femmes et hommes de 40 ans et plus souhaitant retrouver énergie durable, solidité physique et sérénité décisionnelle.',
    },
    {
      label: 'Philosophie Style 360°',
      value:
        'Ne plus traiter les symptômes en silo : aligner nerf vague, condition physique, sommeil, microbiote et mental.',
    },
    {
      label: 'Discipline CSD40°',
      value:
        'Science · Rigueur · Pratique · Résultats — remplacer les croyances par des protocoles simples et vérifiables.',
    },
    {
      label: 'Objectif final',
      value:
        'Rendre chaque personne autonome dans le pilotage hebdomadaire de sa vitalité sans dépendre de gadgets.',
    },
  ],
  athleticPalmares: [
    'Champion du Monde toutes catégories Bodybuilding NABBA 1996 et Mr Univers',
    'Juge professionnel en compétition de bodybuilding (catégories Amateur et Pro)',
    'Coach et préparateur physique pour des athlètes olympiques sur le sprint court (100 m et 110 m haies)',
    'Enseignant et jury d’examen pour les métiers de la forme pendant plus de 20 ans',
    'Auteur d’ouvrages spécialisés sur le développement musculaire',
  ],
  therapistCompetencies: [
    'Thérapeute multidisciplinaire : approche 360° du système nerveux autonome, de la récupération, du sommeil et de la biomécanique',
    'Consultant pour l’industrie de la nutrition sportive',
    'Consultant externe en entreprise pour la gestion du stress et la nutrition performance',
  ],
};

export const CSD_360_COMPARISON: {
  dimension: string;
  fragmented: string;
  approach360: string;
}[] = [
  {
    dimension: 'Gestion du stress & pression',
    fragmented: 'Subir la montée d’adrénaline ou espérer se détendre le week-end sans outil immédiat.',
    approach360: 'Activer un Reset Rapide (< 60 s) validé puis suivre sa récupération réelle chaque semaine.',
  },
  {
    dimension: 'Condition physique après 40 ans',
    fragmented: 'Alterner périodes d’entraînement intense, blessures, fatigue et abandons répétés.',
    approach360: 'Doser l’effort sur un plan structuré de 30 jours où la régularité bat l’intensité.',
  },
  {
    dimension: 'Sommeil & niveau d’énergie',
    fragmented: 'Compenser les nuits fragmentées par du café et subir les coups de fatigue de l’après-midi.',
    approach360: 'Synchroniser lumière du matin, digestion, cohérence cardiaque du soir et coupure des écrans.',
  },
  {
    dimension: 'Clarté mentale & discernement',
    fragmented: 'Se perdre dans les promesses bien-être contradictoires et les accessoires coûteux.',
    approach360: 'Appliquer uniquement les méthodes prouvées et piloter ses propres progrès par la mesure (VFC).',
  },
];

export const APP_MODULES_SHOWCASE: {
  code: string;
  moduleId: 'urgence' | 'plan30' | 'vfc' | 'preuves' | 'debunk' | 'regulation';
  title: string;
  benefit: string;
  highlights: string[];
}[] = [
  {
    code: 'MODULE 01',
    moduleId: 'urgence',
    title: 'Reset Rapide (< 60 s)',
    benefit: 'Désamorcer un pic de stress aigu en moins d’une minute avec minuteurs et guidage vocal/sonore.',
    highlights: [
      'Réflexe d’immersion faciale minuté (15, 20 ou 30 s) avec signal sonore de fin',
      'Soupir physiologique guidé (double inspiration nasale + expiration longue)',
    ],
  },
  {
    code: 'MODULE 02',
    moduleId: 'plan30',
    title: 'Plan d’Action 30 Jours & Calendrier',
    benefit: 'Ancrer 8 routines circadiennes simples sans surcharge grâce au calendrier mensuel visuel.',
    highlights: [
      'Calendrier mensuel à points colorés + suivi de régularité et séries',
      'Guide interactif de cohérence cardiaque du soir (5 s / 5 s · 0,1 Hz)',
    ],
  },
  {
    code: 'MODULE 03',
    moduleId: 'vfc',
    title: 'Suivi VFC, Graphique & Export PDF',
    benefit: 'Objectiver vos progrès semaine après semaine sans deviner ni comparer à tort.',
    highlights: [
      'Courbes d’évolution VFC, sommeil et stress avec jalons S1, S2–S4 et S8+',
      'Exportation du bilan hebdomadaire en PDF imprimable et en CSV',
    ],
  },
  {
    code: 'MODULE 04',
    moduleId: 'preuves',
    title: 'Preuves Scientifiques & Anatomie',
    benefit: 'Comprendre exactement pourquoi vous agissez grâce au tri par niveau de preuve.',
    highlights: [
      'Explorateur du 10e nerf crânien, règle 80/20 et états polyvagaux',
      'Catalogue complet filtrable des méthodes (Élevé, Modéré, À éviter)',
    ],
  },
  {
    code: 'MODULE 05',
    moduleId: 'debunk',
    title: 'Débunking, Quiz & FAQ Searchable',
    benefit: 'Éviter les pièges marketing et pratiquer en toute sécurité autonome.',
    highlights: [
      '4 mythes démontés, signes de shutdown dorsal et auto-audit Vrai/Faux',
      'FAQ filtrable en temps réel sur les principes du Livre 5 + lien support',
    ],
  },
  {
    code: 'MODULE 06',
    moduleId: 'regulation',
    title: 'Régulation Autonome & Double Attention',
    benefit: 'Parcours guidé en 5 étapes associant mise à distance cognitive et leviers vagaux.',
    highlights: [
      'Évaluation Avant/Après (1–10), respiration 4/6, mouvement oculaire et fredonnement',
      'Bascule automatique vers le mode « Ancrage pur » en cas de tension élevée (≥ 7)',
    ],
  },
];

export const NUTRITION_GUT_BRAIN_PILLARS: NutritionPillar[] = [
  {
    id: 'fermentes',
    code: 'LEVIER 01 · FERMENTATION NATURELLE',
    title: 'Aliments fermentés & signalisation vagale',
    subtitle: 'Apport progressif de métabolites bioactifs et de ferments vivants',
    evidenceLabel: '▲ Niveau de preuve : Modéré · Effet de Trait (microbiote & muqueuse)',
    vagalMechanism:
      'Les aliments fermentés fournissent des acides organiques, peptides bioactifs et ferments qui modulent l’écosystème intestinal et apaisent l’inflammation muqueuse locale. En vertu de la règle des 80/20, les terminaisons afférentes vagales détectent cet apaisement chimique et transmettent un signal de sécurité vers le noyau du tractus solitaire (NTS).',
    keyCompounds: [
      'Acide lactique et métabolites postbiotiques modulant le pH intestinal',
      'Micro-organismes vivants soutenant la diversité microbienne',
      'Réduction indirecte des médiateurs pro-inflammatoires ascendants',
    ],
    foodExamples: [
      'Kéfir de lait ou kéfir d’eau peu sucré',
      'Yaourt nature fermenté traditionnel',
      'Choucroute crue non pasteurisée',
      'Légumes lacto-fermentés (carottes, radis, chou)',
    ],
    integrationRule:
      'Démarrer par une petite portion quotidienne le matin ou au début du repas (1 à 2 cuillères à soupe de légumes lacto-fermentés ou 1 petit verre de kéfir) et observer la tolérance digestive sur 7 jours.',
    cautions:
      'Introduire très progressivement en cas de syndrome de l’intestin irritable (SII), SIBO ou intolérance à l’histamine. Privilégier les produits crus non pasteurisés sans sucres ajoutés.',
  },
  {
    id: 'prebiotiques',
    code: 'LEVIER 02 · SUBSTRAT PRÉBIOTIQUE',
    title: 'Fibres prébiotiques & acides gras à chaîne courte',
    subtitle: 'Carburant sélectif du microbiote colique et production de butyrate',
    evidenceLabel: '▲ Niveau de preuve : Modéré · Effet de Trait (homéostasie & barrière)',
    vagalMechanism:
      'Les fibres prébiotiques résistent à la digestion haute et sont fermentées dans le côlon en acides gras à chaîne courte (AGCC : butyrate, propionate, acétate). Le butyrate nourrit les colonocytes, renforce la barrière intestinale et stimule directement les chémorécepteurs et mécanorécepteurs des afférences vagales, soutenant la boucle anti-inflammatoire cholinergique.',
    keyCompounds: [
      'Butyrate, propionate et acétate (AGCC) actifs sur les chémorécepteurs vagaux',
      'Renforcement des jonctions serrées et baisse de la perméabilité intestinale',
      'Modulation de l’humeur et de la réactivité au stress via l’axe 80/20',
    ],
    foodExamples: [
      'Alliacées & racines : poireau, oignon, ail, asperge, artichaut, chicorée',
      'Amidons résistants : pomme de terre ou riz complet cuits puis refroidis',
      'Céréales & graines : flocons d’avoine, graines de lin ou chia moulues',
      'Légumineuses trempées et bien cuites (lentilles, pois chiches)',
    ],
    integrationRule:
      'Varier les sources végétales sur la semaine et associer l’apport en fibres à une bonne hydratation (eau plate) ainsi qu’à une mastication lente en état ventral.',
    cautions:
      'Augmenter les quantités palier par palier sur 2 à 3 semaines afin d’éviter ballonnements et distension excessive (prudence chez les personnes sensibles aux FODMAPs).',
  },
];

export const GUT_BRAIN_PATHWAY_STEPS: GutBrainStep[] = [
  {
    id: 'step-substrat',
    step: '01',
    title: 'Substrat & mastication en mode ventral',
    summary:
      'Aliments fermentés tolérés, fibres prébiotiques diversifiées et repas pris assis, sans écrans ni précipitation.',
    vagusMechanism:
      'L’absence de stress pendant le repas permet aux efférences vagales d’activer la salivation, l’acidité gastrique et les enzymes digestives avant même l’arrivée du bol alimentaire.',
    bookPrinciple:
      'Ne jamais manger en pic sympathique : 3 respirations lentes avant la première bouchée optimisent l’assimilation.',
  },
  {
    id: 'step-metabolites',
    step: '02',
    title: 'Microbiote & production de butyrate (AGCC)',
    summary:
      'Fermentation contrôlée des fibres prébiotiques et synergie avec les ferments vivants dans le côlon.',
    vagusMechanism:
      'Le microbiote transforme ces substrats en acides gras à chaîne courte (notamment le butyrate) qui protègent la muqueuse et limitent l’inflammation silencieuse de bas grade.',
    bookPrinciple:
      'La diversité alimentaire régulière sur 30 jours prime sur une cure ponctuelle de gélules isolées.',
  },
  {
    id: 'step-afferences',
    step: '03',
    title: 'Signalisation afférente ascendante (80 %)',
    summary:
      'Les chémorécepteurs et mécanorécepteurs du plexus entérique captent cet environnement apaisé.',
    vagusMechanism:
      'Selon la règle anatomique des 80/20, quatre fibres vagales sur cinq remontent des viscères vers le noyau du tractus solitaire (tronc cérébral) pour informer le cerveau de l’état métabolique interne.',
    bookPrinciple:
      'Un intestin inflammé envoie un bruit d’alerte continu au cerveau ; une digestion apaisée soutient la stabilité émotionnelle.',
  },
  {
    id: 'step-cholinergique',
    step: '04',
    title: 'Boucle efférente cholinergique & récupération',
    summary:
      'Retour équilibré du cerveau vers le cœur, la motilité digestive et le système immunitaire.',
    vagusMechanism:
      'Le nerf vague libère de l’acétylcholine pour coordonner le péristaltisme, freiner la réponse inflammatoire (réflexe inflammatoire cholinergique) et préserver la VFC nocturne.',
    bookPrinciple:
      'Éviter les dîners lourds ou tardifs (< 2–3 h avant le coucher) préserve le rebond vagal et la qualité du sommeil.',
  },
];

export const GUT_BRAIN_PRACTICAL_RULES: { title: string; detail: string }[] = [
  {
    title: 'Progressivité sur 2 à 4 semaines',
    detail:
      'Introduire un aliment fermenté ou une fibre prébiotique à la fois, à petite dose, en notant votre confort digestif et votre qualité de sommeil.',
  },
  {
    title: 'Repas en calme ventral (sans écran)',
    detail:
      'Mâcher lentement et poser les écrans pendant les repas permet au système parasympathique d’orchestrer la sécrétion digestive et le péristaltisme.',
  },
  {
    title: 'Protection de la VFC nocturne',
    detail:
      'Alléger le repas du soir et limiter alcool et sucres rapides tardifs évite de bloquer le frein vagal pendant la première moitié de la nuit.',
  },
];

export const SAMPLE_DAILY_WELLNESS: DailyWellnessEntry[] = [
  { id: 'dw-01', date: '2026-11-17', sleepQuality: 5, stressLevel: 7, note: 'Réveil précoce, charge professionnelle élevée.' },
  { id: 'dw-02', date: '2026-11-18', sleepQuality: 5, stressLevel: 6, note: 'Soupir physiologique à 14h et 17h.' },
  { id: 'dw-03', date: '2026-11-19', sleepQuality: 6, stressLevel: 6, note: 'Dîner plus léger, Digital Sunset respecté.' },
  { id: 'dw-04', date: '2026-11-20', sleepQuality: 6, stressLevel: 5, note: 'Lumière matinale 10 min + kéfir au petit déjeuner.' },
  { id: 'dw-05', date: '2026-11-21', sleepQuality: 7, stressLevel: 5, note: 'Endormissement plus fluide après 5 min de cohérence.' },
  { id: 'dw-06', date: '2026-11-22', sleepQuality: 7, stressLevel: 4, note: 'Week-end calme, bonne récupération nocturne.' },
  { id: 'dw-07', date: '2026-11-23', sleepQuality: 7, stressLevel: 4, note: 'Douche fraîche 45 s bien maîtrisée.' },
  { id: 'dw-08', date: '2026-11-24', sleepQuality: 6, stressLevel: 5, note: 'Journée dense mais pas de rumination le soir.' },
  { id: 'dw-09', date: '2026-11-25', sleepQuality: 7, stressLevel: 4, note: 'Pause vocale et marche digestive après le déjeuner.' },
  { id: 'dw-10', date: '2026-11-26', sleepQuality: 8, stressLevel: 4, note: 'Sommeil continu sans réveil à 3h.' },
  { id: 'dw-11', date: '2026-11-27', sleepQuality: 8, stressLevel: 3, note: 'Bonne clarté mentale dès le matin.' },
  { id: 'dw-12', date: '2026-11-28', sleepQuality: 8, stressLevel: 3, note: 'Cohérence cardiaque 10 min en soirée.' },
  { id: 'dw-13', date: '2026-11-29', sleepQuality: 9, stressLevel: 3, note: 'Récupération nette après une semaine régulière.' },
  { id: 'dw-14', date: '2026-11-30', sleepQuality: 8, stressLevel: 3, note: 'Énergie stable et digestion confortable.' },
];

export function buildSamplePlanDailyRatings(): PlanDailyRatingsMap {
  const ratings: PlanDailyRatingsMap = {};
  SAMPLE_DAILY_WELLNESS.forEach((entry, idx) => {
    ratings[idx + 1] = {
      sleepQuality: entry.sleepQuality,
      stressLevel: entry.stressLevel,
    };
  });
  return ratings;
}
