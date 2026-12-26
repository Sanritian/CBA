# CBA AI Proxy

给 Sveltia CMS 用的 Cloudflare Workers AI 代理。

## 部署

在项目根目录执行：

```bash
npx wrangler deploy -c workers/ai-proxy/wrangler.jsonc
```

部署完成后会得到一个 Worker 地址，例如：

```text
https://cba-ai-proxy.<你的子域>.workers.dev
```

如果不想任何人都能调用这个代理，可以加一个访问令牌：

```bash
npx wrangler secret put PROXY_TOKEN -c workers/ai-proxy/wrangler.jsonc
```

把生成/输入的令牌保存好，稍后填到 Sveltia 后台的 AI 设置里。

## 配置 Sveltia CMS

在 `public/admin/config.yml` 顶层加入（把 Worker 地址和 token 换成自己的）：

```yaml
ai_providers:
  - vendor: customendpoint
    name: Cloudflare Workers AI
    url: https://cba-ai-proxy.<你的子域>.workers.dev/v1
    apiKey: ${input:cbaAiProxyKey}
    apiType: chat-completions
    models:
      - id: '@cf/zai-org/glm-4.7-flash'
        name: GLM-4.7-Flash
      - id: '@cf/qwen/qwen3-30b-a3b-fp8'
        name: Qwen3-30B-A3B
```

说明：

- `url` 里的 `/v1` 不需要写成完整 `/v1/chat/completions`，Sveltia 会自动补全
- 配置了 `PROXY_TOKEN` 后，在 Sveltia 后台「设置 → AI」里把同样的 token 作为 API Key 填入
- 默认允许 `https://cba.li`、`https://www.cba.li` 和本地 4321/3000 端口跨域；如需修改，给 Worker 设置环境变量 `ALLOWED_ORIGINS`，多个域名用逗号分隔
- `POST /ascify/render` 会将 multipart 图片转换请求转发到 `https://ascify.cba.li/api/render`，并透传二进制结果；响应会开放 Ascify 的列数、耗时、动画与下载文件名响应头
- `/reimg/*` 会转发到 `https://reimg.cba.li/api/v1/*`，重写 `Origin` 并补充 CORS 头，供 `/apps/reimg` 在线转换调用（客户端用 job token 鉴权）
- 模型调用使用 Worker 的 `AI` binding，不需要在浏览器里放 Cloudflare API Token
- Workers AI 免费额度为每天 10,000 Neurons
