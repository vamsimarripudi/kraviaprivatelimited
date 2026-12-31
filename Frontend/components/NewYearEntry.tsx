"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ArrowDown,
  Gift,
  MonitorPlay,
  Play,
  Clock3,
  ChevronDown,
  Volume2,
  VolumeX,
  X,
  Moon,
  Sunrise,
} from "lucide-react";
import { firstLight, editionAt, transitions, timeLeft, type Edition } from "@/lib/first-light";
import dynamic from "next/dynamic";

const Story = dynamic(() => import("./FirstLightStory"));
const tag = "midnight-show-2027";
const preference = "kravia:2027:standard";
const current = () => {
  if (process.env.NEXT_PUBLIC_KRAVIA_FIRST_LIGHT === "off") return "off";
  const preview = new URLSearchParams(location.search).get("celebrate") === "2027";
  const phase = editionAt(Date.now(), preview);
  if (phase === "off") return phase;
  try {
    if (sessionStorage.getItem(preference) === "1") return "standard";
  } catch {}
  return phase;
};
type Mode = ReturnType<typeof current>;
const Context = createContext<Mode>("off");
export const useEdition = () => useContext(Context);
const enabled = (p: Mode): p is Exclude<Edition, "off"> => p !== "standard" && p !== "off";
const pre = (p: Mode) => p === "countdown" || p === "minute" || p === "final";
const server = () => "off" as const;
const signal = (name: string, detail?: unknown) =>
  window.dispatchEvent(new CustomEvent("kravia:" + name, { detail }));
function subscribe(update: () => void) {
  let timer: number;
  function tick() {
    clearTimeout(timer);
    const now = Date.now(),
      next = transitions.find((t) => t > now);
    if (next) timer = window.setTimeout(tick, Math.min(2147483000, next - now + 5));
    update();
  }
  tick();
  const events = ["pageshow", "popstate", "kravia:preference"];
  events.forEach((e) => window.addEventListener(e, tick));
  document.addEventListener("visibilitychange", tick);
  return () => {
    clearTimeout(timer);
    events.forEach((e) => window.removeEventListener(e, tick));
    document.removeEventListener("visibilitychange", tick);
  };
}
function moduleScript(name: string, key: string) {
  const id = "first-light-" + key;
  if (document.getElementById(id)) return;
  const script = document.createElement("script");
  script.src = "/new-year-2027/" + name;
  script.type = "module";
  script.id = id;
  if (key === "show") script.dataset.midnight2027 = "";
  script.onerror = () => {
    script.remove();
    signal("unavailable", key);
  };
  document.head.appendChild(script);
}
// Keep the sound player mounted across links between the public route group,
// FAQ, resource and newsletter pages. No seasonal code runs in signed-in areas.
export function PublicEdition({ children }: { children: ReactNode }) {
  const path = usePathname();
  const marketing =
    path === "/" ||
    /^\/(company|products|technology|governance|trust|legal|newsroom|careers|contact|privacy-request|support|disclosures|updates|resources|newsletter|join|account-deletion)(?:\/|$)/.test(
      path,
    );
  return marketing ? <NewYearEntry>{children}</NewYearEntry> : children;
}
function NewYearEntry({ children }: { children: ReactNode }) {
  const path = usePathname();
  const phase = useSyncExternalStore(subscribe, current, server);
  const active = enabled(phase);
  const [silentYear, setSilentYear] = useState(false);
  const mode = phase !== "off" && silentYear ? "standard" : phase;
  const on = active && !silentYear;
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.firstLightManaged = "true";
    if (on) {
      html.dataset.firstLight = phase;
      html.dataset.editionPage = path.split("/")[1] || "home";
      if (
        phase !== "quiet" &&
        phase !== "gold" &&
        !html.hasAttribute("data-tv") &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches &&
        !(navigator as Navigator & { connection?: { saveData: boolean } }).connection?.saveData
      )
        moduleScript("first-light-stage.mjs?v=2", "world");
    }
    return () => {
      delete html.dataset.firstLight;
      delete html.dataset.editionPage;
      delete html.dataset.firstLightManaged;
    };
  }, [phase, path, on]);
  function change() {
    try {
      if (on) sessionStorage.setItem(preference, "1");
      else sessionStorage.removeItem(preference);
      setSilentYear(false);
    } catch {
      setSilentYear(on);
    }
    signal("preference");
  }
  return (
    <Context.Provider value={mode}>
      {children}
      {mode !== "off" && <Controls mode={mode} change={change} />}
      {on && <Experience mode={phase} home={path === "/"} />}
      {on && path !== "/" && <Story home={false} />}
    </Context.Provider>
  );
}

export function FirstLightStorySlot() {
  return enabled(useEdition()) ? <Story home /> : null;
}
export function YearMark() {
  const phase = useEdition();
  if (phase === "off") return null;
  return (
    <button
      type="button"
      className="fl-mark"
      aria-label="2027 celebration options"
      aria-haspopup="dialog"
      onClick={() => signal("options")}
    >
      <Clock3 size={16} aria-hidden="true" />
      <span>2027</span>
      {pre(phase) && <Clock />}
      <ChevronDown size={14} aria-hidden="true" />
    </button>
  );
}
function Clock({ seconds = false }: { seconds?: boolean }) {
  const [time, setTime] = useState(() => timeLeft(Date.now()));
  useEffect(() => {
    let timer: number;
    const tick = () => {
      setTime(timeLeft(Date.now()));
      timer = window.setTimeout(tick, 1004 - (Date.now() % 1000));
    };
    tick();
    return () => clearTimeout(timer);
  }, []);
  return (
    <span className="fl-clock" role="timer">
      {seconds ? Number(time.slice(-2)) : time}
    </span>
  );
}
export function FirstLightHero() {
  const phase = useEdition();
  return (
    <section className="fl-hero" aria-labelledby="home-title" data-nav-theme="dark">
      <div className="fl-scene" aria-hidden="true">
        <div className="fl-world" data-world="desk" />
      </div>
      <div className="fl-main">
        <p className="fl-overline">From the team at KRAVIA</p>
        <h1 id="home-title">
          Happy{" "}<br />New Year.
        </h1>
        <p className="fl-promise">
          To everyone who gave us their time, honest feedback or a first chance in 2026, thank you.
        </p>
        <div className="fl-actions">
          <button type="button" onClick={() => signal("play")}>
            <Play size={15} fill="currentColor" aria-hidden="true" /> Experience 2027
          </button>
          <a href="#products">
            Explore KRAVIA <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className="fl-rail">
        <a href="#first-light-story">
          <ArrowDown size={16} aria-hidden="true" /> Our journey
        </a>
        {pre(phase) ? (
          <div className="fl-until">Midnight IST <Clock /></div>
        ) : (
          <button type="button" onClick={() => signal("card")}>
            <Gift size={16} aria-hidden="true" /> Send a wish
          </button>
        )}
        <SoundButton />
      </div>
    </section>
  );
}

function SoundButton() {
  const [sound, setSound] = useState(false);
  useEffect(() => {
    const change = (event: Event) => setSound(Boolean((event as CustomEvent).detail));
    window.addEventListener("kravia:sound", change);
    signal("sound-state");
    return () => window.removeEventListener("kravia:sound", change);
  }, []);
  return (
    <button type="button" aria-pressed={sound} onClick={() => signal("toggle-sound")}>
      {sound ? <Volume2 size={17} /> : <VolumeX size={17} />} {sound ? "Mute music" : "Play music"}
    </button>
  );
}
function Controls({ mode, change }: { mode: Mode; change: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const open = () => {
      setError("");
      dialog.current?.showModal?.();
    };
    const unavailable = (e: Event) => {
      const reason = (e as CustomEvent).detail;
      if (reason === "world") return;
      setError(
        reason === "music"
          ? "Sound is unavailable. Try Play music again."
          : "The film could not load. You can still explore the site.",
      );
      if (!document.querySelector(tag)?.shadowRoot?.querySelector("dialog[open]"))
        dialog.current?.showModal?.();
    };
    window.addEventListener("kravia:options", open);
    window.addEventListener("kravia:unavailable", unavailable);
    return () => {
      window.removeEventListener("kravia:options", open);
      window.removeEventListener("kravia:unavailable", unavailable);
    };
  }, []);
  const close = () => dialog.current?.close();
  async function play(tv = false) {
    close();
    // Fullscreen adds the root to the browser's top layer. Open the film
    // afterwards so the modal always sits above it, including on TV browsers.
    const root = document.documentElement;
    if (tv && !document.fullscreenElement && root.requestFullscreen) {
      try {
        await root.requestFullscreen();
        root.dataset.flFullscreen = "true";
      } catch {
        // A denied fullscreen request still permits playback in this window.
      }
    }
    signal("play", { tv });
  }
  return (
    <dialog ref={dialog} className="fl-menu" aria-label="First Light 2027">
      <button type="button" className="fl-close" onClick={close} aria-label="Close celebration options">
        <X size={19} />
      </button>
      <p className="fl-overline">KRAVIA · 2027</p>
      <h2>First Light</h2>
      {pre(mode) && (
        <p className="fl-until">
          <Clock /> until midnight IST
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {enabled(mode) && (
        <>
          <button onClick={() => play()}>
            <Play size={17} /> Replay 2027
          </button>
          <SoundButton />
          <button
            onClick={() => {
              close();
              signal("card");
            }}
          >
            <Gift size={17} /> Create a New Year card
          </button>
          <button onClick={() => play(true)}>
            <MonitorPlay size={17} /> TV mode · Loop film
          </button>
        </>
      )}
      <button
        onClick={() => {
          close();
          change();
        }}
      >
        {enabled(mode) ? (
          <>
            <Moon size={17} /> Switch to standard site
          </>
        ) : (
          <>
            <Sunrise size={17} /> Turn on celebration
          </>
        )}
      </button>
    </dialog>
  );
}
export function NewYearClosing() {
  const mode = useEdition();
  if (!enabled(mode) || mode === "quiet") return null;
  return (
    <section className="fl-closing" data-nav-theme="dark" aria-label="New Year wishes">
      <p className="fl-overline">A postcard from KRAVIA</p>
      <h2>Who made your year?</h2>
      <p>
        Put their name on a New Year postcard and send it their way.
      </p>
      <button onClick={() => signal("card")}>
        <Gift size={16} /> Create a New Year card
      </button>
    </section>
  );
}

function Experience({ mode, home }: { mode: Edition; home: boolean }) {
  const track = useRef<HTMLAudioElement>(null);
  const [dismissed, setDismissed] = useState(false);
  const split = mode === "final" && home && !dismissed;
  const automatic = home && !dismissed && (mode === "live" || mode === "review");
  const playback = automatic ? mode : pre(mode) ? "countdown" : "quiet";
  useEffect(() => {
    const audio = track.current!;
    let wanted = false,
      paused = false,
      epoch = 0;
    function announce() {
      signal("sound", wanted);
    }
    function reconcile() {
      const revision = ++epoch;
      if (!wanted || document.hidden || paused) {
        audio.pause();
        return;
      }
      audio.play()?.catch(() => {
        if (revision !== epoch) return;
        wanted = false;
        announce();
        signal("unavailable", "music");
      });
    }
    function toggle() {
      wanted = !wanted;
      announce();
      reconcile();
    }
    function sync(e: Event) {
      paused = Boolean((e as CustomEvent).detail);
      reconcile();
    }
    function open() {
      if (wanted) audio.currentTime = 0;
      audio.volume = 0.57;
      paused = false;
      reconcile();
    }
    function exit() {
      paused = false;
      audio.volume = 0.28;
      reconcile();
      if (document.documentElement.dataset.flFullscreen) {
        delete document.documentElement.dataset.flFullscreen;
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      }
    }
    audio.volume = 0.28;
    const events: Record<string, (e: Event) => void> = {
      "toggle-sound": toggle,
      "sound-state": announce,
      opened: open,
      reset: open,
      enter: exit,
      pause: sync,
    };
    for (const [key, handler] of Object.entries(events))
      window.addEventListener("kravia:" + key, handler);
    document.addEventListener("visibilitychange", reconcile);
    return () => {
      for (const [key, handler] of Object.entries(events))
        window.removeEventListener("kravia:" + key, handler);
      document.removeEventListener("visibilitychange", reconcile);
      wanted = false;
      announce();
      reconcile();
    };
  }, []);
  useEffect(() => {
    const fallback = document.querySelector<HTMLElement>("[data-show-fallback]");
    if (fallback) {
      const legacyPlay = () => {
        const button =
          fallback.shadowRoot?.querySelector<HTMLElement>("#start") ||
          fallback.querySelector<HTMLElement>("#simple-dock");
        button?.click();
      };
      window.addEventListener("kravia:play", legacyPlay);
      return () => window.removeEventListener("kravia:play", legacyPlay);
    }
    if (
      !window.customElements ||
      !window.HTMLDialogElement ||
      !window.FontFace ||
      !Element.prototype.attachShadow
    )
      return;
    const show = document.createElement(tag);
    const initialTV = home && new URLSearchParams(location.search).get("tv") === "1";
    show.dataset.external = "true";
    show.dataset.tv = String(initialTV);
    show.dataset.sound = String(!!track.current && !track.current.paused);
    show.dataset.mode = initialTV ? "review" : automatic && location.hash ? "quiet" : playback;
    document.body.appendChild(show);
    let pending = false,
      timeout: number;
    function load() {
      if (!customElements.get(tag)) moduleScript("main.mjs?v=5", "show");
    }
    function play(event: Event) {
      if (pending) return;
      const tv = Boolean((event as CustomEvent).detail?.tv);
      pending = true;
      load();
      timeout = window.setTimeout(() => {
        if (pending) {
          pending = false;
          signal("unavailable", "film");
        }
      }, 10000);
      customElements.whenDefined(tag).then(() => {
        if (!show.isConnected || !pending) return;
        pending = false;
        clearTimeout(timeout);

        signal("show", { tv });
      });
    }
    // Preload only the controller. The renderer is fetched when a show starts.
    load();
    window.addEventListener("kravia:play", play);
    return () => {
      clearTimeout(timeout);
      pending = false;
      window.removeEventListener("kravia:play", play);
      show.remove();
    };
  }, [home, playback, automatic]);
  return (
    <>
      <audio ref={track} src="/new-year-2027/first-light.mp3" preload="none" loop />
      {split && <FinalSeconds dismiss={() => setDismissed(true)} />}
    </>
  );
}

function FinalSeconds({ dismiss }: { dismiss: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (
      !location.hash &&
      window.scrollY <= 80 &&
      !document.hidden &&
      !document.querySelector(
        "dialog[open],input:focus,textarea:focus,select:focus,[contenteditable]:focus",
      )
    )
      dialog.showModal?.();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className="fl-final" onCancel={dismiss} aria-label="Countdown to 2027">
      <p className="fl-overline">KRAVIA · Midnight in India</p>
      <Clock seconds />
      <button onClick={dismiss}>Skip countdown</button>
    </dialog>
  );
}
