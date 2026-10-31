import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { calculateHaversineDistanceMeters } from "../src/lib/geo";

describe("Staff Management Suite: Tasks, Field Sales Geo-Tracking, and Geofenced Attendance", () => {
  it("enforces strict ZERO emojis across all Workforce & Field UI pages and API routes", () => {
    const filesToCheck = [
      path.resolve(__dirname, "../src/app/admin/tasks/page.tsx"),
      path.resolve(__dirname, "../src/app/api/admin/tasks/route.ts"),
      path.resolve(__dirname, "../src/app/admin/marketing/page.tsx"),
      path.resolve(__dirname, "../src/app/api/admin/marketing/route.ts"),
      path.resolve(__dirname, "../src/app/admin/attendance/page.tsx"),
      path.resolve(__dirname, "../src/app/api/admin/attendance/route.ts"),
    ];

    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

    for (const filePath of filesToCheck) {
      const content = fs.readFileSync(filePath, "utf-8");
      expect(content).not.toMatch(emojiRegex);
    }
  });

  it("calculates Haversine distance meters with high geographical accuracy", () => {
    // R.S. Puram Branch: 11.0118 N, 76.9554 E
    const branchLat = 11.0118;
    const branchLng = 76.9554;

    // Point A: ~18 meters away (inside intake counter)
    const pointA = { lat: 11.0119, lng: 76.9555 };
    const distA = calculateHaversineDistanceMeters(branchLat, branchLng, pointA.lat, pointA.lng);
    expect(distA).toBeLessThanOrEqual(150);
    expect(distA).toBeGreaterThanOrEqual(10);

    // Point B: ~2.1 km away (outside store geofence)
    const pointB = { lat: 11.025, lng: 76.97 };
    const distB = calculateHaversineDistanceMeters(branchLat, branchLng, pointB.lat, pointB.lng);
    expect(distB).toBeGreaterThan(150);
    expect(distB).toBeGreaterThan(1500);
  });

  it("evaluates shift 15-minute grace period accurately", () => {
    // 09:00 AM shift start
    const shiftStartHour = 9;
    const graceMinutes = 15;

    const checkTime = (hour: number, minute: number): "PRESENT" | "LATE" => {
      const isLate = hour > shiftStartHour || (hour === shiftStartHour && minute > graceMinutes);
      return isLate ? "LATE" : "PRESENT";
    };

    // 09:05 AM -> within grace -> PRESENT
    expect(checkTime(9, 5)).toBe("PRESENT");
    // 09:14 AM -> within grace -> PRESENT
    expect(checkTime(9, 14)).toBe("PRESENT");
    // 09:15 AM -> exact grace boundary -> PRESENT
    expect(checkTime(9, 15)).toBe("PRESENT");
    // 09:16 AM -> late arrival -> LATE
    expect(checkTime(9, 16)).toBe("LATE");
    // 10:00 AM -> late arrival -> LATE
    expect(checkTime(10, 0)).toBe("LATE");
  });

  it("computes standard work hours and overtime minutes correctly", () => {
    const calculateHours = (checkInIso: string, checkOutIso: string) => {
      const inTime = new Date(checkInIso).getTime();
      const outTime = new Date(checkOutIso).getTime();
      const workMinutes = Math.max(0, Math.round((outTime - inTime) / 60000));
      const overtimeMinutes = Math.max(0, workMinutes - 480); // 8 hours = 480 mins
      return { workMinutes, overtimeMinutes };
    };

    // Normal 8-hour shift (480 mins)
    const normalShift = calculateHours("2026-10-30T09:00:00Z", "2026-10-30T17:00:00Z");
    expect(normalShift.workMinutes).toBe(480);
    expect(normalShift.overtimeMinutes).toBe(0);

    // 10-hour shift with 2 hours overtime (600 mins total, 120 mins OT)
    const overtimeShift = calculateHours("2026-10-30T09:00:00Z", "2026-10-30T19:00:00Z");
    expect(overtimeShift.workMinutes).toBe(600);
    expect(overtimeShift.overtimeMinutes).toBe(120);
  });

  it("handles B2B sales pipeline aggregation and conversion calculations accurately", () => {
    const visits = [
      { clientName: "Taj Vivanta", dealValuePaise: 24000000, visitOutcome: "WON" },
      { clientName: "Le Meridien", dealValuePaise: 36000000, visitOutcome: "PIPELINE" },
      { clientName: "Sabyasachi Studio", dealValuePaise: 18000000, visitOutcome: "WON" },
      { clientName: "Whispering Palms", dealValuePaise: 12000000, visitOutcome: "LOST" },
    ];

    const totalPipelinePaise = visits.reduce((acc, v) => acc + v.dealValuePaise, 0);
    const wonValuePaise = visits
      .filter((v) => v.visitOutcome === "WON")
      .reduce((acc, v) => acc + v.dealValuePaise, 0);

    const winRatio = Math.round(
      (visits.filter((v) => v.visitOutcome === "WON").length / visits.length) * 100
    );

    expect(totalPipelinePaise).toBe(90000000); // ₹9,00,000
    expect(wonValuePaise).toBe(42000000); // ₹4,20,000
    expect(winRatio).toBe(50); // 2 out of 4 = 50%
  });
});
