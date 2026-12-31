// Public sections can stream in after the persistent navigation has mounted.
import { mountWorld } from "./first-light-world.mjs?v=3";
const root = document.documentElement;
const mounted = new Map();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let film = !!document.querySelector("midnight-show-2027")?.shadowRoot?.querySelector("dialog[open]");
let scheduled = 0;
function sync() {
  scheduled = 0;
  const phase = root.dataset.firstLight;
  const enabled =
    phase &&
    phase !== "quiet" &&
    phase !== "gold" &&
    !film &&
    !document.querySelector("dialog[open]") &&
    !reduced.matches &&
    !root.hasAttribute("data-tv");
  const hosts = enabled ? [...document.querySelectorAll("[data-world]")] : [];
  const current = new Map();
  for (const host of hosts) {
    const kind =
      host.dataset.world === "section"
        ? root.dataset.editionPage === "products"
          ? "product"
          : "network"
        : host.dataset.world;
    current.set(host, kind);
  }
  for (const [host, item] of mounted) {
    if (current.get(host) !== item.kind) {
      item.stop();
      mounted.delete(host);
    }
  }
  for (const [host, kind] of current) {
    if (!mounted.has(host)) mounted.set(host, { kind, stop: mountWorld(host, kind) });
  }
}
function schedule() {
  if (!scheduled) scheduled = requestAnimationFrame(sync);
}
const observer = new MutationObserver((records) => {
  if (
    records.some(
      (r) =>
        r.type === "attributes" ||
        [...r.addedNodes, ...r.removedNodes].some(
          (n) =>
            n.nodeType === 1 &&
            (n.matches("[data-world],dialog") || n.querySelector("[data-world],dialog")),
        ),
    )
  )
    schedule();
});
observer.observe(root, {
  attributes: true,
  attributeFilter: ["data-first-light", "data-edition-page", "open"],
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
schedule();
