import { getStorage, setStorage } from '@doubao-dev/framework/api';
import type { Question, Quiz } from './types';

const STATE_KEY = 'quiz_sauce_state';

export interface QuizAttempt {
  quiz: string;
  qid: number;
  user_answer: string;
  passed: boolean | null;
  kind: string;
  at: string;
}

export interface QuizState {
  quizzes: Record<string, Quiz>;
  wrong: Record<string, number[]>;
  flagged: Record<string, number[]>;
  attempts: QuizAttempt[];
}

function emptyState(): QuizState {
  return { quizzes: {}, wrong: {}, flagged: {}, attempts: [] };
}

export async function loadState(): Promise<QuizState> {
  try {
    const res = await getStorage<QuizState>({ key: STATE_KEY });
    const data = res?.data;
    if (!data || typeof data !== 'object') return emptyState();
    return { ...emptyState(), ...data };
  } catch {
    return emptyState();
  }
}

export async function saveState(state: QuizState): Promise<void> {
  await setStorage({ key: STATE_KEY, data: state });
}

export function findQuestion(quiz: Quiz, qid: number): Question | undefined {
  return quiz.questions.find((q) => q.id === qid);
}

export function now(): string {
  return new Date().toISOString();
}
