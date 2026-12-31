"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Download, Mail, X } from "lucide-react";
import styles from "./FirstLightStory.module.css";

// Public events only. The November dates are publication dates in the newsroom.
const milestones = [
  {
    date: "1 Jul",
    label: "1 July 2026",
    title: "KRAVIA takes shape.",
    text: "We incorporated KRAVIA PRIVATE LIMITED in India to build and run our own software products.",
    href: "/company/corporate-information",
    link: "Company details",
  },
  {
    date: "13 Nov",
    label: "13 November 2026",
    title: "Joining NVIDIA Inception.",
    text: "We announced our membership in NVIDIA Inception, a startup program that gives our engineers access to technical resources.",
    href: "/newsroom/kravia-joins-nvidia-inception",
    link: "Read the announcement",
  },
  {
    date: "20 Nov",
    label: "20 November 2026",
    title: "A focus on schools.",
    text: "We shared our work on VidyaLuma, bringing attendance, school records and teacher-reviewed reports together.",
    href: "/newsroom/kravia-new-chapter-building-technology-products",
    link: "Read the update",
  },
  {
    date: "2027",
    label: "Our vision for 2027",
    title: "More time for teaching.",
    text: "Our aim for VidyaLuma is to help teachers spend less time entering the same information twice and more time with their students.",
    href: "/products/vidyaluma",
    link: "Explore VidyaLuma",
  },
] as const;

const cardFont = '"FirstLightStory", Georgia, serif';

function drawCard(canvas: HTMLCanvasElement, logo: HTMLImageElement) {
  // Keep the print-resolution canvas off the same GPU queue as the live 3D scene.
  const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");
  const sky = ctx.createLinearGradient(0, 0, 0, 1190);
  sky.addColorStop(0, "#030a19");
  sky.addColorStop(0.46, "#10294a");
  sky.addColorStop(0.64, "#274e71");
  sky.addColorStop(0.68, "#112e50");
  sky.addColorStop(1, "#040d1c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1080, 1350);

  // A deterministic night sky keeps the artwork fixed while the recipient changes.
  let seed = 27;
  const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  const glow = ctx.createRadialGradient(540, 783, 20, 540, 783, 462);
  glow.addColorStop(0, "#fff2bd");
  glow.addColorStop(0.17, "#eeae64b8");
  glow.addColorStop(0.45, "#de896330");
  glow.addColorStop(1, "#8d839600");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 783);

  for (let i = 0; i < 560; i++) {
    const x = random() * 1080;
    const y = random() * 762;
    ctx.globalAlpha = (0.2 + 0.8 * random()) * (x > 160 && x < 920 ? 0.45 : 1);
    ctx.fillStyle = i % 3 === 0 ? "#ffda91" : "#d6e8ff";
    ctx.beginPath();
    ctx.arc(x, y, random() * 1.9 + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1.4;
  for (const radius of [432, 443, 522, 685, 696]) {
    ctx.strokeStyle = "#f2cd8040";
    ctx.beginPath();
    ctx.arc(540, 783, radius, Math.PI, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = "#ffedbc";
  ctx.beginPath();
  ctx.arc(540, 783, 54, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(0, 782, 1080, 2);
  for (let i = 0; i < 1400; i++) {
    const y = random() ** 2 * 190;
    const spread = 62 + y * 0.55;
    const x = random() * 1080;
    const warm = Math.abs(x - 540) < spread;
    ctx.fillStyle = warm ? "#ffdc9b" : "#9ac7fb";
    ctx.globalAlpha = random() * (1 - y / 190) * (warm ? 0.85 : 0.23);
    ctx.fillRect(x, 784 + y, 6 + random() * 26, 1 + 2 * random());
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff8e9";
  ctx.font = "500 98px " + cardFont;
  ctx.fillText("Happy New Year", 540, 256, 890);
  const foil = ctx.createLinearGradient(0, 270, 0, 524);
  foil.addColorStop(0, "#c9984e");
  foil.addColorStop(0.48, "#ffefbd");
  foil.addColorStop(1, "#e8b76f");
  ctx.fillStyle = foil;
  ctx.font = "500 318px " + cardFont;
  ctx.fillText("2027", 540, 514, 875);
  ctx.fillStyle = "#fffaef";
  ctx.font = "500 54px " + cardFont;
  ctx.fillText("May the year bring you new ideas", 540, 1030, 937);
  ctx.fillText("and the time to see them through.", 540, 1094, 937);
  ctx.fillStyle = "#fff9eb";
  ctx.fillRect(0, 1188, 1080, 162);
  // Use the exact, static site lockup. The animated SVG can be blank at frame zero.
  ctx.drawImage(logo, 360, 1209, 360, 120);
}

function GreetingCard({ close }: { close: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const backdrop = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [name, setName] = useState("");

  useEffect(() => {
    const node = modal.current;
    if (!node) return;
    if (node.showModal) { if (!node.open) node.showModal(); }
    else node.setAttribute("open", "");
    const observer = new MutationObserver(() => {
      if (!document.documentElement.hasAttribute("data-first-light")) close();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-first-light"] });
    let active = true;
    const logo = new Image();
    const image = new Promise<void>((resolve, reject) => {
      logo.onload = () => resolve();
      logo.onerror = () => reject(new Error("Card logo unavailable"));
      logo.src = "/brand/kravia-header-lockup-v2.png";
    });
    const font = document.fonts?.load("500 98px " + cardFont).catch(() => undefined);
    Promise.all([image, font]).then(() => {
      if (!active) return;
      const base = document.createElement("canvas");
      base.width = 1080;
      base.height = 1350;
      drawCard(base, logo);
      const context = preview.current?.getContext("2d", { alpha: false, willReadFrequently: true });
      if (!context) throw new Error("Card preview unavailable");
      context.drawImage(base, 0, 0);
      backdrop.current = base;
      setStatus("ready");
    }).catch(() => { if (active) setStatus("failed"); });
    return () => {
      active = false;
      observer.disconnect();
      backdrop.current = null;
    };
  }, [close]);

  useEffect(() => {
    const context = preview.current?.getContext("2d", { alpha: false, willReadFrequently: true });
    if (status !== "ready" || !context || !backdrop.current) return;
    // Only the recipient line changes when typing.
    context.drawImage(backdrop.current, 0, 580, 1080, 140, 0, 580, 1080, 140);
    context.fillStyle = "#fff9ef";
    context.textAlign = "center";
    context.font = "500 62px " + cardFont;
    context.fillText(name.trim() || "With warm wishes", 540, 667, 918);
  }, [name, status]);

  function save() {
    if (!preview.current || status !== "ready") return;
    try {
      const link = document.createElement("a");
      link.download = "KRAVIA-2027.png";
      link.href = preview.current.toDataURL("image/png");
      link.click();
    } catch {
      setStatus("failed");
    }
  }

  return (
    <dialog ref={modal} aria-labelledby="greeting-title" className={styles.dialog} onClose={close}>
      <div className={styles.editor}>
        <button className={styles.close} aria-label="Close greeting card" type="button"
          onClick={() => modal.current?.close ? modal.current.close() : close()}>
          <X size={20} aria-hidden="true" />
        </button>
        <canvas ref={preview} width="1080" height="1350" className={styles.preview}
          aria-label={`Happy New Year 2027, ${name.trim() || "with warm wishes"}. May the year bring you new ideas and the time to see them through.`} />
        <div className={styles.editorBody}>
          <p className={styles.kicker}>First Light · 2027</p>
          <h2 id="greeting-title">A New Year wish.</h2>
          <label htmlFor="greeting-recipient">Recipient’s name <span>(optional)</span></label>
          <input id="greeting-recipient" dir="auto" type="text" value={name}
            autoComplete="off" spellCheck={false} placeholder="With warm wishes" maxLength={36}
            onChange={event => setName(event.currentTarget.value)} />
          <p className={styles.privacy}>Your card is created on this device. The name stays here.</p>
          <button type="button" className={styles.save} disabled={status !== "ready"} onClick={save}>
            <Download size={17} aria-hidden="true" />
            {status === "loading" ? "Preparing card…" : "Download PNG"}
          </button>
          {status === "failed" && <p role="alert">Couldn’t prepare the card. Please close it and try again.</p>}
        </div>
      </div>
    </dialog>
  );
}

function Timeline() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % milestones.length;
    else if (event.key === "ArrowLeft") next = (index + milestones.length - 1) % milestones.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = milestones.length - 1;
    else return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <section id="first-light-story" data-nav-theme="dark" className={styles.story} aria-labelledby="first-light-title">
      <div className={styles.inner}>
        <div className={styles.intro}>
          <p className={styles.kicker}>KRAVIA · 2026 in review</p>
          <h2 id="first-light-title">Our first{" "}<br /><em>six months.</em></h2>
        </div>
        <div className={styles.timeline}>
          <div className={styles.tabs} role="tablist" aria-label="Company milestones and 2027 vision">
            {milestones.map((item, index) => (
              <button type="button" key={item.date} role="tab" id={`milestone-${index}`}
                aria-label={item.label} aria-selected={active === index} tabIndex={active === index ? 0 : -1}
                aria-controls={`chapter-${index}`} ref={button => { tabs.current[index] = button; }}
                onClick={() => setActive(index)} onKeyDown={event => navigate(event, index)}>
                {item.date}
              </button>
            ))}
          </div>
          {milestones.map((item, index) => (
            <div key={item.date} className={styles.chapter} role="tabpanel" id={`chapter-${index}`}
              aria-labelledby={`milestone-${index}`} hidden={active !== index}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <Link href={item.href} prefetch={false}>{item.link} <ArrowUpRight size={16} aria-hidden="true" /></Link>
            </div>
          ))}
        </div>
        <button type="button" className={styles.create} onClick={() => window.dispatchEvent(new Event("kravia:card"))}>
          <Mail size={18} aria-hidden="true" /> Create a New Year card
        </button>
      </div>
    </section>
  );
}

export default function FirstLightStory({ home }: { home: boolean }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    function show() {
      if (document.documentElement.hasAttribute("data-first-light")) setOpen(true);
    }
    window.addEventListener("kravia:card", show);
    return () => window.removeEventListener("kravia:card", show);
  }, []);
  return (
    <>
      {home && <Timeline />}
      {open && <GreetingCard close={close} />}
    </>
  );
}
