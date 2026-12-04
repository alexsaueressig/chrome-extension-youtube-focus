(() => {
  'use strict';

  const DEFAULT_SETTINGS = {
    enabled: true,
    idleSeconds: 10,
  };

  const FOCUS_CLASS = 'yt-focus-active';
  const MOUSE_MOVE_THRESHOLD_PX = 4;
  const ENTER_GRACE_MS = 250;

  let settings = { ...DEFAULT_SETTINGS };
  let isFocusActive = false;
  let idleTimer = null;
  let boundVideo = null;
  let lastMouseX = null;
  let lastMouseY = null;
  let focusEnteredAt = 0;

  function isWatchPage() {
    return location.pathname === '/watch';
  }

  function getWatchFlexy() {
    return document.querySelector('ytd-watch-flexy');
  }

  function getVideoElement() {
    const flexy = getWatchFlexy();
    if (!flexy) return null;
    return flexy.querySelector('ytd-player#ytd-player #movie_player video.html5-main-video')
      || flexy.querySelector('#movie_player video.html5-main-video');
  }

  function isVideoPlaying(video) {
    return Boolean(video && !video.paused && !video.ended && video.readyState >= 2);
  }

  function isUserTyping() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return true;
    }
    return Boolean(el.isContentEditable);
  }

  function isEligibleForFocus() {
    if (!settings.enabled) return false;
    if (!isWatchPage()) return false;
    if (document.hidden) return false;
    if (document.fullscreenElement) return false;
    if (document.pictureInPictureElement) return false;
    if (isUserTyping()) return false;

    const flexy = getWatchFlexy();
    if (!flexy || flexy.hasAttribute('miniplayer-active')) return false;

    const video = boundVideo || getVideoElement();
    if (!isVideoPlaying(video)) return false;

    return true;
  }

  function triggerYouTubeResize() {
    requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 100);
  }

  function clearIdleTimer() {
    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  function enterFocusMode() {
    if (isFocusActive) return;
    if (!isEligibleForFocus()) return;

    isFocusActive = true;
    focusEnteredAt = Date.now();
    document.documentElement.classList.add(FOCUS_CLASS);
    triggerYouTubeResize();
  }

  function exitFocusMode() {
    if (!isFocusActive) return;

    isFocusActive = false;
    document.documentElement.classList.remove(FOCUS_CLASS);
    triggerYouTubeResize();
  }

  function scheduleIdleTimer() {
    clearIdleTimer();

    if (!settings.enabled || !isWatchPage() || document.hidden || document.fullscreenElement) {
      return;
    }

    const video = boundVideo || getVideoElement();
    if (!isVideoPlaying(video)) {
      return;
    }

    const delayMs = Math.max(1, Number(settings.idleSeconds) || DEFAULT_SETTINGS.idleSeconds) * 1000;
    idleTimer = setTimeout(() => {
      idleTimer = null;
      if (isEligibleForFocus()) {
        enterFocusMode();
      }
    }, delayMs);
  }

  function onUserActivity() {
    if (isFocusActive) {
      exitFocusMode();
    }
    scheduleIdleTimer();
  }

  function onMouseMove(event) {
    if (lastMouseX !== null && lastMouseY !== null) {
      const dx = event.clientX - lastMouseX;
      const dy = event.clientY - lastMouseY;
      if (dx * dx + dy * dy < MOUSE_MOVE_THRESHOLD_PX * MOUSE_MOVE_THRESHOLD_PX) {
        return;
      }
    }

    lastMouseX = event.clientX;
    lastMouseY = event.clientY;

    if (isFocusActive && Date.now() - focusEnteredAt < ENTER_GRACE_MS) {
      return;
    }

    onUserActivity();
  }

  function onVideoPlay() {
    scheduleIdleTimer();
  }

  function onVideoStop() {
    clearIdleTimer();
    exitFocusMode();
  }

  function unbindVideo() {
    if (!boundVideo) return;
    boundVideo.removeEventListener('play', onVideoPlay);
    boundVideo.removeEventListener('playing', onVideoPlay);
    boundVideo.removeEventListener('pause', onVideoStop);
    boundVideo.removeEventListener('ended', onVideoStop);
    boundVideo.removeEventListener('emptied', onVideoStop);
    boundVideo = null;
  }

  function bindVideo() {
    if (!isWatchPage()) {
      unbindVideo();
      clearIdleTimer();
      exitFocusMode();
      return;
    }

    const video = getVideoElement();
    if (!video) return;
    if (video === boundVideo) return;

    unbindVideo();
    boundVideo = video;

    boundVideo.addEventListener('play', onVideoPlay);
    boundVideo.addEventListener('playing', onVideoPlay);
    boundVideo.addEventListener('pause', onVideoStop);
    boundVideo.addEventListener('ended', onVideoStop);
    boundVideo.addEventListener('emptied', onVideoStop);

    if (isVideoPlaying(boundVideo)) {
      scheduleIdleTimer();
    } else {
      clearIdleTimer();
      exitFocusMode();
    }
  }

  function onFullscreenChange() {
    if (document.fullscreenElement) {
      clearIdleTimer();
      exitFocusMode();
    } else {
      scheduleIdleTimer();
    }
  }

  function onVisibilityChange() {
    if (document.hidden) {
      clearIdleTimer();
      exitFocusMode();
    } else {
      scheduleIdleTimer();
    }
  }

  function onNavigateStart() {
    clearIdleTimer();
    exitFocusMode();
  }

  function onNavigateFinish() {
    bindVideo();
  }

  function loadSettings() {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
      chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
        settings = {
          enabled: Boolean(stored.enabled),
          idleSeconds: Math.max(1, Number(stored.idleSeconds) || DEFAULT_SETTINGS.idleSeconds),
        };
        if (!settings.enabled) {
          clearIdleTimer();
          exitFocusMode();
        } else {
          bindVideo();
          scheduleIdleTimer();
        }
      });

      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'sync') return;
        if (changes.enabled) {
          settings.enabled = Boolean(changes.enabled.newValue);
        }
        if (changes.idleSeconds) {
          settings.idleSeconds = Math.max(
            1,
            Number(changes.idleSeconds.newValue) || DEFAULT_SETTINGS.idleSeconds
          );
        }

        if (!settings.enabled) {
          clearIdleTimer();
          exitFocusMode();
        } else {
          exitFocusMode();
          scheduleIdleTimer();
        }
      });
    }
  }

  // Activity listeners
  window.addEventListener('mousemove', onMouseMove, { passive: true, capture: true });
  window.addEventListener('mousedown', onUserActivity, { passive: true, capture: true });
  window.addEventListener('pointerdown', onUserActivity, { passive: true, capture: true });
  window.addEventListener('wheel', onUserActivity, { passive: true, capture: true });
  window.addEventListener('keydown', onUserActivity, { passive: true, capture: true });
  window.addEventListener('touchstart', onUserActivity, { passive: true, capture: true });

  // Page and player lifecycle listeners
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('yt-navigate-start', onNavigateStart);
  window.addEventListener('yt-navigate-finish', onNavigateFinish);

  // Watch for dynamically injected player/video elements on YouTube SPA transitions
  const observer = new MutationObserver(() => {
    if (!isWatchPage()) {
      if (isFocusActive || boundVideo) {
        unbindVideo();
        clearIdleTimer();
        exitFocusMode();
      }
      return;
    }

    if (!boundVideo || !boundVideo.isConnected) {
      bindVideo();
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  loadSettings();
  bindVideo();
})();
