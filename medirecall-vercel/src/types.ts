export type CardStatus = 'draft' | 'needs-verification' | 'verified';
export type CardKind = 'muscle' | 'test' | 'concept';
export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface Course {
  id: string;
  title: string;
  description: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  description: string;
  createdAt: number;
}

export interface ClinicalTest {
  id: string;
  name: string;
  target: string;
  position: string;
  procedure: string;
  positiveFinding: string;
  interpretation: string;
  limitations: string;
}

export interface KnowledgeCard {
  id: string;
  lessonId: string;
  title: string;
  kind: CardKind;
  origin: string;
  insertion: string;
  pathway: string;
  function: string;
  innervation: string;
  tests: ClinicalTest[];
  memoryHook: string;
  commonConfusion: string;
  source: string;
  status: CardStatus;
  notes: string;
  imageUrl: string;
}

export interface ReviewRecord {
  dueAt: number;
  intervalDays: number;
  ease: number;
  reviewCount: number;
  lastReviewed?: number;
}

export interface QuizQuestion {
  id: string;
  lessonId: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  relatedCardIds: string[];
}

export interface ClinicalCase {
  id: string;
  lessonId: string;
  title: string;
  scenario: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  relatedCardIds: string[];
}

export interface StudySession {
  id: string;
  date: number;
  type: 'flashcard' | 'quiz' | 'game' | 'case';
  count: number;
  correct?: number;
}

export interface AppData {
  version: number;
  courses: Course[];
  lessons: Lesson[];
  cards: KnowledgeCard[];
  questions: QuizQuestion[];
  cases: ClinicalCase[];
  reviews: Record<string, ReviewRecord>;
  sessions: StudySession[];
  settings: { dailyTarget: number };
}

export interface FlashcardItem {
  id: string;
  cardId: string;
  lessonId: string;
  title: string;
  question: string;
  answer: string;
  topic: string;
}
