import {
  AlertOctagon,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  Mail,
  MessageSquare,
  Moon,
  Search,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  DEBUNK_MYTHS,
  DEBUNK_QUIZ,
  SHUTDOWN_SIGNS,
  SLEEP_STRESS_VAGAL_FAQ,
  VAGUS_FAQ_ITEMS,
} from '../data/vagusContent';

const SUPPORT_EMAIL = 'sergedesselacademy@gmail.com';

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function ModuleDebunking() {
  const [answers, setAnswers] = useState<Record<string, boolean | null>>({});
  const [openFaqValues, setOpenFaqValues] = useState<string[]>([VAGUS_FAQ_ITEMS[0].id]);
  const [openSleepFaqValues, setOpenSleepFaqValues] = useState<string[]>([
    SLEEP_STRESS_VAGAL_FAQ[0].id,
  ]);
  const [faqQuery, setFaqQuery] = useState<string>('');
  const [faqCategory, setFaqCategory] = useState<string>('all');
  const [supportQuestion, setSupportQuestion] = useState<string>('');
  const [emailCopied, setEmailCopied] = useState(false);

  const allSleepFaqOpen = SLEEP_STRESS_VAGAL_FAQ.every((item) =>
    openSleepFaqValues.includes(item.id)
  );

  const handleToggleAllSleepFaq = () => {
    if (allSleepFaqOpen) {
      setOpenSleepFaqValues([]);
    } else {
      setOpenSleepFaqValues(SLEEP_STRESS_VAGAL_FAQ.map((item) => item.id));
    }
  };

  const faqCategories = useMemo(
    () => Array.from(new Set(VAGUS_FAQ_ITEMS.map((item) => item.category))),
    []
  );

  const filteredFaqItems = useMemo(() => {
    const normalizedQuery = normalizeSearchText(faqQuery.trim());
    return VAGUS_FAQ_ITEMS.filter((item) => {
      const matchesCategory = faqCategory === 'all' || item.category === faqCategory;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      const haystack = normalizeSearchText(
        `${item.question} ${item.answer} ${item.keyPrinciple} ${item.category}`
      );
      return haystack.includes(normalizedQuery);
    });
  }, [faqQuery, faqCategory]);

  const allFaqOpen =
    filteredFaqItems.length > 0 &&
    filteredFaqItems.every((item) => openFaqValues.includes(item.id));

  const handleToggleAllFaq = () => {
    const visibleIds = filteredFaqItems.map((item) => item.id);
    if (allFaqOpen) {
      setOpenFaqValues((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setOpenFaqValues((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleCopySupportEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      setEmailCopied(false);
    }
  };

  const questionForMail = supportQuestion.trim() || faqQuery.trim();
  const supportSubject = encodeURIComponent(
    'Question VAGALI CSD40° — Hors FAQ Livre 5 : Le Nerf Vague'
  );
  const supportBody = encodeURIComponent(
    questionForMail
      ? `Bonjour,\n\nMa question spécifique concernant l'application VAGALI CSD40° / Livre 5 :\n${questionForMail}\n\nMerci.`
      : `Bonjour,\n\nJ'ai une question spécifique non couverte par la FAQ du Livre 5 :\n\nMerci.`
  );
  const supportMailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${supportSubject}&body=${supportBody}`;

  const handleAnswer = (questionId: string, choice: boolean) => {
    setAnswers((prev) => ({ ...prev, [questionId]: choice }));
  };

  const answeredCount = DEBUNK_QUIZ.filter(
    (q) => answers[q.id] !== undefined && answers[q.id] !== null
  ).length;
  const correctCount = DEBUNK_QUIZ.filter((q) => answers[q.id] === q.isTrue).length;

  return (
    <div className="space-y-10">
      {/* En-tête */}
      <div className="pb-6 border-b border-slate-800">
        <p className="text-xs font-mono text-[#d4af37]">
          MODULE 05 · ESPRIT CRITIQUE, DÉBUNKING & SÉCURITÉ AUTONOME
        </p>
        <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-white mt-1 [text-wrap:balance]">
          Séparer la Neurobiologie du Marketing « Bien-Être Rapide »
        </h2>
        <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-3xl">
          L’intérêt croissant pour le nerf vague s’accompagne d’affirmations anatomiquement fausses
          et d’appareils non validés. Voici les quatre mythes majeurs démontés dans le Livre 5,
          ainsi que les signaux de sécurité à respecter.
        </p>
      </div>

      {/* Les 4 mythes majeurs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {DEBUNK_MYTHS.map((item, idx) => (
          <article
            key={item.id}
            className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-[#d4af37]">MYTHE 0{idx + 1}</span>
                <span className="text-rose-400 font-semibold">✖ {item.verdict}</span>
              </div>

              <h3 className="text-lg font-semibold text-white leading-snug">{item.myth}</h3>

              <div className="space-y-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-slate-100">Réalité neurobiologique : </strong>
                  {item.neurobiology}
                </p>
                <p>
                  <strong className="text-slate-100">Origine de la confusion : </strong>
                  {item.originOfConfusion}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 text-xs text-[#f0c850]">
              <strong>Conduite pratique : </strong>
              <span className="text-slate-300">{item.safetyNote}</span>
            </div>
          </article>
        ))}
      </div>

      {/* Sécurité & Prévention du Shutdown Dorsal */}
      <section
        aria-label="Sécurité et limites de stimulation"
        className="bg-[#0a1628] border border-rose-900/50 rounded-lg p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-mono text-rose-400">
                SÉCURITÉ · PRÉVENTION DU SHUTDOWN DORSAL
              </p>
              <h3 className="text-xl font-semibold text-white mt-0.5">
                L’objectif est l’équilibre et la flexibilité, jamais la sur-stimulation
              </h3>
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed max-w-4xl">
          Une stimulation excessive ou brutale (froid extrême prolongé, apnées forcées, exercices
          respiratoires mal tolérés, courants électriques cervicaux) peut déclencher une bascule
          vers la branche dorsale primitive du nerf vague. Si l’un des signes suivants apparaît,
          interrompez immédiatement la pratique et revenez au repos :
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SHUTDOWN_SIGNS.map((sign) => (
            <div
              key={sign.label}
              className="bg-[#050d1a] border border-slate-800 rounded-md p-4 space-y-1.5"
            >
              <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold">
                <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{sign.label}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{sign.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Auto-vérification interactive */}
      <section
        aria-label="Test de discernement neurobiologique"
        className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-800">
          <div>
            <p className="text-xs font-mono text-[#d4af37]">AUTO-AUDIT SCIENTIFIQUE</p>
            <h3 className="text-xl font-semibold text-white mt-0.5">
              Vérifiez votre discernement : Vrai ou Faux ?
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-300">
            Score : <strong className="text-[#f0c850]">{correctCount}</strong> / {DEBUNK_QUIZ.length}{' '}
            ({answeredCount} répondu{answeredCount > 1 ? 's' : ''})
          </span>
        </div>

        <div className="space-y-4">
          {DEBUNK_QUIZ.map((q, index) => {
            const userAnswer = answers[q.id];
            const isAnswered = userAnswer !== undefined && userAnswer !== null;
            const isCorrect = isAnswered && userAnswer === q.isTrue;

            return (
              <div
                key={q.id}
                className="bg-[#050d1a] border border-slate-800 rounded-md p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm font-medium text-white">
                    <span className="font-mono text-[#d4af37] mr-2">0{index + 1}.</span>
                    {q.statement}
                  </p>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleAnswer(q.id, true)}
                      className={`px-4 py-2 min-h-[44px] min-w-[68px] text-xs font-semibold rounded border transition-colors whitespace-nowrap ${
                        userAnswer === true
                          ? 'bg-[#d4af37] text-[#050d1a] border-[#d4af37]'
                          : 'bg-[#0a1628] text-slate-200 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      Vrai
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAnswer(q.id, false)}
                      className={`px-4 py-2 min-h-[44px] min-w-[68px] text-xs font-semibold rounded border transition-colors whitespace-nowrap ${
                        userAnswer === false
                          ? 'bg-[#d4af37] text-[#050d1a] border-[#d4af37]'
                          : 'bg-[#0a1628] text-slate-200 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      Faux
                    </button>
                  </div>
                </div>

                {isAnswered && (
                  <div
                    className={`flex items-start gap-2.5 pt-3 border-t border-slate-800/80 text-xs leading-relaxed ${
                      isCorrect ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span>{q.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Module FAQ en Accordéon (Principes du Livre 5) */}
      <section
        id="questions-frequentes"
        aria-label="Foire aux questions sur le nerf vague"
        className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <p className="text-xs font-mono text-[#d4af37]">
              QUESTIONS FRÉQUENTES · NERF VAGUE &amp; PRINCIPES DU LIVRE 5
            </p>
            <h3 className="text-xl font-semibold text-white mt-0.5">
              Questions Fréquentes sur le Nerf Vague
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              Réponses rigoureuses fondées sur la neurobiologie autonome du Livre 5 : anatomie 80/20,
              acétylcholine, VFC, délais de neuroplasticité et sécurité de pratique.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
            <a
              href="#faq-support-aide"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] text-xs font-medium text-slate-200 hover:text-[#f0c850] bg-[#050d1a] border border-slate-700 hover:border-[#d4af37]/40 rounded-md transition-colors whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#f0c850]" aria-hidden="true" />
              <span>Besoin d’aide</span>
            </a>
            <button
              type="button"
              onClick={handleToggleAllFaq}
              disabled={filteredFaqItems.length === 0}
              className="px-3.5 py-2 min-h-[44px] text-xs font-medium text-[#f0c850] bg-[#050d1a] hover:bg-[#0f2038] border border-[#d4af37]/35 rounded-md transition-colors whitespace-nowrap disabled:opacity-40"
            >
              {allFaqOpen ? 'Tout replier' : 'Tout déplier'}
            </button>
          </div>
        </div>

        {/* Barre de recherche et filtre thématique FAQ */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-7 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Rechercher dans la FAQ (ex. acétylcholine, VFC, dorsal, froid, sommeil)..."
              aria-label="Rechercher une question dans la FAQ"
              className="w-full pl-10 pr-10 py-2.5 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
            />
            {faqQuery && (
              <button
                type="button"
                onClick={() => setFaqQuery('')}
                aria-label="Effacer la recherche"
                className="p-2 text-slate-400 hover:text-white absolute right-1.5 top-1/2 -translate-y-1/2 rounded"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              value={faqCategory}
              onChange={(e) => setFaqCategory(e.target.value)}
              aria-label="Filtrer la FAQ par thème"
              className="w-full px-3 py-2.5 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-xs sm:text-sm text-slate-200 focus:border-[#d4af37] focus:outline-none"
            >
              <option value="all">Tous les thèmes ({VAGUS_FAQ_ITEMS.length})</option>
              {faqCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 text-xs font-mono tabular-nums text-slate-400 md:text-right">
            <span className="text-[#f0c850] font-semibold">{filteredFaqItems.length}</span> /{' '}
            {VAGUS_FAQ_ITEMS.length} résultat{filteredFaqItems.length > 1 ? 's' : ''}
          </div>
        </div>

        {/* Liste des questions filtrées */}
        {filteredFaqItems.length === 0 ? (
          <div className="bg-[#050d1a] border border-slate-800 rounded-md p-6 text-center space-y-3">
            <p className="text-sm text-slate-200 font-medium">
              Aucune question de la FAQ ne correspond à « {faqQuery.trim()} ».
            </p>
            <p className="text-xs text-slate-400 max-w-xl mx-auto">
              Essayez un autre mot-clé (ex. acétylcholine, VFC, froid, intestin, ventral) ou posez
              votre question directement via le canal support ci-dessous.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setFaqQuery('');
                  setFaqCategory('all');
                }}
                className="px-4 py-2 min-h-[44px] text-xs font-medium text-[#050d1a] bg-[#d4af37] hover:bg-[#f0c850] rounded-md transition-colors"
              >
                Réinitialiser les filtres
              </button>
              <a
                href={supportMailtoHref}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] text-xs font-medium text-[#f0c850] bg-[#0a1628] hover:bg-[#0f2038] border border-[#d4af37]/40 rounded-md transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Besoin d’aide — Contacter le support</span>
              </a>
            </div>
          </div>
        ) : (
          <Accordion
            multiple
            value={openFaqValues}
            onValueChange={setOpenFaqValues}
            className="space-y-3"
          >
            {filteredFaqItems.map((item) => {
              const originalIdx = VAGUS_FAQ_ITEMS.findIndex((f) => f.id === item.id);
              const isOpen = openFaqValues.includes(item.id);

              return (
                <AccordionItem
                  key={item.id}
                  value={item.id}
                  className={`rounded-md border not-last:border-b transition-colors ${
                    isOpen
                      ? 'bg-[#050d1a] border-[#d4af37]/40'
                      : 'bg-[#050d1a]/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <AccordionTrigger className="px-4 sm:px-5 py-4 min-h-[52px] items-center gap-4 hover:no-underline focus-visible:border-[#f0c850] focus-visible:ring-[#f0c850]/40 [&_[data-slot=accordion-trigger-icon]]:text-[#f0c850] [&_[data-slot=accordion-trigger-icon]]:size-5">
                    <div className="space-y-1 pr-2">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#d4af37]">
                        <span>{String(originalIdx + 1).padStart(2, '0')}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span>{item.category}</span>
                      </div>
                      <span className="block text-sm sm:text-base font-medium text-white leading-snug">
                        {item.question}
                      </span>
                    </div>
                  </AccordionTrigger>

                  <AccordionContent className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-800/80 space-y-3">
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {item.answer}
                    </p>
                    <p className="text-xs text-slate-400 pt-2 border-t border-slate-800/60">
                      <strong className="text-[#f0c850]">Principe clé : </strong>
                      {item.keyPrinciple}
                    </p>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}

        {/* Sous-section dédiée : Corrélation Sommeil, Stress et Tonus Vagal */}
        <div
          aria-label="Questions fréquentes sur la corrélation entre sommeil, stress et tonus vagal"
          className="bg-[#050d1a] border border-slate-800 rounded-lg p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37]">
                <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>SOUS-SECTION · SOMMEIL, STRESS &amp; TONUS VAGAL</span>
              </div>
              <h4 className="text-lg sm:text-xl font-semibold text-white">
                Questions fréquentes sur la corrélation entre sommeil, stress et tonus vagal
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
                Comprendre comment la qualité de vos nuits, votre charge de stress quotidienne et
                la flexibilité du frein vagal s’influencent mutuellement.
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleAllSleepFaq}
              className="px-3.5 py-2 min-h-[44px] text-xs font-medium text-[#f0c850] bg-[#0a1628] hover:bg-[#0f2038] border border-[#d4af37]/35 rounded-md transition-colors whitespace-nowrap self-start sm:self-auto shrink-0"
            >
              {allSleepFaqOpen ? 'Tout replier' : 'Tout déplier'}
            </button>
          </div>

          <Accordion
            multiple
            value={openSleepFaqValues}
            onValueChange={setOpenSleepFaqValues}
            className="space-y-3"
          >
            {SLEEP_STRESS_VAGAL_FAQ.map((item, idx) => {
              const isOpen = openSleepFaqValues.includes(item.id);
              return (
                <AccordionItem
                  key={item.id}
                  value={item.id}
                  className={`rounded-md border not-last:border-b transition-colors ${
                    isOpen
                      ? 'bg-[#0a1628] border-[#d4af37]/40'
                      : 'bg-[#0a1628]/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <AccordionTrigger className="px-4 sm:px-5 py-4 min-h-[52px] items-center gap-4 hover:no-underline focus-visible:border-[#f0c850] focus-visible:ring-[#f0c850]/40 [&_[data-slot=accordion-trigger-icon]]:text-[#f0c850] [&_[data-slot=accordion-trigger-icon]]:size-5">
                    <div className="space-y-1 pr-2">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#d4af37]">
                        <span>{String(idx + 1).padStart(2, '0')}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span>{item.category}</span>
                      </div>
                      <span className="block text-sm sm:text-base font-medium text-white leading-snug">
                        {item.question}
                      </span>
                    </div>
                  </AccordionTrigger>

                  <AccordionContent className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-800/80 space-y-3">
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {item.answer}
                    </p>
                    <p className="text-xs text-slate-400 pt-2 border-t border-slate-800/60">
                      <strong className="text-[#f0c850]">Repère pratique : </strong>
                      {item.keyPrinciple}
                    </p>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>

        {/* Canal de support & discussion pour questions non couvertes par le Livre 5 */}
        <div
          id="faq-support-aide"
          className="bg-[#050d1a] border border-[#d4af37]/30 rounded-lg p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37]">
                <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>BESOIN D’AIDE · SUPPORT & CANAL D’ÉCHANGE</span>
              </div>
              <h4 className="text-base sm:text-lg font-semibold text-white">
                Une question spécifique non abordée dans le Livre 5 ?
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Pour toute précision sur un protocole de l’application, l’utilisation du suivi VFC ou
                une question pratique absente de cette FAQ, contactez directement le support Serge
                Dessel Academy. (Hors diagnostic ou avis médical individuel.)
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
              <a
                href={supportMailtoHref}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-xs font-semibold rounded-md transition-colors text-center sm:whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Besoin d’aide · Contacter le support</span>
              </a>

              <button
                type="button"
                onClick={handleCopySupportEmail}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] bg-[#0a1628] hover:bg-[#0f2038] text-slate-200 border border-slate-700 text-xs font-mono rounded-md transition-colors break-all sm:whitespace-nowrap"
              >
                {emailCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                    <span className="text-emerald-300">Adresse copiée</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#f0c850] shrink-0" aria-hidden="true" />
                    <span>{SUPPORT_EMAIL}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label htmlFor="faq-support-question" className="sm:col-span-4 text-xs text-slate-400">
              Préparer votre question avant l’envoi (optionnel) :
            </label>
            <input
              id="faq-support-question"
              type="text"
              value={supportQuestion}
              onChange={(e) => setSupportQuestion(e.target.value)}
              placeholder={
                faqQuery.trim()
                  ? `Ex. ${faqQuery.trim()}...`
                  : 'Décrivez brièvement votre question pour pré-remplir le message...'
              }
              className="sm:col-span-8 w-full px-3 py-2.5 min-h-[44px] bg-[#0a1628] border border-slate-700 rounded-md text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
