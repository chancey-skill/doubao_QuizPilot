import { loadState, saveState } from '../../core/store';
import { summarize } from '../../core/summary';
import type { Question, QType, Quiz } from '../../core/types';

const VALID_TYPES: QType[] = ['single', 'multiple', 'judge', 'fill', 'subjective'];

function asQuestions(raw: unknown): Question[] | null {
  if (!Array.isArray(raw)) return null;
  const out: Question[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (typeof r.title !== 'string' || typeof r.type !== 'string') continue;
    if (!VALID_TYPES.includes(r.type as QType)) continue;
    out.push({ ...(item as Question) });
  }
  return out.length > 0 ? out : null;
}

/**
 * 辅助工具：只负责把对话侧模型已经整理好的题目 JSON 存入本地。
 * 本工具不读取原始资料拆题、不生成题目；分析和出题由豆包对话侧完成。
 */
export default async function importQuiz(input: Record<string, unknown>) {
  const name =
    typeof input.quiz_name === 'string' && input.quiz_name.trim()
      ? input.quiz_name.trim()
      : '我的题库';
  const rawText = typeof input.text === 'string' ? input.text : '';
  const quizJson = typeof input.quiz_json === 'string' ? input.quiz_json : '';

  if (!quizJson.trim()) {
    return {
      isError: true,
      content: [{ type: 'text', text: '缺少题目数组 quiz_json。题目由对话侧整理好后再传入，本工具不拆题。' }]
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(quizJson);
  } catch {
    return {
     isError: true,
      content: [{ type: 'text', text: 'quiz_json 不是合法 JSON，请检查后重试。' }]
    };
  }

  const questions = asQuestions(parsed);
  if (!questions) {
    return {
      isError: true,
      content: [{ type: 'text', text: 'quiz_json 里没有可识别的题目（每项需含 title 和合法 type）。' }]
    };
  }

  const normalized: Question[] = questions.map((q, i) => ({
    ...q,
    id: typeof q.id === 'number' ? q.id : i + 1,
    score_points: Array.isArray(q.score_points) ? q.score_points : []
  }));

  const state = await loadState();
  const quiz: Quiz = {
    name,
    questions: normalized,
    source_refs: [],
    raw_text: rawText.trim() ? rawText : undefined
  };
  state.quizzes[name] = quiz;
  if (!Array.isArray(state.wrong[name])) state.wrong[name] = [];
  await saveState(state);

  const summary = summarize(quiz, state.wrong[name].length);
  return {
    content: [{ type: 'text', text: `已存入《${name}》，共 ${normalized.length} 题。` }],
    structuredContent: [summary]
  };
}
