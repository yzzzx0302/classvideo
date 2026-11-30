export const CLIP_DEFAULT_HALF_SEC = 15;
export const CLIP_MIN_LENGTH_SEC = 5;
export const CLIP_GROUP_MAX_CLIPS = 3;
export const CLIP_GROUP_NAME_MAX = 20;

export type ClipGroupAddOutcome = 'added' | 'duplicated' | 'full';

export function normalizeClipGroupName(name?: string): string | null {
  const value = (name ?? '').trim();
  if (value.length === 0 || value.length > CLIP_GROUP_NAME_MAX) return null;
  return value;
}

export function planAddClipToGroup(
  clipIds: string[],
  clipId: string,
  max = CLIP_GROUP_MAX_CLIPS,
): { outcome: ClipGroupAddOutcome; clipIds: string[] } {
  if (clipIds.includes(clipId)) return { outcome: 'duplicated', clipIds };
  if (clipIds.length >= max) return { outcome: 'full', clipIds };
  return { outcome: 'added', clipIds: [...clipIds, clipId] };
}

export function formatClipSec(sec: number): string {
  const value = Math.max(0, Math.round(sec));
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

export function clipListLabel(clip: { startSec: number; endSec: number }): string {
  return `${formatClipSec(clip.startSec)} – ${formatClipSec(clip.endSec)}`;
}

export function clipExcerpt(text: string | undefined, max = 24): string {
  const value = (text ?? '').replace(/\s+/g, ' ').trim();
  if (value.length === 0) return '（无文本）';
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

export function groupCandidateClips<T extends { id: string }>(clips: T[], clipIds: string[]): T[] {
  return clips.filter((clip) => !clipIds.includes(clip.id));
}

export interface ClipWindow {
  startSec: number;
  endSec: number;
  adjusted: boolean;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export function defaultClipWindow(markSec: number, durationSec?: number): ClipWindow {
  const startSec = Math.max(0, markSec - CLIP_DEFAULT_HALF_SEC);
  const endSec = markSec + CLIP_DEFAULT_HALF_SEC;
  if (typeof durationSec === 'number' && durationSec > 0) {
    return clampClipWindow(startSec, endSec, durationSec);
  }
  return { startSec: round(startSec), endSec: round(endSec), adjusted: false };
}

export function clampClipWindow(startSec: number, endSec: number, durationSec: number): ClipWindow {
  const duration = Math.max(0, durationSec);
  let start = Math.max(0, Math.min(startSec, duration));
  let end = Math.max(0, Math.min(endSec, duration));
  if (end < start) [start, end] = [end, start];
  let adjusted = start !== startSec || end !== endSec;

  if (duration <= CLIP_MIN_LENGTH_SEC) {
    return { startSec: 0, endSec: round(duration), adjusted: true };
  }

  if (end - start < CLIP_MIN_LENGTH_SEC) {
    adjusted = true;
    const need = CLIP_MIN_LENGTH_SEC - (end - start);
    const growEnd = Math.min(need, duration - end);
    end += growEnd;
    start = Math.max(0, start - (need - growEnd));
  }

  return { startSec: round(start), endSec: round(end), adjusted };
}
