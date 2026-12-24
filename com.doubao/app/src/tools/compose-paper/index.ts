import { loadState } from '../../core/store';
import { composePaper, type ComposeOptions } from '../../core/paper';

/**
 * 辅助工具：把已有题库按考卷固定顺序重排成一份考卷。
 * 只做排序和选题，不改题、不出题；题目由对话侧模型整理入库。
 */
export default async function composePaperTool(input: Record<string, unknown>) {
  const name = typeof input.quiz_name === 'string' ? input.quiz_name.trim() : '';
  if (!name) {
    return {
      isError: true,
      content: [{ type: 'text', text: '缺少 quiz_name。' }]
    };
  }

  const state = await loadState();
  const quiz = state.quizzes[name];
  if (!quiz) {
    return {
      isError: true,
      content: [{ type: 'text', text: `本地没有题库《${name}》。` }]
    };
  }

  let limitPerType: ComposeOptions['limitPerType'];
  if (typeof input.limit_per_type === 'string' && input.limit_per_type.trim()) {
    try {
      limitPerType = JSON.parse(input.limit_per_type);
    } catch {
      return {
        isError: true,
        content: [{ type: 'text', text: 'limit_per_type 不是合法 JSON。' }]
      };
    }
  }

  const paper = composePaper(quiz.questions, { limitPerType });
  const byType: Record<string, number> = {};
  for (const q of paper) byType[q.type] = (byType[q.type] ?? 0) + 1;

  return {
    content: [{ type: 'text', text: `《${name}》考卷共 ${paper.length} 题，已按单选→多选→判断→填空→主观顺序排列。` }],
    structuredContent: [
      {
        paper_id: name,
        title: `${name} · 考卷`,
        question_count: paper.length,
        single_count: byType.single ?? 0,
        multiple_count: byType.multiple ?? 0,
        judge_count: byType.judge ?? 0,
        fill_count: byType.fill ?? 0,
        subjective_count: byType.subjective ?? 0
      }
    ]
  };
}
