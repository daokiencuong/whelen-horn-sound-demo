const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

test('HORN plays over a preset without lowering it', () => {
  class Element {
    constructor() {
      this.listeners = {};
      this.dataset = {};
      this.value = '35';
      this.classList = { toggle() {} };
    }
    addEventListener(name, listener) { this.listeners[name] = listener; }
    setAttribute() {}
    setPointerCapture() {}
    fire(name) { this.listeners[name]?.({ pointerId: 1, preventDefault() {} }); }
  }
  class Audio {
    static instances = [];
    constructor(src = '') {
      this.src = src;
      this.paused = true;
      Audio.instances.push(this);
    }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
    addEventListener() {}
  }
  const ids = Object.fromEntries(
    ['powerBtn', 'powerLabel', 'sirenBtn', 'sirenLabel', 'manualBtn', 'hornBtn', 'volume', 'volumeValue', 'displayStatus']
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
    Audio, document, window: { addEventListener() {} }
  });

  ids.powerBtn.fire('click');
  ids.sirenBtn.fire('click');
  const [preset, horn] = Audio.instances;
  assert.match(horn.src, /157869_2859370-lq-bright[.]wav$/);
  const presetVolume = preset.volume;
  assert.equal(preset.paused, false);

  ids.hornBtn.fire('pointerdown');
  assert.equal(preset.paused, false);
  assert.equal(preset.volume, presetVolume);
  assert.equal(horn.paused, false);
  assert.ok(horn.volume > preset.volume);

  ids.hornBtn.fire('pointerup');
  assert.equal(preset.paused, false);
  assert.equal(preset.volume, presetVolume);
  assert.equal(horn.paused, true);

  tones[2].fire('click');
  assert.match(preset.src, /157868_2859370-lq-bright[.]wav$/);
  assert.equal(preset.volume, presetVolume);
});
