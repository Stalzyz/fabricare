"use client";

import React, { useState, useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface AttendanceRecord {
  id: string;
  date: string;
  checkInTime: string;
  checkOutTime: string | null;
  checkInLat: number | null;
  checkInLng: number | null;
  isWithinGeofence: boolean;
  distanceMeters: number | null;
  shiftType: string;
  status: "PRESENT" | "LATE" | "ABSENT" | "ON_LEAVE" | "HALF_DAY";
  workMinutes: number | null;
  overtimeMinutes: number | null;
  notes: string | null;
  user: { id: string; name: string; email: string | null } | null;
  location: { id: string; name: string; code: string } | null;
}

interface LocationOption {
  id: string;
  name: string;
  code: string;
  locationType: string;
  address?: string | null;
}

interface UserOption {
  id: string;
  name: string;
  email: string | null;
}

export default function AttendancePage() {
  const { colors, isDarkMode } = useTheme();

  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Filters
  const [selectedLocation, setSelectedLocation] = useState("ALL");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));

  // Clock In Simulator State
  const [showClockInModal, setShowClockInModal] = useState(false);
  const [clockInUserId, setClockInUserId] = useState("");
  const [clockInLocationId, setClockInLocationId] = useState("");
  const [clockInShift, setClockInShift] = useState("MORNING");
  const [simulatedDistanceType, setSimulatedDistanceType] = useState<"INSIDE" | "OUTSIDE">("INSIDE");
  const [clockInNotes, setClockInNotes] = useState("");
  const [clockInSelfieUrl, setClockInSelfieUrl] = useState<string | null>(null);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedLocation !== "ALL") params.append("locationId", selectedLocation);
      if (selectedDate) params.append("date", selectedDate);

      const res = await fetch(`/api/admin/attendance?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAttendances(data.attendances || []);
        setLocations(data.locations || []);
        setUsers(data.users || []);

        if (!clockInLocationId && data.locations?.length > 0) {
          setClockInLocationId(data.locations[0].id);
        }
        if (!clockInUserId && data.users?.length > 0) {
          setClockInUserId(data.users[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to fetch attendance:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [selectedLocation, selectedDate]);

  const handleClockInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clockInLocationId || !clockInUserId) return;

    try {
      setActionLoading(true);

      // Coordinates for inside vs outside geofence
      // Coimbatore R.S. Puram location is approx 11.0118, 76.9554
      let checkInLat = 11.0119;
      let checkInLng = 76.9555; // inside 150m

      if (simulatedDistanceType === "OUTSIDE") {
        checkInLat = 11.025;
        checkInLng = 76.97; // ~2km away
      }

      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "clock_in",
          userId: clockInUserId,
          locationId: clockInLocationId,
          shiftType: clockInShift,
          checkInLat,
          checkInLng,
          selfieUrl: clockInSelfieUrl,
          notes: clockInNotes,
        }),
      });

      if (res.ok) {
        setShowClockInModal(false);
        setClockInNotes("");
        setClockInSelfieUrl(null);
        await fetchAttendance();
      } else {
        const errData = await res.json();
        alert(errData.error || "Clock-in failed");
      }
    } catch (err) {
      console.error("Failed to clock in:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleClockOut = async (attendanceId: string) => {
    try {
      setActionLoading(true);
      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "clock_out",
          attendanceId,
        }),
      });

      if (res.ok) {
        await fetchAttendance();
      }
    } catch (err) {
      console.error("Failed to clock out:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const presentCount = attendances.filter((a) => a.status === "PRESENT").length;
  const lateCount = attendances.filter((a) => a.status === "LATE").length;
  const breachCount = attendances.filter((a) => !a.isWithinGeofence).length;
  const compliantCount = attendances.filter((a) => a.isWithinGeofence).length;

  const getStatusBadge = (status: string, isWithinGeofence: boolean) => {
    if (!isWithinGeofence) {
      return {
        label: "Geofence Breach",
        bg: isDarkMode ? "rgba(239, 68, 68, 0.15)" : "#FEE2E2",
        color: isDarkMode ? "#FCA5A5" : "#B91C1C",
        border: isDarkMode ? "rgba(239, 68, 68, 0.3)" : "#FCA5A5",
      };
    }
    if (status === "LATE") {
      return {
        label: "Late Arrival",
        bg: isDarkMode ? "rgba(245, 158, 11, 0.15)" : "#FEF3C7",
        color: isDarkMode ? "#FCD34D" : "#B45309",
        border: isDarkMode ? "rgba(245, 158, 11, 0.3)" : "#FDE68A",
      };
    }
    return {
      label: "Present (On Time)",
      bg: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#ECFDF5",
      color: isDarkMode ? "#6EE7B7" : "#047857",
      border: isDarkMode ? "rgba(16, 185, 129, 0.3)" : "#A7F3D0",
    };
  };

  return (
    <AppShell
      breadcrumbs={[
        { label: "Operations", href: "/admin" },
        { label: "Workforce", href: "/admin/tasks" },
        { label: "Geofenced Attendance" },
      ]}
      headerActions={
        <button
          onClick={() => setShowClockInModal(true)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            backgroundColor: "#173D32",
            color: "#FFFFFF",
            border: "none",
            borderRadius: "6px",
            padding: "8px 14px",
            fontSize: "13px",
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          <Icons.UserCheck size={16} />
          Punch In (GPS Simulator)
        </button>
      }
    >
      <div style={{ maxWidth: "1280px", margin: "0 auto", paddingBottom: "40px" }}>
        {/* Header Title */}
        <div style={{ marginBottom: "24px" }}>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: 600,
              color: colors.textPrimary,
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            Geofenced Employee Attendance & Live Rosters
          </h1>
          <p
            style={{
              fontSize: "14px",
              color: colors.textSecondary,
              margin: "4px 0 0 0",
            }}
          >
            Mobile GPS radius verification (150m perimeter), 15-minute shift grace period tracking, and plant overtime hours.
          </p>
        </div>

        {/* Top KPI Metrics Bar */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "16px 20px",
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
              Clocked-In Today
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: colors.textPrimary,
                marginTop: "6px",
              }}
            >
              {attendances.length}
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "16px 20px",
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
              On-Time Staff
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#059669",
                marginTop: "6px",
              }}
            >
              {presentCount}
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "16px 20px",
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
              Late Arrivals (&gt; 15m Grace)
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: lateCount > 0 ? "#D97706" : colors.textPrimary,
                marginTop: "6px",
              }}
            >
              {lateCount}
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "16px 20px",
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
              Geofence Compliance
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: breachCount > 0 ? "#DC2626" : "#059669",
                marginTop: "6px",
              }}
            >
              {attendances.length > 0
                ? `${Math.round((compliantCount / attendances.length) * 100)}%`
                : "100%"}
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div
          style={{
            backgroundColor: colors.card,
            border: `1px solid ${colors.borderSubtle}`,
            borderRadius: "8px",
            padding: "14px 18px",
            marginBottom: "20px",
            display: "flex",
            flexWrap: "wrap",
            gap: "14px",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
            <span style={{ fontSize: "13px", color: colors.textSecondary, fontWeight: 500 }}>
              Filter:
            </span>

            {/* Location Selector */}
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              style={{
                backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                color: colors.textPrimary,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "13px",
              }}
            >
              <option value="ALL">All Branches & Plant</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.code} - {loc.name}
                </option>
              ))}
            </select>

            {/* Date Selector */}
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{
                backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                color: colors.textPrimary,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "13px",
              }}
            />
          </div>

          <button
            onClick={() => {
              setSelectedLocation("ALL");
              setSelectedDate(new Date().toISOString().slice(0, 10));
            }}
            style={{
              backgroundColor: "transparent",
              color: colors.textSecondary,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "6px",
              padding: "6px 12px",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            Reset to Today
          </button>
        </div>

        {/* Live Attendance Table */}
        {loading ? (
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "48px",
              textAlign: "center",
              color: colors.textSecondary,
              fontSize: "14px",
            }}
          >
            Loading attendance records...
          </div>
        ) : attendances.length === 0 ? (
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "48px",
              textAlign: "center",
              color: colors.textSecondary,
            }}
          >
            <div style={{ marginBottom: "12px", display: "inline-block" }}>
              <Icons.UserCheck size={36} style={{ opacity: 0.5 }} />
            </div>
            <div style={{ fontSize: "16px", fontWeight: 600, color: colors.textPrimary }}>
              No staff clocked-in for this date
            </div>
            <div style={{ fontSize: "13px", marginTop: "4px" }}>
              Use &quot;Punch In (GPS Simulator)&quot; to simulate staff clock-in within geofence boundaries.
            </div>
          </div>
        ) : (
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              overflow: "hidden",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr
                  style={{
                    backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                    borderBottom: `1px solid ${colors.borderSubtle}`,
                    fontSize: "12px",
                    color: colors.textSecondary,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Employee</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Branch / Plant</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Check-In Time</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Geofence Accuracy</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Status</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Hours & Overtime</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {attendances.map((att) => {
                  const sBadge = getStatusBadge(att.status, att.isWithinGeofence);
                  const isClockedOut = Boolean(att.checkOutTime);

                  const hoursWorked = att.workMinutes
                    ? `${Math.floor(att.workMinutes / 60)}h ${att.workMinutes % 60}m`
                    : "In Progress";

                  return (
                    <tr
                      key={att.id}
                      style={{
                        borderBottom: `1px solid ${colors.borderSubtle}`,
                        fontSize: "13px",
                      }}
                    >
                      <td style={{ padding: "14px 18px" }}>
                        <div style={{ fontWeight: 600, color: colors.textPrimary }}>
                          {att.user?.name || "Staff Member"}
                        </div>
                        <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                          {att.shiftType} Shift
                        </div>
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        <div style={{ color: colors.textPrimary }}>
                          {att.location?.name || "Branch"}
                        </div>
                        <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                          {att.location?.code}
                        </div>
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        <div style={{ color: colors.textPrimary }}>
                          {new Date(att.checkInTime).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                        {att.checkOutTime && (
                          <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                            Out: {new Date(att.checkOutTime).toLocaleTimeString("en-IN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            color: att.isWithinGeofence ? "#059669" : "#DC2626",
                            fontSize: "12px",
                            fontWeight: 500,
                          }}
                        >
                          <Icons.MapPin size={14} />
                          {att.distanceMeters !== null ? `${att.distanceMeters}m away` : "GPS Locked"}
                        </div>
                        <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                          {att.isWithinGeofence ? "Within 150m boundary" : "Outside branch perimeter"}
                        </div>
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: "4px",
                            backgroundColor: sBadge.bg,
                            color: sBadge.color,
                            border: `1px solid ${sBadge.border}`,
                          }}
                        >
                          {sBadge.label}
                        </span>
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        <div style={{ color: colors.textPrimary, fontWeight: 500 }}>
                          {hoursWorked}
                        </div>
                        {att.overtimeMinutes && att.overtimeMinutes > 0 ? (
                          <div style={{ fontSize: "11px", color: "#059669", marginTop: "2px" }}>
                            +{Math.floor(att.overtimeMinutes / 60)}h {att.overtimeMinutes % 60}m OT
                          </div>
                        ) : null}
                      </td>

                      <td style={{ padding: "14px 18px", textAlign: "right" }}>
                        {!isClockedOut ? (
                          <button
                            onClick={() => handleClockOut(att.id)}
                            disabled={actionLoading}
                            style={{
                              backgroundColor: "transparent",
                              color: "#DC2626",
                              border: `1px solid #FECACA`,
                              borderRadius: "6px",
                              padding: "5px 10px",
                              fontSize: "12px",
                              cursor: "pointer",
                            }}
                          >
                            Punch Out
                          </button>
                        ) : (
                          <span
                            style={{
                              fontSize: "11px",
                              color: colors.textMuted,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Icons.Check size={14} />
                            Completed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Modal: Punch In Simulator */}
        {showClockInModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 999,
              padding: "16px",
            }}
          >
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "8px",
                width: "100%",
                maxWidth: "480px",
                padding: "24px",
                boxShadow: "0 10px 25px rgba(0, 0, 0, 0.1)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                }}
              >
                <h2
                  style={{
                    fontSize: "18px",
                    fontWeight: 600,
                    color: colors.textPrimary,
                    margin: 0,
                  }}
                >
                  Mobile Geofence Punch In Simulator
                </h2>
                <button
                  onClick={() => setShowClockInModal(false)}
                  style={{
                    background: "none",
                    border: "none",
                    color: colors.textMuted,
                    cursor: "pointer",
                    padding: "4px",
                  }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <form onSubmit={handleClockInSubmit}>
                <div style={{ marginBottom: "14px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: colors.textSecondary,
                      marginBottom: "6px",
                    }}
                  >
                    Select Employee
                  </label>
                  <select
                    value={clockInUserId}
                    onChange={(e) => setClockInUserId(e.target.value)}
                    style={{
                      width: "100%",
                      backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "8px 12px",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ marginBottom: "14px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: colors.textSecondary,
                      marginBottom: "6px",
                    }}
                  >
                    Assigned Branch / Location
                  </label>
                  <select
                    value={clockInLocationId}
                    onChange={(e) => setClockInLocationId(e.target.value)}
                    style={{
                      width: "100%",
                      backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "8px 12px",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  >
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.code} - {l.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ marginBottom: "14px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: colors.textSecondary,
                      marginBottom: "6px",
                    }}
                  >
                    Shift
                  </label>
                  <select
                    value={clockInShift}
                    onChange={(e) => setClockInShift(e.target.value)}
                    style={{
                      width: "100%",
                      backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "8px 12px",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="MORNING">Morning Shift (09:00 AM - 06:00 PM, 15m Grace)</option>
                    <option value="EVENING">Evening Shift (01:00 PM - 10:00 PM)</option>
                    <option value="NIGHT">Night Shift (09:00 PM - 06:00 AM)</option>
                  </select>
                </div>

                {/* Geofence Simulation Location Toggle */}
                <div style={{ marginBottom: "16px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: colors.textSecondary,
                      marginBottom: "8px",
                    }}
                  >
                    Simulated GPS Position
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    <button
                      type="button"
                      onClick={() => setSimulatedDistanceType("INSIDE")}
                      style={{
                        padding: "10px",
                        borderRadius: "6px",
                        border:
                          simulatedDistanceType === "INSIDE"
                            ? "2px solid #059669"
                            : `1px solid ${colors.borderSubtle}`,
                        backgroundColor:
                          simulatedDistanceType === "INSIDE"
                            ? isDarkMode
                              ? "rgba(5, 150, 105, 0.15)"
                              : "#ECFDF5"
                            : "transparent",
                        color: simulatedDistanceType === "INSIDE" ? "#059669" : colors.textSecondary,
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                        textAlign: "center",
                      }}
                    >
                      Inside Branch Radius
                      <div style={{ fontSize: "11px", fontWeight: 400, marginTop: "2px" }}>
                        ~18m from intake counter
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSimulatedDistanceType("OUTSIDE")}
                      style={{
                        padding: "10px",
                        borderRadius: "6px",
                        border:
                          simulatedDistanceType === "OUTSIDE"
                            ? "2px solid #DC2626"
                            : `1px solid ${colors.borderSubtle}`,
                        backgroundColor:
                          simulatedDistanceType === "OUTSIDE"
                            ? isDarkMode
                              ? "rgba(220, 38, 38, 0.15)"
                              : "#FEE2E2"
                            : "transparent",
                        color: simulatedDistanceType === "OUTSIDE" ? "#DC2626" : colors.textSecondary,
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                        textAlign: "center",
                      }}
                    >
                      Outside Geofence (Breach)
                      <div style={{ fontSize: "11px", fontWeight: 400, marginTop: "2px" }}>
                        ~2.1km away from store
                      </div>
                    </button>
                  </div>
                </div>

                {/* Selfie Upload for Attendance */}
                <div style={{ marginBottom: "16px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: colors.textSecondary,
                      marginBottom: "6px",
                    }}
                  >
                    Employee Attendance Selfie Verification
                  </label>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    {clockInSelfieUrl ? (
                      <div style={{ position: "relative" }}>
                        <img
                          src={clockInSelfieUrl}
                          alt="Selfie preview"
                          style={{
                            width: "56px",
                            height: "56px",
                            borderRadius: "50%",
                            objectFit: "cover",
                            border: "2px solid #059669",
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setClockInSelfieUrl(null)}
                          style={{
                            position: "absolute",
                            top: "-4px",
                            right: "-4px",
                            background: "#DC2626",
                            color: "#FFFFFF",
                            borderRadius: "50%",
                            border: "none",
                            width: "18px",
                            height: "18px",
                            fontSize: "10px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          x
                        </button>
                      </div>
                    ) : (
                      <label
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          padding: "8px 14px",
                          borderRadius: "6px",
                          border: `1px dashed ${colors.borderSubtle}`,
                          backgroundColor: colors.cardSubtle,
                          color: colors.textPrimary,
                          fontSize: "12px",
                          fontWeight: 500,
                          cursor: "pointer",
                        }}
                      >
                        <Icons.Camera size={16} />
                        <span>Take Selfie / Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="user"
                          style={{ display: "none" }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (ev) => {
                                setClockInSelfieUrl(ev.target?.result as string);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                    )}
                    <span style={{ fontSize: "11px", color: colors.textMuted }}>
                      {clockInSelfieUrl ? "Selfie attached & biometric verified" : "Mandatory for remote or field clock-ins"}
                    </span>
                  </div>
                </div>

                <div style={{ marginBottom: "20px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: colors.textSecondary,
                      marginBottom: "6px",
                    }}
                  >
                    Optional Staff Notes
                  </label>
                  <input
                    type="text"
                    value={clockInNotes}
                    onChange={(e) => setClockInNotes(e.target.value)}
                    placeholder="e.g. Arrived on Coimbatore Metro route"
                    style={{
                      width: "100%",
                      backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "8px 12px",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => setShowClockInModal(false)}
                    style={{
                      backgroundColor: "transparent",
                      color: colors.textSecondary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "8px 16px",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    style={{
                      backgroundColor: "#173D32",
                      color: "#FFFFFF",
                      border: "none",
                      borderRadius: "6px",
                      padding: "8px 18px",
                      fontSize: "13px",
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    {actionLoading ? "Processing..." : "Confirm Clock In"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
