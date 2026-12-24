import { loadState, saveState, now, findQuestion } from '../../core/store';
import type { ModelGrade } from '../../core/types';

/**
 * 辅助工具：把对话侧模型给出的主观题 AI 评分回写到本地题目上。
 * 工具不替模型判分，只做持久化与回读；评分内容由豆包对话侧模型产出。
 */
export default async function submitModelScore(input: Record<string, unknown>) {
  const name = typeof input.quiz_name === 'string' ? input.quiz_name.trim() : '';
  const qid = typeof input.qid === 'number' ? input.qid : Number(input.qid);
  const comment = typeof input.comment === 'string' ? input.comment.trim() : '';

  if (!name || !Number.isFinite(qid)) {
    return { isError: true, content: [{ type: 'text', text: '缺少 quiz_name 或 qid。' }] };
  }

  const state = await loadState();
  const quiz = state.quizzes[name];
  if (!quiz) {
    return { isError: true, content: [{ type: 'text', text: `本地没有题库《${name}》。` }] };
  }

  const question = findQuestion(quiz, qid);
  if (!question) {
    return { isError: true, content: [{ type: 'text', text: `题库《${name}》里没有第 ${qid} 题。` }] };
  }

  const score = typeof input.score === 'number' && Number.isFinite(input.score) ? input.score : null;
  const passed =
    typeof input.passed === 'boolean' ? input.passed : null;

  const grade: ModelGrade = {
    score,
    comment,
    passed,
    source: 'ai',
    graded_at: now()
  };
  question.model_grade = grade;
  await saveState(state);

  return {
    content: [{ type: 'text', text: `已回写第 ${qid} 题的 AI 评分。` }],
    structuredContent: [
      {
        quiz_id: name,
        qid,
        score,
        passed,
        comment,
        source: 'ai'
      }
    ]
  };
}
