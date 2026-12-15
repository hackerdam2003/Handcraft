"use client";
import { useState } from "react";

export interface GpsResult {
  lat: number;
  lng: number;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export default function GpsLocationPicker({
  lat,
  lng,
  onDetected,
  label = "Detect Live GPS Location",
}: {
  lat: number | null;
  lng: number | null;
  onDetected: (data: GpsResult) => void;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  function detectLocation() {
    if (!navigator.geolocation) {
      setStatus("GPS is not supported on this browser.");
      return;
    }
    setBusy(true);
    setStatus("Getting live GPS coordinates...");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const latitude = Number(pos.coords.latitude.toFixed(6));
        const longitude = Number(pos.coords.longitude.toFixed(6));
        let address = "";
        let city = "";
        let state = "";
        let pincode = "";

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );
          if (res.ok) {
            const data = await res.json();
            const a = data.address || {};
            city = a.city || a.town || a.village || a.county || "";
            state = a.state || "";
            pincode = (a.postcode || "").replace(/\D/g, "").slice(0, 6);
            address = data.display_name || "";
          }
        } catch {
          // Coordinates still saved even if reverse-geocode is unavailable
        }

        onDetected({ lat: latitude, lng: longitude, address, city, state, pincode });
        setStatus(`GPS locked (${latitude}, ${longitude})`);
        setBusy(false);
      },
      () => {
        setStatus("Location permission denied. Please allow GPS or enter address manually.");
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }

  return (
    <div className="rounded-2xl border border-white/90 bg-white/75 p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#3f2c4d]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 accent-text">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>GPS Location (Private — Courier & Verification Only)</span>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={detectLocation}
          className="sakura-btn rounded-full px-4 py-1.5 text-xs font-bold disabled:opacity-60"
        >
          {busy ? "Detecting..." : label}
        </button>
      </div>
      {lat !== null && lng !== null && (
        <p className="text-[11px] font-semibold text-emerald-700">
          ✓ Live GPS Saved: {lat}, {lng}
        </p>
      )}
      {status && <p className="text-[11px] text-[#655273]">{status}</p>}
    </div>
  );
}
