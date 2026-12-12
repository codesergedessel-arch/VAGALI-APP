import { Activity, Brain, CheckCircle2, Leaf, Play, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ANATOMY_BRANCHES,
  GUT_BRAIN_PATHWAY_STEPS,
  GUT_BRAIN_PRACTICAL_RULES,
  METHODS_CATALOG,
  NUTRITION_GUT_BRAIN_PILLARS,
  POLYVAGAL_STATES,
} from '../data/vagusContent';
import { EvidenceLevel, MethodObjective } from '../types/vagus';
import { NeuroVascularFrontDemo } from './NeuroVascularFrontDemo';
import { WayneCookVirtualDemo } from './WayneCookVirtualDemo';

const OBJECTIVES: ('Tous' | MethodObjective)[] = [
  'Tous',
  'Reset Rapide',
  'Fond / VFC',
  'Intestin & Humeur',
  'Détente / Complément',
  'Pathologie médicale',
];

const EVIDENCE_FILTERS: { id: 'all' | EvidenceLevel; label: string }[] = [
  { id: 'all', label: 'Tous niveaux' },
  { id: 'eleve', label: '● Élevé' },
  { id: 'modere', label: '▲ Modéré' },
  { id: 'faible', label: '✖ Faible / À éviter' },
];

function getEvidencePresentation(level: EvidenceLevel): {
  symbol: string;
  label: string;
  colorClass: string;
} {
  switch (level) {
    case 'eleve':
      return {
        symbol: '●',
        label: 'Niveau de preuve : Élevé',
        colorClass: 'text-emerald-400',
      };
    case 'modere':
      return {
        symbol: '▲',
        label: 'Niveau de preuve : Modéré',
        colorClass: 'text-amber-400',
      };
    case 'faible':
      return {
        symbol: '✖',
        label: 'Niveau de preuve : Faible / Anecdotique / À éviter',
        colorClass: 'text-rose-400',
      };
  }
}

export function ModulePreuvesAnatomie() {
  const [selectedBranchId, setSelectedBranchId] = useState<string>(ANATOMY_BRANCHES[0].id);
  const [selectedPolyvagalId, setSelectedPolyvagalId] = useState<'ventral' | 'sympathique' | 'dorsal'>('ventral');
  const [selectedGutStepId, setSelectedGutStepId] = useState<string>(GUT_BRAIN_PATHWAY_STEPS[0].id);

  const [objectiveFilter, setObjectiveFilter] = useState<'Tous' | MethodObjective>('Tous');
  const [evidenceFilter, setEvidenceFilter] = useState<'all' | EvidenceLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showWayneCookDemo, setShowWayneCookDemo] = useState(false);
  const [showNeuroVascularDemo, setShowNeuroVascularDemo] = useState(false);

  const selectedBranch =
    ANATOMY_BRANCHES.find((b) => b.id === selectedBranchId) || ANATOMY_BRANCHES[0];

  const selectedPolyvagal =
    POLYVAGAL_STATES.find((p) => p.id === selectedPolyvagalId) || POLYVAGAL_STATES[0];

  const selectedGutStep =
    GUT_BRAIN_PATHWAY_STEPS.find((s) => s.id === selectedGutStepId) || GUT_BRAIN_PATHWAY_STEPS[0];

  const filteredMethods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return METHODS_CATALOG.filter((item) => {
      const matchObj = objectiveFilter === 'Tous' || item.objective === objectiveFilter;
      const matchEv = evidenceFilter === 'all' || item.evidenceLevel === evidenceFilter;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.mechanism.toLowerCase().includes(q) ||
        item.protocol.toLowerCase().includes(q);
      return matchObj && matchEv && matchSearch;
    });
  }, [objectiveFilter, evidenceFilter, searchQuery]);

  return (
    <div className="space-y-10">
      {/* En-tête */}
      <div className="pb-6 border-b border-slate-800">
        <p className="text-xs font-mono text-[#d4af37]">
          MODULE 04 · ANATOMIE FONCTIONNELLE & PREUVES SCIENTIFIQUES
        </p>
        <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-white mt-1 [text-wrap:balance]">
          Comprendre le Nerf Vague & Hiérarchiser les Méthodes
        </h2>
        <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-3xl">
          Explorez la neurobiologie du 10e nerf crânien (règle des 80/20, acétylcholine, modèle
          polyvagal) puis filtrez les interventions disponibles selon leur objectif et leur niveau
          de preuve clinique.
        </p>
      </div>

      {/* SECTION A : ANATOMIE & PHYSIOLOGIE INTERACTIVE */}
      <section aria-label="Anatomie et physiologie essentielle" className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Explorateur du trajet du 10e nerf crânien + règle 80/20 */}
          <div className="lg:col-span-7 bg-[#0a1628] border border-slate-800 rounded-lg p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37]">
                <Brain className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>10e NERF CRÂNIEN (« VAGABOND ») · RÈGLE DES 80/20</span>
              </div>
              <h3 className="text-xl font-semibold text-white">
                Trajet anatomique et communication bidirectionnelle
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Le nerf vague forme le principal axe du système nerveux parasympathique : il
                libère de l’<strong>acétylcholine</strong> pour freiner la fréquence cardiaque, en
                contrepoids du système sympathique (adrénaline/noradrénaline). Sélectionnez un
                segment pour inspecter ses voies :
              </p>
            </div>

            {/* Sélecteur de branches */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ANATOMY_BRANCHES.map((branch, idx) => {
                const isSelected = branch.id === selectedBranch.id;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => setSelectedBranchId(branch.id)}
                    className={`p-3 rounded-md border text-left transition-colors ${
                      isSelected
                        ? 'bg-[#d4af37]/15 border-[#d4af37] text-white'
                        : 'bg-[#050d1a] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-[11px] font-mono text-[#d4af37]">
                      0{idx + 1}. Segment
                    </span>
                    <p className="text-sm font-medium mt-0.5 leading-snug">{branch.title}</p>
                  </button>
                );
              })}
            </div>

            {/* Fiche du segment sélectionné */}
            <div className="bg-[#050d1a] border border-slate-800 rounded-lg p-5 space-y-3">
              <p className="text-xs font-mono text-[#f0c850]">{selectedBranch.segment}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div>
                  <p className="font-semibold text-white mb-1">
                    Voies afférentes (80 % · Organes → Cerveau)
                  </p>
                  <p className="text-slate-300 leading-relaxed">{selectedBranch.afferentRole}</p>
                </div>
                <div>
                  <p className="font-semibold text-white mb-1">
                    Voies efférentes (20 % · Cerveau → Organes)
                  </p>
                  <p className="text-slate-300 leading-relaxed">{selectedBranch.efferentRole}</p>
                </div>
              </div>
              <p className="text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                Note clinique : {selectedBranch.clinicalNote}
              </p>
            </div>

            {/* Barre visuelle Règle des 80/20 */}
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap justify-between gap-2 text-xs font-mono">
                <span className="text-[#f0c850]">80 % Fibres afférentes (ascendantes)</span>
                <span className="text-sky-400">20 % Fibres efférentes (descendantes)</span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden flex">
                <div className="h-full bg-[#d4af37]" style={{ width: '80%' }} />
                <div className="h-full bg-sky-500" style={{ width: '20%' }} />
              </div>
            </div>
          </div>

          {/* Modèle Polyvagal */}
          <div className="lg:col-span-5 bg-[#0a1628] border border-slate-800 rounded-lg p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37]">
                <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>THÉORIE POLYVAGALE · HIÉRARCHIE AUTONOME</span>
              </div>
              <h3 className="text-xl font-semibold text-white">
                Branche ventrale vs sympathique vs branche dorsale
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Le système nerveux adapte ses réponses selon le niveau de sécurité perçue.
                Comparez les trois circuits :
              </p>
            </div>

            {/* Segmented tabs */}
            <div className="grid grid-cols-3 gap-1 sm:gap-1.5 p-1 bg-[#050d1a] border border-slate-800 rounded-md">
              {POLYVAGAL_STATES.map((st) => {
                const isActive = st.id === selectedPolyvagal.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedPolyvagalId(st.id)}
                    className={`px-1.5 sm:px-2.5 py-2 min-h-[44px] text-[11px] sm:text-xs font-medium rounded transition-colors truncate ${
                      isActive
                        ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {st.id === 'ventral'
                      ? 'Ventrale'
                      : st.id === 'sympathique'
                      ? 'Sympathique'
                      : 'Dorsale'}
                  </button>
                );
              })}
            </div>

            {/* Détails état sélectionné */}
            <div className="bg-[#050d1a] border border-slate-800 rounded-lg p-5 space-y-3.5 flex-1">
              <div>
                <h4 className="text-base font-semibold text-white">{selectedPolyvagal.name}</h4>
                <p className="text-xs font-mono text-[#d4af37] mt-1">{selectedPolyvagal.pathway}</p>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">
                {selectedPolyvagal.neurobiology}
              </p>

              <ul className="space-y-2 pt-1">
                {selectedPolyvagal.signs.map((sign) => (
                  <li key={sign} className="flex items-start gap-2 text-xs text-slate-300">
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-[#d4af37] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{sign}</span>
                  </li>
                ))}
              </ul>

              <p className="text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                Repère pratique : {selectedPolyvagal.objective}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION B : NUTRITION & AXE INTESTIN-CERVEAU */}
      <section
        aria-label="Nutrition et axe intestin-cerveau"
        className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-7 space-y-6"
      >
        <div className="pb-5 border-b border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37]">
            <Leaf className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>SECTION B · AXE MICROBIOTE-INTESTIN-CERVEAU (RÈGLE DES 80 %)</span>
          </div>
          <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-white [text-wrap:balance]">
            Nutrition &amp; Axe Intestin-Cerveau
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed max-w-4xl">
            Parce que 80 % des fibres vagales remontent des viscères vers le tronc cérébral, l’état
            du microbiote et de la muqueuse digestive influence directement la flexibilité autonome,
            l’humeur et la qualité de la récupération nocturne. Selon le Livre 5, deux leviers
            alimentaires progressifs se distinguent : les <strong>aliments fermentés</strong> et les{' '}
            <strong>fibres prébiotiques</strong>.
          </p>
        </div>

        {/* Cascade neurobiologique interactive en 4 étapes */}
        <div className="space-y-4">
          <p className="text-xs font-mono text-slate-400">
            CASCADE BIOLOGIQUE · SÉLECTIONNEZ UNE ÉTAPE DU TRAJET INTESTIN → NERF VAGUE → CERVEAU
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {GUT_BRAIN_PATHWAY_STEPS.map((item) => {
              const isSelected = item.id === selectedGutStep.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedGutStepId(item.id)}
                  aria-pressed={isSelected}
                  className={`p-3.5 rounded-md border text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#f0c850] ${
                    isSelected
                      ? 'bg-[#d4af37]/15 border-[#d4af37] text-white'
                      : 'bg-[#050d1a] border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-[11px] font-mono text-[#d4af37]">
                    Étape {item.step}
                  </span>
                  <p className="text-sm font-medium mt-0.5 leading-snug">{item.title}</p>
                </button>
              );
            })}
          </div>

          <div className="bg-[#050d1a] border border-slate-800 rounded-lg p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="text-base font-semibold text-white">
                {selectedGutStep.step}. {selectedGutStep.title}
              </h4>
              <span className="text-xs font-mono text-[#f0c850]">Règle 80/20 · Livre 5</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {selectedGutStep.summary}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80 text-xs sm:text-sm">
              <div>
                <p className="font-semibold text-slate-100 mb-1">Mécanisme vagal :</p>
                <p className="text-slate-300 leading-relaxed">{selectedGutStep.vagusMechanism}</p>
              </div>
              <div>
                <p className="font-semibold text-[#f0c850] mb-1">Principe pratique du Livre 5 :</p>
                <p className="text-slate-300 leading-relaxed">{selectedGutStep.bookPrinciple}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Deux colonnes détaillées : Aliments fermentés vs Prébiotiques */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {NUTRITION_GUT_BRAIN_PILLARS.map((pillar) => (
            <article
              key={pillar.id}
              className="bg-[#050d1a] border border-slate-800 rounded-lg p-5 sm:p-6 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3.5">
                <div className="space-y-1">
                  <p className="text-[11px] font-mono text-[#d4af37]">{pillar.code}</p>
                  <h4 className="text-lg font-semibold text-white leading-snug">{pillar.title}</h4>
                  <p className="text-xs text-amber-400 font-medium">{pillar.evidenceLabel}</p>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  <strong className="text-slate-100">Impact sur la santé vagale : </strong>
                  {pillar.vagalMechanism}
                </p>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-white">Effets biologiques documentés :</p>
                  <ul className="space-y-1.5">
                    {pillar.keyCompounds.map((compound) => (
                      <li key={compound} className="flex items-start gap-2 text-xs text-slate-300">
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-[#d4af37] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{compound}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                  <p className="text-xs font-semibold text-white">Sources concrètes :</p>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {pillar.foodExamples.map((food) => (
                      <li key={food} className="flex items-baseline gap-2">
                        <span aria-hidden="true" className="text-[#d4af37]">·</span>
                        <span>{food}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed pt-2 border-t border-slate-800/80">
                  <strong className="text-[#f0c850]">Intégration CSD40° : </strong>
                  {pillar.integrationRule}
                </p>
              </div>

              <p className="text-xs text-slate-400 pt-3 border-t border-slate-800/80 leading-relaxed">
                <strong className="text-slate-200">Tolérance &amp; précautions : </strong>
                {pillar.cautions}
              </p>
            </article>
          ))}
        </div>

        {/* 3 Repères pratiques du Livre 5 */}
        <div className="pt-2 border-t border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-5">
          {GUT_BRAIN_PRACTICAL_RULES.map((rule, idx) => (
            <div
              key={rule.title}
              className={idx > 0 ? 'md:border-l md:border-slate-800 md:pl-5 space-y-1' : 'space-y-1'}
            >
              <p className="text-xs font-mono text-[#f0c850]">
                REPÈRE 0{idx + 1} · {rule.title.toUpperCase()}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{rule.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION C : CATALOGUE FILTRABLE DES MÉTHODES & NIVEAUX DE PREUVE */}
      <section aria-label="Catalogue des méthodes et niveaux de preuve" className="space-y-6">
        <div className="bg-[#0a1628] border border-slate-800 rounded-lg p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold text-white">
                Catalogue des méthodes par objectif & niveau de preuve
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                ● Élevé (consensus robuste) · ▲ Modéré (données encourageantes) · ✖ Faible / À éviter
              </p>
            </div>

            {/* Recherche */}
            <div className="relative w-full lg:w-72">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une méthode..."
                aria-label="Rechercher une méthode"
                className="w-full pl-9 pr-3 py-2 min-h-[40px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          {/* Filtres Objectif & Preuve */}
          <div className="flex flex-col gap-3 pt-2 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-400 mr-2">Objectif :</span>
              {OBJECTIVES.map((obj) => (
                <button
                  key={obj}
                  type="button"
                  onClick={() => setObjectiveFilter(obj)}
                  className={`px-3 py-2 min-h-[40px] text-xs rounded-md border transition-colors sm:whitespace-nowrap ${
                    objectiveFilter === obj
                      ? 'bg-[#d4af37] text-[#050d1a] border-[#d4af37] font-semibold'
                      : 'bg-[#050d1a] text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {obj}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-400 mr-2">Preuve :</span>
              {EVIDENCE_FILTERS.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setEvidenceFilter(ev.id)}
                  className={`px-3 py-2 min-h-[40px] text-xs rounded-md border transition-colors sm:whitespace-nowrap ${
                    evidenceFilter === ev.id
                      ? 'bg-[#d4af37] text-[#050d1a] border-[#d4af37] font-semibold'
                      : 'bg-[#050d1a] text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {ev.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/60">
              <span className="text-xs text-slate-400 mr-1 w-full sm:w-auto">
                Accès direct vidéos guidées :
              </span>
              <button
                type="button"
                onClick={() => {
                  setObjectiveFilter('Tous');
                  setEvidenceFilter('all');
                  setSearchQuery('');
                  setShowWayneCookDemo(true);
                  window.setTimeout(() => {
                    document
                      .getElementById('method-card-wayne-cook')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }, 60);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs font-semibold rounded-md bg-[#d4af37]/15 hover:bg-[#d4af37] text-[#f0c850] hover:text-[#050d1a] border border-[#d4af37]/40 transition-colors text-left sm:whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Vidéo : Technique de Wayne Cook</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setObjectiveFilter('Tous');
                  setEvidenceFilter('all');
                  setSearchQuery('');
                  setShowNeuroVascularDemo(true);
                  window.setTimeout(() => {
                    document
                      .getElementById('method-card-neuro-vasculaire-front')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }, 60);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs font-semibold rounded-md bg-[#d4af37]/15 hover:bg-[#d4af37] text-[#f0c850] hover:text-[#050d1a] border border-[#d4af37]/40 transition-colors text-left sm:whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Vidéo : Points neuro-vasculaires du front</span>
              </button>
            </div>
          </div>
        </div>

        {/* Liste des méthodes filtrées */}
        {filteredMethods.length === 0 ? (
          <div className="bg-[#0a1628] border border-slate-800 rounded-lg p-8 text-center">
            <p className="text-sm text-slate-300">
              Aucune méthode ne correspond à cette combinaison de filtres.
            </p>
            <button
              type="button"
              onClick={() => {
                setObjectiveFilter('Tous');
                setEvidenceFilter('all');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold bg-[#d4af37] text-[#050d1a] rounded-md"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredMethods.map((method) => {
              const ev = getEvidencePresentation(method.evidenceLevel);
              const isWayneCook = method.id === 'wayne-cook';
              const isNeuroVascular = method.id === 'neuro-vasculaire-front';
              const hasInteractiveDemo = isWayneCook || isNeuroVascular;
              const isDemoExpanded =
                (isWayneCook && showWayneCookDemo) ||
                (isNeuroVascular && showNeuroVascularDemo);

              const handleToggleDemo = () => {
                if (isWayneCook) {
                  setShowWayneCookDemo((prev) => !prev);
                } else if (isNeuroVascular) {
                  setShowNeuroVascularDemo((prev) => !prev);
                }
              };

              return (
                <article
                  key={method.id}
                  id={`method-card-${method.id}`}
                  className={`bg-[#0a1628] border border-slate-800 rounded-lg p-6 space-y-4 flex flex-col justify-between ${
                    isDemoExpanded ? 'md:col-span-2 border-[#d4af37]/40' : ''
                  }`}
                >
                  <div className="space-y-3">
                    {/* Métadonnées propres sans pilules */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        <span className={`font-semibold ${ev.colorClass}`}>
                          {ev.symbol} {ev.label}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-300">{method.objective}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono text-[#d4af37]">{method.effectType}</span>
                      </div>

                      {hasInteractiveDemo && (
                        <button
                          type="button"
                          onClick={handleToggleDemo}
                          aria-expanded={isDemoExpanded}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a]"
                        >
                          {isDemoExpanded ? (
                            <>
                              <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              Fermer la vidéo guidée
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              Lancer la vidéo guidée
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <h4 className="text-lg font-semibold text-white leading-snug">
                      {method.title}
                    </h4>

                    <div className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                      <p>
                        <strong className="text-slate-100">Mécanisme : </strong>
                        {method.mechanism}
                      </p>
                      <p>
                        <strong className="text-slate-100">Protocole : </strong>
                        {method.protocol}
                      </p>
                    </div>
                  </div>

                  {isWayneCook && showWayneCookDemo && (
                    <div className="pt-2">
                      <WayneCookVirtualDemo compact autoStart />
                    </div>
                  )}

                  {isNeuroVascular && showNeuroVascularDemo && (
                    <div className="pt-2">
                      <NeuroVascularFrontDemo compact autoStart />
                    </div>
                  )}

                  <p className="text-xs text-slate-400 pt-3 border-t border-slate-800/80 leading-relaxed">
                    <strong className="text-slate-200">Précautions & nuance : </strong>
                    {method.cautions}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
