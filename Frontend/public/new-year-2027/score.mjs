// Audio is opt-in. Never fetch tracks or create an AudioContext on an ordinary page load.
const bytes = new Map();
function readTrack(name) {
  if (!bytes.has(name)) {
    const request = fetch(new URL(name, import.meta.url)).then((response) => {
      if (!response.ok) throw new Error('Audio unavailable');
      return response.arrayBuffer();
    });
    bytes.set(name, request);
    request.catch(() => bytes.delete(name));
  }
  // decodeAudioData can detach its input. Keep an intact copy for replay.
  return bytes.get(name).then((data) => data.slice(0));
}

// Blend the short lead-in to the first downbeat into the final bar, per channel.
// Leave the attack of both drums intact, even on devices resampling to 44.1 kHz.
function join(buffer, start, end) {
  const rate = buffer.sampleRate;
  const a = Math.round(rate * start);
  const b = Math.round(rate * end);
  const n = Math.round(rate * 0.045);
  if (a < n || b >= buffer.length) throw new Error('Invalid soundtrack duration');
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    const channel = buffer.getChannelData(i);
    for (let j = 0; j < n; j++) {
      const u = 0.5 - 0.5 * Math.cos((Math.PI * j) / (n - 1));
      channel[b - n + j] = channel[b - n + j] * (1 - u) + channel[a - n + j] * u;
    }
  }
}
export function soundtrack(site, time, failed) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  const ctx = new Context();
  const beat = 60 / { school: 144, portfolio: 132, company: 135 }[site];
  const first = (site === 'portfolio' ? 8 : 12) * beat - 0.014;
  const last = first + 32 * beat;
  const chorus = beat * 12 - 0.014;
  const output = ctx.createGain();
  output.connect(ctx.destination);
  let music,
    tap,
    playing,
    gone = false,
    ending = false,
    suspended = false;
  const problem = () => {
    if (!gone) failed();
  };
  function stopSource() {
    if (!playing) return;
    playing.stop();
    playing.disconnect();
    playing = null;
  }
  function restart() {
    if (gone || !music) return;
    stopSource();
    ending = false;
    const now = ctx.currentTime;
    const t = time();
    const source = ctx.createBufferSource();
    source.buffer = music;
    source.loop = true;
    source.loopStart = first;
    source.loopEnd = last;
    source.connect(output);
    output.gain.cancelScheduledValues(now);
    output.gain.setValueAtTime(0, now);
    output.gain.linearRampToValueAtTime(1, now + 0.005);
    // Join the intro in progress. A late unmute gets a full chorus downbeat immediately.
    source.start(now, t < 5.35 ? Math.max(0, t) : chorus);
    playing = source;
  }
  function pause(value) {
    if (gone) return;
    suspended = value;
    (value ? ctx.suspend() : ctx.resume()).catch(problem);
  }
  function hit(x) {
    if (gone || !tap || suspended || ctx.state !== 'running') return;
    const source = ctx.createBufferSource();
    const volume = ctx.createGain();
    volume.gain.value = 0.29;
    source.buffer = tap;
    source.connect(volume);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = Math.max(-0.62, Math.min(0.62, (x - 0.5) * 1.24));
      volume.connect(pan);
      pan.connect(output);
    } else volume.connect(output);
    source.onended = () => {
      source.disconnect();
      volume.disconnect();
      if (pan) pan.disconnect();
    };
    source.start();
  }
  function leave() {
    if (gone) return;
    ending = true;
    const now = ctx.currentTime;
    hit(0.5);
    output.gain.cancelScheduledValues(now);
    output.gain.setValueAtTime(output.gain.value, now);
    output.gain.linearRampToValueAtTime(0, now + 1.32);
  }
  function close() {
    if (gone) return;
    gone = true;
    const dispose = () => {
      stopSource();
      output.disconnect();
      ctx.close().catch(() => {});
    };
    if (ctx.state !== 'running' || !playing) return dispose();
    const now = ctx.currentTime;
    output.gain.cancelScheduledValues(now);
    output.gain.setTargetAtTime(0, now, 0.004);
    setTimeout(dispose, 32);
  }
  // Unlock synchronously under the speaker gesture, including on iOS.
  ctx.resume().catch(problem);
  readTrack('soundtrack.mp3')
    .then((data) => (gone ? null : ctx.decodeAudioData(data)))
    .then((track) => {
      if (gone || ending || !track) return;
      join(track, first, last);
      music = track;
      restart();
    })
    .catch(problem);
  readTrack('step.mp3')
    .then((data) => (gone ? null : ctx.decodeAudioData(data)))
    .then((track) => {
      if (!gone) tap = track;
    })
    .catch(() => {}); // A missing interaction sound must never interrupt the music.
  return { pause, restart, hit, leave, close };
}
