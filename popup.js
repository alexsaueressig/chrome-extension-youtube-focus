(() => {
  'use strict';

  const DEFAULT_SETTINGS = {
    enabled: true,
    idleSeconds: 10,
  };

  const enabledToggle = document.getElementById('enabledToggle');
  const idleSecondsInput = document.getElementById('idleSeconds');

  chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
    enabledToggle.checked = Boolean(stored.enabled);
    idleSecondsInput.value = String(stored.idleSeconds || DEFAULT_SETTINGS.idleSeconds);
  });

  enabledToggle.addEventListener('change', () => {
    chrome.storage.sync.set({ enabled: enabledToggle.checked });
  });

  idleSecondsInput.addEventListener('change', () => {
    const parsed = Math.max(1, Math.min(300, Math.round(Number(idleSecondsInput.value) || 10)));
    idleSecondsInput.value = String(parsed);
    chrome.storage.sync.set({ idleSeconds: parsed });
  });
})();
