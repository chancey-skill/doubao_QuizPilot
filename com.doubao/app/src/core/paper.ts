import type { Question, QType } from "./types";
import { grade } from "./grader";

/** 考卷固定顺序：单选 → 多选 → 判断 → 名词解释/填空 → 主观/计算。 */
export const PAPER_ORDER: QType[] = ["single", "multiple", "judge", "fill", "subjective"];

export interface ComposeOptions {
  /** 每个题型最多取多少题；缺省取全部。 */
  limitPerType?: Partial<Record<QType, number>>;
}

/** 按考卷顺序把题库题目排成一份考卷，只重排顺序，不改动题目内容。 */
export function composePaper(questions: Question[], opts: ComposeOptions = {}): Question[] {
  const picked: Question[] = [];
  for (const type of PAPER_ORDER) {
    const pool = questions.filter((q) => q.type === type);
    const limit = opts.limitPerType?.[type];
    const slice = limit === undefined ? pool : pool.slice(0, limit);
    picked.push(...slice);
  }
  // 兜底：任何未被归类的题目排在最后
  const rest = questions.filter((q) => !PAPER_ORDER.includes(q.type));
  return [...picked, ...rest];
}

export interface PaperAnswer {
  qid: number;
  answer: string;
}

export interface PaperItemResult {
  qid: number;
  type: QType;
  passed: boolean | null;
  needs_model: boolean;
  user_answer: string;
  std_answer?: string | string[] | null;
  reason: string;
}

export interface PaperSummary {
  total: number;
  objective_count: number;
  objective_passed: number;
  subjective_pending: number;
  wrong_ids: number[];
  items: PaperItemResult[];
}

/** 汇总一份考卷的作答：客观题本地判分，主观题标记为待模型评分。 */
export function summarizePaper(questions: Question[], answers: PaperAnswer[]): PaperSummary {
  const ansMap = new Map(answers.map((a) => [a.qid, a.answer]));

  const items: PaperItemResult[] = [];
  let objectiveCount = 0;
  let objectivePassed = 0;
  let subjectivePending = 0;
  const wrongIds: number[] = [];

  for (const q of questions) {
    const user = ansMap.get(q.id) ?? "";

    if (q.type === "subjective") {
      const grade = q.model_grade;
      if (grade) {
        // 对话侧模型已回写评分：按已评定处理，不再计入待评。
        items.push({
          qid: q.id,
          type: q.type,
          passed: grade.passed,
          needs_model: false,
          user_answer: user,
          std_answer: q.answer,
          reason: "AI 评定"
        });
      } else {
        // 主观题一律交回对话侧模型评分，不本地判对错、不进错题本。
        subjectivePending += 1;
        items.push({
          qid: q.id,
          type: q.type,
          passed: null,
          needs_model: true,
          user_answer: user,
          std_answer: q.answer,
          reason: "待模型评定"
        });
      }
      continue;
    }

    const res = grade(q, user);
    objectiveCount += 1;
    if (res.passed === true) objectivePassed += 1;
    if (res.passed === false) wrongIds.push(q.id);

    items.push({
      qid: q.id,
      type: q.type,
      passed: res.passed,
      needs_model: res.needs_model,
      user_answer: user,
      std_answer: res.std_answer,
      reason: res.reason
    });
  }

  return {
    total: questions.length,
    objective_count: objectiveCount,
    objective_passed: objectivePassed,
    subjective_pending: subjectivePending,
    wrong_ids: wrongIds,
    items
  };
}
