import type { Question, Quiz, QType } from './types';

export interface QuizSummary {
  quiz_id: string;
  title: string;
  question_count: number;
  single_count: number;
  multiple_count: number;
  judge_count: number;
  fill_count: number;
  subjective_count: number;
  wrong_count: number;
}

function emptyCounts() {
  return {
    single: 0,
    multiple: 0,
    judge: 0,
    fill: 0,
    subjective: 0
  };
}

export function countByType(questions: Question[]) {
  const counts = emptyCounts();
  for (const q of questions) {
    if (counts[q.type] !== undefined) counts[q.type] += 1;
  }
  return counts;
}

export function summarize(quiz: Quiz, wrongCount = 0): QuizSummary {
  const counts = countByType(quiz.questions);
  return {
    quiz_id: quiz.name,
    title: quiz.name,
    question_count: quiz.questions.length,
    single_count: counts.single,
    multiple_count: counts.multiple,
    judge_count: counts.judge,
    fill_count: counts.fill,
    subjective_count: counts.subjective,
    wrong_count: wrongCount
  };
}

export type { QType };
