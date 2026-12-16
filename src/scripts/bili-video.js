import { t } from './i18n.js';
import { BILI_VIDEO_API } from '../lib/site';

function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

var abort = null;

function setLabel(btn, key) {
  if (!btn) return;
  btn.setAttribute('data-i18n-aria', key);
  btn.setAttribute('data-i18n-title', key);
  btn.setAttribute('aria-label', t(key));
  btn.setAttribute('title', t(key));
}

export function cleanupBiliVideos() {
  if (abort) {
    abort.abort();
    abort = null;
  }
}

export function initBiliVideos() {
  var figs = $$('[data-bili-video]').filter(function (fig) {
    return fig.dataset.biliReady !== '1';
  });
  if (!figs.length) return;
  cleanupBiliVideos();

  abort = new AbortController();
  var signal = abort.signal;

  // 全屏状态同步（每个视频只监听一次页面级 fullscreenchange）
  document.addEventListener('fullscreenchange', function () {
    $$('[data-bili-video]').forEach(function (fig) {
      var on = document.fullscreenElement === fig;
      fig.classList.toggle('is-fullscreen', on);
      setLabel($('[data-bili-fullscreen]', fig), on ? 'bili.exitFullscreen' : 'bili.fullscreen');
    });
  }, { signal: signal });

  figs.forEach(function (fig) {
    var video = $('video[data-bili-player]', fig);
    if (!video) return;
    fig.dataset.biliReady = '1';
    var stage = $('.bili-video-stage', fig);
    var controls = $('[data-bili-controls]', fig);
    var cover = $('[data-bili-play]', fig);
    var toggle = $('[data-bili-play-toggle]', fig);
    var range = $('[data-bili-range]', fig);
    var curEl = $('[data-bili-cur]', fig);
    var durEl = $('[data-bili-dur]', fig);
    var volRange = $('[data-bili-volume]', fig);
    var progressFill = $('[data-bili-progress-fill]', fig);
    var muteBtn = $('[data-bili-mute]', fig);
    var fsBtn = $('[data-bili-fullscreen]', fig);
    var lastVol = 1;
    var hideTimer = null;
    var dragging = false;
    var HIDE_DELAY = 2600;
    var endpoint = '';

    function ensureSrc() {
      if (video.getAttribute('src')) return;
      if (!endpoint) {
        var raw = fig.dataset.biliUrl || '';
        var base = (fig.dataset.biliApi || BILI_VIDEO_API || '').replace(/\/+$/, '');
        endpoint = base + (base.indexOf('?') >= 0 ? '&' : '?') + 'url=' + encodeURIComponent(raw);
      }
      if (endpoint) video.src = endpoint;
    }

    function clearHide() {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    }
    function showControls() {
      fig.classList.remove('controls-idle');
    }
    function hasKeyboardFocus() {
      var ae = document.activeElement;
      if (!ae || !fig.contains(ae)) return false;
      try {
        return ae.matches(':focus-visible');
      } catch (e) {
        return true;
      }
    }
    function hideControlsNow() {
      if (video.paused || video.ended || dragging || hasKeyboardFocus()) return;
      if (controls && controls.matches(':hover')) return;
      fig.classList.add('controls-idle');
    }
    function scheduleHide(delay) {
      clearHide();
      if (video.paused || video.ended || fig.classList.contains('is-error')) return;
      hideTimer = setTimeout(hideControlsNow, delay || HIDE_DELAY);
    }
    function activity() {
      showControls();
      scheduleHide();
    }
    function beginDrag() {
      dragging = true;
      clearHide();
      showControls();
    }
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      scheduleHide();
    }
    function isOverControls(e) {
      return !!(controls && e.target && controls.contains(e.target));
    }
    signal.addEventListener('abort', clearHide, { once: true });

    function fmt(sec) {
      if (!isFinite(sec) || sec < 0) sec = 0;
      var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
      return m + ':' + (s < 10 ? '0' : '') + s;
    }
    function syncProgress() {
      var ratio = 0;
      if (isFinite(video.duration) && video.duration > 0) {
        ratio = Math.min(1, Math.max(0, video.currentTime / video.duration));
      }
      if (progressFill) progressFill.style.width = (ratio * 100).toFixed(2) + '%';
      if (range && isFinite(video.duration) && video.duration > 0) {
        range.value = String(Math.round(ratio * 1000));
      }
    }
    function syncDuration() {
      if (durEl) durEl.textContent = fmt(video.duration);
      syncProgress();
    }
    function syncErrorUi() {
      var err = fig.classList.contains('is-error');
      setLabel(cover, err ? 'bili.retry' : 'bili.play');
    }
    function syncPlay() {
      var playing = !video.paused && !video.ended;
      fig.classList.toggle('is-playing', playing);
      if (playing) {
        fig.classList.add('is-started');
        if (fig.classList.contains('is-error')) {
          fig.classList.remove('is-error');
          syncErrorUi();
        }
        showControls();
        scheduleHide();
      } else {
        clearHide();
        showControls();
      }
      setLabel(toggle, playing ? 'bili.ctrlPause' : 'bili.ctrlPlay');
    }
    function syncMute() {
      var muted = video.muted || video.volume === 0;
      fig.classList.toggle('is-muted', muted);
      if (!muted && video.volume > 0) lastVol = video.volume;
      if (volRange) volRange.value = muted ? '0' : String(Math.round(video.volume * 100));
      setLabel(muteBtn, muted ? 'bili.unmute' : 'bili.mute');
    }
    function tryPlay(retry) {
      ensureSrc();
      fig.classList.remove('is-error');
      syncErrorUi();
      if (retry) {
        try { video.load(); } catch (e) {}
      }
      var p;
      try {
        p = video.play();
      } catch (e) {
        fig.classList.add('is-error');
        syncErrorUi();
        return;
      }
      if (p && p.catch) {
        p.catch(function () {
          if (video.error || video.networkState === 3) {
            fig.classList.add('is-error');
            syncErrorUi();
          }
          syncPlay();
        });
      }
    }
    function togglePlay() {
      if (video.paused || video.ended) tryPlay();
      else video.pause();
    }
    function toggleFullscreen() {
      if (!document.fullscreenElement) {
        var p = fig.requestFullscreen && fig.requestFullscreen();
        if (p && p.catch) p.catch(function () {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }

    if (cover) {
      cover.addEventListener('click', function () {
        tryPlay(fig.classList.contains('is-error'));
      });
    }
    if (toggle) {
      toggle.addEventListener('click', function () {
        togglePlay();
        activity();
      });
    }
    if (stage) {
      stage.addEventListener('mouseenter', activity);
      stage.addEventListener('mousemove', function (e) {
        if (isOverControls(e)) {
          clearHide();
          showControls();
          return;
        }
        activity();
      });
      stage.addEventListener('mouseleave', function () {
        clearHide();
        if (!video.paused && !video.ended && !dragging) hideControlsNow();
      });
      stage.addEventListener('touchstart', activity, { passive: true });
    }
    fig.addEventListener('focusin', function () {
      clearHide();
      showControls();
    });
    fig.addEventListener('focusout', function (e) {
      if (e.relatedTarget && fig.contains(e.relatedTarget)) return;
      // 点击封面后封面隐藏会让按钮失焦，不要因此提前收起控制条
      if (e.target === cover && !fig.classList.contains('is-error')) return;
      scheduleHide(800);
    });
    fig.addEventListener('pointerdown', activity);
    video.addEventListener('click', function () {
      if (!fig.classList.contains('is-started')) return;
      togglePlay();
      activity();
    });
    video.addEventListener('dblclick', toggleFullscreen);
    if (range) {
      range.addEventListener('input', function () {
        if (!isFinite(video.duration) || video.duration <= 0) return;
        video.currentTime = (Number(range.value) / 1000) * video.duration;
        if (curEl) curEl.textContent = fmt(video.currentTime);
        syncProgress();
      });
      range.addEventListener('pointerdown', beginDrag);
    }
    if (volRange) {
      volRange.addEventListener('input', function () {
        var v = Number(volRange.value) / 100;
        if (v > 0 && video.muted) video.muted = false;
        video.volume = v;
        if (v > 0) lastVol = v;
        syncMute();
      });
      volRange.addEventListener('pointerdown', beginDrag);
    }
    document.addEventListener('pointerup', endDrag, { signal: signal });
    document.addEventListener('pointercancel', endDrag, { signal: signal });
    if (muteBtn) {
      muteBtn.addEventListener('click', function () {
        if (video.muted || video.volume === 0) {
          video.muted = false;
          if (video.volume === 0) video.volume = lastVol > 0 ? lastVol : 0.6;
        } else {
          lastVol = video.volume;
          video.muted = true;
        }
        syncMute();
        activity();
      });
    }
    if (fsBtn) {
      fsBtn.addEventListener('click', function () {
        toggleFullscreen();
        activity();
      });
    }
    video.addEventListener('loadedmetadata', syncDuration);
    video.addEventListener('durationchange', syncDuration);
    video.addEventListener('timeupdate', function () {
      if (curEl) curEl.textContent = fmt(video.currentTime);
      syncProgress();
    });
    video.addEventListener('play', syncPlay);
    video.addEventListener('pause', syncPlay);
    video.addEventListener('ended', function () {
      syncPlay();
      syncProgress();
    });
    video.addEventListener('volumechange', syncMute);
    video.addEventListener('error', function () {
      clearHide();
      fig.classList.add('is-error');
      fig.classList.remove('is-playing', 'controls-idle');
      syncPlay();
      syncErrorUi();
    });
    if (video.getAttribute('preload') !== 'none') ensureSrc();
    syncPlay();
    syncMute();
    syncErrorUi();
    syncDuration();
  });
}
