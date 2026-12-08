(() => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const modes = [...document.querySelectorAll('.mode')];
  const sirenBtn = document.getElementById('sirenBtn');
  const hornBtn = document.getElementById('hornBtn');
  const volume = document.getElementById('volume');
  const volumeValue = document.getElementById('volumeValue');
  const displayMode = document.getElementById('displayMode');
  const displayStatus = document.getElementById('displayStatus');
  const power = document.querySelector('.power');
  let mode = 'wail', running = false, horn = false, oscillator, gain, timer;
  const labels = {wail:'WAIL',yelp:'YELP',piercer:'PIERCER',manual:'MANUAL'};

  function start() {
    if (running) return;
    if (ctx.state === 'suspended') ctx.resume();
    running = true;
    oscillator = ctx.createOscillator(); gain = ctx.createGain();
    oscillator.type = 'sawtooth'; gain.gain.value = 0;
    oscillator.connect(gain); gain.connect(ctx.destination); oscillator.start();
    updateSound();
    sirenBtn.classList.add('active');
    sirenBtn.querySelector('strong').textContent = 'TẮT CÒI';
    sirenBtn.querySelector('.button-icon').textContent = '■';
    document.getElementById('powerLight').parentElement.classList.add('on');
    document.getElementById('powerText').textContent = 'ACTIVE';
    displayStatus.textContent = 'ĐANG PHÁT';
  }
  function stop() {
    running = false; horn = false; clearInterval(timer); timer = null;
    if (gain) gain.gain.setTargetAtTime(0, ctx.currentTime, .04);
    if (oscillator) { const old = oscillator; oscillator = null; setTimeout(() => { try { old.stop(); } catch {} }, 180); }
    sirenBtn.classList.remove('active'); sirenBtn.querySelector('strong').textContent = 'BẬT CÒI';
    sirenBtn.querySelector('.button-icon').textContent = '▶';
    hornBtn.classList.remove('active');
    document.getElementById('powerLight').parentElement.classList.remove('on');
    document.getElementById('powerText').textContent = 'STANDBY'; displayStatus.textContent = 'SẴN SÀNG';
  }
  function updateSound() {
    if (!running || !oscillator) return;
    clearInterval(timer); const now = ctx.currentTime;
    const level = horn ? 1 : 0.7;
    gain.gain.setTargetAtTime(Number(volume.value)/100 * level * .18, now, .06);
    if (horn) { oscillator.frequency.setTargetAtTime(440, now, .02); return; }
    if (mode === 'wail') {
      const cycle = () => { const t=ctx.currentTime; oscillator.frequency.cancelScheduledValues(t); oscillator.frequency.setValueAtTime(600,t); oscillator.frequency.linearRampToValueAtTime(1150,t+1.8); oscillator.frequency.linearRampToValueAtTime(600,t+3.6); };
      cycle(); timer = setInterval(cycle,3600);
    } else if (mode === 'yelp') {
      const cycle = () => { const t=ctx.currentTime; oscillator.frequency.cancelScheduledValues(t); oscillator.frequency.setValueAtTime(650,t); oscillator.frequency.linearRampToValueAtTime(1250,t+.28); oscillator.frequency.linearRampToValueAtTime(650,t+.56); };
      cycle(); timer = setInterval(cycle,560);
    } else if (mode === 'piercer') {
      oscillator.frequency.cancelScheduledValues(now); oscillator.frequency.setValueAtTime(1050,now);
      timer = setInterval(() => { if (!running || horn) return; gain.gain.setTargetAtTime(Number(volume.value)/100 * .18,ctx.currentTime,.01); setTimeout(()=>{if(running&&!horn)gain.gain.setTargetAtTime(0,ctx.currentTime,.01)},95); },220);
    } else { oscillator.frequency.setTargetAtTime(780,now,.03); }
  }
  modes.forEach(button => button.addEventListener('click', () => {
    modes.forEach(item => item.classList.toggle('selected', item === button));
    mode = button.dataset.mode; displayMode.textContent = labels[mode]; if (running) updateSound();
  }));
  sirenBtn.addEventListener('click', () => running ? stop() : start());
  hornBtn.addEventListener('pointerdown', event => { event.preventDefault(); horn=true; hornBtn.classList.add('active'); if (!running) start(); else updateSound(); });
  const releaseHorn = () => { if (!horn) return; horn=false; hornBtn.classList.remove('active'); if (mode === 'manual') stop(); else updateSound(); };
  ['pointerup','pointercancel','pointerleave'].forEach(type => hornBtn.addEventListener(type, releaseHorn));
  window.addEventListener('pointerup', releaseHorn);
  volume.addEventListener('input', () => { volumeValue.textContent = `${volume.value}%`; if (running) updateSound(); });
})();
