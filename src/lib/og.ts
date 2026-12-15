import sharp from 'sharp';
import { SITE } from './site';

export interface OgInput {
  title: string;
  description?: string;
  /** 左上角小字，默认站点名 */
  kicker?: string;
  /** 右下角小字，例如日期 · 分类 · 分钟 */
  meta?: string;
  /** 右上角/色块使用的分类色 */
  tint?: string;
  /** 右上角标签，默认根据 tint 输出 ARTICLE / BLOG */
  label?: string;
}

const CJK = /[\u2e80-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/;

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;'
  );
}

/** 按“中文 1 个字宽、拉丁 0.56 个字宽”估算换行 */
function wrap(text: string, size: number, maxWidth: number, maxLines: number) {
  const lines: string[] = [];
  let line = '';
  let width = 0;
  for (const ch of Array.from(text.trim())) {
    const w = (CJK.test(ch) ? 1 : 0.56) * size;
    if (width + w > maxWidth && line) {
      lines.push(line);
      line = '';
      width = 0;
      if (lines.length === maxLines) break;
    }
    line += ch;
    width += w;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    // 还有没排完的内容，末尾补省略号
    const used = lines.join('').length;
    if (used < Array.from(text.trim()).length) {
      const last = Array.from(lines[maxLines - 1]);
      last[last.length - 1] = '…';
      lines[maxLines - 1] = last.join('');
    }
  }
  return lines;
}

function titleSize(title: string) {
  const len = Array.from(title).reduce((n, c) => n + (CJK.test(c) ? 1 : 0.56), 0);
  if (len <= 8) return 84;
  if (len <= 13) return 72;
  if (len <= 20) return 60;
  return 52;
}

/** 生成 1200×630 的 OG 卡片（与站点同一套网格与描边） */
export async function renderOg(input: OgInput): Promise<Buffer> {
  const {
    title,
    description = SITE.description,
    kicker = SITE.label,
    meta = SITE.title,
    tint = '#43cabc',
    label,
  } = input;

  const size = titleSize(title);
  const lines = wrap(title, size, 1000, 3);
  const lineH = Math.round(size * 1.24);
  const titleTop = 250;
  const titleBottom = titleTop + (lines.length - 1) * lineH;
  const descLines = wrap(description, 26, 1000, 2);
  const descTop = Math.min(520, titleBottom + 62);

  const grid: string[] = [];
  for (let x = 75; x < 1200; x += 75) grid.push(`<line x1="${x}" y1="60" x2="${x}" y2="570"/>`);
  for (let y = 75; y < 630; y += 75) grid.push(`<line x1="60" y1="${y}" x2="1140" y2="${y}"/>`);

  const titleTspans = lines
    .map(
      (line, i) =>
        `<text x="90" y="${titleTop + i * lineH}" font-family="Noto Sans CJK SC, Noto Sans CJK JP, PingFang SC, Microsoft YaHei, sans-serif" font-size="${size}" font-weight="200" fill="#fafafa" letter-spacing="1">${esc(line)}</text>`
    )
    .join('');

  const descTspans = descLines
    .map(
      (line, i) =>
        `<text x="90" y="${descTop + i * 40}" font-family="Noto Sans CJK SC, Noto Sans CJK JP, PingFang SC, Microsoft YaHei, sans-serif" font-size="26" font-weight="300" fill="#b0b0b7">${esc(line)}</text>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#1c1c1c"/>
  <g stroke="#ffffff" stroke-opacity="0.045" stroke-width="1">${grid.join('')}</g>
  <rect x="60.5" y="60.5" width="1080" height="510" fill="none" stroke="#404040"/>
  <text x="90" y="112" font-family="IBM Plex Mono, monospace" font-size="19" letter-spacing="2" fill="#909094">${esc(kicker)}</text>
  <text x="1110" y="112" text-anchor="end" font-family="Noto Sans CJK SC, Noto Sans CJK JP, sans-serif" font-size="19" letter-spacing="1" fill="${esc(tint)}">${esc(label ?? (input.tint ? 'ARTICLE' : 'BLOG'))}</text>
  ${titleTspans}
  ${descTspans}
  <rect x="90" y="520" width="16" height="16" fill="${esc(tint)}"/>
  <text x="120" y="535" font-family="IBM Plex Mono, monospace" font-size="18" letter-spacing="1" fill="#909094">${esc(meta)}</text>
  <text x="1110" y="535" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="18" fill="#5f5f64">cba.li</text>
</svg>`;

  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}
