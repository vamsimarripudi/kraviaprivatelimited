"use client";

import { NewYearEntry } from "./NewYearEntry";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { BrandLogo } from "@/components/brand-logo";

// A stable hydration snapshot keeps browser-only motion preferences from changing
// the initial HTML structure between the server and client.
const subscribeHydration = () => () => {};
const clientHydrationSnapshot = () => true;
const serverHydrationSnapshot = () => false;

export function BrandSplash() {
  const pathname = usePathname();
  return pathname === "/" ? <NewYearEntry><StandardSplash /></NewYearEntry> : <StandardSplash />;
}

function StandardSplash() {
  const pathname = usePathname();
  const motionPreference = useReducedMotion();
  const hydrated = useSyncExternalStore(subscribeHydration, clientHydrationSnapshot, serverHydrationSnapshot);
  const reducedMotion = hydrated && motionPreference;
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if ((pathname === "/products/yukta" || pathname === "/products/vorio")) return;
    let seen = false;
    try { seen = sessionStorage.getItem("kravia-entry-seen") === "true"; } catch { /* Storage is optional. */ }
    const timer = window.setTimeout(() => {
      setVisible(false);
      if (!seen) {
        try { sessionStorage.setItem("kravia-entry-seen", "true"); } catch { /* Browsing can continue. */ }
      }
    }, seen ? 0 : (reducedMotion ? 250 : 1650));
    return () => window.clearTimeout(timer);
  }, [reducedMotion, pathname]);

  if ((pathname === "/products/yukta" || pathname === "/products/vorio")) return null;
  return <AnimatePresence>{visible && (
    <motion.div className="brand-splash" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? .1 : .35 }}>
      <div className="brand-splash-grid" aria-hidden="true" />
      <motion.div className="brand-splash-content" initial={reducedMotion ? false : { opacity: 0, y: 10, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: .65, ease: [0.22, 1, 0.36, 1] }}>
        {reducedMotion ? <BrandLogo inverse priority /> : <><Image className="brand-splash-mark" src="/brand/kravia-enterprise-v2.svg" alt="Kravia" width={260} height={260} priority unoptimized /><div className="brand-splash-copy"><strong>KRAVIA</strong><span>PRIVATE LIMITED</span></div></>}
        <span className="brand-splash-line" aria-hidden="true" />
      </motion.div>
    </motion.div>
  )}</AnimatePresence>;
}
