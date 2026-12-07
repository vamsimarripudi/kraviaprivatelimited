"use client";

import { CheckCircle2, Copy, LoaderCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { kraviaAiProduct } from "@/lib/kravia-ai";
import styles from "./kravia-ai-deletion-request.module.css";

type CreatedCase = { reference: string; trackingCode: string };

export function KraviaAiDeletionRequest() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState<CreatedCase>();
  const [copied, setCopied] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(undefined);
    setCreated(undefined);
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch("/api/account-deletion/kravia-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? "We could not record your deletion request.");
        return;
      }
      setCreated(data);
      form.reset();
    } catch {
      setError("We could not reach the privacy request channel. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function copy(value: string) {
    await navigator.clipboard?.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }

  return <section className={styles.layout} aria-labelledby="deletion-request-title">
    <div className={styles.intro}>
      <p className="eyebrow">PRIVATE REQUEST CHANNEL</p>
      <h2 id="deletion-request-title">Request account and data deletion.</h2>
      <p>Use this form if you cannot complete deletion inside KRAVIA AI. It is available without an account or app installation. Submission creates a private case; it does not mean deletion has already completed.</p>
      <p className={styles.contact}>You can also contact <a href={`mailto:${kraviaAiProduct.privacyEmail}`}>{kraviaAiProduct.privacyEmail}</a>.</p>
    </div>
    <form className={styles.form} onSubmit={submit}>
      <input type="hidden" name="product" value="KRAVIA_AI" />
      <input type="hidden" name="requestType" value="ACCOUNT_DELETION" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className={styles.honeypot} />
      <label>Account holder name<input required name="name" autoComplete="name" minLength={2} maxLength={120} /></label>
      <label>Registered account email<input required name="email" type="email" autoComplete="email" maxLength={254} /></label>
      <label>Deletion scope<select required name="deletionScope" defaultValue="FULL_ACCOUNT"><option value="FULL_ACCOUNT">Entire KRAVIA AI account and associated personal data</option><option value="CONTENT_ONLY">Conversations, memories and private content only</option></select></label>
      <label>Clarification (optional)<textarea name="clarification" maxLength={2000} rows={4} placeholder="Tell us about a shared project or resource that needs careful handling." /></label>
      <label className={styles.confirm}><input required type="checkbox" name="confirmation" value="true" /> <span>I understand this request starts a verification and deletion review. Shared resources and records that must be retained are handled separately.</span></label>
      <p className={styles.notice}><ShieldCheck aria-hidden="true" /> Never include a password, one-time code, API key or full identity document in this form. We will use proportionate verification only if needed.</p>
      <button className="button button-dark" type="submit" disabled={pending}>{pending ? <><LoaderCircle className="spin" /> Sending private request…</> : "Submit deletion request"}</button>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      {created ? <div className={styles.success} role="status"><CheckCircle2 aria-hidden="true" /><div><strong>Request received.</strong><p>Save both values. KRAVIA will acknowledge the case through the authorised privacy workflow.</p><dl><div><dt>Reference</dt><dd><code>{created.reference}</code><button type="button" onClick={() => copy(created.reference)} aria-label="Copy request reference"><Copy aria-hidden="true" /></button></dd></div><div><dt>Tracking code</dt><dd><code>{created.trackingCode}</code><button type="button" onClick={() => copy(created.trackingCode)} aria-label="Copy request tracking code"><Copy aria-hidden="true" /></button></dd></div></dl><small>{copied ? "Copied to clipboard." : <Link href="/support">Use Support &amp; case tracking for customer-visible progress.</Link>}</small></div></div> : null}
    </form>
  </section>;
}
