import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play, Pause, Terminal, Waves } from 'lucide-react';
import { WOW_COPY } from '../data/wowI18n';
import type { Language } from '../types';

export type SynthMode = 'ambient' | 'lofi' | 'cyber';

interface AmbientSynthDockProps {
  language: Language;
  externalToggleSignal?: number;
  onOpenTerminal: () => void;
}

const MODE_FREQS: Record<SynthMode, number[]> = {
  ambient: [110, 164.81, 220, 261.63],
  lofi: [130.81, 155.56, 196.0, 233.08],
  cyber: [73.42, 110, 146.83, 185.0],
};

export function AmbientSynthDock({
  language,
  externalToggleSignal = 0,
  onOpenTerminal,
}: AmbientSynthDockProps) {
  const wc = WOW_COPY[language];
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<SynthMode>('ambient');
  const [volume, setVolume] = useState(0.28);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const oscsRef = useRef<OscillatorNode[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSignalRef = useRef(externalToggleSignal);

  const stopAudio = () => {
    oscsRef.current.forEach((o) => {
      try {
        o.stop();
        o.disconnect();
      } catch {
        // ignore
      }
    });
    oscsRef.current = [];
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => { /* ignore */ });
      audioCtxRef.current = null;
    }
    masterGainRef.current = null;
    analyserRef.current = null;
    setPlaying(false);
  };

  const startAudio = (selectedMode: SynthMode) => {
    stopAudio();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = volume * 0.25;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = selectedMode === 'cyber' ? 520 : selectedMode === 'lofi' ? 680 : 420;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;

    filter.connect(master);
    master.connect(analyser);
    analyser.connect(ctx.destination);

    const freqs = MODE_FREQS[selectedMode];
    const oscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = selectedMode === 'cyber' ? (idx % 2 === 0 ? 'sawtooth' : 'triangle') : idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 6;
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.35 : 0.16;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      return osc;
    });

    // Subtle slow LFO filter sweep
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = selectedMode === 'lofi' ? 0.35 : 0.12;
    lfoGain.gain.value = selectedMode === 'cyber' ? 220 : 120;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    oscs.push(lfo);

    audioCtxRef.current = ctx;
    masterGainRef.current = master;
    analyserRef.current = analyser;
    oscsRef.current = oscs;
    setPlaying(true);
  };

  useEffect(() => {
    if (externalToggleSignal !== lastSignalRef.current) {
      lastSignalRef.current = externalToggleSignal;
      if (playing) stopAudio();
      else startAudio(mode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalToggleSignal]);

  useEffect(() => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = volume * 0.25;
    }
  }, [volume]);

  useEffect(() => () => stopAudio(), []);

  // Visualizer loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !expanded) return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    let rafId = 0;
    const data = new Uint8Array(32);
    const draw = () => {
      rafId = requestAnimationFrame(draw);
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      const analyser = analyserRef.current;
      if (analyser && playing) {
        analyser.getByteFrequencyData(data);
      } else {
        data.fill(8);
      }
      const barW = canvas.width / 16;
      for (let i = 0; i < 16; i++) {
        const val = data[i] || 0;
        const h = Math.max(3, (val / 255) * (canvas.height - 4));
        ctx2d.fillStyle = playing ? (i % 2 === 0 ? '#7DD3FC' : '#CBD5E1') : '#334155';
        ctx2d.fillRect(i * barW + 1, canvas.height - h, barW - 2, h);
      }
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [expanded, playing]);

  return (
    <div className="fixed bottom-4 left-4 z-40 flex flex-col items-start gap-2">
      {expanded && (
        <div className="w-64 rounded-xl bg-[#131821]/95 border border-white/[0.12] p-3.5 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#E6E9F0] inline-flex items-center gap-1.5">
              <Waves className="w-3.5 h-3.5 text-[#7DD3FC]" />
              <span>{wc.synthLabel}</span>
            </span>
            <button
              type="button"
              onClick={() => (playing ? stopAudio() : startAudio(mode))}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#0284C7] hover:bg-[#0369A1] text-white inline-flex items-center gap-1 cursor-pointer"
            >
              {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{playing ? wc.synthPause : wc.synthPlay}</span>
            </button>
          </div>

          <canvas ref={canvasRef} width={220} height={36} className="w-full h-9 rounded-md bg-[#0E1116]" />

          <div className="grid grid-cols-3 gap-1.5">
            {(['ambient', 'lofi', 'cyber'] as SynthMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  if (playing) startAudio(m);
                }}
                className={`py-1 rounded text-[10px] font-mono cursor-pointer border ${
                  mode === m
                    ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/60 text-[#7DD3FC]'
                    : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8]'
                }`}
              >
                {m === 'ambient' ? wc.synthModeAmbient : m === 'lofi' ? wc.synthModeLofi : wc.synthModeCyber}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {volume > 0 ? <Volume2 className="w-3.5 h-3.5 text-[#94A3B8]" /> : <VolumeX className="w-3.5 h-3.5 text-[#94A3B8]" />}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Synth volume"
              className="w-full accent-[#7DD3FC] cursor-pointer"
            />
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="px-3 py-2 rounded-lg bg-[#131821]/95 border border-white/[0.12] hover:border-[#7DD3FC]/50 text-xs font-mono text-[#E6E9F0] inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
        >
          <Waves className={`w-3.5 h-3.5 ${playing ? 'text-[#7DD3FC] animate-pulse' : 'text-[#94A3B8]'}`} />
          <span>{wc.synthLabel}</span>
        </button>

        <button
          type="button"
          onClick={onOpenTerminal}
          className="px-3 py-2 rounded-lg bg-[#131821]/95 border border-white/[0.12] hover:border-cyan-400/50 text-xs font-mono text-[#E6E9F0] inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
        >
          <Terminal className="w-3.5 h-3.5 text-cyan-300" />
          <span>{wc.terminalBtn}</span>
        </button>
      </div>
    </div>
  );
}
