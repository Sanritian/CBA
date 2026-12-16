import Artalk from 'artalk';
import 'artalk/dist/Artalk.css';
import { ARTALK } from '../lib/site';

var instance = null;
var toolbarObserver = null;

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
  if (!instance) return;
  try { instance.destroy(); } catch (e) {}
  instance = null;
}

export function updateArtalkTheme() {
  if (instance) instance.setDarkMode(isDark());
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
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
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
}

export function initArtalk() {
  var el = document.querySelector('[data-artalk]');
  if (!el || !ARTALK.server) return;
  cleanupArtalk();

  var en = isEn();
  instance = new Artalk({
    el: el,
    server: ARTALK.server,
    site: ARTALK.site,
    pageKey: el.dataset.pageKey || location.pathname,
    pageTitle: el.dataset.pageTitle || document.title,
    locale: en ? 'en-US' : 'zh-CN',
    darkMode: isDark(),
    emoticons: location.origin + '/artalk-emoticons.json',
    preview: false,
    imgUpload: false,
    versionCheck: false,
    placeholder: en ? 'Write a comment…' : '写下你的想法…',
    noComment: en ? 'No comments yet. Be the first to write one.' : '还没有评论，来写第一条。',
    sendBtn: en ? 'Post' : '发表',
  });
  instance.on('mounted', function () { placeToolbar(el); });
  instance.on('created', function () { placeToolbar(el); });
  setTimeout(function () { placeToolbar(el); }, 0);
  if (toolbarObserver) toolbarObserver.disconnect();
  toolbarObserver = new MutationObserver(function () {
    placeToolbar(el);
    labelToolbar(el);
  });
  toolbarObserver.observe(el, { childList: true, subtree: true });
}
