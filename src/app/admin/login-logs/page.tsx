"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface LoginLog {
  id: string;
  action: string;
  ip: string | null;
  createdAt: string;
  after: Record<string, unknown> | null;
  user: {
    id: string;
    name: string;
    email: string | null;
    mobile: string;
  } | null;
}

export default function LoginLogsPage() {
  const { colors } = useTheme();
  const [logs, setLogs] = useState<LoginLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/login-logs")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load login logs");
        }
        setLogs(data.logs || []);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div style={{ padding: "24px", fontFamily: "'Poppins', sans-serif", color: colors.textPrimary }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
          <Icons.Shield size={20} />
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>Login & Security Logs</h1>
        </div>
        <p style={{ margin: "0 0 20px", fontSize: "13px", color: colors.textSecondary }}>
          Recent sign-ins, terminal logins, and password changes/resets (Super Admin only).
        </p>

        {error && (
          <div
            style={{
              padding: "12px 14px",
              borderRadius: "6px",
              border: `1px solid ${colors.danger}`,
              color: colors.danger,
              fontSize: "13px",
              marginBottom: "16px",
            }}
          >
            {error}
          </div>
        )}

        <div
          style={{
            backgroundColor: colors.card,
            border: `1px solid ${colors.border}`,
            borderRadius: "8px",
            overflowX: "auto",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${colors.border}`, textAlign: "left", color: colors.textSecondary }}>
                <th style={{ padding: "12px 16px" }}>Time</th>
                <th style={{ padding: "12px 16px" }}>Action</th>
                <th style={{ padding: "12px 16px" }}>User</th>
                <th style={{ padding: "12px 16px" }}>Email / Mobile</th>
                <th style={{ padding: "12px 16px" }}>IP Address</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ padding: "24px", textAlign: "center", color: colors.textSecondary }}>
                    Loading logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: "24px", textAlign: "center", color: colors.textSecondary }}>
                    No login or password events recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                    <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}>
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td style={{ padding: "12px 16px", fontWeight: 600 }}>{log.action}</td>
                    <td style={{ padding: "12px 16px" }}>{log.user?.name || "Unknown"}</td>
                    <td style={{ padding: "12px 16px", color: colors.textSecondary }}>
                      {log.user?.email || log.user?.mobile || "-"}
                    </td>
                    <td style={{ padding: "12px 16px", color: colors.textSecondary }}>{log.ip || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
