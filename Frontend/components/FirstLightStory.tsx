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
    title: "The day we started.",
    text: "We incorporated KRAVIA PRIVATE LIMITED on 1 July. Our registered office is in Malikipuram, Andhra Pradesh.",
    href: "/company/corporate-information",
    link: "Company details",
  },
  {
    date: "13 Nov",
    label: "13 November 2026",
    title: "Joining NVIDIA Inception.",
    text: "On 13 November, we shared the news that NVIDIA Inception had accepted KRAVIA into its startup program.",
    href: "/newsroom/kravia-joins-nvidia-inception",
    link: "Read the announcement",
  },
  {
    date: "20 Nov",
    label: "20 November 2026",
    title: "A closer look at VidyaLuma.",
    text: "We wrote about building VidyaLuma for schools. It brings attendance, student records and reports into one place.",
    href: "/newsroom/kravia-new-chapter-building-technology-products",
    link: "Read the update",
  },
  {
    date: "2027",
    label: "Our vision for 2027",
    title: "Mark attendance once.",
    text: "When a teacher marks attendance in class, we want that entry to carry through to the school’s reports. That’s one way we hope to save teachers time in 2027.",
    href: "/products/vidyaluma",
    link: "Explore VidyaLuma",
  },
] as const;

const cardFont = '"FirstLightStory", Georgia, serif';

const wish = [
  "It’s our first New Year at KRAVIA.",
  "We’re glad we get to share it with you.",
] as const;

function loadArtwork(path: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Card artwork unavailable"));
    image.src = path;
  });
}

function drawCard(canvas: HTMLCanvasElement, logo: HTMLImageElement, desk: HTMLImageElement) {
  // Keep print-resolution work off the live scene’s GPU queue.
  const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.fillStyle = "#faf5e9";
  ctx.fillRect(0, 0, 1080, 1350);
  // Keep the brass counter, desk lamp and notebook in the print crop.
  const crop = Math.min(desk.naturalWidth, desk.naturalHeight * 984 / 692);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(desk, desk.naturalWidth - crop, 0, crop, desk.naturalHeight, 48, 48, 984, 692);
  ctx.fillStyle = "#1d211f";
  ctx.font = "500 128px " + cardFont;
  ctx.fillText("Happy New Year.", 64, 956, 952);
  ctx.fillStyle = "#39332b";
  ctx.font = "500 53px " + cardFont;
  wish.forEach((line, i) => ctx.fillText(line, 70, 1050 + i * 61, 938));
  ctx.fillStyle = "#bcb19e";
  ctx.fillRect(70, 1177, 940, 2);
  ctx.fillStyle = "#70442d";
  ctx.font = "29px Georgia, serif";
  ctx.fillText("1 January 2027", 70, 1264);
  // Print the original, static 3:1 KRAVIA lockup in its own clear space.
  ctx.drawImage(logo, 715, 1201, 315, 105);
}

function salutation(name: string) {
  return name.trim() ? `Dear ${name.trim()},` : "From our desk to yours,";
}

function drawRecipient(context: CanvasRenderingContext2D, base: HTMLCanvasElement, name: string) {
  // Only the single line of type changes when editing the card.
  context.drawImage(base, 0, 741, 1080, 123, 0, 741, 1080, 123);
  const text = salutation(name);
  context.fillStyle = "#7e3f27";
  context.font = "500 54px " + cardFont;
  const size = Math.min(54, Math.floor(54 * 938 / context.measureText(text).width));
  context.font = "500 " + size + "px " + cardFont;
  context.fillText(text, 70, 830, 938);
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
    const logo = loadArtwork("/brand/kravia-header-lockup-v2.png");
    const photo = loadArtwork("/new-year-2027/midnight-desk.webp");
    const font = document.fonts?.load("500 128px " + cardFont).catch(() => undefined);
    Promise.all([logo, photo, font]).then(([lockup, desk]) => {
      if (!active) return;
      const base = document.createElement("canvas");
      base.width = 1080;
      base.height = 1350;
      drawCard(base, lockup, desk);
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
    drawRecipient(context, backdrop.current, name);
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
          aria-label={`A desk calendar reads 2027. ${salutation(name)} Happy New Year. ${wish.join(" ")}`} />
        <div className={styles.editorBody}>
          <p className={styles.kicker}>1 January 2027</p>
          <h2 id="greeting-title">A postcard from KRAVIA.</h2>
          <label htmlFor="greeting-recipient">Recipient’s name <span>(optional)</span></label>
          <input id="greeting-recipient" dir="auto" type="text" value={name}
            autoComplete="off" spellCheck={false} placeholder="Who’s it for?" maxLength={36}
            onChange={event => setName(event.currentTarget.value)} />
          <p className={styles.privacy}>The name stays on this device. Download the card to send it yourself.</p>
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
    <section id="first-light-story" data-nav-theme="light" className={styles.story} aria-labelledby="first-light-title">
      <div className={styles.inner}>
        <div className={styles.intro}>
          <p className={styles.kicker}>July – December 2026</p>
          <h2 id="first-light-title">Our first{" "}<br />six months.</h2>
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
