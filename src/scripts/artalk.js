import Artalk from 'artalk';
import 'artalk/dist/Artalk.css';
import { ARTALK } from '../lib/site';

var instance = null;

function isDark() {
  return document.documentElement.dataset.theme !== 'light';
}
function isEn() {
  return document.documentElement.dataset.lang === 'en';
}

export function cleanupArtalk() {
  if (!instance) return;
  try { instance.destroy(); } catch (e) {}
  instance = null;
}

export function updateArtalkTheme() {
  if (instance) instance.setDarkMode(isDark());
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
    preview: true,
    imgUpload: false,
    versionCheck: false,
    placeholder: en ? 'Write a comment…' : '写下你的想法…',
    noComment: en ? 'No comments yet. Be the first to write one.' : '还没有评论，来写第一条。',
    sendBtn: en ? 'Post' : '发表',
  });
}
