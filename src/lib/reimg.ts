const reimgApi = (import.meta.env.PUBLIC_REIMG_API || 'https://cba-ai-proxy.sanritian-e06.workers.dev/reimg').trim();

export const REIMG = {
  name: 'Reimg',
  slug: 'reimg',
  api: reimgApi,
  service: 'https://reimg.cba.li/',
  repo: 'https://github.com/Sanritian/Reimg',
  version: '1.2.3',
  description:
    '自托管图像转换与优化工具：上传图片，选择格式、尺寸与质量，在线转换、压缩并下载结果。',
};
