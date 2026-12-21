import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          ok: false,
          notConfigured: true,
          error:
            "Razorpay keys (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET) are not added in Cloudflare Workers Secrets yet. Use Direct UPI or COD, or add Razorpay keys in Cloudflare Settings.",
        },
        { status: 200 }
      );
    }

    const body = await req.json();
    const amountInr = Math.max(1, Math.round(Number(body?.amount || 0)));
    const receipt = String(body?.receipt || `wc_${Date.now()}`).slice(0, 40);

    const authHeader = "Basic " + btoa(`${keyId}:${keySecret}`);
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountInr * 100,
        currency: "INR",
        receipt,
        notes: body?.notes || {},
      }),
    });

    const data = await res.json();
    if (!res.ok || !data?.id) {
      return NextResponse.json(
        { ok: false, error: data?.error?.description || "Could not initialize Razorpay order." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      orderId: data.id,
      amount: data.amount,
      currency: data.currency || "INR",
      keyId,
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || "Razorpay order failed." }, { status: 500 });
  }
}
