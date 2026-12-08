const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

test('rapid HORN presses stay continuous and MANUAL taps remain audible', async () => {
  class Element {
    constructor() {
      this.listeners = {};
      this.dataset = {};
      this.value = '35';
      this.classes = new Set();
      this.classList = { toggle: (name, on) => on ? this.classes.add(name) : this.classes.delete(name) };
      this.attributes = {};
    }
    addEventListener(name, listener) { this.listeners[name] = listener; }
    setAttribute(name, value) { this.attributes[name] = value; }
    fire(name) { this.listeners[name]?.({ pointerId: 1, preventDefault() {} }); }
  }
  class Audio {
    static instances = [];
    constructor(src = '') {
      this.src = src;
      this.paused = true;
      Audio.instances.push(this);
    }
    play() {
      this.paused = false;
      if (this.deferPlay) return new Promise(resolve => { this.resolvePlay = resolve; });
      return Promise.resolve();
    }
    pause() { this.paused = true; }
    load() {}
    addEventListener() {}
  }
  const ids = Object.fromEntries(
    ['powerBtn', 'powerLabel', 'lightsBtn', 'lightsLabel', 'sirenBtn', 'sirenLabel', 'manualBtn', 'hornBtn', 'volume', 'volumeValue', 'displayStatus']
      .map(id => [id, new Element()])
  );
  const tones = Array.from({ length: 3 }, (_, index) => {
    const tone = new Element();
    tone.dataset.index = String(index);
    return tone;
  });
  const panel = new Element();
  const document = {
    getElementById(id) { return ids[id]; },
    querySelectorAll() { return tones; },
    querySelector() { return panel; }
  };
  vm.runInNewContext(readFileSync('app.js', 'utf8'), {
    Audio, document, window: { addEventListener() {} }, setTimeout, clearTimeout
  });

  ids.powerBtn.fire('click');
  assert.equal(ids.lightsLabel.textContent, 'LIGHTS ON');
  assert.equal(ids.lightsBtn.attributes['aria-pressed'], 'true');
  assert.equal(panel.classes.has('lights-on'), true);
  ids.lightsBtn.fire('click');
  assert.equal(ids.lightsLabel.textContent, 'LIGHTS OFF');
  ids.lightsBtn.fire('click');
  ids.sirenBtn.fire('click');
  const [preset, horn] = Audio.instances;
  assert.match(horn.src, /157869_2859370-lq-bright[.]mp3$/);
  const presetVolume = preset.volume;
  assert.equal(preset.paused, false);
  ids.lightsBtn.fire('click');
  assert.equal(preset.paused, false);
  ids.lightsBtn.fire('click');

  horn.deferPlay = true;
  ids.hornBtn.fire('pointerdown');
  assert.equal(preset.paused, false);
  assert.equal(preset.volume, presetVolume);
  assert.equal(horn.paused, false);
  assert.ok(horn.volume > preset.volume);
  assert.equal(ids.displayStatus.textContent, 'LOADING HORN...');

  ids.hornBtn.fire('pointerup');
  assert.equal(preset.paused, false);
  assert.equal(preset.volume, presetVolume);
  assert.equal(horn.paused, false);
  horn.resolvePlay();
  await Promise.resolve();
  assert.equal(ids.displayStatus.textContent, 'SIREN + HORN PLAYING');
  await new Promise(resolve => setTimeout(resolve, 60));
  ids.hornBtn.fire('pointerdown');
  await new Promise(resolve => setTimeout(resolve, 180));
  assert.equal(horn.paused, false, 'the previous release must not stop a new press');
  ids.hornBtn.fire('pointerup');
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.equal(horn.paused, true);
  assert.equal(ids.displayStatus.textContent, 'SIREN PLAYING');

  tones[2].fire('click');
  assert.match(preset.src, /157868_2859370-lq-bright[.]mp3$/);
  assert.equal(preset.volume, presetVolume);

  ids.sirenBtn.fire('click');
  preset.deferPlay = true;
  ids.manualBtn.fire('pointerdown');
  ids.manualBtn.fire('pointerup');
  assert.equal(preset.paused, false);
  preset.resolvePlay();
  await new Promise(resolve => setTimeout(resolve, 260));
  assert.equal(preset.paused, true);
  assert.equal(ids.displayStatus.textContent, 'READY');
  ids.powerBtn.fire('click');
  assert.equal(ids.lightsLabel.textContent, 'LIGHTS OFF');
  assert.equal(ids.lightsBtn.disabled, true);
  assert.equal(panel.classes.has('lights-on'), false);
});
