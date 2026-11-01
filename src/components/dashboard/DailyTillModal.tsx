"use client";

import React, { useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface DailyTillModalProps {
  isOpen: boolean;
  onClose: () => void;
  systemCashPaise?: number;
  systemUpiPaise?: number;
  locationName?: string;
}

export function DailyTillModal({
  isOpen,
  onClose,
  systemCashPaise = 845000, // ₹8,450 default system cash
  systemUpiPaise = 1420000, // ₹14,200 default system UPI
  locationName = "Main Central Store",
}: DailyTillModalProps) {
  const { colors, isDarkMode } = useTheme();

  // Till state
  const [openingFloat, setOpeningFloat] = useState<number>(2000);
  const [countedCash, setCountedCash] = useState<number>(10450);
  const [pettyCashExpenses, setPettyCashExpenses] = useState<number>(0);
  const [expenseReason, setExpenseReason] = useState<string>("");
  const [bankDeposit, setBankDeposit] = useState<number>(8450);
  const [closingNotes, setClosingNotes] = useState<string>("");
  const [managerPin, setManagerPin] = useState<string>("");
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [showPrintView, setShowPrintView] = useState<boolean>(false);

  if (!isOpen) return null;

  const systemCashRupees = Math.round(systemCashPaise / 100);
  const systemUpiRupees = Math.round(systemUpiPaise / 100);
  const expectedCashRupees = openingFloat + systemCashRupees - pettyCashExpenses;
  const discrepancyRupees = countedCash - expectedCashRupees;

  const isBalanced = discrepancyRupees === 0;
  const isShortage = discrepancyRupees < 0;
  const isSurplus = discrepancyRupees > 0;

  const handleConfirmCloseTill = () => {
    setIsSubmitted(true);
    setTimeout(() => {
      // Allow user to see confirmation or print chit
    }, 400);
  };

  const handlePrintChit = () => {
    window.print();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.65)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: "16px",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Daily Till and Cash Reconciliation"
        style={{
          width: "100%",
          maxWidth: "560px",
          backgroundColor: colors.card,
          border: `1px solid ${colors.border}`,
          borderRadius: "8px",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          maxHeight: "90dvh",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: `1px solid ${colors.border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "6px",
                backgroundColor: colors.accentBg,
                color: isDarkMode ? "#2DD4BF" : colors.accent,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Icons.Rupee size={18} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: colors.textPrimary }}>
                Daily Till & Cash Reconciliation
              </h2>
              <div style={{ fontSize: "12px", color: colors.textMuted }}>
                {locationName} • Shift Closure & EOD Audit
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily till modal"
            style={{
              background: "transparent",
              border: "none",
              color: colors.textMuted,
              cursor: "pointer",
              padding: "8px",
              minWidth: "36px",
              minHeight: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "6px",
            }}
          >
            <Icons.Close size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: "18px 20px", overflowY: "auto", overscrollBehavior: "contain", flex: 1, display: "flex", flexDirection: "column", gap: "16px" }}>
          {isSubmitted ? (
            <div
              style={{
                textAlign: "center",
                padding: "24px 16px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "50%",
                  backgroundColor: isDarkMode ? "rgba(34, 197, 94, 0.15)" : "#DCFCE7",
                  color: "#16A34A",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icons.CheckCircle size={32} />
              </div>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: colors.textPrimary }}>
                Till Successfully Reconciled & Closed
              </h3>
              <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary, maxWidth: "420px" }}>
                Session closed for {locationName}. Counted cash ₹{countedCash.toLocaleString("en-IN")} with status:{" "}
                <span style={{ fontWeight: 600, color: isBalanced ? "#16A34A" : isShortage ? "#DC2626" : "#2563EB" }}>
                  {isBalanced ? "Exact Match" : isShortage ? `Shortage of ₹${Math.abs(discrepancyRupees)}` : `Overage of ₹${discrepancyRupees}`}
                </span>.
              </p>

              {/* Thermal Summary Chit Preview */}
              <div
                style={{
                  width: "100%",
                  maxWidth: "340px",
                  backgroundColor: isDarkMode ? "#121A16" : "#F8FAFC",
                  border: `1px dashed ${colors.border}`,
                  borderRadius: "8px",
                  padding: "16px",
                  textAlign: "left",
                  fontSize: "12px",
                  fontFamily: "monospace",
                  marginTop: "8px",
                }}
              >
                <div style={{ textAlign: "center", fontWeight: 700, borderBottom: "1px dashed #CBD5E1", paddingBottom: "6px", marginBottom: "8px" }}>
                  FABRICARE EOD TILL CHIT
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span>Location:</span>
                  <span>{locationName}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span>Date/Time:</span>
                  <span>{new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span>Opening Float:</span>
                  <span>₹{openingFloat.toLocaleString("en-IN")}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span>Cash Orders:</span>
                  <span>₹{systemCashRupees.toLocaleString("en-IN")}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span>UPI / Cards:</span>
                  <span>₹{systemUpiRupees.toLocaleString("en-IN")}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span>Petty Cash Exp:</span>
                  <span>-₹{pettyCashExpenses.toLocaleString("en-IN")}</span>
                </div>
                <div style={{ borderTop: "1px dashed #CBD5E1", margin: "6px 0" }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginBottom: "4px" }}>
                  <span>Expected Cash:</span>
                  <span>₹{expectedCashRupees.toLocaleString("en-IN")}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginBottom: "4px" }}>
                  <span>Counted Cash:</span>
                  <span>₹{countedCash.toLocaleString("en-IN")}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, color: isBalanced ? "#16A34A" : isShortage ? "#DC2626" : "#2563EB" }}>
                  <span>Discrepancy:</span>
                  <span>{isBalanced ? "₹0 (Balanced)" : (isShortage ? `-₹${Math.abs(discrepancyRupees)}` : `+₹${discrepancyRupees}`)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px" }}>
                  <span>Bank Deposit:</span>
                  <span>₹{bankDeposit.toLocaleString("en-IN")}</span>
                </div>
                <div style={{ borderTop: "1px dashed #CBD5E1", marginTop: "8px", paddingTop: "6px", textAlign: "center", color: "#64748B", fontSize: "11px" }}>
                  AUDIT SIGN-OFF: {managerPin ? "PIN VERIFIED" : "APPROVED BY MANAGER"}
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
                <button
                  onClick={handlePrintChit}
                  style={{
                    backgroundColor: colors.cardSubtle,
                    color: colors.textPrimary,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    padding: "9px 16px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Icons.Printer size={16} />
                  <span>Print 80mm Chit</span>
                </button>
                <button
                  onClick={onClose}
                  style={{
                    backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                    color: isDarkMode ? "#0B100E" : "#FFFFFF",
                    border: "none",
                    borderRadius: "8px",
                    padding: "9px 20px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* System Sales Summary Strip */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    padding: "12px 14px",
                    backgroundColor: colors.cardSubtle,
                    borderRadius: "8px",
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  <div style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted, textTransform: "uppercase" }}>
                    System Cash Intake
                  </div>
                  <div style={{ fontSize: "18px", fontWeight: 700, color: colors.textPrimary, marginTop: "2px" }}>
                    ₹{systemCashRupees.toLocaleString("en-IN")}
                  </div>
                  <div style={{ fontSize: "11px", color: colors.textSecondary, marginTop: "2px" }}>
                    From counter receipts today
                  </div>
                </div>

                <div
                  style={{
                    padding: "12px 14px",
                    backgroundColor: colors.cardSubtle,
                    borderRadius: "8px",
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  <div style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted, textTransform: "uppercase" }}>
                    System UPI / Digital
                  </div>
                  <div style={{ fontSize: "18px", fontWeight: 700, color: colors.textPrimary, marginTop: "2px" }}>
                    ₹{systemUpiRupees.toLocaleString("en-IN")}
                  </div>
                  <div style={{ fontSize: "11px", color: colors.textSecondary, marginTop: "2px" }}>
                    Auto-settled via bank QR
                  </div>
                </div>
              </div>

              {/* Reconciliation Inputs */}
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Opening Float (₹)
                    </label>
                    <input
                      type="number"
                      value={openingFloat}
                      onChange={(e) => setOpeningFloat(Number(e.target.value) || 0)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Actual Physical Cash Counted (₹) *
                    </label>
                    <input
                      type="number"
                      value={countedCash}
                      onChange={(e) => setCountedCash(Number(e.target.value) || 0)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: `2px solid ${isBalanced ? "#16A34A" : isShortage ? "#DC2626" : colors.accent}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "14px",
                        fontWeight: 700,
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                </div>

                {/* Petty Cash Paid Out */}
                <div style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Petty Expenses (₹)
                    </label>
                    <input
                      type="number"
                      value={pettyCashExpenses}
                      onChange={(e) => setPettyCashExpenses(Number(e.target.value) || 0)}
                      placeholder="0"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Expense Reason / Voucher
                    </label>
                    <input
                      type="text"
                      value={expenseReason}
                      onChange={(e) => setExpenseReason(e.target.value)}
                      placeholder="e.g. Delivery rider fuel, tea for counter"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                </div>

                {/* Bank Deposit / Handover */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                    Cash to Bank Deposit / Safe Handover (₹)
                  </label>
                  <input
                    type="number"
                    value={bankDeposit}
                    onChange={(e) => setBankDeposit(Number(e.target.value) || 0)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                  <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "3px" }}>
                    Remaining in drawer float for next shift: ₹{(countedCash - bankDeposit).toLocaleString("en-IN")}
                  </div>
                </div>

                {/* Discrepancy Calculation Banner */}
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: "8px",
                    backgroundColor: isBalanced
                      ? isDarkMode ? "rgba(34, 197, 94, 0.12)" : "#F0FDF4"
                      : isShortage
                      ? isDarkMode ? "rgba(220, 38, 38, 0.12)" : "#FEF2F2"
                      : isDarkMode ? "rgba(37, 99, 235, 0.12)" : "#EFF6FF",
                    border: `1px solid ${
                      isBalanced ? "#16A34A" : isShortage ? "#DC2626" : "#2563EB"
                    }`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted, textTransform: "uppercase" }}>
                      Expected Drawer Cash (Float + Net Cash)
                    </div>
                    <div style={{ fontSize: "15px", fontWeight: 700, color: colors.textPrimary }}>
                      ₹{expectedCashRupees.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted, textTransform: "uppercase" }}>
                      Audit Status
                    </div>
                    <div
                      style={{
                        fontSize: "14px",
                        fontWeight: 700,
                        color: isBalanced ? "#16A34A" : isShortage ? "#DC2626" : "#2563EB",
                      }}
                    >
                      {isBalanced ? "Perfect Match (₹0)" : isShortage ? `Shortage: -₹${Math.abs(discrepancyRupees)}` : `Overage: +₹${discrepancyRupees}`}
                    </div>
                  </div>
                </div>

                {/* Manager Notes */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                    Closing Audit Notes
                  </label>
                  <input
                    type="text"
                    value={closingNotes}
                    onChange={(e) => setClosingNotes(e.target.value)}
                    placeholder="e.g. End of evening shift, verified all laundry hampers dispatched"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {!isSubmitted && (
          <div
            style={{
              padding: "14px 22px",
              borderTop: `1px solid ${colors.border}`,
              backgroundColor: colors.cardSubtle,
              display: "flex",
              justifyContent: "flex-end",
              gap: "10px",
            }}
          >
            <button
              onClick={onClose}
              style={{
                backgroundColor: "transparent",
                color: colors.textSecondary,
                border: `1px solid ${colors.border}`,
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "13px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmCloseTill}
              style={{
                backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                color: isDarkMode ? "#0B100E" : "#FFFFFF",
                border: "none",
                borderRadius: "8px",
                padding: "8px 20px",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Icons.CheckCircle size={15} />
              <span>Confirm & Close Till</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
