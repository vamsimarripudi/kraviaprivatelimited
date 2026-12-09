"use client";

import { useEffect, useState } from "react";
import type { VidyaLumaGrowthAggregate } from "@/lib/office/vidyaluma-growth-contract";
import styles from "./office-crm-workspace.module.css";

export function OfficeVidyaLumaGrowth(){
  const [aggregate,setAggregate]=useState<VidyaLumaGrowthAggregate|null>(null);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/office-vidyaluma-growth",{credentials:"same-origin",cache:"no-store",signal:controller.signal})
      .then(async response=>{const body=await response.json().catch(()=>({}));if(!response.ok||!body.aggregate)throw new Error(typeof body.detail==="string"?body.detail:"Growth evidence unavailable");return body.aggregate as VidyaLumaGrowthAggregate;})
      .then(value=>{if(!controller.signal.aborted){setAggregate(value);setError("");}})
      .catch((reason:unknown)=>{if(!controller.signal.aborted){setAggregate(null);setError(reason instanceof Error?reason.message:"Growth evidence unavailable");}})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[refresh]);
  const money=(paise:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(paise/100);
  return <section className={styles.shell} aria-labelledby="office-vidyaluma-growth-title">
    <header className={styles.toolbar}><div><p>PRODUCT GROWTH INTELLIGENCE</p><h2 id="office-vidyaluma-growth-title">VidyaLuma growth</h2></div><div className={styles.tabs}><button type="button" disabled={loading} onClick={()=>{setLoading(true);setAggregate(null);setError("");setRefresh(value=>value+1);}}>Refresh evidence</button></div></header>
    {loading?<p role="status">Retrieving canonical CRM evidence…</p>:error?<div className={styles.error} role="alert">{error}. No substitute figures are displayed.</div>:aggregate?<><div className={styles.metrics}>
      <article><span>School leads</span><strong>{aggregate.leads}</strong><small>Canonical CRM</small></article>
      <article><span>Active pipeline</span><strong>{aggregate.active}</strong><small>Open sales stages</small></article>
      <article><span>Won / onboarding</span><strong>{aggregate.won}</strong><small>Recorded commercial progression</small></article>
      <article><span>Verified gross receipts</span><strong>{money(aggregate.grossVerifiedReceiptPaise)}</strong><small>{aggregate.verifiedPaidReceipts} linked paid records</small></article>
      <article><span>Lost</span><strong>{aggregate.lost}</strong></article>
      <article><span>Nurture</span><strong>{aggregate.nurture}</strong></article>
      <article><span>Pending internal work</span><strong>{aggregate.pendingInternalWork}</strong></article>
      <article><span>Excluded payment evidence</span><strong>{aggregate.excludedUnverifiedOrConflictingReceipts}</strong></article>
    </div><p>Observed {new Date(aggregate.observedAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST. Read-only product-level evidence; gross receipts are not net accounting revenue. School records remain in VidyaLuma.</p><a href="https://internal.vidyaluma.in/" target="_blank" rel="noopener noreferrer">Open VidyaLuma internal workspace</a></>:null}
  </section>;
}
