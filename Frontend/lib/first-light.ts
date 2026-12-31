// Every boundary is an absolute instant, independent of the viewer's timezone.
export const firstLight = {
  id: "2027",
  starts: Date.parse("2026-12-31T18:00:00+05:30"),
  midnight: Date.parse("2027-01-01T00:00:00+05:30"),
  gold: Date.parse("2027-01-04T00:00:00+05:30"),
  quiet: Date.parse("2027-01-06T00:00:00+05:30"),
  ends: Date.parse("2027-01-08T00:00:00+05:30"),
};
export const transitions = [
  firstLight.starts,
  firstLight.midnight - 60000,
  firstLight.midnight - 10000,
  firstLight.midnight,
  firstLight.gold,
  firstLight.quiet,
  firstLight.ends,
];

export function editionAt(now: number, preview = false) {
  if (preview) return "review";
  if (now < firstLight.starts || now >= firstLight.ends) return "off";
  if (now < firstLight.midnight - 60000) return "countdown";
  if (now < firstLight.midnight - 10000) return "minute";
  if (now < firstLight.midnight) return "final";
  if (now < firstLight.gold) return "live";
  if (now < firstLight.quiet) return "gold";
  return "quiet";
}
export type Edition = ReturnType<typeof editionAt>;
export function timeLeft(now: number) {
  const remaining = Math.max(0, Math.ceil((firstLight.midnight - now) / 1000));
  return [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
