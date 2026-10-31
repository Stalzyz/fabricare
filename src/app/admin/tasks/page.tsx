"use client";

import React, { useState, useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface EmployeeTaskItem {
  id: string;
  title: string;
  description: string | null;
  category: string;
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  dueDate: string | null;
  completedAt: string | null;
  proofPhotoUrl: string | null;
  managerNotes: string | null;
  assignedTo: { id: string; name: string; email: string | null } | null;
  location: { id: string; name: string; code: string; locationType?: string } | null;
}

interface LocationOption {
  id: string;
  name: string;
  code: string;
}

interface StaffOption {
  id: string;
  name: string;
  email: string | null;
}

export default function EmployeeTasksPage() {
  const { colors, isDarkMode } = useTheme();

  const [tasks, setTasks] = useState<EmployeeTaskItem[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Filters
  const [selectedLocation, setSelectedLocation] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedPriority, setSelectedPriority] = useState("ALL");

  // New Task Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newCategory, setNewCategory] = useState("SOP_OPENING");
  const [newPriority, setNewPriority] = useState<"CRITICAL" | "HIGH" | "MEDIUM" | "LOW">("HIGH");
  const [newLocationId, setNewLocationId] = useState("");
  const [newAssignedToId, setNewAssignedToId] = useState("");
  const [newDueDate, setNewDueDate] = useState("");

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedLocation !== "ALL") params.append("locationId", selectedLocation);
      if (selectedStatus !== "ALL") params.append("status", selectedStatus);
      if (selectedPriority !== "ALL") params.append("priority", selectedPriority);

      const res = await fetch(`/api/admin/tasks?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks || []);
        setLocations(data.locations || []);
        setStaffMembers(data.staffMembers || []);
      }
    } catch (err) {
      console.error("Failed to load tasks:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [selectedLocation, selectedStatus, selectedPriority]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      setActionLoading(true);
      const res = await fetch("/api/admin/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_task",
          title: newTitle,
          description: newDescription,
          category: newCategory,
          priority: newPriority,
          locationId: newLocationId || undefined,
          assignedToId: newAssignedToId || undefined,
          dueDate: newDueDate || undefined,
        }),
      });

      if (res.ok) {
        setShowCreateModal(false);
        setNewTitle("");
        setNewDescription("");
        setNewCategory("SOP_OPENING");
        setNewPriority("HIGH");
        setNewLocationId("");
        setNewAssignedToId("");
        setNewDueDate("");
        await fetchTasks();
      }
    } catch (err) {
      console.error("Failed to create task:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStatus = async (taskId: string, status: string, proofPhotoUrl?: string) => {
    try {
      setActionLoading(true);
      const res = await fetch("/api/admin/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_task_status",
          taskId,
          status,
          proofPhotoUrl,
        }),
      });

      if (res.ok) {
        await fetchTasks();
      }
    } catch (err) {
      console.error("Failed to update task status:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Are you sure you want to remove this operational task?")) return;
    try {
      setActionLoading(true);
      const res = await fetch("/api/admin/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_task",
          taskId,
        }),
      });
      if (res.ok) {
        await fetchTasks();
      }
    } catch (err) {
      console.error("Failed to delete task:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const pendingCount = tasks.filter((t) => t.status === "PENDING").length;
  const inProgressCount = tasks.filter((t) => t.status === "IN_PROGRESS").length;
  const completedCount = tasks.filter((t) => t.status === "COMPLETED").length;
  const criticalCount = tasks.filter((t) => t.priority === "CRITICAL" && t.status !== "COMPLETED").length;

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case "CRITICAL":
        return {
          bg: isDarkMode ? "rgba(239, 68, 68, 0.15)" : "#FEE2E2",
          color: isDarkMode ? "#FCA5A5" : "#B91C1C",
          border: isDarkMode ? "rgba(239, 68, 68, 0.3)" : "#FCA5A5",
        };
      case "HIGH":
        return {
          bg: isDarkMode ? "rgba(245, 158, 11, 0.15)" : "#FEF3C7",
          color: isDarkMode ? "#FCD34D" : "#B45309",
          border: isDarkMode ? "rgba(245, 158, 11, 0.3)" : "#FDE68A",
        };
      case "MEDIUM":
        return {
          bg: isDarkMode ? "rgba(59, 130, 246, 0.15)" : "#EFF6FF",
          color: isDarkMode ? "#93C5FD" : "#1D4ED8",
          border: isDarkMode ? "rgba(59, 130, 246, 0.3)" : "#BFDBFE",
        };
      default:
        return {
          bg: isDarkMode ? "rgba(107, 114, 128, 0.15)" : "#F3F4F6",
          color: isDarkMode ? "#9CA3AF" : "#4B5563",
          border: isDarkMode ? "rgba(107, 114, 128, 0.3)" : "#E5E7EB",
        };
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return {
          bg: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#ECFDF5",
          color: isDarkMode ? "#6EE7B7" : "#047857",
          border: isDarkMode ? "rgba(16, 185, 129, 0.3)" : "#A7F3D0",
        };
      case "IN_PROGRESS":
        return {
          bg: isDarkMode ? "rgba(59, 130, 246, 0.15)" : "#EFF6FF",
          color: isDarkMode ? "#93C5FD" : "#1D4ED8",
          border: isDarkMode ? "rgba(59, 130, 246, 0.3)" : "#BFDBFE",
        };
      default:
        return {
          bg: isDarkMode ? "rgba(107, 114, 128, 0.15)" : "#F9FAFB",
          color: isDarkMode ? "#9CA3AF" : "#4B5563",
          border: isDarkMode ? "rgba(107, 114, 128, 0.3)" : "#E5E7EB",
        };
    }
  };

  return (
    <AppShell
      breadcrumbs={[
        { label: "Operations", href: "/admin" },
        { label: "Workforce", href: "/admin/tasks" },
        { label: "Task Management" },
      ]}
      headerActions={
        <button
          onClick={() => setShowCreateModal(true)}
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
          <Icons.Plus size={16} />
          Create Task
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
            Employee Tasks & Operational SOPs
          </h1>
          <p
            style={{
              fontSize: "14px",
              color: colors.textSecondary,
              margin: "4px 0 0 0",
            }}
          >
            Standard operating checklists, store opening audits, boiler maintenance, and VIP rework follow-ups.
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
              Total Active Tasks
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: colors.textPrimary,
                marginTop: "6px",
              }}
            >
              {tasks.length}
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
              Critical Attention
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: criticalCount > 0 ? "#DC2626" : colors.textPrimary,
                marginTop: "6px",
              }}
            >
              {criticalCount}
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
              In Progress
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#2563EB",
                marginTop: "6px",
              }}
            >
              {inProgressCount}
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
              Completed
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#059669",
                marginTop: "6px",
              }}
            >
              {completedCount}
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
              <option value="ALL">All Branches & Plants</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.code} - {loc.name}
                </option>
              ))}
            </select>

            {/* Status Selector */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              style={{
                backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                color: colors.textPrimary,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "13px",
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>

            {/* Priority Selector */}
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              style={{
                backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                color: colors.textPrimary,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "13px",
              }}
            >
              <option value="ALL">All Priorities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          <button
            onClick={() => {
              setSelectedLocation("ALL");
              setSelectedStatus("ALL");
              setSelectedPriority("ALL");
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
            Reset Filters
          </button>
        </div>

        {/* Task List */}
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
            Loading operational tasks...
          </div>
        ) : tasks.length === 0 ? (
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
              <Icons.CheckSquare size={36} style={{ opacity: 0.5 }} />
            </div>
            <div style={{ fontSize: "16px", fontWeight: 600, color: colors.textPrimary }}>
              No tasks found
            </div>
            <div style={{ fontSize: "13px", marginTop: "4px" }}>
              No tasks match your selected filter criteria.
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {tasks.map((task) => {
              const pStyle = getPriorityStyle(task.priority);
              const sStyle = getStatusStyle(task.status);

              return (
                <div
                  key={task.id}
                  style={{
                    backgroundColor: colors.card,
                    border: `1px solid ${colors.borderSubtle}`,
                    borderRadius: "8px",
                    padding: "16px 20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: "16px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ flex: 1, minWidth: "260px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: "4px",
                            backgroundColor: pStyle.bg,
                            color: pStyle.color,
                            border: `1px solid ${pStyle.border}`,
                            letterSpacing: "0.03em",
                          }}
                        >
                          {task.priority}
                        </span>

                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: "4px",
                            backgroundColor: sStyle.bg,
                            color: sStyle.color,
                            border: `1px solid ${sStyle.border}`,
                          }}
                        >
                          {task.status.replace("_", " ")}
                        </span>

                        <span
                          style={{
                            fontSize: "11px",
                            color: colors.textMuted,
                            backgroundColor: isDarkMode ? "#1E293B" : "#F3F4F6",
                            padding: "3px 8px",
                            borderRadius: "4px",
                          }}
                        >
                          {task.category.replace("_", " ")}
                        </span>
                      </div>

                      <h3
                        style={{
                          fontSize: "15px",
                          fontWeight: 600,
                          color: colors.textPrimary,
                          margin: "8px 0 4px 0",
                        }}
                      >
                        {task.title}
                      </h3>

                      {task.description && (
                        <p
                          style={{
                            fontSize: "13px",
                            color: colors.textSecondary,
                            margin: 0,
                            lineHeight: 1.5,
                          }}
                        >
                          {task.description}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      {task.status === "PENDING" && (
                        <button
                          onClick={() => handleUpdateStatus(task.id, "IN_PROGRESS")}
                          disabled={actionLoading}
                          style={{
                            backgroundColor: "transparent",
                            color: "#2563EB",
                            border: `1px solid #BFDBFE`,
                            borderRadius: "6px",
                            padding: "6px 12px",
                            fontSize: "12px",
                            fontWeight: 500,
                            cursor: "pointer",
                          }}
                        >
                          Start Task
                        </button>
                      )}

                      {task.status === "IN_PROGRESS" && (
                        <button
                          onClick={() => handleUpdateStatus(task.id, "COMPLETED")}
                          disabled={actionLoading}
                          style={{
                            backgroundColor: "#173D32",
                            color: "#FFFFFF",
                            border: "none",
                            borderRadius: "6px",
                            padding: "6px 12px",
                            fontSize: "12px",
                            fontWeight: 500,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <Icons.Check size={14} />
                          Complete Task
                        </button>
                      )}

                      {task.status === "COMPLETED" && (
                        <span
                          style={{
                            fontSize: "12px",
                            color: "#059669",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Icons.CheckCircle size={16} />
                          Verified Done
                        </span>
                      )}

                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        disabled={actionLoading}
                        style={{
                          backgroundColor: "transparent",
                          color: colors.textMuted,
                          border: "none",
                          padding: "6px",
                          cursor: "pointer",
                          borderRadius: "4px",
                        }}
                        title="Remove Task"
                      >
                        <Icons.Trash size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Metadata Row */}
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "16px",
                      paddingTop: "8px",
                      borderTop: `1px solid ${colors.borderSubtle}`,
                      fontSize: "12px",
                      color: colors.textSecondary,
                    }}
                  >
                    {task.location && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <Icons.MapPin size={14} style={{ color: colors.textMuted }} />
                        {task.location.code} - {task.location.name}
                      </span>
                    )}

                    {task.assignedTo && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <Icons.User size={14} style={{ color: colors.textMuted }} />
                        Assigned: {task.assignedTo.name}
                      </span>
                    )}

                    {task.dueDate && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <Icons.Clock size={14} style={{ color: colors.textMuted }} />
                        Due: {new Date(task.dueDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}

                    {task.proofPhotoUrl && (
                      <a
                        href={task.proofPhotoUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          color: "#2563EB",
                          textDecoration: "none",
                        }}
                      >
                        <Icons.Camera size={14} />
                        View Proof Photo
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Modal: Create Task */}
        {showCreateModal && (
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
                maxWidth: "520px",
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
                  Create Operational Task
                </h2>
                <button
                  onClick={() => setShowCreateModal(false)}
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

              <form onSubmit={handleCreateTask}>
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
                    Task Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Hydrocarbon Boiler Blowdown Inspection"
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
                    Description & SOP Guidelines
                  </label>
                  <textarea
                    rows={3}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Provide checklist instructions, required safety gears, or pass criteria..."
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

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: colors.textSecondary,
                        marginBottom: "6px",
                      }}
                    >
                      Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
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
                      <option value="SOP_OPENING">Store Opening SOP</option>
                      <option value="SOP_CLOSING">Store Closing SOP</option>
                      <option value="MAINTENANCE">Equipment Maintenance</option>
                      <option value="DISPUTE_REWORK">VIP / Dispute Rework</option>
                      <option value="GENERAL">General Operational</option>
                    </select>
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: colors.textSecondary,
                        marginBottom: "6px",
                      }}
                    >
                      Priority Level
                    </label>
                    <select
                      value={newPriority}
                      onChange={(e) =>
                        setNewPriority(e.target.value as "CRITICAL" | "HIGH" | "MEDIUM" | "LOW")
                      }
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
                      <option value="CRITICAL">Critical</option>
                      <option value="HIGH">High</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="LOW">Low</option>
                    </select>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: colors.textSecondary,
                        marginBottom: "6px",
                      }}
                    >
                      Location
                    </label>
                    <select
                      value={newLocationId}
                      onChange={(e) => setNewLocationId(e.target.value)}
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
                      <option value="">Unassigned Location</option>
                      {locations.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.code} - {l.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: colors.textSecondary,
                        marginBottom: "6px",
                      }}
                    >
                      Assign Staff Member
                    </label>
                    <select
                      value={newAssignedToId}
                      onChange={(e) => setNewAssignedToId(e.target.value)}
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
                      <option value="">Unassigned</option>
                      {staffMembers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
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
                    Target Due Date
                  </label>
                  <input
                    type="datetime-local"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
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

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "10px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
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
                    {actionLoading ? "Saving..." : "Create Task"}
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
