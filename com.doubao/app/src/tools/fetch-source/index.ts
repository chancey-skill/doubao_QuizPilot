import { request } from '@doubao-dev/framework/api';

const MAX_TEXT = 20000;

/**
 * 辅助工具：GET 拉取指定 URL 的文本内容，交回对话侧模型整理成题目。
 * 仅取文本；docx/pdf 等二进制不在端侧解析。目标域名需在插件白名单内，
 * 且端工具 / 宿主不支持时会如实返回失败。
 */
export default async function fetchSource(input: Record<string, unknown>) {
  const url = typeof input.url === 'string' ? input.url.trim() : '';
  if (!url) {
    return { isError: true, content: [{ type: 'text', text: '缺少 url。' }] };
  }
  if (!/^https?:\/\//i.test(url)) {
    return { isError: true, content: [{ type: 'text', text: 'url 必须是 http/https 完整地址。' }] };
  }

  let result: Awaited<ReturnType<typeof request>>;
  try {
    result = await request({ url, method: 'GET', dataType: 'string' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '网络请求失败';
    return {
      isError: true,
      content: [{ type: 'text', text: `请求失败：${msg}（可能域名未加入白名单或当前环境不支持）。` }]
    };
  }

  const raw = typeof result.data === 'string' ? result.data : JSON.stringify(result.data ?? '');
  const text = raw.length > MAX_TEXT ? `${raw.slice(0, MAX_TEXT)}…（已截断）` : raw;

  return {
    content: [{ type: 'text', text: `已拉取 ${url}，文本 ${raw.length} 字。` }],
    structuredContent: { url, status_code: result.statusCode, text }
  };
}
