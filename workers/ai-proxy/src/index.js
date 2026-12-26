/**
 * Cloudflare Workers AI 代理，供 Sveltia CMS 的 customendpoint AI 提供商调用。
 *
 * 路由：POST /v1/chat/completions
 * 使用 Workers AI binding（wrangler.jsonc 里的 AI），不需要把 Cloudflare API Token 暴露到浏览器。
 *
 * 可选环境变量 / Secrets：
 * - PROXY_TOKEN：设置后，请求必须带 `Authorization: Bearer <PROXY_TOKEN>` 或 `x-api-key`
 * - ALLOWED_ORIGINS：逗号分隔的允许来源，默认包含 cba.li 和本地开发地址
 */

const DEFAULT_ORIGINS = [
  'https://cba.li',
  'https://www.cba.li',
  'http://localhost:4321',
  'http://127.0.0.1:4321',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

function getCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const configured = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allowed = configured.length ? configured : DEFAULT_ORIGINS;
  const allowOrigin = allowed.includes(origin) ? origin : '';
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, content-type, accept, x-api-key',
    'Access-Control-Expose-Headers': 'Content-Disposition, Content-Type, Content-Length, X-Ascify-Animated, X-Ascify-Cache, X-Ascify-Columns, X-Ascify-Frames, X-Ascify-Ms, X-Ascify-Rows',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (allowOrigin) headers['Access-Control-Allow-Origin'] = allowOrigin;
  return headers;
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

function extractText(result) {
  if (typeof result === 'string') return result;
  if (typeof result?.response === 'string') return result.response;
  if (typeof result?.result?.response === 'string') return result.result.response;
  const content = result?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .join('');
  }
  return '';
}

const MONITOR_TARGETS = {
  '/monitor/status': 'https://jk.hupan.ru/api/v1/public/status',
  '/monitor/servers': 'https://tz.hupan.ru/api/servers',
  '/bili/hp': 'https://bili.cba.li/bilihp',
};

async function proxyIboxVersion(cors) {
  try {
    const upstream = await fetch('https://iboxapi.cc.cd/?format=html', {
      headers: { Accept: 'text/html', 'User-Agent': 'CBA.LI-Monitor/1.0' },
      cf: { cacheTtl: 30, cacheEverything: true },
    });
    if (!upstream.ok) {
      return json({ version: null }, 200, { ...cors, 'Cache-Control': 'no-store' });
    }
    const html = await upstream.text();
    const match = html.match(/feed-publication-version[^>]*>\s*v?(\d+)/i);
    return json({ version: match ? match[1] : null }, 200, { ...cors, 'Cache-Control': 'no-store' });
  } catch {
    return json({ version: null }, 200, { ...cors, 'Cache-Control': 'no-store' });
  }
}

async function proxyMonitor(target, cors) {
  try {
    const upstream = await fetch(target, {
      headers: { Accept: 'application/json', 'User-Agent': 'CBA.LI-Monitor/1.0' },
      cf: { cacheTtl: 30, cacheEverything: true },
    });
    if (!upstream.ok) {
      return json(
        { error: { message: `Upstream ${upstream.status}` } },
        502,
        { ...cors, 'Cache-Control': 'no-store' }
      );
    }
    return new Response(await upstream.text(), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...cors,
      },
    });
  } catch (error) {
    return json(
      { error: { message: error?.message || 'Upstream request failed' } },
      502,
      { ...cors, 'Cache-Control': 'no-store' }
    );
  }
}

async function proxyAscify(request, cors) {
  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('multipart/form-data;')) {
    return json({ error: 'Expected a multipart form with an image file.' }, 400, cors);
  }

  try {
    const upstream = await fetch('https://ascify.cba.li/api/render', {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        Accept: request.headers.get('Accept') || '*/*',
      },
      body: request.body,
    });
    const headers = new Headers(upstream.headers);
    for (const [name, value] of Object.entries(cors)) headers.set(name, value);
    headers.set('Cache-Control', 'no-store');
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers,
    });
  } catch (error) {
    return json({ error: error?.message || 'Ascify upstream request failed.' }, 502, {
      ...cors,
      'Cache-Control': 'no-store',
    });
  }
}

const REIMG_ORIGIN = 'https://reimg.cba.li';
const REIMG_API_BASE = `${REIMG_ORIGIN}/api/v1`;

async function proxyReimg(request, cors, url) {
  const suffix = url.pathname.slice('/reimg'.length) || '/';
  if (!suffix.startsWith('/')) {
    return json({ error: 'Invalid Reimg path.' }, 400, { ...cors, 'Cache-Control': 'no-store' });
  }

  const target = new URL(REIMG_API_BASE + suffix);
  target.search = url.search;

  const headers = new Headers();
  for (const name of ['Accept', 'Content-Type', 'Authorization']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Reimg rejects cross-site POST/DELETE requests unless Origin matches its own.
  headers.set('Origin', REIMG_ORIGIN);
  headers.set('Referer', `${REIMG_ORIGIN}/`);

  const init = { method: request.method, headers, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
  }

  try {
    const upstream = await fetch(target.toString(), init);
    const outHeaders = new Headers();
    for (const name of ['content-type', 'content-disposition', 'content-length', 'accept-ranges']) {
      const value = upstream.headers.get(name);
      if (value) outHeaders.set(name, value);
    }
    for (const [name, value] of Object.entries(cors)) outHeaders.set(name, value);
    outHeaders.set('Cache-Control', 'no-store');
    const responseBody = upstream.status === 204 || upstream.status === 304 ? null : upstream.body;
    return new Response(responseBody, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: outHeaders,
    });
  } catch (error) {
    return json(
      {
        code: 'proxy_error',
        title: 'Reimg upstream unavailable',
        detail: error?.message || 'Reimg upstream request failed.',
      },
      502,
      { ...cors, 'Cache-Control': 'no-store' }
    );
  }
}

function hasValidToken(request, env) {
  if (!env.PROXY_TOKEN) return true;
  const auth = request.headers.get('Authorization') || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const key = request.headers.get('x-api-key') || '';
  return bearer === env.PROXY_TOKEN || key === env.PROXY_TOKEN;
}

export default {
  async fetch(request, env) {
    const cors = getCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);

    if (url.pathname === '/reimg' || url.pathname.startsWith('/reimg/')) {
      return proxyReimg(request, cors, url);
    }

    if (request.method === 'POST' && url.pathname === '/ascify/render') {
      return proxyAscify(request, cors);
    }

    if (request.method === 'GET' && url.pathname === '/ibox/version') {
      return proxyIboxVersion(cors);
    }

    if (request.method === 'GET' && MONITOR_TARGETS[url.pathname]) {
      return proxyMonitor(MONITOR_TARGETS[url.pathname], cors);
    }

    if (request.method === 'GET') {
      return json({ ok: true, service: 'cba-ai-proxy' }, 200, cors);
    }

    if (request.method !== 'POST') {
      return json({ error: { message: 'Method not allowed' } }, 405, cors);
    }

    if (!url.pathname.endsWith('/chat/completions')) {
      return json(
        { error: { message: 'Not found. Use POST /v1/chat/completions' } },
        404,
        cors
      );
    }

    if (!hasValidToken(request, env)) {
      return json({ error: { message: 'Unauthorized' } }, 401, cors);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: { message: 'Invalid JSON body' } }, 400, cors);
    }

    const model = body?.model;
    const messages = body?.messages;
    if (typeof model !== 'string' || !model || !Array.isArray(messages)) {
      return json(
        { error: { message: 'model and messages are required' } },
        400,
        cors
      );
    }

    // 只把 Workers AI 支持的常用参数透传过去，忽略 Sveltia/OpenAI 的附加字段
    const input = { messages };
    for (const key of [
      'temperature',
      'top_p',
      'max_tokens',
      'max_completion_tokens',
      'reasoning_effort',
      'response_format',
    ]) {
      if (body[key] !== undefined) input[key] = body[key];
    }

    try {
      const result = await env.AI.run(model, input);
      const text = extractText(result);
      if (!text) {
        return json(
          { error: { message: 'Workers AI returned an empty response', raw: result } },
          502,
          cors
        );
      }

      return json(
        {
          id: `chatcmpl-${crypto.randomUUID()}`,
          object: 'chat.completion',
          created: Math.floor(Date.now() / 1000),
          model,
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: text },
              finish_reason: 'stop',
            },
          ],
          usage: result?.usage || {},
        },
        200,
        cors
      );
    } catch (error) {
      return json(
        { error: { message: error?.message || 'Workers AI request failed' } },
        502,
        cors
      );
    }
  },
};
