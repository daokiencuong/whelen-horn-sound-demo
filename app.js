(() => {
  const presetFiles = [
    '157866_2859370-lq-bright.mp3',
    '157867_2859370-lq-bright.mp3',
    '157868_2859370-lq-bright.mp3'
  ];
  const hornFile = '157869_2859370-lq-bright.mp3';
  const audio = new Audio();
  audio.src = 'sound/processed/' + presetFiles[0];
  audio.loop = true;
  audio.preload = 'auto';
  const hornAudio = new Audio('sound/processed/' + hornFile);
  hornAudio.loop = true;
  hornAudio.preload = 'auto';
  const tones = [...document.querySelectorAll('.tone')];
  const powerBtn = document.getElementById('powerBtn');
  const powerLabel = document.getElementById('powerLabel');
  const lightsBtn = document.getElementById('lightsBtn');
  const lightsLabel = document.getElementById('lightsLabel');
  const sirenBtn = document.getElementById('sirenBtn');
  const sirenLabel = document.getElementById('sirenLabel');
  const manualBtn = document.getElementById('manualBtn');
  const hornBtn = document.getElementById('hornBtn');
  const volume = document.getElementById('volume');
  const volumeValue = document.getElementById('volumeValue');
  const displayStatus = document.getElementById('displayStatus');
  const consolePanel = document.querySelector('.console');
  let selected = 0;
  let powered = false;
  let lightsOn = false;
  let sirenOn = false;
  let manualHeld = false;
  let hornHeld = false;
  let activeFile = presetFiles[0];
  let playToken = 0;
  let hornPlayToken = 0;
  let mainError = false;
  let hornError = false;
  let mainLoading = false;
  let hornLoading = false;
  let manualControl;
  let hornControl;

  function updateVolumes() {
    const level = Number(volume.value) / 100;
    // HORN is about 4 dB louder than the three selectable presets.
    // Keep the selected preset at the same level when HORN is held.
    audio.volume = level * 0.62;
    hornAudio.volume = level;
  }

  function render() {
    tones.forEach((button, index) => {
      const isSelected = index === selected;
      button.classList.toggle('selected', isSelected);
      button.setAttribute('aria-pressed', String(isSelected));
    });
    powerBtn.setAttribute('aria-pressed', String(powered));
    powerLabel.textContent = powered ? 'POWER ON' : 'POWER OFF';
    lightsBtn.disabled = !powered;
    lightsBtn.setAttribute('aria-pressed', String(lightsOn));
    lightsLabel.textContent = lightsOn ? 'LIGHTS ON' : 'LIGHTS OFF';
    consolePanel.classList.toggle('lights-on', lightsOn);
    sirenBtn.setAttribute('aria-pressed', String(sirenOn));
    sirenLabel.textContent = sirenOn ? 'STOP SIREN' : 'START SIREN';
    sirenBtn.classList.toggle('active', sirenOn);
    manualBtn.classList.toggle('active', manualHeld);
    hornBtn.classList.toggle('active', hornHeld);
    consolePanel.classList.toggle('powered', powered);
    consolePanel.classList.toggle('playing', powered && ((hornHeld && !hornError && !hornLoading) || ((manualHeld || sirenOn) && !mainError && !mainLoading)));
    sirenBtn.disabled = !powered;
    manualBtn.disabled = !powered;
    hornBtn.disabled = !powered;
    displayStatus.textContent = (mainError || hornError) ? 'AUDIO LOAD FAILED' : !powered ? 'POWER OFF' : hornLoading ? 'LOADING HORN...' : mainLoading ? 'LOADING PRESET...' : hornHeld && manualHeld ? 'MANUAL + HORN PLAYING' : hornHeld && sirenOn ? 'SIREN + HORN PLAYING' : hornHeld ? 'HORN PLAYING' : manualHeld ? 'MANUAL PLAYING' : sirenOn ? 'SIREN PLAYING' : 'READY';
  }

  function syncAudio() {
    const shouldPlay = powered && (manualHeld || sirenOn);
    const file = presetFiles[selected];
    if (activeFile !== file) {
      ++playToken;
      audio.pause();
      audio.src = 'sound/processed/' + file;
      audio.currentTime = 0;
      activeFile = file;
      audio.load();
    }
    if (!shouldPlay) {
      ++playToken;
      audio.pause();
      audio.currentTime = 0;
      mainError = false;
      mainLoading = false;
    }
    updateVolumes();
    if (shouldPlay && audio.paused) {
      const token = ++playToken;
      mainError = false;
      mainLoading = true;
      audio.play().then(() => {
        if (token !== playToken) return;
        mainLoading = false;
        if (manualHeld) manualControl?.markPlaying();
        render();
      }).catch(() => {
        if (token !== playToken) return;
        mainLoading = false;
        mainError = true;
        manualControl?.cancel();
        manualHeld = false;
        render();
      });
    }

    if (!powered || !hornHeld) {
      ++hornPlayToken;
      hornAudio.pause();
      hornAudio.currentTime = 0;
      hornError = false;
      hornLoading = false;
    } else if (hornAudio.paused) {
      const hornToken = ++hornPlayToken;
      hornAudio.currentTime = 0;
      hornError = false;
      hornLoading = true;
      hornAudio.play().then(() => {
        if (hornToken !== hornPlayToken) return;
        hornLoading = false;
        hornControl?.markPlaying();
        render();
      }).catch(() => {
        if (hornToken !== hornPlayToken) return;
        hornLoading = false;
        hornError = true;
        hornControl?.cancel();
        hornHeld = false;
        render();
      });
    }
    render();
  }

  powerBtn.addEventListener('click', () => {
    powered = !powered;
    if (!powered) {
      lightsOn = false;
      sirenOn = false;
      manualHeld = false;
      hornHeld = false;
      manualControl.cancel();
      hornControl.cancel();
    } else {
      lightsOn = true;
      audio.load();
      hornAudio.load();
    }
    syncAudio();
  });
  lightsBtn.addEventListener('click', () => {
    if (!powered) return;
    lightsOn = !lightsOn;
    render();
  });
  tones.forEach(button => button.addEventListener('click', () => {
    selected = Number(button.dataset.index);
    syncAudio();
  }));
  sirenBtn.addEventListener('click', () => {
    if (!powered) return;
    sirenOn = !sirenOn;
    syncAudio();
  });
  function bindHold(button, key) {
    const player = key === 'manual' ? audio : hornAudio;
    const minBurstMs = 220;
    let pressed = false;
    let releasePending = false;
    let startedAt = 0;
    let releaseTimer;
    let lastPointerAt = 0;
    let activePointerId = null;
    const setHeld = value => {
      if (!powered || (key === 'manual' ? manualHeld : hornHeld) === value) return;
      if (key === 'manual') manualHeld = value;
      else hornHeld = value;
      if (value && key === 'manual') {
        audio.currentTime = 0;
        if (!audio.paused) startedAt = Date.now();
      }
      syncAudio();
    };
    const cancel = () => {
      clearTimeout(releaseTimer);
      pressed = false;
      releasePending = false;
      startedAt = 0;
      activePointerId = null;
    };
    const finish = () => {
      cancel();
      setHeld(false);
    };
    const markPlaying = () => {
      if (!(key === 'manual' ? manualHeld : hornHeld)) return;
      if (!startedAt) startedAt = Date.now();
      if (releasePending) requestRelease();
    };
    const requestRelease = () => {
      if (!pressed && !releasePending) return;
      pressed = false;
      releasePending = true;
      clearTimeout(releaseTimer);
      if (!startedAt) {
        // Wait for play() to resolve so a quick tap still produces an audible burst.
        releaseTimer = setTimeout(finish, 12000);
        return;
      }
      releaseTimer = setTimeout(finish, Math.max(0, minBurstMs - (Date.now() - startedAt)));
    };
    const press = () => {
      if (!powered || pressed) return false;
      const continuing = releasePending;
      clearTimeout(releaseTimer);
      pressed = true;
      releasePending = false;
      if (continuing) {
        // Cancel the pending stop and keep the current audio stream continuous.
        if (startedAt) startedAt = Date.now();
        return true;
      }
      startedAt = 0;
      setHeld(true);
      return true;
    };
    button.addEventListener('pointerdown', event => {
      if (button.disabled) return;
      event.preventDefault();
      lastPointerAt = Date.now();
      if (!press()) return;
      activePointerId = event.pointerId;
      try { button.setPointerCapture?.(event.pointerId); } catch {}
    });
    button.addEventListener('pointerup', event => {
      if (activePointerId !== event.pointerId) return;
      activePointerId = null;
      requestRelease();
    });
    button.addEventListener('pointercancel', event => {
      if (activePointerId !== event.pointerId) return;
      activePointerId = null;
      finish();
    });
    button.addEventListener('lostpointercapture', event => {
      if (activePointerId !== event.pointerId || !pressed) return;
      activePointerId = null;
      finish();
    });
    button.addEventListener('click', () => {
      if (Date.now() - lastPointerAt < 1200) return;
      press();
      requestRelease();
    });
    button.addEventListener('contextmenu', event => event.preventDefault());
    button.addEventListener('keydown', event => {
      if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); lastPointerAt = Date.now(); press(); }
    });
    button.addEventListener('keyup', event => {
      if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); requestRelease(); }
    });
    button.addEventListener('blur', () => { if (pressed) finish(); });
    return { cancel, markPlaying };
  }
  manualControl = bindHold(manualBtn, 'manual');
  hornControl = bindHold(hornBtn, 'horn');
  volume.addEventListener('input', () => {
    volumeValue.textContent = volume.value + '%';
    updateVolumes();
  });
  window.addEventListener('blur', () => {
    if (!manualHeld && !hornHeld) return;
    manualHeld = false;
    hornHeld = false;
    manualControl.cancel();
    hornControl.cancel();
    syncAudio();
  });
  audio.addEventListener('error', () => {
    if (!powered || !(sirenOn || manualHeld)) return;
    mainLoading = false;
    mainError = true;
    render();
  });
  hornAudio.addEventListener('error', () => {
    if (!powered || !hornHeld) return;
    hornLoading = false;
    hornError = true;
    render();
  });
  render();
})();
