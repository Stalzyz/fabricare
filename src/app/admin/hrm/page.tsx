"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

type HrmTab = "employees" | "shifts" | "leaves" | "payroll" | "field";

export default function HRMManagementPage() {
  const { colors, isDarkMode } = useTheme();

  const [activeTab, setActiveTab] = useState<HrmTab>("employees");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editEmployee, setEditEmployee] = useState<any | null>(null);
  const [terminateEmployee, setTerminateEmployee] = useState<any | null>(null);
  const [resetPwEmployee, setResetPwEmployee] = useState<any | null>(null);
  const [resetPwValue, setResetPwValue] = useState("");
  const [resetPwLoading, setResetPwLoading] = useState(false);
  const [terminateReason, setTerminateReason] = useState("Resignation - Voluntary Career Transition");
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);

  // Add Employee Form State
  const [newEmployee, setNewEmployee] = useState({
    name: "",
    mobile: "",
    email: "",
    designation: "Store Operations Associate",
    department: "PICKUP_POINT",
    baseSalaryRupees: "25000",
    locationId: "",
    roleId: "",
    pinCode: "1234",
  });

  // Shift Form State
  const [shiftForm, setShiftForm] = useState({
    userId: "",
    locationId: "",
    shiftName: "MORNING",
    startTime: "07:30",
    endTime: "16:00",
  });

  // Leave Form State
  const [leaveForm, setLeaveForm] = useState({
    userId: "",
    leaveType: "CASUAL",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    daysCount: "1",
    reason: "Personal family obligation",
  });

  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  const loadHrmData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/hrm?month=${selectedMonth}`);
      if (res.ok) {
        const d = await res.json();
        setData(d);
        if (d.locations?.length > 0 && !newEmployee.locationId) {
          setNewEmployee((prev) => ({ ...prev, locationId: d.locations[0].id }));
          setShiftForm((prev) => ({ ...prev, locationId: d.locations[0].id }));
        }
        if (d.roles?.length > 0 && !newEmployee.roleId) {
          setNewEmployee((prev) => ({ ...prev, roleId: d.roles[0].id }));
        }
        if (d.users?.length > 0 && !shiftForm.userId) {
          setShiftForm((prev) => ({ ...prev, userId: d.users[0].id }));
          setLeaveForm((prev) => ({ ...prev, userId: d.users[0].id }));
        }
      }
    } catch {
      setNotice({ text: "Failed to load HRM workforce data", error: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHrmData();
  }, [selectedMonth]);

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmployee.name.trim() || !newEmployee.mobile.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/hrm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_employee",
          payload: {
            ...newEmployee,
            baseSalaryPaise: Math.round(Number(newEmployee.baseSalaryRupees) * 100),
          },
        }),
      });
      const d = await res.json();
      if (res.ok) {
        setNotice({ text: `Employee ${newEmployee.name} added successfully!`, error: false });
        setShowAddModal(false);
        setNewEmployee({
          name: "",
          mobile: "",
          email: "",
          designation: "Store Operations Associate",
          department: "PICKUP_POINT",
          baseSalaryRupees: "25000",
          locationId: data?.locations?.[0]?.id || "",
          roleId: data?.roles?.[0]?.id || "",
          pinCode: "1234",
        });
        await loadHrmData();
      } else {
        setNotice({ text: d.error || "Failed to add employee", error: true });
      }
    } catch {
      setNotice({ text: "Network error creating employee record", error: true });
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  const handleEditEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEmployee) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/hrm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit_employee",
          payload: {
            id: editEmployee.id,
            name: editEmployee.name,
            mobile: editEmployee.mobile,
            email: editEmployee.email,
            designation: editEmployee.designation,
            department: editEmployee.department,
            locationId: editEmployee.locationId,
            roleId: editEmployee.roleId,
            pinCode: editEmployee.pinCode,
            baseSalaryPaise: Math.round(Number(editEmployee.baseSalaryRupees) * 100),
          },
        }),
      });
      if (res.ok) {
        setNotice({ text: `Staff member ${editEmployee.name} updated successfully!`, error: false });
        setEditEmployee(null);
        await loadHrmData();
      } else {
        const d = await res.json();
        setNotice({ text: d.error || "Failed to update employee", error: true });
      }
    } catch {
      setNotice({ text: "Network error updating employee", error: true });
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  const handleTerminateEmployee = async () => {
    if (!terminateEmployee) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/hrm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "terminate_employee",
          payload: {
            id: terminateEmployee.id,
            reason: terminateReason,
          },
        }),
      });
      if (res.ok) {
        setNotice({ text: `Employee ${terminateEmployee.name} status updated to Terminated.`, error: false });
        setTerminateEmployee(null);
        await loadHrmData();
      } else {
        const d = await res.json();
        setNotice({ text: d.error || "Failed to terminate employee", error: true });
      }
    } catch {
      setNotice({ text: "Network error terminating employee", error: true });
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  const handleGeneratePayroll = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/hrm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_payroll",
          payload: { monthYear: selectedMonth },
        }),
      });
      const d = await res.json();
      if (res.ok) {
        setNotice({ text: `Payroll generated for ${d.count} staff members for ${selectedMonth}!`, error: false });
        await loadHrmData();
      } else {
        setNotice({ text: d.error || "Failed to generate payroll", error: true });
      }
    } catch {
      setNotice({ text: "Network error generating payroll", error: true });
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  const handleReviewLeave = async (leaveId: string, status: "APPROVED" | "REJECTED") => {
    try {
      const res = await fetch("/api/admin/hrm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "review_leave",
          payload: { leaveId, status },
        }),
      });
      if (res.ok) {
        setNotice({ text: `Leave request marked as ${status}.`, error: false });
        await loadHrmData();
      }
    } catch {
      setNotice({ text: "Failed to update leave status", error: true });
    } finally {
      setTimeout(() => setNotice(null), 3000);
    }
  };

  const handleAssignShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftForm.userId) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/hrm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign_shift",
          payload: shiftForm,
        }),
      });
      if (res.ok) {
        setNotice({ text: "Staff shift roster assigned successfully!", error: false });
        setShowShiftModal(false);
        await loadHrmData();
      }
    } catch {
      setNotice({ text: "Error assigning shift", error: true });
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setNotice(null), 3000);
    }
  };

  const users = data?.users || [];
  const activeCount = users.filter((u: any) => u.employmentStatus === "ACTIVE").length;
  const terminatedCount = users.filter((u: any) => u.employmentStatus === "TERMINATED").length;

  return (
    <AppShell
      breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "HRM & Workforce" }]}
      headerActions={
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            onClick={() => setShowAddModal(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 14px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: colors.accent,
              color: "#FFFFFF",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Icons.Plus size={15} />
            + Add Employee
          </button>
          <button
            onClick={handleGeneratePayroll}
            disabled={isSubmitting}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 12px",
              borderRadius: "6px",
              border: `1px solid ${colors.border}`,
              backgroundColor: colors.card,
              color: colors.textPrimary,
              fontSize: "12px",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            <Icons.TrendingUp size={14} />
            Run Payroll
          </button>
        </div>
      }
    >
      <div style={{ maxWidth: "1350px", margin: "0 auto", paddingBottom: "60px" }}>
        {/* Header Title */}
        <div style={{ marginBottom: "20px" }}>
          <h1 style={{ fontSize: "24px", fontWeight: 700, color: colors.textPrimary, margin: 0, letterSpacing: "-0.02em" }}>
            HRM Workforce & Payroll Command Suite
          </h1>
          <p style={{ fontSize: "14px", color: colors.textSecondary, margin: "4px 0 0" }}>
            Staff lifecycle directory, multi-branch shift rosters, leave approvals, payroll generator, and field logistics executives.
          </p>
        </div>

        {notice && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: "8px",
              backgroundColor: notice.error ? colors.dangerLight : colors.successLight,
              color: notice.error ? colors.danger : colors.success,
              border: `1px solid ${notice.error ? colors.danger : colors.success}`,
              fontSize: "13px",
              fontWeight: 500,
              marginBottom: "18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>{notice.text}</span>
            <button onClick={() => setNotice(null)} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer" }}>
              <Icons.Close size={14} />
            </button>
          </div>
        )}

        {/* Operational Metric KPI Counters */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px", marginBottom: "22px" }}>
          <div style={{ backgroundColor: colors.card, padding: "16px", borderRadius: "10px", border: `1px solid ${colors.border}` }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: colors.textMuted, textTransform: "uppercase" }}>Active Workforce</div>
            <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px", color: colors.textPrimary }}>{activeCount} Staff</div>
          </div>
          <div style={{ backgroundColor: colors.card, padding: "16px", borderRadius: "10px", border: `1px solid ${colors.border}` }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: colors.textMuted, textTransform: "uppercase" }}>Scheduled Shifts</div>
            <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px", color: colors.accent }}>{data?.shifts?.length || 0} Rosters</div>
          </div>
          <div style={{ backgroundColor: colors.card, padding: "16px", borderRadius: "10px", border: `1px solid ${colors.border}` }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: colors.textMuted, textTransform: "uppercase" }}>Pending Leaves</div>
            <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px", color: "#D97706" }}>
              {data?.leaves?.filter((l: any) => l.status === "PENDING").length || 0} Requests
            </div>
          </div>
          <div style={{ backgroundColor: colors.card, padding: "16px", borderRadius: "10px", border: `1px solid ${colors.border}` }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: colors.textMuted, textTransform: "uppercase" }}>Field Executives</div>
            <div style={{ fontSize: "24px", fontWeight: 700, marginTop: "4px", color: "#0D9488" }}>
              {data?.fieldExecutives?.length || 0} On Route
            </div>
          </div>
        </div>

        {/* Tab Navigation Pill Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            borderBottom: `1px solid ${colors.border}`,
            paddingBottom: "12px",
            marginBottom: "20px",
            overflowX: "auto",
          }}
        >
          {[
            { id: "employees", label: "Staff Directory & Lifecycle", icon: <Icons.Users size={15} /> },
            { id: "shifts", label: "Shift Roster Management", icon: <Icons.Clock size={15} /> },
            { id: "leaves", label: "Leave Requests & Balances", icon: <Icons.Calendar size={15} /> },
            { id: "payroll", label: "Payroll Generator & Slips", icon: <Icons.TrendingUp size={15} /> },
            { id: "field", label: "Field Executives & Logistics", icon: <Icons.Truck size={15} /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as HrmTab)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: activeTab === t.id ? 700 : 500,
                border: activeTab === t.id ? `1px solid ${colors.accent}` : `1px solid ${colors.border}`,
                backgroundColor: activeTab === t.id ? (isDarkMode ? "#1A382E" : "#E8F5E9") : colors.card,
                color: activeTab === t.id ? colors.accent : colors.textSecondary,
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "all 0.15s ease",
              }}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* ───────────── TAB 1: EMPLOYEES DIRECTORY & LIFECYCLE ───────────── */}
        {activeTab === "employees" && (
          <div style={{ backgroundColor: colors.card, borderRadius: "12px", border: `1px solid ${colors.border}`, overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${colors.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                Active & Registered Staff ({users.length} Total)
              </div>
              <button
                onClick={() => setShowAddModal(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  backgroundColor: colors.accent,
                  color: "#FFFFFF",
                  fontSize: "12px",
                  fontWeight: 600,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <Icons.Plus size={14} />
                Add New Staff Member
              </button>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
                <thead>
                  <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}`, color: colors.textMuted, fontSize: "11px", textTransform: "uppercase" }}>
                    <th style={{ padding: "12px 18px" }}>Employee</th>
                    <th style={{ padding: "12px 18px" }}>Role / Designation</th>
                    <th style={{ padding: "12px 18px" }}>Department</th>
                    <th style={{ padding: "12px 18px" }}>Base Salary</th>
                    <th style={{ padding: "12px 18px" }}>Branch Location</th>
                    <th style={{ padding: "12px 18px" }}>Status</th>
                    <th style={{ padding: "12px 18px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u: any) => {
                    const locObj = u.locations?.[0]?.location;
                    const roleName = u.locations?.[0]?.role?.name || "Staff Member";
                    const isTerminated = u.employmentStatus === "TERMINATED";
                    return (
                      <tr key={u.id} style={{ borderBottom: `1px solid ${colors.border}`, opacity: isTerminated ? 0.6 : 1 }}>
                        <td style={{ padding: "14px 18px" }}>
                          <div style={{ fontWeight: 600, color: colors.textPrimary }}>{u.name}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted, display: "flex", gap: "8px", alignItems: "center", marginTop: "2px" }}>
                            <span style={{ fontFamily: "monospace" }}>{u.mobile}</span>
                            <span style={{ padding: "1px 6px", borderRadius: "3px", backgroundColor: colors.cardSubtle, border: `1px solid ${colors.border}`, fontSize: "10px", color: colors.textSecondary }}>
                              PIN: {u.pinCode || "1234"}
                            </span>
                          </div>
                        </td>
                        <td style={{ padding: "14px 18px" }}>
                          <div style={{ fontWeight: 500 }}>{u.designation || roleName}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>{roleName}</div>
                        </td>
                        <td style={{ padding: "14px 18px" }}>
                          <span style={{ fontSize: "11px", fontWeight: 600, padding: "2px 8px", borderRadius: "4px", backgroundColor: colors.cardSubtle, border: `1px solid ${colors.border}` }}>
                            {u.department || "PLANT"}
                          </span>
                        </td>
                        <td style={{ padding: "14px 18px", fontWeight: 600 }}>
                          ₹{((u.baseSalaryPaise || 2500000) / 100).toLocaleString("en-IN")}/mo
                        </td>
                        <td style={{ padding: "14px 18px" }}>
                          {locObj ? (
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <span style={{ fontSize: "10px", fontWeight: 700, padding: "2px 6px", borderRadius: "4px", backgroundColor: locObj.locationType === "FACTORY" ? colors.tagBg : colors.accentBg, color: locObj.locationType === "FACTORY" ? colors.textPrimary : colors.accent }}>
                                {locObj.code}
                              </span>
                              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textPrimary }}>{locObj.name}</span>
                            </div>
                          ) : (
                            <span style={{ fontSize: "12px", color: colors.textMuted, fontStyle: "italic" }}>All Branches (HQ SuperAdmin)</span>
                          )}
                        </td>
                        <td style={{ padding: "14px 18px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: "4px",
                              backgroundColor: isTerminated ? "#FEE2E2" : "#ECFDF5",
                              color: isTerminated ? "#DC2626" : "#059669",
                            }}
                          >
                            {u.employmentStatus || "ACTIVE"}
                          </span>
                        </td>
                        <td style={{ padding: "14px 18px", textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: "8px" }}>
                            <button
                              onClick={() => {
                                setEditEmployee({
                                  ...u,
                                  baseSalaryRupees: ((u.baseSalaryPaise || 2500000) / 100).toString(),
                                  locationId: u.locations?.[0]?.locationId || data?.locations?.[0]?.id || "",
                                  roleId: u.locations?.[0]?.roleId || data?.roles?.[0]?.id || "",
                                  pinCode: u.pinCode || "1234",
                                });
                              }}
                              style={{
                                padding: "4px 8px",
                                borderRadius: "4px",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.cardSubtle,
                                color: colors.textPrimary,
                                fontSize: "11px",
                                cursor: "pointer",
                              }}
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => {
                                setResetPwEmployee(u);
                                setResetPwValue("");
                              }}
                              style={{
                                padding: "4px 8px",
                                borderRadius: "4px",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.cardSubtle,
                                color: colors.textPrimary,
                                fontSize: "11px",
                                cursor: "pointer",
                              }}
                            >
                              Set Password
                            </button>
                            {!isTerminated && (
                              <button
                                onClick={() => setTerminateEmployee(u)}
                                style={{
                                  padding: "4px 8px",
                                  borderRadius: "4px",
                                  border: "1px solid #DC2626",
                                  backgroundColor: "transparent",
                                  color: "#DC2626",
                                  fontSize: "11px",
                                  cursor: "pointer",
                                }}
                              >
                                Terminate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ───────────── TAB 2: SHIFT ROSTER MANAGEMENT ───────────── */}
        {activeTab === "shifts" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                Branch & Factory Weekly Shift Rosters
              </div>
              <button
                onClick={() => setShowShiftModal(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 14px",
                  borderRadius: "6px",
                  backgroundColor: colors.accent,
                  color: "#FFFFFF",
                  fontSize: "12px",
                  fontWeight: 600,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <Icons.Plus size={14} />
                Assign Shift to Staff
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
              {(data?.shifts || []).map((sh: any) => (
                <div
                  key={sh.id}
                  style={{
                    backgroundColor: colors.card,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "10px",
                    padding: "16px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <span style={{ fontWeight: 700, fontSize: "14px", color: colors.textPrimary }}>
                      {sh.user?.name}
                    </span>
                    <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 6px", borderRadius: "4px", backgroundColor: colors.accentBg, color: colors.accent }}>
                      {sh.shiftName}
                    </span>
                  </div>
                  <div style={{ fontSize: "12px", color: colors.textSecondary, marginBottom: "4px" }}>
                    Branch: {sh.location?.name} ({sh.location?.code})
                  </div>
                  <div style={{ fontSize: "13px", fontWeight: 600, color: colors.accent, marginBottom: "8px" }}>
                    {sh.startTime} - {sh.endTime} (IST)
                  </div>
                  <div style={{ fontSize: "11px", color: colors.textMuted }}>
                    Working Days: {sh.daysOfWeek?.join(", ")}
                  </div>
                </div>
              ))}
              {(data?.shifts || []).length === 0 && (
                <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "40px", backgroundColor: colors.card, borderRadius: "10px", color: colors.textMuted }}>
                  No active shifts assigned yet. Click "+ Assign Shift to Staff" to set up weekly hours.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ───────────── TAB 3: LEAVE MANAGEMENT ───────────── */}
        {activeTab === "leaves" && (
          <div style={{ backgroundColor: colors.card, borderRadius: "12px", border: `1px solid ${colors.border}`, overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${colors.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                Employee Leave Applications & Statutory Balances
              </div>
              <button
                onClick={() => setShowLeaveModal(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 14px",
                  borderRadius: "6px",
                  backgroundColor: colors.accent,
                  color: "#FFFFFF",
                  fontSize: "12px",
                  fontWeight: 600,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <Icons.Plus size={14} />
                Apply Leave Request
              </button>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
                <thead>
                  <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}`, color: colors.textMuted, fontSize: "11px", textTransform: "uppercase" }}>
                    <th style={{ padding: "12px 18px" }}>Employee</th>
                    <th style={{ padding: "12px 18px" }}>Leave Category</th>
                    <th style={{ padding: "12px 18px" }}>Duration</th>
                    <th style={{ padding: "12px 18px" }}>Reason</th>
                    <th style={{ padding: "12px 18px" }}>Status</th>
                    <th style={{ padding: "12px 18px", textAlign: "right" }}>Review</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.leaves || []).map((lv: any) => (
                    <tr key={lv.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                      <td style={{ padding: "14px 18px" }}>
                        <div style={{ fontWeight: 600, color: colors.textPrimary }}>{lv.user?.name}</div>
                        <div style={{ fontSize: "11px", color: colors.textMuted }}>{lv.user?.mobile}</div>
                      </td>
                      <td style={{ padding: "14px 18px" }}>
                        <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "4px", backgroundColor: colors.cardSubtle, border: `1px solid ${colors.border}` }}>
                          {lv.leaveType}
                        </span>
                      </td>
                      <td style={{ padding: "14px 18px" }}>
                        <div style={{ fontWeight: 600 }}>{lv.daysCount} Days</div>
                        <div style={{ fontSize: "11px", color: colors.textMuted }}>
                          {new Date(lv.startDate).toLocaleDateString("en-IN")} to {new Date(lv.endDate).toLocaleDateString("en-IN")}
                        </div>
                      </td>
                      <td style={{ padding: "14px 18px", color: colors.textSecondary }}>{lv.reason}</td>
                      <td style={{ padding: "14px 18px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: "4px",
                            backgroundColor: lv.status === "APPROVED" ? "#ECFDF5" : lv.status === "REJECTED" ? "#FEE2E2" : "#FEF3C7",
                            color: lv.status === "APPROVED" ? "#059669" : lv.status === "REJECTED" ? "#DC2626" : "#D97706",
                          }}
                        >
                          {lv.status}
                        </span>
                      </td>
                      <td style={{ padding: "14px 18px", textAlign: "right" }}>
                        {lv.status === "PENDING" ? (
                          <div style={{ display: "inline-flex", gap: "6px" }}>
                            <button
                              onClick={() => handleReviewLeave(lv.id, "APPROVED")}
                              style={{ padding: "4px 8px", borderRadius: "4px", backgroundColor: "#059669", color: "#FFFFFF", border: "none", fontSize: "11px", fontWeight: 600, cursor: "pointer" }}
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleReviewLeave(lv.id, "REJECTED")}
                              style={{ padding: "4px 8px", borderRadius: "4px", backgroundColor: "#DC2626", color: "#FFFFFF", border: "none", fontSize: "11px", fontWeight: 600, cursor: "pointer" }}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: "11px", color: colors.textMuted }}>Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(data?.leaves || []).length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: "40px", color: colors.textMuted }}>
                        No leave requests submitted yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ───────────── TAB 4: PAYROLL GENERATOR ───────────── */}
        {activeTab === "payroll" && (
          <div>
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "20px",
                marginBottom: "20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "14px",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                  Monthly Salary Sheet & Statutory Deductions
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: "12px", color: colors.textSecondary }}>
                  Verified attendance hours, overtime bonus, PF 12%, ESI 0.75%, and net pay slips
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  style={{
                    padding: "7px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.bg,
                    color: colors.textPrimary,
                    fontSize: "13px",
                  }}
                />
                <button
                  onClick={handleGeneratePayroll}
                  disabled={isSubmitting}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    backgroundColor: colors.accent,
                    color: "#FFFFFF",
                    fontSize: "12px",
                    fontWeight: 600,
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {isSubmitting ? "Calculating..." : "Compute & Generate Pay Slips"}
                </button>
              </div>
            </div>

            <div style={{ backgroundColor: colors.card, borderRadius: "12px", border: `1px solid ${colors.border}`, overflow: "hidden" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
                  <thead>
                    <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}`, color: colors.textMuted, fontSize: "11px", textTransform: "uppercase" }}>
                      <th style={{ padding: "12px 18px" }}>Employee</th>
                      <th style={{ padding: "12px 18px" }}>Base Salary</th>
                      <th style={{ padding: "12px 18px" }}>Allowances</th>
                      <th style={{ padding: "12px 18px" }}>Overtime Pay</th>
                      <th style={{ padding: "12px 18px" }}>PF / ESI Deductions</th>
                      <th style={{ padding: "12px 18px" }}>Net Pay</th>
                      <th style={{ padding: "12px 18px" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.payrolls || []).map((p: any) => (
                      <tr key={p.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                        <td style={{ padding: "14px 18px" }}>
                          <div style={{ fontWeight: 600, color: colors.textPrimary }}>{p.user?.name}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>{p.user?.designation || "Staff"}</div>
                        </td>
                        <td style={{ padding: "14px 18px" }}>₹{(p.baseSalaryPaise / 100).toLocaleString("en-IN")}</td>
                        <td style={{ padding: "14px 18px", color: "#059669" }}>+₹{(p.allowancesPaise / 100).toLocaleString("en-IN")}</td>
                        <td style={{ padding: "14px 18px", color: colors.accent }}>+₹{(p.overtimePayPaise / 100).toLocaleString("en-IN")}</td>
                        <td style={{ padding: "14px 18px", color: "#DC2626" }}>-₹{(p.deductionsPaise / 100).toLocaleString("en-IN")}</td>
                        <td style={{ padding: "14px 18px", fontWeight: 700, fontSize: "14px", color: colors.textPrimary }}>
                          ₹{(p.netPayPaise / 100).toLocaleString("en-IN")}
                        </td>
                        <td style={{ padding: "14px 18px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: "4px",
                              backgroundColor: p.status === "PAID" ? "#ECFDF5" : "#FEF3C7",
                              color: p.status === "PAID" ? "#059669" : "#D97706",
                            }}
                          >
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {(data?.payrolls || []).length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ textAlign: "center", padding: "40px", color: colors.textMuted }}>
                          No payroll generated for {selectedMonth}. Click "Compute & Generate Pay Slips" above.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ───────────── TAB 5: FIELD EXECUTIVES & LOGISTICS ───────────── */}
        {activeTab === "field" && (
          <div>
            <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary, marginBottom: "14px" }}>
              Mobile Van Drivers, Delivery Runners & Corporate Sales Executives
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px" }}>
              {(data?.fieldExecutives || []).map((exec: any) => (
                <div
                  key={exec.id}
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "10px",
                    border: `1px solid ${colors.border}`,
                    padding: "18px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                    <div style={{ fontWeight: 700, fontSize: "15px", color: colors.textPrimary }}>{exec.name}</div>
                    <span style={{ fontSize: "10px", fontWeight: 700, padding: "2px 8px", borderRadius: "4px", backgroundColor: "#ECFDF5", color: "#059669" }}>
                      ON ROUTE
                    </span>
                  </div>
                  <div style={{ fontSize: "12px", color: colors.textSecondary, marginBottom: "4px" }}>
                    {exec.designation} · <span style={{ fontFamily: "monospace" }}>{exec.mobile}</span>
                  </div>
                  <div style={{ marginTop: "12px", padding: "10px", borderRadius: "8px", backgroundColor: colors.cardSubtle, border: `1px solid ${colors.borderSubtle}` }}>
                    <div style={{ fontSize: "11px", color: colors.textMuted }}>Current Route / Client Stop:</div>
                    <div style={{ fontSize: "12px", fontWeight: 600, color: colors.accent, marginTop: "2px" }}>
                      {exec.lastActiveLocation}
                    </div>
                  </div>
                </div>
              ))}
              {(data?.fieldExecutives || []).length === 0 && (
                <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "40px", backgroundColor: colors.card, borderRadius: "10px", color: colors.textMuted }}>
                  No field logistics executives currently flagged. Add staff with Department: LOGISTICS or SALES.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── ADD EMPLOYEE MODAL ─── */}
        {showAddModal && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0, 0, 0, 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "20px" }}>
            <div role="dialog" aria-modal="true" aria-label="Add New Staff Member" style={{ backgroundColor: colors.card, borderRadius: "8px", border: `1px solid ${colors.border}`, padding: "24px", width: "100%", maxWidth: "540px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>Add New Staff Member</h3>
                <button type="button" aria-label="Close modal" onClick={() => setShowAddModal(false)} style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer", minWidth: "36px", minHeight: "36px", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icons.Close size={18} /></button>
              </div>

              <form onSubmit={handleAddEmployee}>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Staff Full Name *</label>
                      <input required value={newEmployee.name} onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })} placeholder="e.g. Anandha Kumar" style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }} />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Mobile Number *</label>
                      <input required value={newEmployee.mobile} onChange={(e) => setNewEmployee({ ...newEmployee, mobile: e.target.value })} placeholder="e.g. 9843012345" style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }} />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Email Address</label>
                      <input type="email" value={newEmployee.email} onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })} placeholder="anand@fabricare.in" style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }} />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Department</label>
                      <select value={newEmployee.department} onChange={(e) => setNewEmployee({ ...newEmployee, department: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}>
                        <option value="PICKUP_POINT">Pickup Point / Store Counter</option>
                        <option value="PLANT">Central Factory / Plant Floor</option>
                        <option value="LOGISTICS">Logistics & Van Drivers</option>
                        <option value="SALES">B2B Field Corporate Sales</option>
                        <option value="ADMIN">HQ & Management</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Designation</label>
                      <input value={newEmployee.designation} onChange={(e) => setNewEmployee({ ...newEmployee, designation: e.target.value })} placeholder="e.g. Lead Dry Cleaner" style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }} />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Base Monthly Salary (₹)</label>
                      <input type="number" required value={newEmployee.baseSalaryRupees} onChange={(e) => setNewEmployee({ ...newEmployee, baseSalaryRupees: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }} />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Primary Branch Location *</label>
                      <select required value={newEmployee.locationId} onChange={(e) => setNewEmployee({ ...newEmployee, locationId: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}>
                        <option value="">-- Select Branch Location --</option>
                        {(data?.locations || []).map((l: any) => (
                          <option key={l.id} value={l.id}>{l.name || l.code}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>System Access Role</label>
                      <select value={newEmployee.roleId} onChange={(e) => setNewEmployee({ ...newEmployee, roleId: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}>
                        {(data?.roles || []).map((r: any) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Branch Terminal Login PIN (4 digits)</label>
                    <input maxLength={6} value={newEmployee.pinCode} onChange={(e) => setNewEmployee({ ...newEmployee, pinCode: e.target.value })} placeholder="1234" style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box", fontFamily: "monospace" }} />
                    <span style={{ fontSize: "11px", color: colors.textMuted }}>Used by the staff member for direct 1-tap branch terminal login.</span>
                  </div>
                </div>

                <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button type="button" onClick={() => setShowAddModal(false)} style={{ padding: "8px 14px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.card, color: colors.textSecondary, fontSize: "13px", cursor: "pointer" }}>Cancel</button>
                  <button type="submit" disabled={isSubmitting} style={{ padding: "8px 18px", borderRadius: "6px", backgroundColor: colors.accent, color: "#FFFFFF", border: "none", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>{isSubmitting ? "Saving..." : "+ Register Employee"}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ─── EDIT EMPLOYEE MODAL ─── */}
        {editEmployee && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0, 0, 0, 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "20px" }}>
            <div style={{ backgroundColor: colors.card, borderRadius: "12px", border: `1px solid ${colors.border}`, padding: "24px", width: "100%", maxWidth: "560px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>Edit Staff Profile & Credentials: {editEmployee.name}</h3>
                <button onClick={() => setEditEmployee(null)} style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer" }}><Icons.Close size={18} /></button>
              </div>

              <form onSubmit={handleEditEmployee}>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Staff Full Name *</label>
                      <input required value={editEmployee.name} onChange={(e) => setEditEmployee({ ...editEmployee, name: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }} />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Mobile Number (Login ID) *</label>
                      <input required value={editEmployee.mobile} onChange={(e) => setEditEmployee({ ...editEmployee, mobile: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }} />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Email Address</label>
                      <input value={editEmployee.email || ""} onChange={(e) => setEditEmployee({ ...editEmployee, email: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }} />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Department</label>
                      <select value={editEmployee.department || "PICKUP_POINT"} onChange={(e) => setEditEmployee({ ...editEmployee, department: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}>
                        <option value="PICKUP_POINT">Pickup Point / Store Counter</option>
                        <option value="PLANT">Central Factory / Plant Floor</option>
                        <option value="LOGISTICS">Logistics & Van Drivers</option>
                        <option value="SALES">B2B Field Corporate Sales</option>
                        <option value="ADMIN">HQ & Management</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Designation</label>
                      <input value={editEmployee.designation || ""} onChange={(e) => setEditEmployee({ ...editEmployee, designation: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }} />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Monthly Salary (₹)</label>
                      <input type="number" value={editEmployee.baseSalaryRupees} onChange={(e) => setEditEmployee({ ...editEmployee, baseSalaryRupees: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }} />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Assigned Branch Location *</label>
                      <select value={editEmployee.locationId || ""} onChange={(e) => setEditEmployee({ ...editEmployee, locationId: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}>
                        <option value="">-- Unassigned / HQ Global --</option>
                        {(data?.locations || []).map((l: any) => (
                          <option key={l.id} value={l.id}>{l.name || l.code}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>System Access Role</label>
                      <select value={editEmployee.roleId || ""} onChange={(e) => setEditEmployee({ ...editEmployee, roleId: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}>
                        {(data?.roles || []).map((r: any) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Branch Terminal Login PIN</label>
                    <input maxLength={6} value={editEmployee.pinCode || ""} onChange={(e) => setEditEmployee({ ...editEmployee, pinCode: e.target.value })} placeholder="1234" style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box", fontFamily: "monospace" }} />
                    <span style={{ fontSize: "11px", color: colors.textMuted }}>Super Admin can reset or edit this PIN anytime for quick branch terminal access.</span>
                  </div>
                </div>

                <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button type="button" onClick={() => setEditEmployee(null)} style={{ padding: "8px 14px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.card, color: colors.textSecondary, fontSize: "13px", cursor: "pointer" }}>Cancel</button>
                  <button type="submit" disabled={isSubmitting} style={{ padding: "8px 18px", borderRadius: "6px", backgroundColor: colors.accent, color: "#FFFFFF", border: "none", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>Save Profile & Credentials</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ─── TERMINATE EMPLOYEE MODAL ─── */}
        {terminateEmployee && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0, 0, 0, 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "20px" }}>
            <div style={{ backgroundColor: colors.card, borderRadius: "12px", border: "1px solid #DC2626", padding: "24px", width: "100%", maxWidth: "480px" }}>
              <h3 style={{ margin: "0 0 10px", fontSize: "16px", fontWeight: 700, color: "#DC2626" }}>
                Confirm Staff Separation: {terminateEmployee.name}
              </h3>
              <p style={{ margin: "0 0 16px", fontSize: "13px", color: colors.textSecondary }}>
                This will immediately revoke system permissions, deboard the staff member from shift rosters, and archive their employment profile.
              </p>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Separation Reason / Termination Note *</label>
                <select value={terminateReason} onChange={(e) => setTerminateReason(e.target.value)} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}>
                  <option value="Resignation - Voluntary Career Transition">Resignation - Voluntary Career Transition</option>
                  <option value="Contract Completion / End of Seasonal Tenure">Contract Completion / End of Seasonal Tenure</option>
                  <option value="Administrative Separation - Performance Disciplinary">Administrative Separation - Performance Disciplinary</option>
                  <option value="Absconding / Job Abandonment">Absconding / Job Abandonment</option>
                </select>
              </div>

              <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button type="button" onClick={() => setTerminateEmployee(null)} style={{ padding: "8px 14px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.card, color: colors.textSecondary, fontSize: "13px", cursor: "pointer" }}>Cancel</button>
                <button type="button" disabled={isSubmitting} onClick={handleTerminateEmployee} style={{ padding: "8px 18px", borderRadius: "6px", backgroundColor: "#DC2626", color: "#FFFFFF", border: "none", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>Confirm Termination</button>
              </div>
            </div>
          </div>
        )}

        {/* ─── ASSIGN SHIFT MODAL ─── */}
        {showShiftModal && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0, 0, 0, 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "20px" }}>
            <div style={{ backgroundColor: colors.card, borderRadius: "12px", border: `1px solid ${colors.border}`, padding: "24px", width: "100%", maxWidth: "480px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>Assign Shift Roster</h3>
                <button onClick={() => setShowShiftModal(false)} style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer" }}><Icons.Close size={18} /></button>
              </div>

              <form onSubmit={handleAssignShift}>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Select Staff Member</label>
                    <select value={shiftForm.userId} onChange={(e) => setShiftForm({ ...shiftForm, userId: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}>
                      {users.map((u: any) => (<option key={u.id} value={u.id}>{u.name} ({u.designation || "Staff"})</option>))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Branch / Factory Location</label>
                    <select value={shiftForm.locationId} onChange={(e) => setShiftForm({ ...shiftForm, locationId: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}>
                      {(data?.locations || []).map((l: any) => (<option key={l.id} value={l.id}>{l.name || l.code}</option>))}
                    </select>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Start Time (IST)</label>
                      <input type="time" value={shiftForm.startTime} onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }} />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>End Time (IST)</label>
                      <input type="time" value={shiftForm.endTime} onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }} />
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button type="button" onClick={() => setShowShiftModal(false)} style={{ padding: "8px 14px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.card, color: colors.textSecondary, fontSize: "13px", cursor: "pointer" }}>Cancel</button>
                  <button type="submit" disabled={isSubmitting} style={{ padding: "8px 18px", borderRadius: "6px", backgroundColor: colors.accent, color: "#FFFFFF", border: "none", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>Save Shift Roster</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ─── APPLY LEAVE MODAL ─── */}
        {showLeaveModal && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0, 0, 0, 0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "20px" }}>
            <div style={{ backgroundColor: colors.card, borderRadius: "12px", border: `1px solid ${colors.border}`, padding: "24px", width: "100%", maxWidth: "480px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>Submit Staff Leave Request</h3>
                <button onClick={() => setShowLeaveModal(false)} style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer" }}><Icons.Close size={18} /></button>
              </div>

              <form onSubmit={async (e) => {
                e.preventDefault();
                setIsSubmitting(true);
                try {
                  const res = await fetch("/api/admin/hrm", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "apply_leave", payload: leaveForm }),
                  });
                  if (res.ok) {
                    setNotice({ text: "Leave request submitted for managerial review.", error: false });
                    setShowLeaveModal(false);
                    await loadHrmData();
                  }
                } finally {
                  setIsSubmitting(false);
                  setTimeout(() => setNotice(null), 3000);
                }
              }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Staff Member</label>
                    <select value={leaveForm.userId} onChange={(e) => setLeaveForm({ ...leaveForm, userId: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}>
                      {users.map((u: any) => (<option key={u.id} value={u.id}>{u.name}</option>))}
                    </select>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Leave Type</label>
                      <select value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}>
                        <option value="CASUAL">Casual Leave (CL)</option>
                        <option value="SICK">Medical / Sick Leave (SL)</option>
                        <option value="ANNUAL">Annual Earned Leave (EL)</option>
                        <option value="UNPAID">Leave Without Pay (LWP)</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Days Count</label>
                      <input type="number" min="0.5" step="0.5" value={leaveForm.daysCount} onChange={(e) => setLeaveForm({ ...leaveForm, daysCount: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }} />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Reason</label>
                    <input value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} placeholder="Reason for leave..." style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }} />
                  </div>
                </div>

                <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button type="button" onClick={() => setShowLeaveModal(false)} style={{ padding: "8px 14px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.card, color: colors.textSecondary, fontSize: "13px", cursor: "pointer" }}>Cancel</button>
                  <button type="submit" disabled={isSubmitting} style={{ padding: "8px 18px", borderRadius: "6px", backgroundColor: colors.accent, color: "#FFFFFF", border: "none", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>Submit Leave</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
      {/* RESET PASSWORD MODAL */}
      {resetPwEmployee && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", zIndex: 1000 }}>
          <div style={{ backgroundColor: colors.card, borderRadius: "8px", border: `1px solid ${colors.border}`, padding: "24px", width: "100%", maxWidth: "400px" }}>
            <h3 style={{ margin: "0 0 8px", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
              Set Password: {resetPwEmployee.name}
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: "12px", color: colors.textSecondary }}>
              {resetPwEmployee.email || resetPwEmployee.mobile}
            </p>
            <input
              type="password"
              placeholder="New password (min 6 chars)"
              value={resetPwValue}
              onChange={(e) => setResetPwValue(e.target.value)}
              style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", boxSizing: "border-box", marginBottom: "16px" }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setResetPwEmployee(null)}
                style={{ padding: "8px 14px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.cardSubtle, color: colors.textPrimary, fontSize: "13px", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetPwLoading || resetPwValue.length < 6}
                onClick={async () => {
                  setResetPwLoading(true);
                  try {
                    const res = await fetch("/api/auth/reset-password", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ userId: resetPwEmployee.id, newPassword: resetPwValue }),
                    });
                    const d = await res.json();
                    if (res.ok) {
                      setNotice({ text: `Password updated for ${resetPwEmployee.name}`, error: false });
                      setResetPwEmployee(null);
                    } else {
                      setNotice({ text: d.error || "Failed to set password", error: true });
                    }
                  } catch {
                    setNotice({ text: "Network error setting password", error: true });
                  } finally {
                    setResetPwLoading(false);
                  }
                }}
                style={{ padding: "8px 14px", borderRadius: "6px", border: "none", backgroundColor: colors.accent, color: "#FFFFFF", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}
              >
                {resetPwLoading ? "Saving..." : "Save Password"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
