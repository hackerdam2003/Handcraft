import { NextResponse } from "next/server";

let cachedToken: string | null = null;
let tokenFetchedAt = 0;

async function getShiprocketToken() {
  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;
  if (!email || !password) {
    throw new Error("SHIPROCKET_NOT_CONFIGURED");
  }
  if (cachedToken && Date.now() - tokenFetchedAt < 6 * 60 * 60 * 1000) {
    return cachedToken;
  }
  const res = await fetch("https://apiv2.shiprocket.in/v1/external/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!data?.token) {
    throw new Error(data?.message || "Shiprocket authentication failed");
  }
  cachedToken = data.token;
  tokenFetchedAt = Date.now();
  return cachedToken;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, awb } = body || {};

    if (action === "track") {
      if (!awb) {
        return NextResponse.json({ ok: false, error: "AWB tracking code is required." }, { status: 400 });
      }
      const token = await getShiprocketToken();
      const res = await fetch(`https://apiv2.shiprocket.in/v1/external/courier/track/awb/${encodeURIComponent(awb)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const td = data?.tracking_data;
      return NextResponse.json({
        ok: true,
        currentStatus: td?.shipment_track?.[0]?.current_status || "In Transit",
        etd: td?.etd || null,
        trackUrl: td?.track_url || `https://shiprocket.co/tracking/${awb}`,
        scans: (td?.shipment_track_activities || []).slice(0, 12).map((a: any) => ({
          status: a["sr-status-label"] || a.activity || "Update",
          location: a.location || "",
          at: a.date || "",
        })),
      });
    }

    return NextResponse.json({ ok: false, error: "Unsupported Shiprocket action." }, { status: 400 });
  } catch (err: any) {
    if (err?.message === "SHIPROCKET_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          ok: false,
          notConfigured: true,
          error: "Shiprocket API credentials (SHIPROCKET_EMAIL & SHIPROCKET_PASSWORD) are not yet added in Cloudflare Workers Environment Variables.",
        },
        { status: 200 }
      );
    }
    return NextResponse.json({ ok: false, error: err?.message || "Shiprocket request failed." }, { status: 500 });
  }
}
