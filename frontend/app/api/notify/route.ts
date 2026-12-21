import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.NOTIFY_FROM_EMAIL || "WishCraft <onboarding@resend.dev>";
    if (!apiKey) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const { to, subject, html } = await req.json();
    if (!to || !subject || !html) {
      return NextResponse.json({ ok: false, error: "Missing email fields" }, { status: 400 });
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: fromEmail, to: Array.isArray(to) ? to : [to], subject, html }),
    });
    const data = await res.json();
    return NextResponse.json({ ok: res.ok, id: data?.id || null });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
