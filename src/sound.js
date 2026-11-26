// Тихие щелчки переключения. По умолчанию выключены, звук синтезируется на месте.
let on = false;
let audio = null;
try { on = localStorage.getItem('liw-sound') === 'on'; } catch { /* ignore */ }

export function click(long = false) {
  if (!on) return;
  audio ??= new AudioContext();
  audio.resume();
  const length = Math.floor(audio.sampleRate * (long ? 0.14 : 0.025));
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  filter.type = 'bandpass';
  filter.frequency.value = long ? 1600 : 3200;
  gain.gain.value = long ? 0.12 : 0.18;
  source.buffer = buffer;
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start();
}

export function paintSound(t) {
  const button = document.getElementById('sound');
  button.textContent = t(on ? 'snd.on' : 'snd.off');
  button.setAttribute('aria-pressed', String(on));
}

export function setupSound(repaint) {
  document.getElementById('sound').addEventListener('click', () => {
    on = !on;
    try { localStorage.setItem('liw-sound', on ? 'on' : 'off'); } catch { /* ignore */ }
    repaint();
    click(true);
  });
  document.addEventListener('change', () => click());
  document.addEventListener('click', (e) => { if (e.target.closest('button:not(#sound):not([data-ch]):not([data-step])')) click(); });
}
