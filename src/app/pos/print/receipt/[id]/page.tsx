"use client";

import { useEffect, useState } from "react";
import { Icons } from "@/components/ui/Icons";

export default function ReceiptPrintPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/orders/${params.id}/print`)
      .then((r) => {
        if (!r.ok) throw new Error("Could not load receipt data");
        return r.json();
      })
      .then((d) => {
        setData(d);
        // If ?auto=true in URL, trigger browser print automatically
        if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("auto") === "true") {
          setTimeout(() => window.print(), 400);
        }
      })
      .catch((e) => setError(e.message));
  }, [params.id]);

  if (error) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#b91c1c", fontFamily: "sans-serif" }}>
        <h2>Error Loading Receipt</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontFamily: "sans-serif" }}>
        Loading thermal receipt...
      </div>
    );
  }

  const { order, organization, location, orderQrDataUrl } = data;
  const rupees = (p: number) => `₹${(p / 100).toFixed(2)}`;
  const due = order.totalPaise - order.paidPaise;

  return (
    <>
      <style>{`
        @media print {
          @page {
            margin: 0;
            size: 80mm auto;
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
          .receipt-container {
            width: 100% !important;
            max-width: 100% !important;
            box-shadow: none !important;
            padding: 8mm 4mm !important;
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
        <span>Receipt Preview: {order.orderNumber}</span>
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
            <Icons.Printer size={16} /> Print Receipt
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

      {/* Printable Receipt Body */}
      <div
        className="receipt-container"
        style={{
          width: "76mm",
          margin: "20px auto",
          padding: "16px 12px",
          background: "#fff",
          color: "#000",
          fontFamily: "'Courier New', Courier, monospace",
          fontSize: 12,
          lineHeight: 1.35,
          boxShadow: "0 2px 10px rgba(0,0,0,0.15)",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 8 }}>
          <div style={{ fontSize: 16, fontWeight: 900, textTransform: "uppercase" }}>{organization.name}</div>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{location.name} ({location.code})</div>
          {location.address && <div style={{ fontSize: 11 }}>{location.address}</div>}
          {location.phones?.length > 0 && <div style={{ fontSize: 11 }}>Phone: {location.phones.join(", ")}</div>}
          {location.gstNumber && <div style={{ fontSize: 11 }}>GSTIN: {location.gstNumber}</div>}
          {location.receiptHeader && <div style={{ fontSize: 11, fontStyle: "italic", marginTop: 4 }}>{location.receiptHeader}</div>}
        </div>

        <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

        {/* Invoice & Order Info */}
        <div style={{ fontSize: 11 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>INV: <strong>{order.invoice?.invoiceNumber || "N/A"}</strong></span>
            <span>{new Date(order.createdAt).toLocaleDateString()}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>ORD: <strong>{order.orderNumber}</strong></span>
            <span>{new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
          </div>
          <div>CUST: <strong>{order.customer.name}</strong> ({order.customer.mobile})</div>
          {order.promisedAt && (
            <div>DUE BY: <strong>{new Date(order.promisedAt).toLocaleDateString()}</strong></div>
          )}
          {order.isExpress && (
            <div style={{ fontWeight: 800, textAlign: "center", background: "#000", color: "#fff", padding: "2px 0", marginTop: 4 }}>
              *** EXPRESS SERVICE ***
            </div>
          )}
        </div>

        <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

        {/* Items Table */}
        <table style={{ width: "100%", fontSize: 11, borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #000" }}>
              <th style={{ textAlign: "left", paddingBottom: 4 }}>ITEM</th>
              <th style={{ textAlign: "center", paddingBottom: 4 }}>QTY</th>
              <th style={{ textAlign: "right", paddingBottom: 4 }}>AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item: any) => (
              <tr key={item.id}>
                <td style={{ paddingTop: 4 }}>
                  {item.garmentType}
                  <div style={{ fontSize: 9, color: "#444" }}>{item.serviceKey}</div>
                </td>
                <td style={{ textAlign: "center", paddingTop: 4 }}>{item.quantity}</td>
                <td style={{ textAlign: "right", paddingTop: 4 }}>{rupees(item.totalPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

        {/* Financial Summary */}
        <div style={{ fontSize: 11 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Subtotal:</span>
            <span>{rupees(order.subtotalPaise)}</span>
          </div>
          {order.discountPaise > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Discount:</span>
              <span>-{rupees(order.discountPaise)}</span>
            </div>
          )}
          {order.taxPaise > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>GST Included:</span>
              <span>{rupees(order.taxPaise)}</span>
            </div>
          )}
          <div style={{ borderTop: "1px solid #000", margin: "4px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 900 }}>
            <span>NET TOTAL:</span>
            <span>{rupees(order.totalPaise)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700 }}>
            <span>PAID:</span>
            <span>{rupees(order.paidPaise)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, color: due > 0 ? "#b91c1c" : "#000" }}>
            <span>BALANCE DUE:</span>
            <span>{rupees(due)}</span>
          </div>
        </div>

        {/* QR Code for Collection */}
        <div style={{ textAlign: "center", marginTop: 12, marginBottom: 8 }}>
          {orderQrDataUrl && (
            <img
              src={orderQrDataUrl}
              alt="Order QR"
              style={{ width: 100, height: 100, display: "inline-block" }}
            />
          )}
          <div style={{ fontSize: 10, letterSpacing: 1, marginTop: 2 }}>{order.orderNumber}</div>
        </div>

        {/* Footer */}
        <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
        <div style={{ textAlign: "center", fontSize: 10, color: "#333" }}>
          {location.receiptFooter || "Please bring this receipt for collection."}
          <div style={{ marginTop: 2 }}>Thank you for choosing us!</div>
        </div>
      </div>
    </>
  );
}
