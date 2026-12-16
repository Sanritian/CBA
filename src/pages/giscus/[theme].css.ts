import type { APIRoute, GetStaticPaths } from 'astro';

/**
 * Giscus 自定义主题（外挂 CSS）。
 * 按 4 套配色 × 深浅主题生成静态 CSS，供 giscus.app iframe 通过 data-theme 的 URL 加载。
 * 样式语言对齐站内 Lattice 网格版式：1px 描边、直角、mono 标签、悬浮只亮主题色。
 * 字体用相对路径 ../fonts/*，因此在本地预览与 cba.li 下都能取到同一份字体。
 */

type Tokens = {
  bg: string;
  line: string;
  text: string;
  soft: string;
  muted: string;
  dim: string;
  accent: string;
  codeBg: string;
  codeText: string;
};

const PALETTES: Record<string, { dark: Tokens; light: Tokens }> = {
  teal: {
    dark: {
      bg: '#1c1c1c',
      line: '#404040',
      text: '#fafafa',
      soft: '#dadadc',
      muted: '#b0b0b7',
      dim: '#909094',
      accent: '#43cabc',
      codeBg: '#191919',
      codeText: '#d8d8dc',
    },
    light: {
      bg: '#f4f4f1',
      line: '#c6c6c0',
      text: '#17171a',
      soft: '#2c2c31',
      muted: '#5b5b62',
      dim: '#78787f',
      accent: '#12897d',
      codeBg: '#ecece8',
      codeText: '#2c2c31',
    },
  },
  amber: {
    dark: {
      bg: '#1d1a16',
      line: '#494237',
      text: '#fbf7ef',
      soft: '#e2dace',
      muted: '#b7ae9f',
      dim: '#978e80',
      accent: '#e7a44c',
      codeBg: '#171512',
      codeText: '#ddd5c8',
    },
    light: {
      bg: '#f6f1e8',
      line: '#cec5b6',
      text: '#1c1813',
      soft: '#352f27',
      muted: '#645c50',
      dim: '#857d70',
      accent: '#a35f0c',
      codeBg: '#ece4d6',
      codeText: '#2f2922',
    },
  },
  indigo: {
    dark: {
      bg: '#141821',
      line: '#374256',
      text: '#f4f8ff',
      soft: '#d4deee',
      muted: '#a7b5cb',
      dim: '#8796ae',
      accent: '#5da9ff',
      codeBg: '#11151d',
      codeText: '#d3dcec',
    },
    light: {
      bg: '#eef2f8',
      line: '#bdc7d8',
      text: '#121722',
      soft: '#27303f',
      muted: '#536074',
      dim: '#727f93',
      accent: '#1f63c4',
      codeBg: '#e4eaf3',
      codeText: '#283242',
    },
  },
  rose: {
    dark: {
      bg: '#1b1417',
      line: '#4a3740',
      text: '#fdf4f7',
      soft: '#e7d6dc',
      muted: '#bca7af',
      dim: '#9d8790',
      accent: '#f07fa0',
      codeBg: '#171114',
      codeText: '#e0d0d6',
    },
    light: {
      bg: '#f7eff2',
      line: '#d5c1c9',
      text: '#1d1418',
      soft: '#382a30',
      muted: '#665159',
      dim: '#876f78',
      accent: '#c03d68',
      codeBg: '#eee3e8',
      codeText: '#34262d',
    },
  },
};

function renderCss(mode: 'dark' | 'light', c: Tokens): string {
  const tint = mode === 'dark' ? 'rgba(255, 255, 255, 0.035)' : 'rgba(0, 0, 0, 0.035)';
  const tintStrong = mode === 'dark' ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.06)';
  return `/* CBA.LI — Giscus 主题（${mode}） */
@font-face {
  font-family: "Montserrat";
  font-style: normal;
  font-weight: 100 600;
  font-display: swap;
  src: url("../fonts/montserrat-latin.woff2") format("woff2");
}
@font-face {
  font-family: "IBM Plex Mono";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("../fonts/plex-mono-latin.woff2") format("woff2");
}

html {
  color-scheme: ${mode};
  --font-family-sans: "Montserrat", "PingFang SC", "Hiragino Sans GB", "Noto Sans SC",
    "Noto Sans CJK SC", "Source Han Sans SC", "Source Han Sans CN", "Microsoft YaHei",
    "WenQuanYi Micro Hei", system-ui, sans-serif;
  --font-family-monospace: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo,
    "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", monospace;
}
html,
body,
#__next {
  background: transparent !important;
  color: ${c.text};
}
body {
  margin: 0;
  font-family: var(--font-family-sans);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
#__next ::selection {
  background: color-mix(in srgb, ${c.accent} 24%, transparent);
  color: ${c.text};
}
#__next :focus-visible {
  outline: 1px solid ${c.accent};
  outline-offset: -2px;
}

main {
  --bg: ${c.bg};
  --line: ${c.line};
  --text: ${c.text};
  --soft: ${c.soft};
  --muted: ${c.muted};
  --dim: ${c.dim};
  --accent: ${c.accent};
  --code-bg: ${c.codeBg};
  --code-text: ${c.codeText};
  --tint: ${tint};
  --inline: ${tintStrong};
  --font-mono: var(--font-family-monospace);

  --color-prettylights-syntax-comment: var(--dim);
  --color-prettylights-syntax-constant: var(--accent);
  --color-prettylights-syntax-entity: var(--accent);
  --color-prettylights-syntax-storage-modifier-import: var(--soft);
  --color-prettylights-syntax-entity-tag: var(--accent);
  --color-prettylights-syntax-keyword: var(--accent);
  --color-prettylights-syntax-string: var(--accent);
  --color-prettylights-syntax-variable: var(--soft);
  --color-prettylights-syntax-brackethighlighter-unmatched: var(--accent);
  --color-prettylights-syntax-invalid-illegal-text: var(--text);
  --color-prettylights-syntax-invalid-illegal-bg: transparent;
  --color-prettylights-syntax-carriage-return-text: var(--text);
  --color-prettylights-syntax-carriage-return-bg: transparent;
  --color-prettylights-syntax-string-regexp: var(--accent);
  --color-prettylights-syntax-markup-list: var(--soft);
  --color-prettylights-syntax-markup-heading: var(--text);
  --color-prettylights-syntax-markup-italic: var(--soft);
  --color-prettylights-syntax-markup-bold: var(--text);
  --color-prettylights-syntax-markup-deleted-text: var(--text);
  --color-prettylights-syntax-markup-deleted-bg: transparent;
  --color-prettylights-syntax-markup-inserted-text: var(--text);
  --color-prettylights-syntax-markup-inserted-bg: transparent;
  --color-prettylights-syntax-markup-changed-text: var(--soft);
  --color-prettylights-syntax-markup-changed-bg: transparent;
  --color-prettylights-syntax-markup-ignored-text: var(--dim);
  --color-prettylights-syntax-markup-ignored-bg: transparent;
  --color-prettylights-syntax-meta-diff-range: var(--accent);
  --color-prettylights-syntax-brackethighlighter-angle: var(--dim);
  --color-prettylights-syntax-sublimelinter-gutter-mark: var(--dim);
  --color-prettylights-syntax-constant-other-reference-link: var(--accent);

  --color-fg-default: var(--text);
  --color-fg-muted: var(--muted);
  --color-fg-subtle: var(--dim);
  --color-canvas-default: transparent;
  --color-canvas-overlay: ${c.bg};
  --color-canvas-inset: transparent;
  --color-canvas-subtle: transparent;
  --color-border-default: var(--line);
  --color-border-muted: var(--line);
  --color-neutral-muted: var(--inline);
  --color-accent-fg: var(--accent);
  --color-accent-emphasis: var(--accent);
  --color-accent-muted: color-mix(in srgb, var(--accent) 45%, transparent);
  --color-accent-subtle: transparent;
  --color-success-fg: var(--accent);
  --color-attention-fg: var(--soft);
  --color-attention-muted: var(--line);
  --color-attention-subtle: transparent;
  --color-danger-fg: var(--accent);
  --color-danger-muted: var(--line);
  --color-danger-subtle: transparent;
  --color-box-border-info: var(--line);
  --color-primer-shadow-inset: 0 0 #0000;

  --color-btn-text: var(--text);
  --color-btn-bg: transparent;
  --color-btn-border: var(--line);
  --color-btn-shadow: 0 0 #0000;
  --color-btn-inset-shadow: 0 0 #0000;
  --color-btn-hover-bg: transparent;
  --color-btn-hover-border: var(--line);
  --color-btn-active-bg: transparent;
  --color-btn-active-border: var(--accent);
  --color-btn-selected-bg: transparent;
  --color-btn-primary-text: var(--text);
  --color-btn-primary-bg: transparent;
  --color-btn-primary-border: var(--line);
  --color-btn-primary-shadow: 0 0 #0000;
  --color-btn-primary-inset-shadow: 0 0 #0000;
  --color-btn-primary-hover-bg: transparent;
  --color-btn-primary-hover-border: var(--line);
  --color-btn-primary-selected-bg: transparent;
  --color-btn-primary-disabled-text: var(--dim);
  --color-btn-primary-disabled-bg: transparent;
  --color-btn-primary-disabled-border: var(--line);
  --color-action-list-item-default-hover-bg: transparent;
  --color-segmented-control-bg: transparent;
  --color-segmented-control-button-bg: transparent;
  --color-segmented-control-button-selected-border: var(--accent);
  --color-scale-gray-1: var(--tint);
  --color-scale-blue-1: transparent;
  --color-social-reaction-bg-hover: transparent;
  --color-social-reaction-bg-reacted-hover: transparent;

  width: 100% !important;
  max-width: none !important;
  margin: 0 !important;
  padding: 0 !important;
  background: transparent !important;
  color: var(--soft);
  font-family: var(--font-family-sans);
  font-size: 14px;
  line-height: 1.65;
}

/* ---------- 骨架：只用横线分隔，外框交给文章页 .giscus ---------- */
#__next .gsc-main {
  gap: 0 !important;
}
#__next .gsc-comments {
  gap: 0 !important;
}
#__next .gsc-header {
  min-height: 44px;
  padding: 10px 14px;
  gap: 12px;
  border-bottom: 1px solid var(--line);
}
#__next .gsc-left-header {
  gap: 8px;
}
#__next .gsc-comments-count,
#__next .gsc-comments-count-separator,
#__next .gsc-replies-count {
  margin: 0;
  font: 400 11px/1.4 var(--font-mono);
  letter-spacing: 0.05em;
  color: var(--dim);
}
#__next .gsc-header em {
  font: 400 10px/1.4 var(--font-mono);
  font-style: normal;
  letter-spacing: 0.02em;
  color: var(--dim);
}
#__next .gsc-header em a {
  color: var(--dim);
  text-decoration: none;
  transition: color 0.2s;
}
#__next .gsc-header em a:hover {
  color: var(--accent);
}

/* ---------- 表情回应条 ---------- */
#__next .gsc-reactions {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
  padding: 8px 14px;
  border-bottom: 1px solid var(--line);
}
#__next .gsc-reactions > h4.gsc-reactions-count {
  margin: 0;
  font: 400 11px/1.4 var(--font-mono);
  letter-spacing: 0.05em;
  color: var(--dim);
  text-align: left;
}
#__next .gsc-reactions > div {
  flex: 0 0 auto;
  margin: 0 !important;
  gap: 8px !important;
  justify-content: flex-end;
  font-size: 11px !important;
  line-height: 1 !important;
}
#__next .gsc-social-reaction-summary-item,
#__next .gsc-reactions-button {
  height: 26px;
  border: 1px solid var(--line);
  border-radius: 0 !important;
  background-color: transparent !important;
  color: var(--muted) !important;
  font: 400 11px/1 var(--font-mono);
  text-decoration: none;
  transition: color 0.2s, border-color 0.2s;
}
#__next .gsc-reactions-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
  list-style: none;
}
#__next .gsc-reactions-button::-webkit-details-marker {
  display: none;
}
#__next .gsc-social-reaction-summary-item:hover:enabled,
#__next .gsc-reactions-button:hover {
  background-color: transparent !important;
  color: var(--accent) !important;
}
#__next .gsc-social-reaction-summary-item.has-reacted {
  border-color: color-mix(in srgb, var(--accent) 55%, transparent);
  background-color: transparent !important;
  color: var(--accent) !important;
}
#__next .gsc-social-reaction-summary-item.has-reacted:hover:enabled {
  background-color: transparent !important;
}
#__next .gsc-direct-reaction-button {
  border-radius: 0 !important;
  background: transparent !important;
  color: var(--muted) !important;
  font-family: var(--font-mono);
  transition: color 0.2s;
}
#__next .gsc-direct-reaction-button:hover {
  color: var(--accent) !important;
}
#__next .gsc-reactions-popover {
  border-radius: 0 !important;
  border: 1px solid var(--line) !important;
  background: ${c.bg} !important;
  box-shadow: none !important;
}
#__next .gsc-reactions-popover a {
  color: var(--accent);
}

/* ---------- 排序按钮 ---------- */
#__next .gsc-right-header.BtnGroup {
  flex: 0 0 auto;
  gap: 0;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 0 !important;
  background: transparent !important;
  overflow: hidden;
}
#__next .gsc-right-header .BtnGroup-item {
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
}
#__next .gsc-right-header .BtnGroup-item + .BtnGroup-item {
  border-left: 1px solid var(--line) !important;
}
#__next .gsc-right-header .BtnGroup-item .btn {
  padding: 6px 10px !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  color: var(--dim) !important;
  font: 400 10.5px/1.2 var(--font-mono);
  letter-spacing: 0.04em;
}
#__next .gsc-right-header .BtnGroup-item .btn:hover {
  color: var(--accent) !important;
}
#__next .gsc-right-header .BtnGroup-item--selected .btn {
  color: var(--text) !important;
}

/* ---------- 评论输入框 ---------- */
#__next .gsc-comment-box {
  width: 100%;
  margin: 0;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  font-size: 14px;
  line-height: 1.65;
}
#__next .gsc-timeline + .gsc-comment-box {
  border-top: 1px solid var(--line) !important;
}
#__next .gsc-comment-box-tabs {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 42px;
  padding: 0 14px;
  border: 0 !important;
  border-bottom: 1px solid var(--line) !important;
  border-radius: 0 !important;
  background: transparent !important;
}
#__next .gsc-comment-box-tabs > div:first-child {
  display: flex;
  align-items: stretch;
  align-self: stretch;
  gap: 18px;
  margin: 0 !important;
}
#__next .gsc-comment-box-tabs button {
  position: relative;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  font: 400 11px/1.2 var(--font-mono) !important;
  letter-spacing: 0.06em;
  color: var(--dim) !important;
  transition: color 0.2s;
}
#__next .gsc-comment-box-tabs button.color-text-primary {
  color: var(--text) !important;
}
#__next .gsc-comment-box-tabs button.color-text-primary::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--accent);
}
#__next .gsc-comment-box-tabs button:hover {
  color: var(--accent) !important;
}
#__next .gsc-comment-box-md-toolbar {
  display: inline-flex;
  align-items: center;
  margin: 0 !important;
}
#__next .gsc-toolbar-item {
  display: inline-flex;
  align-items: center;
  padding: 4px;
  border: 0;
  background: transparent;
  color: var(--dim);
  transition: color 0.2s;
}
#__next .gsc-toolbar-item:hover,
#__next .gsc-toolbar-item:focus {
  color: var(--accent);
}
#__next .gsc-comment-box-main {
  margin: 14px;
}
#__next .gsc-comment-box-write {
  border-radius: 0 !important;
}
#__next .gsc-comment-box-write:focus-within {
  border-color: var(--line) !important;
  box-shadow: none !important;
  outline: none;
}
#__next .form-control {
  background-color: transparent !important;
  border-color: var(--line) !important;
  border-radius: 0 !important;
  color: var(--text) !important;
  font-family: var(--font-family-sans);
  font-size: 14px !important;
  line-height: 1.65 !important;
  box-shadow: none !important;
}
#__next .form-control:focus {
  border-color: var(--line) !important;
  box-shadow: none !important;
  outline: none;
}
#__next .gsc-comment-box-textarea {
  min-height: 108px;
  max-height: 460px;
  padding: 12px 14px;
  border: 1px solid var(--line) !important;
  border-bottom-style: solid !important;
  resize: vertical;
}
#__next .gsc-comment-box-textarea::placeholder {
  color: var(--dim);
}
#__next .gsc-comment-box-textarea:focus {
  outline: 1px solid var(--accent);
  outline-offset: -4px;
}
#__next .gsc-comment-box-textarea:disabled {
  cursor: not-allowed;
  color: var(--dim) !important;
}
#__next .gsc-comment-box-textarea-extras {
  padding: 7px 10px;
  border: 1px solid var(--line) !important;
  border-top: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  color: var(--dim);
}
#__next .gsc-comment-box-markdown-hint {
  color: var(--dim);
  text-decoration: none;
  transition: color 0.2s;
}
#__next .gsc-comment-box-markdown-hint:hover {
  color: var(--accent);
}
#__next .gsc-comment-box-bottom {
  align-items: center;
  margin: 0 !important;
  padding: 12px 14px;
  border-top: 1px solid var(--line);
}
#__next .gsc-comment-box-buttons {
  gap: 8px;
  margin-inline-start: auto;
}
#__next .gsc-comment-box-buttons .btn {
  margin: 0 !important;
}
#__next .gsc-comment-box-preview {
  padding: 4px 2px 10px;
  border-bottom: 0 !important;
}
#__next .gsc-comment-box-preview:empty::before {
  content: "—";
  color: var(--dim);
}

/* ---------- 按钮 ---------- */
#__next .btn,
#__next .btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8px 12px !important;
  border: 1px solid var(--line) !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  color: var(--text) !important;
  font: 400 11px/1.2 var(--font-mono) !important;
  letter-spacing: 0.04em;
  text-decoration: none;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s;
}
#__next .btn:hover,
#__next .btn-primary:hover {
  border-color: var(--line) !important;
  background: transparent !important;
  color: var(--accent) !important;
}
#__next .btn:disabled,
#__next .btn-primary:disabled {
  border-color: var(--line) !important;
  background: transparent !important;
  color: var(--dim) !important;
  cursor: not-allowed;
}
#__next .btn .octicon,
#__next .btn-primary .octicon {
  margin-right: 6px;
  color: currentColor !important;
}

/* ---------- 评论列表 ---------- */
#__next .gsc-timeline {
  gap: 0 !important;
}
#__next .gsc-comment {
  padding: 0;
  font-size: 14px;
  line-height: 1.65;
}
#__next .gsc-comment > div {
  border: 0 !important;
  border-top: 1px solid var(--line) !important;
  border-radius: 0 !important;
  background: transparent !important;
}
#__next .gsc-comment-header {
  padding: 12px 14px 0;
  gap: 10px;
  align-items: center;
}
#__next .gsc-comment-author {
  gap: 6px;
  flex-wrap: wrap;
}
#__next .gsc-comment-author-avatar {
  align-items: center;
  gap: 0;
  color: inherit;
  text-decoration: none;
}
#__next .gsc-comment-author-avatar img,
#__next .gsc-reply-author-avatar img {
  width: 24px;
  height: 24px;
  margin-right: 8px;
  border: 1px solid var(--line);
  border-radius: 0 !important;
  filter: grayscale(0.15);
}
#__next .gsc-comment-author .link-primary,
#__next .gsc-reply-author .link-primary {
  font: 400 12px/1.4 var(--font-mono);
  letter-spacing: 0.02em;
  color: var(--text);
}
#__next .gsc-comment-author .link-primary:hover,
#__next .gsc-reply-author .link-primary:hover {
  color: var(--accent);
}
#__next .gsc-comment-author time,
#__next .gsc-reply-author time {
  font: 400 10.5px/1.4 var(--font-mono);
  letter-spacing: 0.02em;
  color: var(--dim);
}
#__next .gsc-comment-author a:hover time,
#__next .gsc-reply-author a:hover time {
  color: var(--accent);
}
#__next .gsc-comment-author > div span,
#__next .gsc-reply-author > div span {
  border: 1px solid var(--line) !important;
  border-radius: 0 !important;
  padding: 0 5px;
  color: var(--dim) !important;
  font: 400 9.5px/1.6 var(--font-mono) !important;
  letter-spacing: 0.04em;
}
#__next .gsc-comment-edited,
#__next .gsc-reply-edited {
  border: 0;
  background: transparent;
  color: var(--dim);
  font: 400 10px/1.4 var(--font-mono);
  transition: color 0.2s;
}
#__next .gsc-comment-edited:hover,
#__next .gsc-reply-edited:hover {
  color: var(--accent);
}
#__next .gsc-comment-content {
  padding: 8px 14px 14px;
  border-radius: 0 !important;
  color: var(--soft);
  font-size: 15px;
  line-height: 1.75;
  letter-spacing: 0.005em;
}
#__next .gsc-comment-content.minimized {
  padding: 10px 14px;
  border-top: 1px solid var(--line);
  background: transparent !important;
}
#__next .gsc-comment-footer {
  margin: 0 !important;
  padding: 0 14px 12px;
  gap: 12px;
  align-items: center;
}
#__next .gsc-comment-reactions {
  gap: 6px;
  margin: 0 !important;
}
#__next .gsc-upvote-button {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: auto;
  padding: 4px 0;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  color: var(--dim) !important;
  font: 400 11px/1 var(--font-mono);
  transition: color 0.2s;
}
#__next .gsc-upvote-button:hover:enabled {
  color: var(--accent) !important;
}
#__next .gsc-upvote-button.has-reacted {
  color: var(--accent) !important;
}
#__next .gsc-upvote-button:disabled {
  cursor: not-allowed;
}
#__next .gsc-comment-replies-count {
  margin: 0 !important;
}
#__next .gsc-comment-replies-count span {
  font: 400 10.5px/1.4 var(--font-mono);
  color: var(--dim) !important;
}

/* ---------- 回复 ---------- */
#__next .gsc-replies {
  padding-top: 0;
  border-top: 1px solid var(--line) !important;
  border-radius: 0 !important;
  background: var(--tint) !important;
}
#__next .gsc-reply {
  padding: 12px 14px 10px;
}
#__next .gsc-reply-header {
  margin-bottom: 4px;
  padding: 0;
}
#__next .gsc-reply-author {
  gap: 6px;
}
#__next .gsc-reply-author-avatar img {
  width: 22px;
  height: 22px;
  margin-right: 0;
}
#__next .gsc-reply-content {
  padding-bottom: 6px;
  color: var(--soft);
  font-size: 14.5px;
  line-height: 1.7;
}
#__next .gsc-reply-footer {
  margin-bottom: 0;
}
#__next .gsc-reply-reactions {
  gap: 6px;
  margin-inline-start: 0;
}
#__next .gsc-tl-line {
  inset-inline-start: 25px;
  width: 1px !important;
  background-color: var(--line) !important;
}
#__next .gsc-reply-box {
  padding: 12px 14px;
  border-top: 1px solid var(--line) !important;
  border-radius: 0 !important;
  background: transparent !important;
}
#__next .gsc-reply-box .gsc-comment-box-tabs {
  padding: 0;
  border-top: 0 !important;
}
#__next .gsc-reply-box .gsc-comment-box-main {
  margin: 10px 0 0;
}
#__next .gsc-reply-box .gsc-comment-box-bottom {
  padding: 10px 0 0;
}

/* ---------- 分页与加载 ---------- */
#__next .gsc-pagination {
  margin: 0;
  padding: 12px 14px;
  border-top: 1px solid var(--line);
  background-image: none !important;
  background-color: transparent !important;
}
#__next .gsc-pagination-button {
  gap: 4px;
  padding: 8px 12px;
  border: 1px solid var(--line);
  border-radius: 0 !important;
  background: transparent;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.4;
  transition: color 0.2s;
}
#__next .gsc-pagination-button span {
  color: inherit !important;
  font-weight: 400 !important;
}
#__next .gsc-pagination-button:hover {
  color: var(--accent);
}
#__next .gsc-loading {
  gap: 10px;
  padding: 28px 14px;
}
#__next .gsc-loading-image {
  display: none;
}
#__next .gsc-loading-text {
  color: var(--dim);
  font: 400 11px/1.4 var(--font-mono);
  letter-spacing: 0.05em;
}

/* ---------- Markdown 正文 ---------- */
#__next .markdown {
  overflow-wrap: break-word;
}
#__next .markdown a {
  color: var(--text);
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--accent) 55%, transparent);
  text-underline-offset: 3px;
  transition: color 0.2s;
}
#__next .markdown a:hover {
  color: var(--accent);
}
#__next .markdown strong {
  font-weight: 500;
  color: var(--text);
}
#__next .markdown h1,
#__next .markdown h2,
#__next .markdown h3,
#__next .markdown h4,
#__next .markdown h5,
#__next .markdown h6 {
  margin: 1.2em 0 0.5em;
  padding: 0;
  border: 0;
  color: var(--text);
  font-weight: 500;
  line-height: 1.4;
  letter-spacing: 0.01em;
}
#__next .markdown h1,
#__next .markdown h2 {
  font-size: 18px;
}
#__next .markdown h3 {
  font-size: 16px;
}
#__next .markdown h4,
#__next .markdown h5,
#__next .markdown h6 {
  font-size: 14.5px;
}
#__next .markdown code:not(pre > code),
#__next .markdown tt {
  padding: 1px 5px;
  border-radius: 0 !important;
  background-color: var(--inline) !important;
  color: var(--soft);
  font-family: var(--font-mono);
  font-size: 12.5px;
}
#__next .markdown pre,
#__next .markdown .highlight pre {
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 0 !important;
  background-color: var(--code-bg) !important;
  color: var(--code-text);
  font-family: var(--font-mono);
  font-size: 12.5px;
  line-height: 1.7;
}
#__next .markdown pre > code {
  background: transparent !important;
  padding: 0;
  color: inherit;
}
#__next .markdown blockquote {
  padding-inline: 12px;
  border-inline-start: 1px solid var(--accent);
  color: var(--soft);
}
#__next .markdown blockquote > :first-child {
  margin-top: 0;
}
#__next .markdown blockquote > :last-child {
  margin-bottom: 0;
}
#__next .markdown hr {
  height: 1px;
  margin: 1.2em 0;
  background-color: var(--line);
}
#__next .markdown img {
  border: 1px solid var(--line);
  border-radius: 0 !important;
}
#__next .markdown kbd {
  padding: 1px 5px;
  border: 1px solid var(--line);
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  color: var(--soft);
  font-family: var(--font-mono);
  font-size: 11px;
}
#__next .markdown table {
  border: 1px solid var(--line);
  background: transparent !important;
}
#__next .markdown table th,
#__next .markdown table td {
  border-color: var(--line);
}
#__next .markdown table tr:nth-child(2n) {
  background-color: var(--tint) !important;
}
#__next .markdown table th {
  color: var(--text);
  font-weight: 500;
}
`;
}

export const getStaticPaths = (() => {
  const paths: { params: { theme: string }; props: { mode: 'dark' | 'light'; tokens: Tokens } }[] = [];
  for (const [name, pair] of Object.entries(PALETTES)) {
    paths.push({ params: { theme: `${name}-dark` }, props: { mode: 'dark', tokens: pair.dark } });
    paths.push({ params: { theme: `${name}-light` }, props: { mode: 'light', tokens: pair.light } });
  }
  return paths;
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const { mode, tokens } = props as { mode: 'dark' | 'light'; tokens: Tokens };
  return new Response(renderCss(mode, tokens), {
    headers: {
      'Content-Type': 'text/css; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
