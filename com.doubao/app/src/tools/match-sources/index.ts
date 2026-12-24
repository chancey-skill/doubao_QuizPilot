import { matchSources } from '../../core/sources';

/**
 * 辅助工具：按学校 / 课程关键词在本地站点清单里匹配候选条目。
 * 只做本地文本匹配，不发起网络请求；精确语义匹配由对话侧模型完成。
 */
export default async function matchSourcesTool(input: Record<string, unknown>) {
  const keyword = typeof input.keyword === 'string' ? input.keyword.trim() : '';
  if (!keyword) {
    return {
      isError: true,
      content: [{ type: 'text', text: '缺少 keyword（学校或课程关键词）。' }]
    };
  }

  const matched = matchSources(keyword);
  if (matched.length === 0) {
    return {
      content: [{ type: 'text', text: '本地站点清单没有匹配条目，可由对话侧模型补充站点信息。' }],
      structuredContent: []
    };
  }

  return {
    content: [{ type: 'text', text: `匹配到 ${matched.length} 个站点条目。` }],
    structuredContent: matched.map((entry) => ({
      source_id: entry.id,
      school: entry.school,
      course: entry.course,
      site_name: entry.site_name,
      url: entry.url,
      note: entry.note ?? ''
    }))
  };
}
