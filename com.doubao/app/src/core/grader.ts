// 客观题本地批改。主观题不在本地判分，只返回采分点交宿主模型。
// 移植自 Python 版 core/grader.py。

import type { Question, RawAnswer } from "./types";
import { normalizeAnswer } from "./types";

const JUDGE_TRUE = new Set(["对", "正确", "√", "✓", "true", "是", "a", "y", "yes", "1"]);
const JUDGE_FALSE = new Set(["错", "错误", "×", "✗", "false", "否", "b", "n", "no", "0"]);

function norm(s: unknown): string {
  return String(s ?? "").replace(/\s+/g, "").toLowerCase().trim();
}

function normJudge(s: unknown): string {
  const v = norm(s);
  if (JUDGE_TRUE.has(v)) return "true";
  if (JUDGE_FALSE.has(v)) return "false";
  return v;
}

function answerSet(ans: RawAnswer): string[] {
  const n = normalizeAnswer(ans);
  if (Array.isArray(n)) return n.map((x) => norm(x));
  return [norm(n)];
}

export interface GradeResult {
  passed: boolean | null;
  needs_model: boolean;
  reason: string;
  std_answer?: string | string[] | null;
  score_points?: string[];
  explain?: string;
}

export function grade(question: Question, userAnswer: string): GradeResult {
  const qtype = question.type;
  const user = (userAnswer || "").trim();
  const base = { std_answer: question.answer, explain: question.explain ?? "" };

  if (!user) {
    return { passed: false, needs_model: false, reason: "未作答", ...base };
  }

  if (qtype === "subjective") {
    return {
      passed: null,
      needs_model: true,
      reason: "",
      score_points: question.score_points,
      ...base,
    };
  }

  let ok: boolean;
  if (qtype === "single") {
    ok = answerSet(question.answer).includes(norm(user));
  } else if (qtype === "judge") {
    ok = normJudge(user) === normJudge(question.answer);
  } else if (qtype === "multiple") {
    const given = new Set(norm(user).split(/[,，、\s]+/).filter(Boolean));
    const correct = new Set(answerSet(question.answer));
    ok = given.size === correct.size && [...correct].every((x) => given.has(x));
  } else if (qtype === "fill") {
    const correct = answerSet(question.answer).length
      ? answerSet(question.answer)
      : (question.score_points || []).map((x) => norm(x));
    ok = correct.some((c) => norm(user) === c || c.includes(norm(user)) || norm(user).includes(c));
  } else {
    ok = false;
  }

  return {
    passed: Boolean(ok),
    needs_model: false,
    reason: ok ? "正确" : "答错",
    ...base,
  };
}
