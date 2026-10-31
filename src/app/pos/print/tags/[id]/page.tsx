"use client";

import { useEffect, useState } from "react";
import { Icons } from "@/components/ui/Icons";

export default function GarmentTagsPrintPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/orders/${params.id}/print`)
      .then((r) => {
        if (!r.ok) throw new Error("Could not load tag print data");
        return r.json();
      })
      .then((d) => {
        setData(d);
        if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("auto") === "true") {
          setTimeout(() => window.print(), 400);
        }
      })
      .catch((e) => setError(e.message));
  }, [params.id]);

  if (error) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#b91c1c", fontFamily: "sans-serif" }}>
        <h2>Error Loading Garment Tags</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontFamily: "sans-serif" }}>
        Generating garment tags...
      </div>
    );
  }

  const { order, location } = data;

  return (
    <>
      <style>{`
        @media print {
          @page {
            margin: 0;
            size: 50mm 40mm;
          }
          body {
            background: #fff !important;
            color: #000 !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .no-print {
            display: none !important;
          }
          .tag-card {
            page-break-after: always;
            break-after: page;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            width: 48mm !important;
            height: 38mm !important;
            padding: 2mm !important;
          }
        }
      `}</style>

      {/* Screen toolbar */}
      <div
        className="no-print"
        style={{
          background: "#1e293b",
          color: "#fff",
          padding: "12px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <span>Garment Tags ({order.garments.length} tags) for Order {order.orderNumber}</span>
        <div style={{ display: "flex", gap: 12 }}>
          <button
            onClick={() => window.print()}
            style={{
              padding: "8px 16px",
              background: "#38bdf8",
              color: "#0f172a",
              border: "none",
              borderRadius: 6,
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Icons.Tag size={16} /> Print All Tags
          </button>
          <button
            onClick={() => window.close()}
            style={{
              padding: "8px 14px",
              background: "#334155",
              color: "#fff",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            Close
          </button>
        </div>
      </div>

      {/* Tags Container */}
      <div style={{ padding: 20, maxWidth: 640, margin: "0 auto", background: "#f1f5f9" }}>
        {order.garments.map((g: any, index: number) => (
          <div
            key={g.id}
            className="tag-card"
            style={{
              width: "58mm",
              margin: "0 auto 16px",
              padding: "8px 10px",
              background: "#fff",
              color: "#000",
              fontFamily: "'Courier New', Courier, monospace",
              fontSize: 10,
              lineHeight: 1.25,
              border: "1px dashed #94a3b8",
              boxShadow: "0 1px 4px rgba(0,0,0,0.1)",
              boxSizing: "border-box",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 0.5 }}>{g.tagCode}</div>
                <div style={{ fontSize: 9, fontWeight: 700, color: "#333" }}>
                  {location.code} · Tag {index + 1}/{order.garments.length}
                </div>
                <div style={{ fontSize: 12, fontWeight: 800, marginTop: 3 }}>
                  {g.garmentType} ({g.serviceKey})
                </div>
                {g.colour && <div style={{ fontSize: 9 }}>Colour: {g.colour}</div>}
                <div style={{ fontSize: 9, marginTop: 2 }}>
                  Cust: <strong>{order.customer.name.slice(0, 16)}</strong>
                </div>
                {order.isExpress && (
                  <div style={{ display: "inline-block", background: "#000", color: "#fff", fontWeight: 900, padding: "1px 4px", fontSize: 8, marginTop: 2 }}>
                    EXPRESS
                  </div>
                )}
                {g.declaredDamage && (
                  <div style={{ fontSize: 8, fontWeight: 700, marginTop: 2, color: "#b91c1c" }}>
                    DEFECT: {g.declaredDamage.slice(0, 24)}
                  </div>
                )}
              </div>

              {/* QR Code */}
              <div style={{ textAlign: "center", marginLeft: 6 }}>
                {g.qrDataUrl && (
                  <img
                    src={g.qrDataUrl}
                    alt="QR"
                    style={{ width: 68, height: 68, display: "block" }}
                  />
                )}
                <div style={{ fontSize: 8, fontWeight: 700 }}>SCAN</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
