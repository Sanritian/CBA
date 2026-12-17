import Artalk from 'artalk';
import artalkCssUrl from 'artalk/dist/Artalk.css?url';
import { ARTALK } from '../lib/site';

var instance = null;
var artalkCssLoaded = false;

function ensureArtalkCss() {
  if (artalkCssLoaded) return;
  artalkCssLoaded = true;
  var link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = artalkCssUrl;
  document.head.appendChild(link);
}
var toolbarObserver = null;
var sizeObserver = null;
var snapFrame = 0;

function isDark() {
  return document.documentElement.dataset.theme !== 'light';
}
function isEn() {
  return document.documentElement.dataset.lang === 'en';
}

export function cleanupArtalk() {
  if (toolbarObserver) {
    toolbarObserver.disconnect();
    toolbarObserver = null;
  }
  if (sizeObserver) {
    sizeObserver.disconnect();
    sizeObserver = null;
  }
  if (snapFrame) {
    cancelAnimationFrame(snapFrame);
    snapFrame = 0;
  }
  if (!instance) return;
  try { instance.destroy(); } catch (e) {}
  instance = null;
}

export function updateArtalkTheme() {
  if (instance) instance.setDarkMode(isDark());
}

// 评论数同步：Artalk 的列表计数变化时，把文章标题旁的 [data-artalk-count] 一起更新
function syncCommentCount(el) {
  if (!el) return;
  var target = el.closest('.comments') && el.closest('.comments').querySelector('[data-artalk-count]');
  var num = el.querySelector('.atk-comment-count-num');
  if (!target || !num) return;
  var text = (num.textContent || '').trim();
  if (/^\d+$/.test(text) && target.textContent !== text) target.textContent = text;
}

function labelToolbar(el) {
  if (!el) return;
  var bottom = el.querySelector('.atk-main-editor .atk-bottom');
  if (!bottom) return;
  bottom.querySelectorAll('.atk-plug-btn').forEach(function (btn) {
    var icon = btn.querySelector('i[aria-label]');
    if (!icon) return;
    var label = icon.getAttribute('aria-label') || '';
    if (label) {
      var text = /预览|preview/i.test(label)
        ? (isEn() ? 'Markdown preview' : 'Markdown 预览')
        : label;
      btn.setAttribute('aria-label', text);
      btn.setAttribute('title', text);
    }
  });
  var send = bottom.querySelector('.atk-send-btn');
  if (send) {
    var txt = (send.textContent || '').trim();
    if (txt) {
      send.setAttribute('title', txt);
      if (!send.getAttribute('aria-label')) send.setAttribute('aria-label', txt);
    }
  }
}

function placeToolbar(el) {
  if (!el) return;
  var wrap = el.querySelector('.atk-textarea-wrap');
  var bottom = el.querySelector('.atk-main-editor .atk-bottom');
  if (!wrap || !bottom) return;
  // 把工具栏搬进输入框底部，让它看起来贴在 textarea 里
  if (bottom.parentElement !== wrap) wrap.appendChild(bottom);
  labelToolbar(el);
  syncCommentCount(el);
  scheduleCommentSnap(el);
}

// 把评论展示区吸回背景网格：每条根评论的高度都补到 --u 的整数倍，下线压在格线上
function snapComments(el) {
  if (!el || !el.isConnected) return;
  var u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 75;
  var section = el.closest('.comments');
  if (section) {
    var head = section.querySelector('.c-head');
    if (head) {
      var pt = parseFloat(getComputedStyle(section).paddingTop) || 0;
      var top = head.getBoundingClientRect().top + window.scrollY;
      var d = Math.round(top / u) * u - top;
      if (Math.abs(d) > 0.5) section.style.paddingTop = (pt + d) + 'px';
    }
  }
  var wraps = el.querySelectorAll('.atk-list-comments-wrap > .atk-comment-wrap');
  for (var i = 0; i < wraps.length; i++) {
    var wrap = wraps[i];
    var pb = parseFloat(getComputedStyle(wrap).paddingBottom) || 0;
    var h = wrap.getBoundingClientRect().height;
    var content = Math.max(0, h - pb);
    var target = Math.max(1, Math.ceil((content - 0.25) / u)) * u;
    var next = Math.max(0, target - content);
    if (Math.abs(next - pb) > 0.05) wrap.style.paddingBottom = next.toFixed(3) + 'px';
  }
}

function scheduleCommentSnap(el) {
  if (snapFrame) cancelAnimationFrame(snapFrame);
  snapFrame = requestAnimationFrame(function () {
    snapFrame = 0;
    snapComments(el);
  });
}

export function initArtalk() {
  var el = document.querySelector('[data-artalk]');
  if (!el || !ARTALK.server) return;
  cleanupArtalk();
  ensureArtalkCss();

  var en = isEn();
  instance = new Artalk({
    el: el,
    server: ARTALK.server,
    site: ARTALK.site,
    countEl: '[data-artalk-count]',
    pageKey: el.dataset.pageKey || location.pathname,
    pageTitle: el.dataset.pageTitle || document.title,
    locale: en ? 'en-US' : 'zh-CN',
    darkMode: isDark(),
    emoticons: location.origin + '/artalk-emoticons.json',
    preview: true,
    imgUpload: false,
    versionCheck: false,
    placeholder: en ? 'Write a comment…' : '写下你的想法…',
    noComment: en ? 'No comments yet. Be the first to write one.' : '还没有评论，来写第一条。',
    sendBtn: en ? 'Post' : '发表',
  });
  // 点「回复」时 Artalk 会把编辑器搬进评论并聚焦，浏览器会顺手滚动页面；这里把滚动位置稳住
  el.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('.atk-common-action-btn') : null;
    if (!btn) return;
    var txt = (btn.textContent || '').trim();
    if (!/^(回复|Reply)$/i.test(txt)) return;
    if (window.innerWidth <= 860) return;
    var y = window.scrollY;
    requestAnimationFrame(function () { if (Math.abs(window.scrollY - y) > 0.5) window.scrollTo(0, y); });
    setTimeout(function () { if (Math.abs(window.scrollY - y) > 0.5) window.scrollTo(0, y); }, 80);
  }, true);
  instance.on('mounted', function () { placeToolbar(el); });
  instance.on('created', function () { placeToolbar(el); });
  setTimeout(function () { placeToolbar(el); }, 0);
  if (toolbarObserver) toolbarObserver.disconnect();
  toolbarObserver = new MutationObserver(function () {
    placeToolbar(el);
    labelToolbar(el);
    syncCommentCount(el);
  });
  toolbarObserver.observe(el, { childList: true, subtree: true });
  if (typeof ResizeObserver !== 'undefined') {
    if (sizeObserver) sizeObserver.disconnect();
    sizeObserver = new ResizeObserver(function () { scheduleCommentSnap(el); });
    sizeObserver.observe(el);
  }
  scheduleCommentSnap(el);
}
