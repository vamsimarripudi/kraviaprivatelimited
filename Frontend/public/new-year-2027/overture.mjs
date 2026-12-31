// All cues use seconds on the same pausable film clock.
export const wishAt = 8.12;
export const leaveAt = 12.75;
export const crossing = 2.25;
export const loopAt = 24;
export function ramp(start, end, t) {
  const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return x * x * (3 - 2 * x);
}
export function filmTime(t) {
  const seconds = Math.max(0, 8 - Math.floor(t));
  return seconds === 0 ? '00:00:00' : '23:59:' + (60 - seconds);
}
