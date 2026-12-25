import type { SongTrack } from './types';

export type TrimmableTrack = Pick<SongTrack, 'startSec' | 'endSec'>;

export function getTrackStartSec(track: TrimmableTrack): number {
  const s = track.startSec;
  return typeof s === 'number' && Number.isFinite(s) && s > 0 ? s : 0;
}

export function getTrackEndSec(track: TrimmableTrack, duration?: number): number | null {
  const start = getTrackStartSec(track);
  const rawEnd = track.endSec;
  const hasDur = typeof duration === 'number' && Number.isFinite(duration) && duration > 0;
  if (typeof rawEnd === 'number' && Number.isFinite(rawEnd) && rawEnd > start) {
    return hasDur ? Math.min(rawEnd, duration) : rawEnd;
  }
  return hasDur ? duration : null;
}

export function shouldAdvanceTrimmedTrack(
  currentTime: number,
  track: TrimmableTrack,
  duration?: number,
  leadSec = 0.08,
): boolean {
  if (!Number.isFinite(currentTime)) return false;
  const end = getTrackEndSec(track, duration);
  if (end === null) return false;
  return currentTime >= Math.max(getTrackStartSec(track), end - leadSec);
}

export function getTrimEnvelopeGain(
  currentTime: number,
  track: TrimmableTrack,
  duration?: number,
  fadeInSec = 0.35,
  fadeOutSec = 1.0,
): number {
  if (!Number.isFinite(currentTime)) return 1;
  const start = getTrackStartSec(track);
  const end = getTrackEndSec(track, duration);
  if (currentTime < start) return 0;

  let gain = 1;
  if (fadeInSec > 0) {
    const inFactor = (currentTime - start) / fadeInSec;
    gain = Math.min(gain, Math.max(0, inFactor));
  }
  if (end !== null && fadeOutSec > 0) {
    const outFactor = (end - currentTime) / fadeOutSec;
    gain = Math.min(gain, Math.max(0, outFactor));
  }
  return Math.max(0, Math.min(1, gain));
}
