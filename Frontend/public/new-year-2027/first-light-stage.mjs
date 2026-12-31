// A single photographic hero is the only surface that needs a moving layer.
import { mountWorld } from "./first-light-world.mjs?v=2";

const root = document.documentElement;
const selector = '.fl-world[data-world="desk"]';
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let film = !!document.querySelector("midnight-show-2027")?.shadowRoot?.querySelector("dialog[open]");
let battery;
let mounted;
let stop;
let scheduled = 0;

function sync() {
  scheduled = 0;
  const phase = root.dataset.firstLight;
  const enabled =
    phase &&
    !["off", "standard", "quiet", "gold"].includes(phase) &&
    !film &&
    !document.querySelector("dialog[open]") &&
    !reduced.matches &&
    !root.hasAttribute("data-tv") &&
    !navigator.connection?.saveData &&
    !(battery && !battery.charging && battery.level <= 0.2);
  const host = enabled ? document.querySelector(selector) : null;
  if (host === mounted) return;
  stop?.();
  mounted = host;
  stop = host ? mountWorld(host) : undefined;
}

function schedule() {
  if (!scheduled) scheduled = requestAnimationFrame(sync);
}

const relevant = selector + ",dialog";
const observer = new MutationObserver((records) => {
  if (
    records.some(
      (record) =>
        record.type === "attributes" ||
        [...record.addedNodes, ...record.removedNodes].some(
          (n) => n.nodeType === 1 && (n.matches(relevant) || n.querySelector(relevant)),
        ),
    )
  )
    schedule();
});
observer.observe(root, {
  attributes: true,
  attributeFilter: ["data-first-light", "data-tv", "data-world", "open"],
  subtree: true,
  childList: true,
});
window.addEventListener("kravia:opened", () => {
  film = true;
  schedule();
});
window.addEventListener("kravia:enter", () => {
  film = false;
  schedule();
});
reduced.addEventListener?.("change", schedule);
navigator.connection?.addEventListener?.("change", schedule);
if (navigator.getBattery) {
  navigator
    .getBattery()
    .then((status) => {
      battery = status;
      battery.addEventListener("chargingchange", schedule);
      battery.addEventListener("levelchange", schedule);
      schedule();
    })
    .catch(() => {
      /* Battery status is optional on restricted browsing surfaces. */
    });
}
schedule();
