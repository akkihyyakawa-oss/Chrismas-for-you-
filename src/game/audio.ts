import {
  getTrackStartSec,
  getTrimEnvelopeGain,
  shouldAdvanceTrimmedTrack,
} from './audioUtils';
import type { SongTrack } from './types';

interface ProceduralScore {
  title: string;
  tempoMs: number;
  notes: number[];
  bass: number[];
}

// Cozy original holiday-inspired music-box / celesta / warm pad progressions (Hz)
const PROCEDURAL_SCORES: ProceduralScore[] = [
  {
    title: 'Midnight Snowfall',
    tempoMs: 560,
    notes: [523.25, 659.25, 783.99, 659.25, 698.46, 587.33, 523.25, 0, 493.88, 587.33, 659.25, 523.25, 440.0, 523.25, 587.33, 0],
    bass: [261.63, 261.63, 261.63, 261.63, 220.0, 220.0, 174.61, 174.61, 196.0, 196.0, 220.0, 220.0, 174.61, 174.61, 196.0, 196.0],
  },
  {
    title: 'Fireside Carol',
    tempoMs: 520,
    notes: [392.0, 440.0, 493.88, 587.33, 659.25, 587.33, 493.88, 392.0, 440.0, 523.25, 587.33, 493.88, 440.0, 392.0, 329.63, 0],
    bass: [196.0, 196.0, 196.0, 196.0, 164.81, 164.81, 164.81, 164.81, 174.61, 174.61, 196.0, 196.0, 196.0, 196.0, 196.0, 196.0],
  },
  {
    title: 'Starlight Waltz',
    tempoMs: 490,
    notes: [587.33, 739.99, 880.0, 739.99, 659.25, 783.99, 987.77, 783.99, 587.33, 659.25, 739.99, 880.0, 739.99, 659.25, 587.33, 0],
    bass: [293.66, 293.66, 293.66, 293.66, 196.0, 196.0, 196.0, 196.0, 220.0, 220.0, 220.0, 220.0, 293.66, 293.66, 293.66, 293.66],
  },
  {
    title: 'Pinecone Lullaby',
    tempoMs: 620,
    notes: [440.0, 523.25, 659.25, 587.33, 523.25, 493.88, 440.0, 0, 392.0, 493.88, 587.33, 523.25, 440.0, 392.0, 329.63, 0],
    bass: [220.0, 220.0, 220.0, 220.0, 174.61, 174.61, 196.0, 196.0, 196.0, 196.0, 164.81, 164.81, 174.61, 174.61, 164.81, 164.81],
  },
];

export const DEFAULT_PROCEDURAL_TRACKS: SongTrack[] = PROCEDURAL_SCORES.map((s, i) => ({
  id: `proc_${i}`,
  title: s.title,
  source: 'procedural',
  proceduralIndex: i,
}));

export class WinterAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private audioEl: HTMLAudioElement;
  private tracks: SongTrack[] = [...DEFAULT_PROCEDURAL_TRACKS];
  private currentIndex = 0;
  private isPlaying = false;
  private loopPlaylist = true;
  private volume = 0.45;
  private seqTimer: number | null = null;
  private trimTimer: number | null = null;
  private stepIndex = 0;
  private pendingSeekTrackId: string | null = null;
  private advancing = false;
  private listeners = new Set<() => void>();
  private uploadedUrls: string[] = [];
  private disposed = false;

  constructor() {
    this.audioEl = new Audio();
    this.audioEl.preload = 'auto';
    this.audioEl.volume = 0;

    this.audioEl.addEventListener('loadedmetadata', () => {
      const track = this.tracks[this.currentIndex];
      if (!track || track.source === 'procedural') return;
      const startSec = getTrackStartSec(track);
      if (this.pendingSeekTrackId === track.id || (startSec > 0 && this.audioEl.currentTime < startSec - 0.1)) {
        try {
          this.audioEl.currentTime = startSec;
        } catch {
          // ignore if media not yet seekable
        }
        this.pendingSeekTrackId = null;
      }
      this.syncTrimVolumeAndAdvance();
    });

    this.audioEl.addEventListener('timeupdate', () => {
      this.syncTrimVolumeAndAdvance();
    });

    this.audioEl.addEventListener('ended', () => {
      if (this.advancing) return;
      this.advanceAfterTrack();
    });

    this.audioEl.addEventListener('error', () => {
      if (this.disposed) return;
      this.stopHtmlAudio();
      if (!this.isPlaying) return;
      // Try next real track or seamlessly fall back to procedural Web Audio
      const fallbackIdx = this.tracks.findIndex((t) => t.source === 'procedural');
      if (fallbackIdx >= 0) {
        this.currentIndex = fallbackIdx;
        this.startProceduralLoop();
        this.emit();
      } else {
        this.tracks = [...DEFAULT_PROCEDURAL_TRACKS];
        this.currentIndex = 0;
        this.startProceduralLoop();
        this.emit();
      }
    });
  }

  private advanceAfterTrack() {
    this.advancing = true;
    try {
      if (this.loopPlaylist) {
        this.currentIndex = (this.currentIndex + 1) % this.tracks.length;
        this.stepIndex = 0;
        if (this.isPlaying) this.play(true);
        else this.emit();
      } else {
        this.pause();
      }
    } finally {
      window.setTimeout(() => {
        this.advancing = false;
      }, 150);
    }
  }

  private syncTrimVolumeAndAdvance() {
    if (!this.isPlaying || this.advancing) return;
    const track = this.tracks[this.currentIndex];
    if (!track || track.source === 'procedural') return;

    const dur = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : undefined;
    const startSec = getTrackStartSec(track);

    // Guard against ever playing an opening intro bumper
    if (startSec > 0 && this.audioEl.readyState >= 1 && this.audioEl.currentTime < startSec - 0.15) {
      this.audioEl.volume = 0;
      try {
        this.audioEl.currentTime = startSec;
      } catch {
        // retry on next tick
      }
      return;
    }

    if (shouldAdvanceTrimmedTrack(this.audioEl.currentTime, track, dur)) {
      this.audioEl.volume = 0;
      this.advanceAfterTrack();
      return;
    }

    const gain = getTrimEnvelopeGain(this.audioEl.currentTime, track, dur, 0.35, 1.1);
    this.audioEl.volume = Math.max(0, Math.min(1, this.volume * gain));
  }

  private startTrimMonitor() {
    this.stopTrimMonitor();
    this.trimTimer = window.setInterval(() => {
      this.syncTrimVolumeAndAdvance();
    }, 100);
  }

  private stopTrimMonitor() {
    if (this.trimTimer !== null) {
      window.clearInterval(this.trimTimer);
      this.trimTimer = null;
    }
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit() {
    for (const cb of this.listeners) cb();
  }

  getState() {
    return {
      tracks: this.tracks,
      currentTrack: this.tracks[this.currentIndex] ?? DEFAULT_PROCEDURAL_TRACKS[0],
      currentIndex: this.currentIndex,
      isPlaying: this.isPlaying,
      loopPlaylist: this.loopPlaylist,
      volume: this.volume,
    };
  }

  async loadPublicManifest(): Promise<void> {
    try {
      const res = await fetch('./songs/playlist.json', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        tracks?: Array<{ title?: string; src?: string; startSec?: number; endSec?: number }>;
      };
      if (!Array.isArray(data.tracks) || data.tracks.length === 0) return;

      const customTracks: SongTrack[] = data.tracks
        .filter((t) => typeof t?.src === 'string' && t.src.length > 0)
        .map((t, i) => ({
          id: `pub_${i}`,
          title: t.title || `Winter Song ${i + 1}`,
          source: 'public',
          src: t.src,
          startSec: typeof t.startSec === 'number' ? t.startSec : undefined,
          endSec: typeof t.endSec === 'number' ? t.endSec : undefined,
        }));
      if (customTracks.length > 0) {
        this.tracks = customTracks;
        this.currentIndex = 0;
        // Pre-warm the first track source muted so startSec metadata is ready immediately on user click
        const first = customTracks[0];
        if (first.src) {
          this.pendingSeekTrackId = first.id;
          this.audioEl.src = first.src;
          this.audioEl.load();
        }
        this.emit();
        if (this.isPlaying) {
          this.play(true);
        }
      }
    } catch {
      // Quiet fallback to procedural tracks
    }
  }

  addLocalFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    const added: SongTrack[] = files.map((file, i) => {
      const url = URL.createObjectURL(file);
      this.uploadedUrls.push(url);
      const cleanName = file.name.replace(/\.(mp3|wav|ogg|m4a)$/i, '').replace(/[_-]+/g, ' ');
      return {
        id: `up_${Date.now()}_${i}`,
        title: cleanName || `Custom Track ${i + 1}`,
        source: 'upload',
        src: url,
      };
    });
    this.tracks = [...added, ...this.tracks];
    this.currentIndex = 0;
    this.play(true);
    this.emit();
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.45;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  play(forceRestartAtStart = false) {
    this.isPlaying = true;
    const track = this.tracks[this.currentIndex];
    if (track && track.src && track.source !== 'procedural') {
      this.stopProceduralLoop();
      const targetUrl = new URL(track.src, window.location.href).href;
      const startSec = getTrackStartSec(track);
      const isNewSrc = this.audioEl.src !== targetUrl;

      if (isNewSrc) {
        this.audioEl.volume = 0;
        this.pendingSeekTrackId = track.id;
        this.audioEl.src = track.src;
        this.audioEl.load();
      } else if (forceRestartAtStart || (startSec > 0 && this.audioEl.currentTime < startSec - 0.1)) {
        this.audioEl.volume = 0;
        if (this.audioEl.readyState >= 1) {
          try {
            this.audioEl.currentTime = startSec;
          } catch {
            this.pendingSeekTrackId = track.id;
          }
        } else {
          this.pendingSeekTrackId = track.id;
        }
      }

      this.startTrimMonitor();
      void this.audioEl
        .play()
        .then(() => {
          this.syncTrimVolumeAndAdvance();
        })
        .catch(() => {
          this.stopTrimMonitor();
          this.startProceduralLoop();
        });
    } else {
      this.stopHtmlAudio();
      this.startProceduralLoop();
    }
    this.emit();
  }

  pause() {
    this.isPlaying = false;
    this.stopHtmlAudio();
    this.stopProceduralLoop();
    this.emit();
  }

  togglePlay() {
    if (this.isPlaying) this.pause();
    else this.play(false);
  }

  next() {
    if (this.tracks.length === 0) return;
    this.currentIndex = (this.currentIndex + 1) % this.tracks.length;
    this.stepIndex = 0;
    if (this.isPlaying) this.play(true);
    else this.emit();
  }

  prev() {
    if (this.tracks.length === 0) return;
    this.currentIndex = (this.currentIndex - 1 + this.tracks.length) % this.tracks.length;
    this.stepIndex = 0;
    if (this.isPlaying) this.play(true);
    else this.emit();
  }

  toggleLoop() {
    this.loopPlaylist = !this.loopPlaylist;
    this.emit();
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    this.syncTrimVolumeAndAdvance();
    if (!this.isPlaying) {
      this.audioEl.volume = 0;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.45, this.ctx.currentTime, 0.05);
    }
    this.emit();
  }

  playInteractionChime(kind: 'drink' | 'eat' | 'sleep' | 'warm' | 'step' | 'click') {
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = kind === 'step' ? 'triangle' : 'sine';

    if (kind === 'sleep') {
      osc.frequency.setValueAtTime(392, now);
      osc.frequency.exponentialRampToValueAtTime(261.63, now + 0.6);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.72);
      return;
    }

    if (kind === 'step') {
      osc.frequency.setValueAtTime(110 + Math.random() * 25, now);
      g.gain.setValueAtTime(0.04, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.07);
      return;
    }

    const freq = kind === 'drink' ? 587.33 : kind === 'eat' ? 523.25 : kind === 'warm' ? 440 : 659.25;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.18);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  private stopHtmlAudio() {
    this.stopTrimMonitor();
    this.audioEl.pause();
  }

  private stopProceduralLoop() {
    if (this.seqTimer !== null) {
      window.clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
  }

  private startProceduralLoop() {
    this.stopProceduralLoop();
    const ctx = this.ensureCtx();
    if (!ctx || !this.masterGain) return;

    const track = this.tracks[this.currentIndex];
    const scoreIdx = track?.proceduralIndex ?? 0;
    const score = PROCEDURAL_SCORES[scoreIdx % PROCEDURAL_SCORES.length];

    const playStep = () => {
      if (!this.isPlaying || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const melody = score.notes[this.stepIndex % score.notes.length];
      const bass = score.bass[this.stepIndex % score.bass.length];

      if (melody > 0) {
        const osc = this.ctx.createOscillator();
        const overtone = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        overtone.type = 'triangle';
        osc.frequency.setValueAtTime(melody, now);
        overtone.frequency.setValueAtTime(melody * 2, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);

        const og = this.ctx.createGain();
        og.gain.value = 0.22;
        osc.connect(g);
        overtone.connect(og);
        og.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        overtone.start(now);
        osc.stop(now + 1.2);
        overtone.stop(now + 1.2);
      }

      if (this.stepIndex % 4 === 0 && bass > 0) {
        const pad = this.ctx.createOscillator();
        const pg = this.ctx.createGain();
        pad.type = 'sine';
        pad.frequency.setValueAtTime(bass, now);
        pg.gain.setValueAtTime(0.001, now);
        pg.gain.linearRampToValueAtTime(0.075, now + 0.35);
        pg.gain.exponentialRampToValueAtTime(0.0008, now + 2.2);
        pad.connect(pg);
        pg.connect(this.masterGain);
        pad.start(now);
        pad.stop(now + 2.25);
      }

      this.stepIndex++;
      if (this.stepIndex >= score.notes.length * 2) {
        this.stepIndex = 0;
        if (this.loopPlaylist) {
          this.next();
        }
      }
    };

    playStep();
    this.seqTimer = window.setInterval(playStep, score.tempoMs);
  }

  dispose() {
    this.disposed = true;
    this.pause();
    this.audioEl.removeAttribute('src');
    this.audioEl.load();
    for (const url of this.uploadedUrls) {
      URL.revokeObjectURL(url);
    }
    this.uploadedUrls = [];
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
