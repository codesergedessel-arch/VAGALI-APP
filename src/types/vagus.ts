export type ModuleId = 'urgence' | 'plan30' | 'vfc' | 'preuves' | 'debunk' | 'regulation' | 'csd360';

export interface Vision360Pillar {
  id: string;
  code: string;
  title: string;
  summary: string;
  after40Focus: string;
  applicationLink: ModuleId;
  applicationLabel: string;
}

export type RoutinePeriod = 'matin' | 'journee' | 'soir';

export interface RoutineItem {
  id: string;
  period: RoutinePeriod;
  label: string;
  timing: string;
  protocol: string;
  mechanism: string;
}

export type DayTasksMap = Record<string, boolean>;
export type PlanProgressMap = Record<number, DayTasksMap>; // day 1..30 -> taskId -> checked

export interface VfcEntry {
  id: string;
  weekNumber: number;
  date: string; // YYYY-MM-DD
  restingVfcMs: number;
  stressLevel: number; // 1..10
  sleepQuality: number; // 1..10
  note?: string;
}

export type MethodObjective =
  | 'Reset Rapide'
  | 'Fond / VFC'
  | 'Intestin & Humeur'
  | 'Détente / Complément'
  | 'Pathologie médicale';

export type EvidenceLevel = 'eleve' | 'modere' | 'faible';

export interface MethodItem {
  id: string;
  title: string;
  objective: MethodObjective;
  evidenceLevel: EvidenceLevel;
  effectType: 'État (temporaire)' | 'Trait (neuroplasticité)' | 'Clinique ciblé' | 'Non démontré';
  mechanism: string;
  protocol: string;
  cautions: string;
}

export interface AnatomyBranch {
  id: string;
  title: string;
  segment: string;
  afferentRole: string;
  efferentRole: string;
  clinicalNote: string;
}

export interface PolyvagalState {
  id: 'ventral' | 'sympathique' | 'dorsal';
  name: string;
  pathway: string;
  neurobiology: string;
  signs: string[];
  objective: string;
}

export interface MythItem {
  id: string;
  myth: string;
  verdict: string;
  neurobiology: string;
  originOfConfusion: string;
  safetyNote: string;
}

export interface QuizQuestion {
  id: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  keyPrinciple: string;
}

export interface DailyWellnessEntry {
  id: string;
  date: string; // YYYY-MM-DD
  sleepQuality: number; // 1..10
  stressLevel: number; // 1..10
  note?: string;
}

export interface PlanDayRating {
  sleepQuality?: number; // 1..10
  stressLevel?: number; // 1..10
}

export type PlanDailyRatingsMap = Record<number, PlanDayRating>; // day 1..30

export interface NutritionPillar {
  id: 'fermentes' | 'prebiotiques';
  code: string;
  title: string;
  subtitle: string;
  evidenceLabel: string;
  vagalMechanism: string;
  keyCompounds: string[];
  foodExamples: string[];
  integrationRule: string;
  cautions: string;
}

export interface GutBrainStep {
  id: string;
  step: string;
  title: string;
  summary: string;
  vagusMechanism: string;
  bookPrinciple: string;
}

export type AccessTier = 'tester60' | 'developer' | 'client_entitlement';

export interface UserProfile {
  lastName: string;
  firstName: string;
  age?: number;
  email: string;
}

export interface AccessSession {
  user: UserProfile;
  uid?: string;
  tier: AccessTier;
  source?: string;
  codeUsed?: string | null;
  activatedAt: number; // timestamp ms (première activation serveur pour tester60)
  expiresAt: number | null; // null = accès permanent (developer ou droit actif côté API centrale)
}

export interface PersistedAppState {
  activeModule: ModuleId;
  selectedDay: number;
  planProgress: PlanProgressMap;
  planDailyRatings: PlanDailyRatingsMap;
  dailyWellnessEntries: DailyWellnessEntry[];
  vfcEntries: VfcEntry[];
  diveDurationSec: number;
  sighCyclesTarget: number;
  /** Profil indicatif (exports PDF & pré-remplissage) — ne confère aucun droit d'accès. */
  userProfile: UserProfile | null;
}
