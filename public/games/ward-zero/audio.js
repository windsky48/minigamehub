'use strict';
const mazeAudio = (() => {
  let context, noise, bus, musicBus;
  const screamBuffers=[];
  let activeScream;
  let effectsLevel=1, musicLevel=1, screamLevel=1;
  function mix(effects,music,screamGain){
    effectsLevel=effects;musicLevel=music;screamLevel=screamGain;
    if(activeScream)activeScream.gain.value=.65*effects*screamGain;
    if(bus){
      bus.gain.value=.65*effects;
      musicBus.gain.value=.65*music;
    }
  }
  let stride, musicAt, strangerAt, foot, breathAt, heartAt;
  const sources = new Set();
  const range = (a, b) => a + Math.random() * (b - a);

  function playSource(source, destination, start, end) {
    source.connect(destination);
    sources.add(source);
    source.onended = () => { sources.delete(source); source.disconnect(); };
    source.start(start);
    if (end !== undefined) source.stop(end);
  }

  function stop() {
    if (!bus) return;
    bus.disconnect();musicBus.disconnect();
    for (const source of sources) source.stop();
    sources.clear();
    bus = null;
  }

  function start() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || bus) return;
    if (!context) {
      context = new Audio();
      const clip=Uint8Array.from(atob(screamMP3),ch=>ch.charCodeAt(0));
      context.decodeAudioData(clip.buffer,buffer=>{screamBuffers[0]=buffer},()=>{});
      fetch('2.mp3').then(response=>{
        if(!response.ok)throw Error('Scream audio unavailable');
        return response.arrayBuffer();
      }).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{screamBuffers[1]=buffer}).catch(()=>{});
      noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = range(-1, 1);
    }
    context.resume().catch(() => {});
    bus = context.createGain();
    musicBus=context.createGain();
    musicBus.connect(context.destination);
    mix(effectsLevel,musicLevel,screamLevel);
    bus.connect(context.destination);
    const wind = context.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 440;
    filter.Q.value = 0.65;
    const breeze = context.createGain();
    breeze.gain.value = 0.06;
    filter.connect(breeze).connect(bus);
    const gust = context.createOscillator();
    gust.frequency.value = range(0.08, 0.16);
    const depth = context.createGain();
    depth.gain.value = 230;
    depth.connect(filter.frequency);
    const now = context.currentTime;
    playSource(gust, depth, now);
    playSource(wind, filter, now);
    breathAt = heartAt = 0;
    stride = 0.6;
    foot = 1;
    strangerAt = now + range(8, 18);
    musicAt = now + range(15, 30);
  }

  function envelope(time, peak, attack, length, pan, destination=bus) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    if (context.createStereoPanner) {
      const stereo = context.createStereoPanner();
      stereo.pan.value = pan;
      gain.connect(stereo).connect(destination);
    } else gain.connect(destination);
    return gain;
  }

  function step(time, pan, distant) {
    const impact = context.createOscillator();
    impact.frequency.setValueAtTime(distant ? 95 : 128, time);
    impact.frequency.exponentialRampToValueAtTime(43, time + 0.16);
    playSource(impact, envelope(time, distant ? 0.18 : 0.35, 0.008, 0.22, pan), time, time + 0.23);
    const scuff = context.createBufferSource();
    scuff.buffer = noise;
    scuff.playbackRate.value = range(0.85, 1.15);
    const filter = context.createBiquadFilter();
    filter.frequency.value = distant ? 510 : 1600;
    filter.connect(envelope(time, distant ? 0.17 : 0.46, 0.017, 0.19, pan));
    playSource(scuff, filter, time, time + 0.2);
  }

  function music(now) {
    const root = range(106, 124);
    for (const [delay, ratio, length, pan] of [[0, 1, 5, -0.25], [0.9, 1.062, 4.6, 0.4], [2.7, 2.83, 3.8, -0.5]]) {
      const tone = context.createOscillator();
      tone.type = 'triangle';
      const time = now + delay;
      tone.frequency.setValueAtTime(root * ratio, time);
      tone.frequency.linearRampToValueAtTime(root * ratio * 0.977, time + length);
      playSource(tone, envelope(time, 0.07, 0.9, length, pan, musicBus), time, time + length);
    }
  }

  function breath(time, frequency, length, volume) {
    const air = context.createBufferSource();
    air.buffer = noise;
    air.playbackRate.value = range(0.8, 1.1);
    const throat = context.createBiquadFilter();
    throat.type = 'bandpass';
    throat.Q.value = 0.9;
    throat.frequency.setValueAtTime(frequency, time);
    throat.frequency.exponentialRampToValueAtTime(frequency * 0.55, time + length);
    throat.connect(envelope(time, volume, length * 0.28, length, 0));
    playSource(air, throat, time, time + length);
  }

  function heartbeat(time, pressure) {
    const pulse = context.createOscillator();
    pulse.frequency.setValueAtTime(76, time);
    pulse.frequency.exponentialRampToValueAtTime(39, time + .12);
    playSource(pulse, envelope(time, .16 + pressure * .28, .015, .14, 0), time, time + .15);
  }

  function update(distance, panting, pressure, heartbeatEnabled) {
    if (!bus || context.state !== 'running') return;
    const now = context.currentTime;
    if (heartbeatEnabled && now >= heartAt) {
      heartbeat(now, pressure);
      heartbeat(now + .15, pressure * .65);
      heartAt = now + 60 / (66 + pressure * 96);
    }
    if (panting > .02 && now >= breathAt) {
      breath(now, 1650, .24, .2 + panting * .22);
      breath(now + .26, 980, .35, .24 + panting * .31);
      breathAt = now + 1.28 - panting * .5;
    }
    stride += distance;
    if (stride >= 0.88) {
      stride %= 0.88;
      foot *= -1;
      step(now, foot * 0.12, false);
    }
    if (now >= strangerAt) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const count = Math.floor(range(3, 6));
      let time = now;
      for (let i = 0; i < count; i++) {
        step(time, side * (0.84 - i * 0.085), true);
        time += range(0.5, 0.78);
      }
      strangerAt = time + range(17, 38);
    }
    if (now >= musicAt) {
      music(now);
      musicAt = now + range(33, 64);
    }
  }
  function scream(index){
    const buffer=screamBuffers[index];
    if(!buffer || activeScream || !effectsLevel || !screamLevel)return;
    const source=context.createBufferSource();
    source.buffer=buffer;
    const gain=context.createGain();
    gain.gain.value=.65*effectsLevel*screamLevel;
    source.connect(gain).connect(context.destination);
    activeScream=gain;
    source.onended=()=>{
      source.disconnect();gain.disconnect();
      activeScream=null;
    };
    source.start();
  }
  return { start, stop, update, mix, scream };
})();
