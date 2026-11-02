"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface CameraBarcodeScannerProps {
  onScan: (tagCode: string) => void;
  availableTags?: { tagCode: string; label?: string }[];
  placeholder?: string;
  autoCloseOnScan?: boolean;
}

export function CameraBarcodeScanner({
  onScan,
  availableTags = [],
  placeholder = "Align Barcode / QR Code within the green frame",
  autoCloseOnScan = false,
}: CameraBarcodeScannerProps) {
  const { colors, isDarkMode } = useTheme();
  const [isActive, setIsActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [hasTorch, setHasTorch] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [lastScannedTag, setLastScannedTag] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<any>(null);

  // Play audio beep on scan
  const playBeep = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch {}
  };

  const handleDetectedTag = (tag: string) => {
    const clean = tag.trim().toUpperCase();
    if (!clean || clean === lastScannedTag) return;
    setLastScannedTag(clean);
    playBeep();
    onScan(clean);

    if (autoCloseOnScan) {
      stopCamera();
    } else {
      setTimeout(() => setLastScannedTag(null), 2000);
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsActive(true);

      // Check torch capability
      const track = stream.getVideoTracks()[0];
      const capabilities: any = track?.getCapabilities?.() || {};
      setHasTorch(!!capabilities.torch);

      // Setup BarcodeDetector scanner loop
      if (typeof window !== "undefined" && "BarcodeDetector" in window) {
        const barcodeDetector = new (window as any).BarcodeDetector({
          formats: ["qr_code", "code_128", "code_39", "ean_13", "upc_a"],
        });

        scanIntervalRef.current = setInterval(async () => {
          if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
            try {
              const barcodes = await barcodeDetector.detect(videoRef.current);
              if (barcodes.length > 0) {
                const rawValue = barcodes[0].rawValue;
                handleDetectedTag(rawValue);
              }
            } catch {}
          }
        }, 300);
      }
    } catch (err: any) {
      console.warn("Camera access error:", err);
      setCameraError(
        err.name === "NotAllowedError"
          ? "Camera permission denied. You can still use the rapid tag bar or USB scanner below."
          : `Camera unavailable: ${err.message || "No webcam detected"}`
      );
      setIsActive(false);
    }
  };

  const stopCamera = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsActive(false);
    setTorchOn(false);
  };

  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    try {
      await (track as any).applyConstraints({
        advanced: [{ torch: !torchOn }],
      });
      setTorchOn(!torchOn);
    } catch {}
  };

  const flipCamera = () => {
    const newMode = facingMode === "environment" ? "user" : "environment";
    setFacingMode(newMode);
    if (isActive) {
      stopCamera();
      setTimeout(startCamera, 200);
    }
  };

  // Hardware Barcode Scanner Keyboard-wedge listener
  useEffect(() => {
    let buffer = "";
    let lastKeyTime = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture when user is actively focused in an input
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      const currentTime = Date.now();
      const char = e.key;

      if (currentTime - lastKeyTime > 100) {
        buffer = "";
      }
      lastKeyTime = currentTime;

      if (char === "Enter" && buffer.length >= 4) {
        handleDetectedTag(buffer);
        buffer = "";
        e.preventDefault();
      } else if (char.length === 1) {
        buffer += char;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      stopCamera();
    };
  }, []);

  return (
    <div
      style={{
        backgroundColor: colors.card,
        borderRadius: "12px",
        border: `1px solid ${colors.border}`,
        padding: "clamp(12px, 2.5vw, 18px)",
        marginBottom: "18px",
        boxSizing: "border-box",
      }}
    >
      {/* Header Banner - Mobile First Responsive */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: "1 1 200px", minWidth: 0 }}>
          <div
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "8px",
              backgroundColor: isDarkMode ? "rgba(45, 212, 191, 0.15)" : "#E6F4EA",
              color: colors.accent,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Icons.Camera size={18} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary, lineHeight: 1.3 }}>
              Floor Barcode & QR Scanner
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, lineHeight: 1.3, marginTop: "2px" }}>
              Webcam QR detector & USB barcode gun
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: "1 1 180px", justifyContent: "flex-end", flexWrap: "wrap" }}>
          {!isActive ? (
            <button
              onClick={startCamera}
              type="button"
              style={{
                width: "100%",
                maxWidth: "260px",
                minHeight: "40px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                padding: "8px 16px",
                borderRadius: "8px",
                backgroundColor: colors.accent,
                color: "#FFFFFF",
                fontSize: "12.5px",
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              <Icons.Camera size={15} />
              <span>Turn On Camera Scanner</span>
            </button>
          ) : (
            <div style={{ display: "flex", gap: "6px", width: "100%", flexWrap: "wrap" }}>
              {hasTorch && (
                <button
                  onClick={toggleTorch}
                  type="button"
                  style={{
                    flex: "1 1 70px",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: torchOn ? colors.accent : colors.cardSubtle,
                    color: torchOn ? "#FFFFFF" : colors.textPrimary,
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                  title="Flashlight"
                >
                  Torch {torchOn ? "ON" : "OFF"}
                </button>
              )}
              <button
                onClick={flipCamera}
                type="button"
                style={{
                  flex: "1 1 75px",
                  padding: "8px 10px",
                  borderRadius: "6px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.cardSubtle,
                  color: colors.textPrimary,
                  fontSize: "12px",
                  cursor: "pointer",
                }}
                title="Switch Camera Front/Back"
              >
                Flip Lens
              </button>
              <button
                onClick={stopCamera}
                type="button"
                style={{
                  flex: "1 1 90px",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: "#DC2626",
                  color: "#FFFFFF",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Stop Camera
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Active Camera Viewfinder */}
      {isActive && (
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "280px",
            borderRadius: "10px",
            overflow: "hidden",
            backgroundColor: "#000000",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />

          {/* Laser Scanning Reticle Overlay */}
          <div
            style={{
              position: "absolute",
              width: "220px",
              height: "140px",
              border: "2px solid #22C55E",
              borderRadius: "8px",
              pointerEvents: "none",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "4px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ width: "12px", height: "12px", borderLeft: "3px solid #22C55E", borderTop: "3px solid #22C55E" }} />
              <div style={{ width: "12px", height: "12px", borderRight: "3px solid #22C55E", borderTop: "3px solid #22C55E" }} />
            </div>

            {/* Pulsing center scan line */}
            <div
              style={{
                height: "2px",
                backgroundColor: "#22C55E",
                animation: "pulse 1.5s infinite",
              }}
            />

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ width: "12px", height: "12px", borderLeft: "3px solid #22C55E", borderBottom: "3px solid #22C55E" }} />
              <div style={{ width: "12px", height: "12px", borderRight: "3px solid #22C55E", borderBottom: "3px solid #22C55E" }} />
            </div>
          </div>

          <div
            style={{
              position: "absolute",
              bottom: "10px",
              backgroundColor: "rgba(0, 0, 0, 0.7)",
              color: "#FFFFFF",
              padding: "4px 12px",
              borderRadius: "20px",
              fontSize: "11px",
              fontWeight: 500,
            }}
          >
            {placeholder}
          </div>
        </div>
      )}

      {cameraError && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: "8px",
            backgroundColor: isDarkMode ? "rgba(220, 38, 38, 0.15)" : "#FEF2F2",
            border: "1px solid #DC2626",
            color: "#DC2626",
            fontSize: "12px",
            marginBottom: "14px",
          }}
        >
          {cameraError}
        </div>
      )}

      {/* Manual Keyboard Input Bar - Mobile First */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (manualInput.trim()) {
            handleDetectedTag(manualInput);
            setManualInput("");
          }
        }}
        style={{
          display: "flex",
          gap: "8px",
          marginBottom: "14px",
          flexWrap: "wrap",
          alignItems: "stretch",
        }}
      >
        <div style={{ position: "relative", flex: "1 1 200px", minWidth: 0 }}>
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Scan or enter Tag Code / Order #..."
            style={{
              width: "100%",
              height: "42px",
              padding: "8px 12px 8px 36px",
              borderRadius: "8px",
              border: `1px solid ${colors.border}`,
              backgroundColor: colors.cardSubtle,
              color: colors.textPrimary,
              fontSize: "16px",
              boxSizing: "border-box",
              fontFamily: "inherit",
              outline: "none",
            }}
          />
          <span style={{ position: "absolute", left: "12px", top: "13px", color: colors.textMuted, pointerEvents: "none", display: "flex" }}>
            <Icons.Search size={15} />
          </span>
        </div>
        <button
          type="submit"
          style={{
            flex: "0 0 auto",
            minWidth: "100px",
            height: "42px",
            padding: "0 18px",
            borderRadius: "8px",
            border: "none",
            backgroundColor: colors.accent,
            color: "#FFFFFF",
            fontSize: "13px",
            fontWeight: 600,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            fontFamily: "inherit",
          }}
        >
          <Icons.Tag size={14} />
          <span>Enter Tag</span>
        </button>
      </form>

      {/* Quick Tag Tap Shortcuts (Available Factory Queue Items) */}
      {availableTags.length > 0 && (
        <div>
          <div style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted, marginBottom: "8px" }}>
            TAP TO SIMULATE BARCODE SCAN ({availableTags.length} GARMENTS IN QUEUE):
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {availableTags.slice(0, 10).map((item) => (
              <button
                key={item.tagCode}
                onClick={() => handleDetectedTag(item.tagCode)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.cardSubtle,
                  color: colors.textPrimary,
                  fontSize: "12px",
                  fontFamily: "monospace",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                <Icons.Tag size={13} />
                <span>{item.tagCode}</span>
                {item.label && <span style={{ color: colors.textMuted, fontSize: "10px" }}>({item.label})</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
