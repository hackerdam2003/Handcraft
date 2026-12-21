import { NextResponse } from "next/server";

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function POST(req: Request) {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json({ ok: false, error: "Razorpay secret not configured." }, { status: 500 });
    }

    const body = await req.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body || {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ ok: false, error: "Missing Razorpay payment fields." }, { status: 400 });
    }

    const expected = await hmacSha256Hex(keySecret, `${razorpay_order_id}|${razorpay_payment_id}`);
    if (expected !== razorpay_signature) {
      return NextResponse.json({ ok: false, verified: false, error: "Invalid payment signature." }, { status: 400 });
    }

    return NextResponse.json({ ok: true, verified: true, paymentId: razorpay_payment_id });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || "Verification failed." }, { status: 500 });
  }
}
