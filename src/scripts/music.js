import { t } from './i18n.js';

function $(s, r) { return (r || document).querySelector(s); }

var CACHE_KEY = 'cba-meting-tracks-v1';
var CACHE_TTL = 2 * 60 * 60 * 1000;

var panelEl = null;
var btnEl = null;
var toggleFn = null;

export function closeMusic() {
  if (!panelEl) return;
  panelEl.hidden = true;
  panelEl.classList.remove('list-open');
  var mainEl = $('[data-music-main]', panelEl);
  if (mainEl) mainEl.hidden = false;
  var listEl = $('[data-music-list]', panelEl);
  if (listEl) listEl.hidden = true;
  var listBtn = $('[data-music-list-toggle]', panelEl);
  if (listBtn) listBtn.setAttribute('aria-expanded', 'false');
  if (btnEl) btnEl.setAttribute('aria-expanded', 'false');
}

export function toggleMusic() {
  if (toggleFn) toggleFn();
}

export function initMusic(options) {
  if (panelEl) return;
  var btn = $('[data-music-toggle]');
  var panel = $('[data-music-panel]');
  if (!btn || !panel) return;
  var audio = $('[data-music-audio]', panel);
  var dataEl = $('#music-data');
  if (!audio || !dataEl) return;
  btnEl = btn;
  panelEl = panel;
  var closeToc = options && options.closeToc;

  var conf = {};
  try {
    conf = JSON.parse(dataEl.textContent || '{}');
  } catch (e) {
    conf = {};
  }
  var localTracks = Array.isArray(conf) ? conf : Array.isArray(conf.local) ? conf.local : [];
  var metingUrl = !Array.isArray(conf) && conf.meting ? String(conf.meting) : '';
  var tracks = localTracks.slice();
  if (!tracks.length && !metingUrl) return;

  var titleEl = $('[data-music-title]', panel);
  var artistEl = $('[data-music-artist]', panel);
  var artEl = $('[data-music-art]', panel);
  var coverEl = $('[data-music-cover]', panel);
  var indexEl = $('[data-music-index]', panel);
  var posEl = $('[data-music-pos]', panel);
  var countEl = $('[data-music-count]', panel);
  var totalEl = $('[data-music-total]', panel);
  var curEl = $('[data-music-cur]', panel);
  var durEl = $('[data-music-dur]', panel);
  var rangeEl = $('[data-music-range]', panel);
  var playBtn = $('[data-music-play]', panel);
  var prevBtn = $('[data-music-prev]', panel);
  var nextBtn = $('[data-music-next]', panel);
  var closeBtn = $('[data-music-close]', panel);
  var mainEl = $('[data-music-main]', panel);
  var listEl = $('[data-music-list]', panel);
  var listBtn = $('[data-music-list-toggle]', panel);
  var rows = [];
  var rowsDirty = true;
  var musicIdx = 0, loaded = false, started = false;
  var metingStarted = false, metingCtrl = null;

  function pad(n) {
    return String(n).padStart(2, '0');
  }
  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function absUrl(u) {
    if (!u) return '';
    try {
      return new URL(String(u), location.href).href;
    } catch (e) {
      return String(u);
    }
  }
  function updateCounts() {
    if (countEl) countEl.textContent = pad(tracks.length);
    if (totalEl) totalEl.textContent = pad(tracks.length);
  }
  function mapMeting(data) {
    var arr = Array.isArray(data)
      ? data
      : data && Array.isArray(data.data)
        ? data.data
        : data && Array.isArray(data.songs)
          ? data.songs
          : [];
    return arr
      .filter(function (item) { return item && typeof item === 'object'; })
      .map(function (item, i) {
        return {
          title: String(item.title || item.name || 'Track ' + (i + 1)),
          artist: String(item.author || item.artist || ''),
          src: absUrl(item.url || item.src || ''),
          cover: absUrl(item.pic || item.cover || ''),
        };
      })
      .filter(function (tr) {
        return !!tr.src;
      });
  }
  function readCache() {
    if (!metingUrl) return null;
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || data.url !== metingUrl || !Array.isArray(data.tracks) || !data.t) return null;
      var cached = data.tracks
        .filter(function (tr) { return tr && typeof tr === 'object' && typeof tr.src === 'string' && tr.src; })
        .map(function (tr, i) {
          return {
            title: String(tr.title || 'Track ' + (i + 1)),
            artist: String(tr.artist || ''),
            src: String(tr.src),
            cover: tr.cover ? String(tr.cover) : '',
          };
        });
      return cached.length ? { t: Number(data.t) || 0, tracks: cached } : null;
    } catch (e) {
      return null;
    }
  }
  function writeCache(list) {
    if (!metingUrl) return;
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ url: metingUrl, t: Date.now(), tracks: list }));
    } catch (e) {}
  }
  function syncRows() {
    rows.forEach(function (row) {
      row.setAttribute('aria-current', String(Number(row.dataset.musicTrack) === musicIdx));
    });
  }
  function renderRows() {
    if (!listEl) return;
    rowsDirty = false;
    listEl.textContent = '';
    rows = [];
    tracks.forEach(function (tr, i) {
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'music-row';
      row.dataset.musicTrack = String(i);
      row.setAttribute('aria-current', i === musicIdx ? 'true' : 'false');
      var n = document.createElement('span');
      n.className = 'music-row-i mono';
      n.textContent = pad(i + 1);
      var title = document.createElement('span');
      title.className = 'music-row-title';
      title.textContent = tr.title || '';
      var artist = document.createElement('span');
      artist.className = 'music-row-artist mono';
      artist.textContent = tr.artist || '';
      row.appendChild(n);
      row.appendChild(title);
      row.appendChild(artist);
      row.addEventListener('click', function () {
        markStarted();
        loadTrack(i, true);
      });
      listEl.appendChild(row);
      rows.push(row);
    });
  }
  function setTrackInfo(i) {
    if (!tracks.length) return;
    musicIdx = (i + tracks.length) % tracks.length;
    var tr = tracks[musicIdx] || {};
    if (titleEl) titleEl.textContent = tr.title || '';
    if (artistEl) artistEl.textContent = tr.artist || '';
    if (indexEl) indexEl.textContent = pad(musicIdx + 1);
    if (posEl) posEl.textContent = pad(musicIdx + 1);
    if (artEl && coverEl) {
      if (tr.cover) {
        artEl.classList.add('has-cover');
        coverEl.hidden = false;
        coverEl.onerror = function () {
          coverEl.hidden = true;
          coverEl.removeAttribute('src');
          artEl.classList.remove('has-cover');
        };
        coverEl.src = tr.cover;
      } else {
        coverEl.onerror = null;
        coverEl.hidden = true;
        coverEl.removeAttribute('src');
        artEl.classList.remove('has-cover');
      }
    }
    if (rangeEl) rangeEl.value = '0';
    if (curEl) curEl.textContent = '0:00';
    if (durEl) durEl.textContent = '0:00';
    syncRows();
  }
  function setPlayUi() {
    var playing = !audio.paused && !audio.ended;
    panel.classList.toggle('playing', playing);
    btn.classList.toggle('playing', playing);
    var key = playing ? 'music.pauseAria' : 'music.playAria';
    playBtn.setAttribute('data-i18n-aria', key);
    playBtn.setAttribute('data-i18n-title', key);
    playBtn.setAttribute('aria-label', t(key));
    playBtn.setAttribute('title', t(key));
  }
  function syncTime() {
    if (curEl) curEl.textContent = fmt(audio.currentTime);
    if (durEl) durEl.textContent = fmt(audio.duration);
    if (rangeEl && isFinite(audio.duration) && audio.duration > 0) {
      rangeEl.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
    }
  }
  function loadTrack(i, autoplay) {
    if (!tracks.length) return;
    setTrackInfo(i);
    loaded = true;
    audio.src = tracks[musicIdx].src || '';
    setPlayUi();
    if (autoplay) {
      var p = audio.play();
      if (p && p.catch) p.catch(function () { setPlayUi(); });
    }
  }
  function ensureLoaded() {
    if (!loaded && tracks.length) loadTrack(0, false);
  }
  function markStarted() {
    started = true;
    if (metingCtrl) {
      try { metingCtrl.abort(); } catch (e) {}
      metingCtrl = null;
    }
  }
  function applyTracks(newTracks) {
    if (!newTracks.length || started) return;
    tracks = newTracks;
    musicIdx = 0;
    loaded = false;
    if (!audio.paused) audio.pause();
    audio.removeAttribute('src');
    try { audio.load(); } catch (e) {}
    updateCounts();
    rowsDirty = true;
    if (listEl && !listEl.hidden) renderRows();
    setTrackInfo(0);
    setPlayUi();
  }
  function loadMeting() {
    if (!metingUrl || metingStarted) return;
    metingStarted = true;
    var ctrl = new AbortController();
    metingCtrl = ctrl;
    var timedOut = false;
    var timer = setTimeout(function () {
      timedOut = true;
      ctrl.abort();
    }, 8000);
    fetch(metingUrl, { cache: 'no-store', signal: ctrl.signal })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var mapped = mapMeting(data);
        if (!mapped.length) throw new Error('empty playlist');
        writeCache(mapped);
        applyTracks(mapped);
      })
      .catch(function (err) {
        if (started) return;
        if (err && err.name === 'AbortError' && !timedOut) return;
        try {
          console.warn('[CBA music] Meting playlist failed, using local fallback:', err && err.message ? err.message : err);
        } catch (e) {}
      })
      .finally(function () {
        clearTimeout(timer);
        if (metingCtrl === ctrl) metingCtrl = null;
      });
  }
  function setListView(open) {
    if (!mainEl || !listEl || !listBtn) return;
    if (open && rowsDirty) renderRows();
    panel.classList.toggle('list-open', open);
    mainEl.hidden = open;
    listEl.hidden = !open;
    listBtn.setAttribute('aria-expanded', String(open));
  }
  function openMusic(open) {
    if (open) {
      if (closeToc) closeToc();
      ensureLoaded();
      panel.hidden = false;
      panel.classList.add('drawn');
      btn.setAttribute('aria-expanded', 'true');
      loadMeting();
    } else {
      closeMusic();
    }
  }

  panel.classList.add('drawn');
  updateCounts();
  if (tracks.length) setTrackInfo(0);
  toggleFn = function () {
    openMusic(panel.hidden);
  };
  btn.addEventListener('click', toggleFn);
  if (closeBtn) {
    closeBtn.addEventListener('click', function () {
      openMusic(false);
      btn.focus();
    });
  }
  if (playBtn) {
    playBtn.addEventListener('click', function () {
      if (!tracks.length) return;
      markStarted();
      ensureLoaded();
      if (audio.paused) {
        var p = audio.play();
        if (p && p.catch) p.catch(function () { setPlayUi(); });
      } else {
        audio.pause();
      }
    });
  }
  if (prevBtn) {
    prevBtn.addEventListener('click', function () {
      if (!tracks.length) return;
      markStarted();
      var was = !audio.paused;
      ensureLoaded();
      loadTrack(musicIdx - 1, was);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      if (!tracks.length) return;
      markStarted();
      var was = !audio.paused;
      ensureLoaded();
      loadTrack(musicIdx + 1, was);
    });
  }
  if (listBtn) {
    listBtn.addEventListener('click', function () {
      setListView(!panel.classList.contains('list-open'));
    });
  }
  if (rangeEl) {
    rangeEl.addEventListener('input', function () {
      if (!loaded || !isFinite(audio.duration) || audio.duration <= 0) return;
      audio.currentTime = (Number(rangeEl.value) / 1000) * audio.duration;
      if (curEl) curEl.textContent = fmt(audio.currentTime);
    });
  }
  audio.addEventListener('loadedmetadata', syncTime);
  audio.addEventListener('durationchange', syncTime);
  audio.addEventListener('timeupdate', syncTime);
  audio.addEventListener('play', setPlayUi);
  audio.addEventListener('pause', setPlayUi);
  audio.addEventListener('error', setPlayUi);
  audio.addEventListener('ended', function () {
    if (tracks.length > 1) {
      loadTrack(musicIdx + 1, true);
    } else if (tracks.length) {
      audio.currentTime = 0;
      syncTime();
      setPlayUi();
    }
  });

  document.addEventListener('click', function (e) {
    if (panel.hidden) return;
    var target = e.target;
    if (target && target.closest && (target.closest('[data-music-panel]') || target.closest('[data-music-toggle]'))) return;
    closeMusic();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || panel.hidden) return;
    closeMusic();
    btn.focus();
  });
  setPlayUi();
  // 先读本地缓存：有缓存立即替换本地示例；过期时后台刷新（stale-while-revalidate）
  var cached = readCache();
  if (cached) {
    applyTracks(cached.tracks);
    if (Date.now() - cached.t > CACHE_TTL) loadMeting();
    else metingStarted = true;
  } else {
    loadMeting();
  }
}
