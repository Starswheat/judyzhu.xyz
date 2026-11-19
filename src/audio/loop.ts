export type Sound = 'click' | 'hum' | 'crackle' | 'silence';

export interface AudioVoice {
  end: number;
  stop(when?: number): void;
  extend(end: number): void;
  finished: Promise<void>;
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseFor(context: BaseAudioContext) {
  let noise = noiseBuffers.get(context);
  if (!noise) {
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(context, noise);
  }
  return noise;
}

// Shared by live playback and offline rendering: no downloads or external audio.
export function renderSound(context: BaseAudioContext, destination: AudioNode, sound: Sound, when: number, duration: number): AudioVoice | null {
  if (sound === 'silence') return null;
  const output = context.createGain();
  output.gain.value = .62;
  output.connect(destination);
  const nodes: AudioNode[] = [output];
  const sources: AudioScheduledSourceNode[] = [];
  let envelope: GainNode | null = null;
  let ended = 0;
  let resolveFinished: () => void;
  const finished = new Promise<void>(resolve => { resolveFinished = resolve; });
  const track = (source: AudioScheduledSourceNode) => {
    sources.push(source);
    nodes.push(source);
    source.onended = () => {
      ended++;
      if (ended === sources.length) {
        nodes.forEach(node => node.disconnect());
        resolveFinished();
      }
    };
  };
  const burst = (time: number, length: number, level: number, type: BiquadFilterType, frequency: number) => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noiseFor(context);
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = .7;
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(.0001, time + length);
    source.connect(filter).connect(gain).connect(output);
    nodes.push(filter, gain);
    track(source);
    source.start(time, Math.random() * .5);
    source.stop(time + length + .004);
  };

  if (sound === 'click') burst(when, .02, .85, 'highpass', 1800);
  if (sound === 'crackle') {
    for (let i = 0; i < 11; i++) {
      burst(when + (i + Math.random() * .6) / 11 * duration * .85, .003 + Math.random() * .004, .28 + Math.random() * .3, 'bandpass', 2200 + Math.random() * 3500);
    }
  }
  if (sound === 'hum') {
    envelope = context.createGain();
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(.34, when + .018);
    envelope.gain.setValueAtTime(.34, when + duration - .022);
    envelope.gain.linearRampToValueAtTime(0, when + duration);
    envelope.connect(output);
    nodes.push(envelope);
    // Quiet upper harmonics keep the soft hum audible on small speakers.
    for (const [frequency, level] of [[110, 1], [220, .3], [330, .12]]) {
      const tone = context.createOscillator();
      const blend = context.createGain();
      tone.frequency.value = frequency;
      blend.gain.value = level;
      tone.connect(blend).connect(envelope);
      nodes.push(blend);
      track(tone);
      tone.start(when);
      tone.stop(when + duration + .01);
    }
  }

  const voice: AudioVoice = {
    end: when + duration,
    finished,
    stop(time = context.currentTime) {
      // Fade the whole voice, including noise bursts already scheduled ahead.
      output.gain.cancelScheduledValues(time);
      output.gain.setValueAtTime(output.gain.value, time);
      output.gain.linearRampToValueAtTime(0, time + .008);
      sources.forEach(source => { try { source.stop(time + .009); } catch { /* Already ended. */ } });
      voice.end = time + .009;
    },
    extend(end) {
      if (!envelope || end <= voice.end) return;
      // The scheduler extends a neighboring hum before its release begins.
      const join = Math.max(context.currentTime, voice.end - .022);
      envelope.gain.cancelScheduledValues(join);
      envelope.gain.setValueAtTime(.34, join);
      envelope.gain.setValueAtTime(.34, end - .022);
      envelope.gain.linearRampToValueAtTime(0, end);
      sources.forEach(source => source.stop(end + .01));
      voice.end = end;
    },
  };
  return voice;
}

type Beat = { index: number; time: number; duration: number };

export class LoopAudio {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private voices = new Set<AudioVoice>();
  private held: AudioVoice | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private generation = 0;
  private playing = false;
  private timeline: Beat[] = [];
  private onStop?: () => void;

  private getContext() {
    if (!this.context || this.context.state === 'closed') {
      const Audio = globalThis.AudioContext ?? (globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Audio) throw new Error('Web Audio is unavailable');
      const context = new Audio();
      context.addEventListener('statechange', () => {
        if (this.context === context && this.playing && context.state !== 'running') this.stop();
      });
      this.context = context;
    }
    return this.context;
  }

  private makeOutput(context: AudioContext) {
    const output = context.createGain();
    output.gain.value = .9;
    output.connect(context.destination);
    this.output = output;
    return output;
  }

  private track(voice: AudioVoice | null) {
    if (voice) {
      this.voices.add(voice);
      void voice.finished.then(() => this.voices.delete(voice));
    }
    return voice;
  }

  async start(getPattern: () => readonly Sound[], getBpm: () => number, onBeat?: (beat: number, scheduledTime: number, duration: number) => void, onStop?: () => void): Promise<void> {
    this.stop();
    const generation = this.generation;
    this.onStop = onStop;
    try {
      const context = this.getContext();
      await context.resume();
      if (generation !== this.generation) return;
      if (context.state !== 'running') throw new Error('Audio playback could not start');
      const output = this.makeOutput(context);
      this.playing = true;
      let next = context.currentTime + .045;
      let index = 0;
      const schedule = () => {
        if (!this.playing || generation !== this.generation) return;
        // A stalled foreground tab must not replay a backlog of missed notes.
        const bpm = getBpm();
        const step = 30 / Math.max(40, Math.min(240, Number.isFinite(bpm) ? bpm : 107));
        if (next < context.currentTime - .05) {
          const missed = Math.ceil((context.currentTime + .015 - next) / step);
          index = (index + missed) % 8;
          next += missed * step;
          this.held?.stop();
          this.held = null;
        }
        while (next < context.currentTime + .12) {
          const sound = getPattern()[index] ?? 'silence';
          if (sound === 'hum' && this.held && this.held.end >= next - .001) {
            this.held.extend(next + step);
          } else {
            this.held = null;
            const voice = this.track(renderSound(context, output, sound, next, step));
            if (sound === 'hum') this.held = voice;
          }
          this.timeline.push({ index, time: next, duration: step });
          onBeat?.(index, next, step);
          next += step;
          index = (index + 1) % 8;
        }
        while (this.timeline.length > 1 && this.timeline[1].time <= context.currentTime) this.timeline.shift();
      };
      schedule();
      this.timer = setInterval(schedule, 25);
    } catch (error) {
      if (generation !== this.generation) return;
      this.stop();
      throw error;
    }
  }

  getPosition(): number | null {
    if (!this.playing || !this.context || !this.timeline.length) return null;
    const time = this.context.currentTime;
    let beat = this.timeline[0];
    for (const item of this.timeline) {
      if (item.time > time) break;
      beat = item;
    }
    return (beat.index + Math.max(0, Math.min(1, (time - beat.time) / beat.duration))) % 8;
  }

  stop(): void {
    this.generation++;
    this.playing = false;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    const voices = [...this.voices];
    voices.forEach(voice => voice.stop());
    const output = this.output;
    if (output) void Promise.all(voices.map(voice => voice.finished)).then(() => output.disconnect());
    this.output = null;
    this.held = null;
    this.timeline = [];
    const onStop = this.onStop;
    this.onStop = undefined;
    onStop?.();
  }

  async preview(sound: Sound): Promise<void> {
    if (this.playing) return;
    this.stop();
    if (sound === 'silence') return;
    const generation = this.generation;
    const context = this.getContext();
    await context.resume();
    if (generation !== this.generation) return;
    if (context.state !== 'running') throw new Error('Audio playback could not start');
    const output = this.makeOutput(context);
    const voice = this.track(renderSound(context, output, sound, context.currentTime + .01, .28));
    if (voice) void voice.finished.then(() => {
      output.disconnect();
      if (this.output === output) this.output = null;
    });
  }

  dispose(): void {
    this.stop();
    const context = this.context;
    this.context = null;
    if (context && context.state !== 'closed') void context.close().catch(() => {});
  }
}
