import { loadState, saveState } from '../../core/store';
import { summarizePaper, type PaperAnswer, type PaperItemResult } from '../../core/paper';

/**
 * 辅助工具：汇总一份考卷的作答。客观题本地判分，主观题标记待对话侧模型评分。
 * 本工具不替主观题打分、不生成新的解析；主观评分由豆包对话侧完成。
 */
export default async function summarizePaperTool(input: Record<string, unknown>) {
  const name = typeof input.quiz_name === 'string' ? input.quiz_name.trim() : '';
  const answersJson = typeof input.answers === 'string' ? input.answers : '';

  if (!name) {
    return { isError: true, content: [{ type: 'text', text: '缺少 quiz_name。' }] };
  }

  const state = await loadState();
  const quiz = state.quizzes[name];
  if (!quiz) {
    return { isError: true, content: [{ type: 'text', text: `本地没有题库《${name}》。` }] };
  }

  let answers: PaperAnswer[] = [];
  if (answersJson.trim()) {
    try {
      const parsed = JSON.parse(answersJson);
      if (!Array.isArray(parsed)) throw new Error('answers 不是数组');
      answers = parsed.map((a) => {
        const r = a as Record<string, unknown>;
        return { qid: Number(r.qid), answer: String(r.answer ?? '') };
      });
    } catch {
      return { isError: true, content: [{ type: 'text', text: 'answers 不是合法的 [{qid, answer}] JSON 数组。' }] };
    }
  }

  const summary = summarizePaper(quiz.questions, answers);

  // 客观错题并入错题本（与历史错题去重合并）
  const prev = Array.isArray(state.wrong[name]) ? state.wrong[name] : [];
  const merged = [...new Set([...prev, ...summary.wrong_ids])];
  state.wrong[name] = merged;
  await saveState(state);

  const items: PaperItemResult[] = summary.items;
  return {
    content: [
      {
        type: 'text',
        text: `《${name}》已交卷：客观 ${summary.objective_passed}/${summary.objective_count} 正确，主观待评 ${summary.subjective_pending} 题，错题 ${merged.length} 道。`
      }
    ],
    structuredContent: [
      {
        paper_id: name,
        title: `${name} · 批卷汇总`,
        total: summary.total,
        objective_count: summary.objective_count,
        objective_passed: summary.objective_passed,
        subjective_pending: summary.subjective_pending,
        wrong_count: merged.length,
        items: JSON.stringify(items)
      }
    ]
  };
}
