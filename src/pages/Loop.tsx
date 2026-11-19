import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Pause, Play, X } from '@phosphor-icons/react';
import { LoopAudio, type Sound } from '../audio/loop';
import { loop } from '../content';

const DEFAULT_PATTERN: Sound[] = ['click', 'silence', 'crackle', 'click', 'hum', 'hum', 'click', 'silence'];
const DEFAULT_BPM = 107;
const SOUNDS = Object.keys(loop.sounds) as Sound[];
const CRACKLE = [[427.5, 253.1, 1.6], [404.8, 260.2, 2.2], [417.3, 271.3, 1.3], [424.2, 282.5, 1.9], [403.4, 286.9, 2.5], [412.1, 299.3, 1.4], [389.1, 303.3, 2], [407.2, 321.5, 1.5], [392.2, 324.4, 2.2], [396, 337.5, 1.6], [376.8, 335.8, 1.8], [383.8, 348.3, 1.3]];

function point(angle: number, radius: number) {
  const radians = (angle - 90) * Math.PI / 180;
  return { x: 240 + Math.cos(radians) * radius, y: 240 + Math.sin(radians) * radius };
}

function arc(beat: number, length: number) {
  const from = point(beat * 45, 176);
  const to = point((beat + length) * 45 - 9, 176);
  return `M${from.x} ${from.y}A176 176 0 ${length > 4 ? 1 : 0} 1 ${to.x} ${to.y}`;
}

export default function Loop() {
  const [pattern, setPattern] = useState<Sound[]>(() => [...DEFAULT_PATTERN]);
  const [bpm, setBpm] = useState(DEFAULT_BPM);
  const [tempoInput, setTempoInput] = useState(String(DEFAULT_BPM));
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<'stopped' | 'starting' | 'playing'>('stopped');
  const [error, setError] = useState(false);
  const [position, setPosition] = useState<number | null>(null);
  const engine = useRef<LoopAudio | null>(null);
  const patternRef = useRef(pattern);
  const bpmRef = useRef(bpm);
  const beatButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const choices = useRef<HTMLDivElement>(null);
  const generation = useRef(0);

  useEffect(() => {
    const audio = new LoopAudio();
    engine.current = audio;
    function stopWhenHidden() {
      if (document.hidden) {
        generation.current++;
        audio.stop();
        setStatus('stopped');
        setPosition(null);
      }
    }
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => {
      generation.current++;
      audio.dispose();
      engine.current = null;
      document.removeEventListener('visibilitychange', stopWhenHidden);
    };
  }, []);

  useEffect(() => {
    if (status !== 'playing') return;
    let frame = 0;
    const draw = () => {
      setPosition(engine.current?.getPosition() ?? null);
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [status]);

  useEffect(() => {
    if (selected !== null) choices.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  }, [selected]);

  async function togglePlay() {
    const audio = engine.current;
    if (!audio) return;
    const token = ++generation.current;
    if (status !== 'stopped') {
      audio.stop();
      setStatus('stopped');
      setPosition(null);
      return;
    }
    setError(false);
    setStatus('starting');
    try {
      await audio.start(() => patternRef.current, () => bpmRef.current, undefined, () => {
        if (token === generation.current) {
          setStatus('stopped');
          setPosition(null);
        }
      });
      if (token === generation.current) setStatus(audio.getPosition() === null ? 'stopped' : 'playing');
    } catch {
      if (token === generation.current) {
        setStatus('stopped');
        setError(true);
      }
    }
  }

  function choose(sound: Sound) {
    if (selected === null) return;
    const next = pattern.map((old, i) => i === selected ? sound : old);
    patternRef.current = next;
    setPattern(next);
    setError(false);
    void engine.current?.preview(sound).catch(() => setError(true));
  }

  function closeChoices() {
    if (selected !== null) beatButtons.current[selected]?.focus();
    setSelected(null);
  }

  function changeTempo(value: string) {
    setTempoInput(value);
    const number = Number(value);
    if (value !== '' && number >= 40 && number <= 180) {
      bpmRef.current = Math.round(number);
      setBpm(Math.round(number));
    }
  }

  function reset() {
    generation.current++;
    engine.current?.stop();
    setStatus('stopped');
    setPosition(null);
    patternRef.current = [...DEFAULT_PATTERN];
    setPattern(patternRef.current);
    bpmRef.current = DEFAULT_BPM;
    setBpm(DEFAULT_BPM);
    setTempoInput(String(DEFAULT_BPM));
    setSelected(null);
    setError(false);
  }

  const current = position === null ? null : Math.floor(position) % 8;
  return <>
    <h1>{loop.title}</h1>
    <div className="loop-score" role="group" aria-label={loop.score}>
      <svg viewBox="0 0 480 480" aria-hidden="true" focusable="false">
        <circle className="loop-ring" cx="240" cy="240" r="176" />
        {pattern.map((sound, i) => {
          const tickStart = point(i * 45, 166);
          const tickEnd = point(i * 45, 186);
          const mark = point(i * 45, 176);
          let held = 1;
          while (i + held < 8 && pattern[i + held] === 'hum') held++;
          const humStart = sound === 'hum' && (i === 0 || pattern[i - 1] !== 'hum');
          const labelAngle = sound === 'click' ? i * 45 : sound === 'silence' ? (i - .5) * 45 : (i + (sound === 'hum' ? held : 1) / 2) * 45;
          const label = point(labelAngle, sound === 'crackle' ? 132 : 140);
          const showLabel = selected === null && (sound === 'hum' ? humStart : sound === 'click' ? pattern.lastIndexOf(sound) === i && i !== 0 : pattern.indexOf(sound) === i);
          return <g key={i}>
            <line className="loop-tick" x1={tickStart.x} y1={tickStart.y} x2={tickEnd.x} y2={tickEnd.y} />
            {sound === 'click' && i !== 0 && <circle className="loop-click" cx={mark.x} cy={mark.y} r="8" />}
            {humStart && <path className="loop-hum" d={arc(i, held)} />}
            {sound === 'crackle' && <g className="loop-crackle" transform={`rotate(${(i - 2) * 45} 240 240)`}>
              {CRACKLE.map(([x, y, r], n) => <circle key={n} cx={x} cy={y} r={r} />)}
            </g>}
            {showLabel && <text className="loop-name" x={label.x} y={label.y}>{loop.sounds[sound].toLowerCase()}</text>}
          </g>;
        })}
        <circle className="loop-seal" cx="240" cy="64" r="8" />
        {position !== null && <line className="loop-playhead" x1="240" y1="78" x2="240" y2="96" transform={`rotate(${position * 45} 240 240)`} />}
      </svg>
      {pattern.map((sound, i) => {
        const pos = point(i * 45, 210);
        return <button key={i} ref={element => { beatButtons.current[i] = element; }}
          type="button" className={`loop-beat${current === i ? ' now' : ''}`}
          style={{ '--beat-x': `${pos.x / 4.8}%`, '--beat-y': `${pos.y / 4.8}%` } as CSSProperties}
          aria-label={`${loop.edit} ${i + 1}: ${loop.sounds[sound]}`}
          aria-expanded={selected === i} aria-controls="loop-choices"
          onClick={() => setSelected(selected === i ? null : i)}>{i + 1}</button>;
      })}
      {selected !== null && <div id="loop-choices" className="loop-choices" ref={choices} role="group"
        aria-label={`${loop.beat} ${selected + 1}`} onKeyDown={event => { if (event.key === 'Escape') closeChoices(); }}>
        <div className="loop-choice-heading"><span>{loop.beat} {selected + 1}</span>
          <button className="icon-button" type="button" aria-label={loop.close} onClick={closeChoices}><X size={18} aria-hidden="true" /></button>
        </div>
        <div className="loop-sounds">{SOUNDS.map(sound => <button type="button" key={sound}
          aria-pressed={pattern[selected] === sound} onClick={() => choose(sound)}>{loop.sounds[sound]}</button>)}</div>
      </div>}
    </div>
    <div className="loop-controls">
      <button className="loop-play" type="button" aria-pressed={status !== 'stopped'} onClick={() => void togglePlay()}>
        {status === 'stopped' ? <Play size={20} aria-hidden="true" /> : <Pause size={20} aria-hidden="true" />}
        {status === 'starting' ? loop.starting : status === 'playing' ? loop.pause : loop.play}
      </button>
      <label className="loop-tempo"><span className="sr-only">{loop.tempo}</span>
        <input type="number" min="40" max="180" step="1" inputMode="numeric" value={tempoInput}
          onChange={event => changeTempo(event.target.value)} onBlur={() => setTempoInput(String(bpm))} />
        <span>{loop.bpm}</span>
      </label>
      <button className="loop-reset" type="button" onClick={reset}>{loop.reset}</button>
    </div>
    {error && <p className="loop-error" role="alert">{loop.audioError}</p>}
  </>;
}
