"use client";
import { useEffect, useRef, useState } from "react";

export interface GpsResult {
  lat: number;
  lng: number;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

interface PlaceSuggestion {
  id: string;
  label: string;
  lat: number;
  lng: number;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

async function lookupIndianPincode(areaOrCity: string, stateHint: string): Promise<string> {
  const q = (areaOrCity || "").trim();
  if (!q) return "";
  try {
    const res = await fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(q)}`);
    if (!res.ok) return "";
    const json = await res.json();
    const list = json?.[0]?.PostOffice;
    if (!Array.isArray(list) || list.length === 0) return "";
    const st = (stateHint || "").toLowerCase();
    const matched = st
      ? list.find((p: any) => String(p.State || "").toLowerCase().includes(st)) || list[0]
      : list[0];
    return String(matched?.Pincode || "").replace(/\D/g, "").slice(0, 6);
  } catch {
    return "";
  }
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
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [showList, setShowList] = useState(false);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    const q = query.trim();
    if (timerRef.current) clearTimeout(timerRef.current);

    if (q.length < 3) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    timerRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const results: PlaceSuggestion[] = [];

        // If user typed a 6-digit Indian pincode, query India Post API directly
        if (/^\d{6}$/.test(q)) {
          const pinRes = await fetch(`https://api.postalpincode.in/pincode/${q}`);
          if (pinRes.ok) {
            const pinJson = await pinRes.json();
            const offices = pinJson?.[0]?.PostOffice;
            if (Array.isArray(offices)) {
              offices.slice(0, 5).forEach((po: any, idx: number) => {
                results.push({
                  id: `pin-${idx}-${po.Name}`,
                  label: `${po.Name}, ${po.District}, ${po.State} - ${q}`,
                  lat: lat ?? 0,
                  lng: lng ?? 0,
                  address: `${po.Name}, ${po.Block && po.Block !== "NA" ? po.Block : po.District}`,
                  city: po.District || po.Name || "",
                  state: po.State || "",
                  pincode: q,
                });
              });
            }
          }
        }

        // Google Maps-style live place search across India (free OpenStreetMap Nominatim)
        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=5&q=${encodeURIComponent(q)}`
        );
        if (nomRes.ok) {
          const data = await nomRes.json();
          if (Array.isArray(data)) {
            data.forEach((item: any) => {
              const a = item.address || {};
              const city = a.city || a.town || a.village || a.state_district || a.county || "";
              const state = a.state || "";
              const pincode = String(a.postcode || "").replace(/\D/g, "").slice(0, 6);
              const shortAddr = [a.house_number, a.road, a.neighbourhood, a.suburb, a.residential]
                .filter(Boolean)
                .join(", ");
              results.push({
                id: String(item.place_id),
                label: item.display_name,
                lat: Number(Number(item.lat).toFixed(6)),
                lng: Number(Number(item.lon).toFixed(6)),
                address: shortAddr || item.display_name,
                city,
                state,
                pincode,
              });
            });
          }
        }

        setSuggestions(results.slice(0, 6));
        setShowList(true);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query]);

  async function pickSuggestion(s: PlaceSuggestion) {
    setQuery(s.label);
    setShowList(false);
    let finalPin = s.pincode;
    if (!finalPin && (s.city || s.address)) {
      finalPin = await lookupIndianPincode(s.city || s.address.split(",")[0], s.state);
    }
    onDetected({
      lat: s.lat,
      lng: s.lng,
      address: s.address,
      city: s.city,
      state: s.state,
      pincode: finalPin,
    });
    setStatus(finalPin ? `✓ Location & Pincode (${finalPin}) selected` : "✓ Location selected");
  }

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
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${latitude}&lon=${longitude}`
          );
          if (res.ok) {
            const data = await res.json();
            const a = data.address || {};
            city = a.city || a.town || a.village || a.state_district || a.county || "";
            state = a.state || "";
            pincode = String(a.postcode || "").replace(/\D/g, "").slice(0, 6);
            const parts = [a.house_number, a.road, a.neighbourhood, a.suburb].filter(Boolean);
            address = parts.length > 0 ? parts.join(", ") : data.display_name || "";

            // Smart fallback for Indian Pincode when Nominatim omits postcode
            if (!pincode) {
              const areaHint = a.suburb || a.neighbourhood || a.village || a.town || city;
              pincode = await lookupIndianPincode(areaHint, state);
              if (!pincode && city && city !== areaHint) {
                pincode = await lookupIndianPincode(city, state);
              }
            }
          }
        } catch {
          // Coordinates still saved even if reverse-geocode is unavailable
        }

        onDetected({ lat: latitude, lng: longitude, address, city, state, pincode });
        setStatus(
          pincode
            ? `✓ GPS & Pincode (${pincode}) detected`
            : `✓ GPS locked (${latitude}, ${longitude}) — please verify pincode`
        );
        setBusy(false);
      },
      () => {
        setStatus("Location permission denied. You can search your area below instead.");
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }

  return (
    <div className="rounded-2xl border border-[#f1e6ee] bg-[#fcf9fb] p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#3f2c4d]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 accent-text">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>Search Area or Detect GPS (Private)</span>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={detectLocation}
          className="sakura-btn rounded-full px-4 py-1.5 text-xs font-extrabold disabled:opacity-60"
        >
          {busy ? "Detecting..." : label}
        </button>
      </div>

      {/* Google Maps-style Live Location Autocomplete */}
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowList(true);
          }}
          onFocus={() => suggestions.length > 0 && setShowList(true)}
          placeholder="Type colony, area, city or 6-digit pincode..."
          className="sakura-input w-full rounded-xl px-3.5 py-2 text-xs bg-white"
        />
        {searching && (
          <span className="absolute right-3 top-2.5 text-[10px] font-bold accent-text">Searching...</span>
        )}
        {showList && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-2xl border border-[#f1e6ee] bg-white shadow-xl divide-y divide-[#f7eff4]">
            {suggestions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => pickSuggestion(s)}
                className="w-full text-left px-3.5 py-2.5 hover:bg-[#fff0f6] transition"
              >
                <div className="text-xs font-bold text-[#1b1421] line-clamp-2">{s.label}</div>
                {(s.city || s.pincode) && (
                  <div className="text-[10px] font-extrabold accent-text mt-0.5">
                    {[s.city, s.state, s.pincode].filter(Boolean).join(" • ")}
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {lat !== null && lng !== null && lat !== 0 && lng !== 0 && (
        <p className="text-[11px] font-semibold text-emerald-700">
          ✓ Live GPS Saved: {lat}, {lng}
        </p>
      )}
      {status && <p className="text-[11px] font-semibold text-[#655273]">{status}</p>}
    </div>
  );
}
