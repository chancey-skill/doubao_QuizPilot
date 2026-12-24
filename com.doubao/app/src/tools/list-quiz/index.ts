import { loadState } from '../../core/store';
import { summarize } from '../../core/summary';

export default async function listQuiz(input: Record<string, unknown>) {
  const state = await loadState();
  const wantName = typeof input.quiz_name === 'string' ? input.quiz_name.trim() : '';

  const entries = Object.entries(state.quizzes).filter(([name, quiz]) => {
    if (wantName) return name === wantName;
    return quiz.questions.length > 0;
  });

  if (entries.length === 0) {
    return {
      content: [{ type: 'text', text: '还没有题库，请先把复习资料导入进来。' }],
      structuredContent: []
    };
  }

  const summaries = entries.map(([name, quiz]) =>
    summarize(quiz, Array.isArray(state.wrong[name]) ? state.wrong[name].length : 0)
  );

  return {
    content: [{ type: 'text', text: `本地共 ${summaries.length} 个题库。` }],
    structuredContent: summaries
  };
}
