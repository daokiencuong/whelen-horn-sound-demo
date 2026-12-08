(() => {
  const presetFiles = [
    '157866_2859370-lq-bright.wav',
    '157867_2859370-lq-bright.wav',
    '157868_2859370-lq-bright.wav'
  ];
  const hornFile = '157869_2859370-lq-bright.wav';
  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'auto';
  const hornAudio = new Audio('sound/processed/' + hornFile);
  hornAudio.loop = true;
  hornAudio.preload = 'auto';
  const tones = [...document.querySelectorAll('.tone')];
  const powerBtn = document.getElementById('powerBtn');
  const powerLabel = document.getElementById('powerLabel');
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
  let sirenOn = false;
  let manualHeld = false;
  let hornHeld = false;
  let activeFile = '';
  let playToken = 0;
  let hornPlayToken = 0;
  let mainError = false;
  let hornError = false;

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
    sirenBtn.setAttribute('aria-pressed', String(sirenOn));
    sirenLabel.textContent = sirenOn ? 'STOP SIREN' : 'START SIREN';
    sirenBtn.classList.toggle('active', sirenOn);
    manualBtn.classList.toggle('active', manualHeld);
    hornBtn.classList.toggle('active', hornHeld);
    consolePanel.classList.toggle('powered', powered);
    consolePanel.classList.toggle('playing', powered && ((hornHeld && !hornError) || ((manualHeld || sirenOn) && !mainError)));
    sirenBtn.disabled = !powered;
    manualBtn.disabled = !powered;
    hornBtn.disabled = !powered;
    displayStatus.textContent = (mainError || hornError) ? 'AUDIO LOAD FAILED' : !powered ? 'POWER OFF' : hornHeld && manualHeld ? 'MANUAL + HORN PLAYING' : hornHeld && sirenOn ? 'SIREN + HORN PLAYING' : hornHeld ? 'HORN PLAYING' : manualHeld ? 'MANUAL PLAYING' : sirenOn ? 'SIREN PLAYING' : 'READY';
  }

  function syncAudio() {
    const shouldPlay = powered && (manualHeld || sirenOn);
    const file = presetFiles[selected];
    const token = ++playToken;
    if (!shouldPlay) {
      audio.pause();
      audio.currentTime = 0;
      activeFile = '';
      mainError = false;
    } else if (activeFile !== file) {
      audio.pause();
      audio.src = 'sound/processed/' + file;
      audio.currentTime = 0;
      activeFile = file;
    }
    updateVolumes();
    if (shouldPlay && audio.paused) {
      mainError = false;
      audio.play().catch(() => {
        if (token !== playToken) return;
        mainError = true;
        render();
      });
    }

    const hornToken = ++hornPlayToken;
    if (!powered || !hornHeld) {
      hornAudio.pause();
      hornAudio.currentTime = 0;
      hornError = false;
    } else if (hornAudio.paused) {
      hornAudio.currentTime = 0;
      hornError = false;
      hornAudio.play().catch(() => {
        if (hornToken !== hornPlayToken) return;
        hornError = true;
        render();
      });
    }
    render();
  }

  powerBtn.addEventListener('click', () => {
    powered = !powered;
    if (!powered) {
      sirenOn = false;
      manualHeld = false;
      hornHeld = false;
    }
    syncAudio();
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
    const setHeld = value => {
      if (!powered || (key === 'manual' ? manualHeld : hornHeld) === value) return;
      if (key === 'manual') manualHeld = value;
      else hornHeld = value;
      if (value && key === 'manual') activeFile = '';
      syncAudio();
    };
    button.addEventListener('pointerdown', event => {
      if (button.disabled) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      setHeld(true);
    });
    button.addEventListener('pointerup', () => setHeld(false));
    button.addEventListener('pointercancel', () => setHeld(false));
    button.addEventListener('lostpointercapture', () => setHeld(false));
    button.addEventListener('keydown', event => {
      if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); setHeld(true); }
    });
    button.addEventListener('keyup', event => {
      if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); setHeld(false); }
    });
    button.addEventListener('blur', () => setHeld(false));
  }
  bindHold(manualBtn, 'manual');
  bindHold(hornBtn, 'horn');
  volume.addEventListener('input', () => {
    volumeValue.textContent = volume.value + '%';
    updateVolumes();
  });
  window.addEventListener('blur', () => {
    if (!manualHeld && !hornHeld) return;
    manualHeld = false;
    hornHeld = false;
    syncAudio();
  });
  audio.addEventListener('error', () => {
    if (!powered || !(sirenOn || manualHeld)) return;
    mainError = true;
    render();
  });
  hornAudio.addEventListener('error', () => {
    if (!powered || !hornHeld) return;
    hornError = true;
    render();
  });
  render();
})();
