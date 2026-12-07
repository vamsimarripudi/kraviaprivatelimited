import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { kraviaAiPolicyDisclosures, kraviaAiProduct, type KraviaAiPolicySlug } from "@/lib/kravia-ai";
import styles from "./kravia-ai-policy-notice.module.css";

export function KraviaAiPolicyNotice({ slug }: { slug: KraviaAiPolicySlug }) {
  const disclosure = kraviaAiPolicyDisclosures[slug];
  return (
    <aside className={styles.notice} aria-labelledby="kravia-ai-policy-notice-title">
      <div className={styles.header}>
        <ShieldCheck aria-hidden="true" />
        <div>
          <p className="eyebrow">PRODUCT INTEGRATION · KRAVIA AI</p>
          <h2 id="kravia-ai-policy-notice-title">{disclosure.title}</h2>
        </div>
      </div>
      <div className={styles.body}>
        {disclosure.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        {disclosure.bullets?.length ? <ul>{disclosure.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul> : null}
      </div>
      <footer className={styles.footer}>
        <span>Operator: {kraviaAiProduct.operator}</span>
        <Link href={kraviaAiProduct.deletionPath}>Account and data deletion <ArrowUpRight aria-hidden="true" /></Link>
      </footer>
    </aside>
  );
}
