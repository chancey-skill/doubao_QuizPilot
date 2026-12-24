import type { SourceEntry } from './types';

/**
 * 本地站点清单（通用占位）。条目由对话侧模型在运行时按用户提供的学校 /
 * 资料地址补充，插件不内置任何特定学校的仓库或题库。
 * 注意：端工具网络请求受域名白名单校验，未在插件后台配置的域名无法访问。
 */
export const SOURCES: SourceEntry[] = [];

function norm(s: string): string {
  return String(s ?? '').toLowerCase().trim();
}

/**
 * 本地关键词匹配站点清单。纯本地文本匹配，不发起网络请求；
 * 语义上更精确的学校 / 课程判断由对话侧模型完成。
 */
export function matchSources(keyword: string, entries: SourceEntry[] = SOURCES): SourceEntry[] {
  const kw = norm(keyword);
  if (!kw) return entries;
  const tokens = kw.split(/[\s、,，/]+/).filter(Boolean);

  const scored = entries.map((entry) => {
    let score = 0;
    const hay = [entry.school, entry.course, entry.site_name, ...entry.keywords]
      .map(norm)
      .join(' ');
    for (const token of tokens) {
      if (hay.includes(token)) score += 1;
      if (norm(entry.school).includes(token)) score += 2;
      if (norm(entry.course).includes(token)) score += 2;
    }
    return { entry, score };
  });

  return scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.entry);
}
