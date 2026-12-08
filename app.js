(() => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const modes = [...document.querySelectorAll('.mode')];
  const sirenBtn = document.getElementById('sirenBtn');
  const hornBtn = document.getElementById('hornBtn');
  const volume = document.getElementById('volume');
  const volumeValue = document.getElementById('volumeValue');
  const displayMode = document.getElementById('displayMode');
  const displayStatus = document.getElementById('displayStatus');
  let mode = 'wail', running = false, oscillator, gain, timer;
  const labels = {wail:'WAIL',yelp:'YELP',piercer:'PIERCER',hilo:'HI-LO',manual:'MANUAL'};

  // These are synthesized approximations. For authentic audio, replace with licensed recordings.
  function tone(freq, duration, level = 0.2, wave = 'square') {
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator(), amp = ctx.createGain();
    osc.type = wave; osc.frequency.value = freq;
    const peak = Number(volume.value) / 100 * level;
    amp.gain.setValueAtTime(0, ctx.currentTime);
    amp.gain.linearRampToValueAtTime(peak, ctx.currentTime + .012);
    amp.gain.setValueAtTime(peak, ctx.currentTime + Math.max(.02, duration - .035));
    amp.gain.linearRampToValueAtTime(0, ctx.currentTime + duration);
    osc.connect(amp); amp.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + duration + .01);
  }
  function start() {
    if (running) return;
    if (ctx.state === 'suspended') ctx.resume();
    running = true; oscillator = ctx.createOscillator(); gain = ctx.createGain();
    oscillator.type = 'sawtooth'; gain.gain.value = 0;
    oscillator.connect(gain); gain.connect(ctx.destination); oscillator.start(); updateSound();
    sirenBtn.classList.add('active'); sirenBtn.querySelector('strong').textContent = 'TẮT CÒI';
    sirenBtn.querySelector('.button-icon').textContent = '■';
    document.getElementById('powerLight').parentElement.classList.add('on');
    document.getElementById('powerText').textContent = 'ACTIVE'; displayStatus.textContent = 'ĐANG PHÁT';
  }
  function stop() {
    running = false; clearInterval(timer); timer = null;
    if (gain) gain.gain.setTargetAtTime(0, ctx.currentTime, .04);
    if (oscillator) { const old = oscillator; oscillator = null; setTimeout(() => { try { old.stop(); } catch {} }, 180); }
    sirenBtn.classList.remove('active'); sirenBtn.querySelector('strong').textContent = 'BẬT CÒI';
    sirenBtn.querySelector('.button-icon').textContent = '▶'; hornBtn.classList.remove('active');
    document.getElementById('powerLight').parentElement.classList.remove('on');
    document.getElementById('powerText').textContent = 'STANDBY'; displayStatus.textContent = 'SẴN SÀNG';
  }
  function updateSound() {
    if (!running || !oscillator) return;
    clearInterval(timer); const now = ctx.currentTime;
    gain.gain.setTargetAtTime(Number(volume.value)/100 * .14, now, .05);
    if (mode === 'wail') {
      const cycle = () => { const t=ctx.currentTime; oscillator.frequency.cancelScheduledValues(t); oscillator.frequency.setValueAtTime(520,t); oscillator.frequency.linearRampToValueAtTime(1150,t+2); oscillator.frequency.linearRampToValueAtTime(520,t+4); };
      cycle(); timer = setInterval(cycle,4000);
    } else if (mode === 'yelp') {
      const cycle = () => { const t=ctx.currentTime; oscillator.frequency.cancelScheduledValues(t); oscillator.frequency.setValueAtTime(560,t); oscillator.frequency.linearRampToValueAtTime(1250,t+.24); oscillator.frequency.linearRampToValueAtTime(560,t+.48); };
      cycle(); timer = setInterval(cycle,480);
    } else if (mode === 'piercer') {
      oscillator.frequency.setValueAtTime(1120,now);
      timer = setInterval(() => { if (!running) return; const t=ctx.currentTime; gain.gain.setTargetAtTime(Number(volume.value)/100*.18,t,.005); setTimeout(()=>{if(running)gain.gain.setTargetAtTime(Number(volume.value)/100*.035,ctx.currentTime,.005)},70); },170);
    } else if (mode === 'hilo') {
      const cycle = () => { const t=ctx.currentTime; oscillator.frequency.cancelScheduledValues(t); oscillator.frequency.setValueAtTime(650,t); oscillator.frequency.setValueAtTime(500,t+.5); };
      cycle(); timer = setInterval(cycle,1000);
    } else { oscillator.frequency.setTargetAtTime(780,now,.03); }
  }
  modes.forEach(button => button.addEventListener('click', () => {
    modes.forEach(item => item.classList.toggle('selected', item === button));
    mode = button.dataset.mode; displayMode.textContent = labels[mode]; if (running) updateSound();
  }));
  sirenBtn.addEventListener('click', () => running ? stop() : start());
  // Horn is a short double-pulse, not a latch. Pointer hold doesn't extend the sound.
  let hornLock = false;
  hornBtn.addEventListener('pointerdown', event => {
    event.preventDefault(); if (hornLock) return; hornLock = true;
    hornBtn.classList.add('active'); tone(520, .17, .28, 'square');
    setTimeout(() => tone(520, .17, .28, 'square'), 240);
    setTimeout(() => { hornLock = false; hornBtn.classList.remove('active'); }, 520);
  });
  volume.addEventListener('input', () => { volumeValue.textContent = `${volume.value}%`; if (running) updateSound(); });
})();
