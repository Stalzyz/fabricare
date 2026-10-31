"use client";
import { useState } from "react";

// Onboarding wizard: details -> hours -> settings -> review & create.
// Staff and pricing steps arrive with Phase 2 (price lists) and the staff module.
const STEPS = ["Details", "Hours", "Settings", "Review"] as const;
const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export default function NewLocationWizard() {
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ code: string } | null>(null);
  const [f, setF] = useState({
    name: "", city: "", address: "", phones: "", pincodes: "",
    hours: Object.fromEntries(DAYS.map((d) => [d, "09:00-21:00"])) as Record<string, string>,
    invoice_prefix: "", gst_number: "", receipt_header: "", receipt_footer: "",
    collection_cutoff: "18:00", whatsapp_sender: "",
  });
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

  async function submit() {
    setError(null);
    const res = await fetch("/api/locations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        locationType: "PICKUP_POINT",
        name: f.name, city: f.city, address: f.address || undefined,
        phones: list(f.phones), pincodes: list(f.pincodes),
        openingHours: f.hours,
        settings: {
          invoice_prefix: f.invoice_prefix, gst_number: f.gst_number,
          receipt_header: f.receipt_header, receipt_footer: f.receipt_footer,
          collection_cutoff: f.collection_cutoff, whatsapp_sender: f.whatsapp_sender,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error ?? "Failed to create");
    setCreated({ code: data.location.code });
  }

  const input = (label: string, k: keyof typeof f, hint?: string) => (
    <label style={{ display: "block", marginBottom: 12 }}>
      <div style={{ fontSize: 13, marginBottom: 4 }}>{label}</div>
      <input
        value={f[k] as string}
        onChange={(e) => set(k as string, e.target.value)}
        placeholder={hint}
        style={{ width: "100%", padding: 10, border: "1px solid #c9ced6", borderRadius: 6, boxSizing: "border-box" }}
      />
    </label>
  );

  if (created)
    return (
      <main style={{ maxWidth: 560, margin: "48px auto", padding: 24, background: "#fff", borderRadius: 8 }}>
        <h1>Pickup point created</h1>
        <p>Location code: <strong>{created.code}</strong>. It now appears in dropdowns, dashboards and reports with no deployment.</p>
      </main>
    );

  return (
    <main style={{ maxWidth: 560, margin: "48px auto", padding: 24, background: "#fff", borderRadius: 8 }}>
      <h1 style={{ marginTop: 0 }}>New pickup point</h1>
      <ol style={{ display: "flex", gap: 16, padding: 0, listStyle: "none", fontSize: 14 }}>
        {STEPS.map((s, i) => (
          <li key={s} style={{ fontWeight: i === step ? 700 : 400, opacity: i <= step ? 1 : 0.5 }}>{i + 1}. {s}</li>
        ))}
      </ol>

      {step === 0 && (<>
        {input("Name", "name")}
        {input("City / area (used for the location code)", "city", "Coimbatore")}
        {input("Address", "address")}
        {input("Contact numbers (comma separated)", "phones")}
        {input("Service-area pincodes (comma separated)", "pincodes", "641001, 641002")}
      </>)}

      {step === 1 && DAYS.map((d) => (
        <label key={d} style={{ display: "flex", gap: 12, marginBottom: 8, alignItems: "center" }}>
          <span style={{ width: 40, textTransform: "uppercase", fontSize: 13 }}>{d}</span>
          <input
            value={f.hours[d]}
            onChange={(e) => setF((p) => ({ ...p, hours: { ...p.hours, [d]: e.target.value } }))}
            placeholder="09:00-21:00 or closed"
            style={{ flex: 1, padding: 8, border: "1px solid #c9ced6", borderRadius: 6 }}
          />
        </label>
      ))}

      {step === 2 && (<>
        {input("Invoice prefix", "invoice_prefix", "INV-CBE1")}
        {input("GST number", "gst_number")}
        {input("Receipt header", "receipt_header")}
        {input("Receipt footer", "receipt_footer")}
        {input("Collection cut-off time", "collection_cutoff")}
        {input("WhatsApp sender number", "whatsapp_sender")}
      </>)}

      {step === 3 && (
        <div style={{ fontSize: 14, lineHeight: 1.6 }}>
          <div><strong>{f.name}</strong> ({f.city})</div>
          <div>{f.address}</div>
          <div>Phones: {f.phones || "none"} · Pincodes: {f.pincodes || "none"}</div>
          <div>Invoice prefix: {f.invoice_prefix || "default"} · GST: {f.gst_number || "none"}</div>
        </div>
      )}

      {error && <p style={{ color: "#b3261e" }}>{error}</p>}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20 }}>
        <button disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
        {step < 3
          ? <button disabled={step === 0 && (!f.name || !f.city)} onClick={() => setStep(step + 1)}>Next</button>
          : <button onClick={submit}>Create pickup point</button>}
      </div>
    </main>
  );
}
