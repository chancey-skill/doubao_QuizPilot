// 题库数据模型。题目只来自外部导入 / 本地上传，本模块不生成任何题目。

export type QType = "single" | "multiple" | "judge" | "fill" | "subjective";

/** 主观 / 名词解释类的子标签，供组卷排序和界面展示，模型在产出题目时填写。 */
export type SubKind = "term" | "short" | "essay" | "calc" | "";

export interface Question {
  id: number;
  type: QType;
  /** 主观子类型：term=名词解释, short=简答, essay=论述, calc=计算；客观题为空。 */
  sub_kind?: SubKind;
  title: string;
  options?: string[];
  answer?: string | string[] | null;
  score_points: string[];
  explain?: string;
  source?: string | null;
  /** 主观题由对话侧模型给出的 AI 评分；端工具只负责回写与展示。 */
  model_grade?: ModelGrade;
}

/** 主观题 AI 评分结果（由豆包对话侧模型评定，回写到题目上）。 */
export interface ModelGrade {
  /** 得分（百分制或按采分点）；无法给分时可为 null。 */
  score: number | null;
  /** 评语 / 答题分析。 */
  comment: string;
  /** 是否通过。 */
  passed: boolean | null;
  /** 固定标注 AI，便于在界面区分。 */
  source: "ai";
  graded_at: string;
}

/** 本地站点清单中的一条记录：学校 / 课程 / 站点 / 词条。 */
export interface SourceEntry {
  id: string;
  school: string;
  course: string;
  site_name: string;
  url: string;
  keywords: string[];
  note?: string;
}

export interface Quiz {
  name: string;
  questions: Question[];
  source_refs: string[];
  /** 模型整理题目时所依据的原始资料备份（可选），工具不据此拆题。 */
  raw_text?: string;
}

export type RawAnswer = string | string[] | null | undefined;

export function normalizeAnswer(value: RawAnswer): string | string[] {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map((x) => String(x).trim()).filter(Boolean);
  return String(value).trim();
}
