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
    const { action } = body || {};

    if (action === "rate") {
      const pickup = String(body.pickupPincode || "492001").replace(/\D/g, "");
      const delivery = String(body.deliveryPincode || "").replace(/\D/g, "");
      const weightKg = Math.max(0.5, Number(body.weightGrams || 500) / 1000);
      const cod = body.cod ? 1 : 0;

      if (pickup.length !== 6 || delivery.length !== 6) {
        return NextResponse.json({ ok: true, deliveryCharge: 79, courierName: "Standard Courier" });
      }
      const token = await getShiprocketToken();
      const url = `https://apiv2.shiprocket.in/v1/external/courier/serviceability/?pickup_postcode=${pickup}&delivery_postcode=${delivery}&weight=${weightKg}&cod=${cod}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      const couriers = data?.data?.available_courier_companies || [];
      if (couriers.length === 0) {
        return NextResponse.json({ ok: true, deliveryCharge: 79, courierName: "Standard Courier" });
      }
      couriers.sort((a: any, b: any) => Number(a.rate) - Number(b.rate));
      return NextResponse.json({
        ok: true,
        deliveryCharge: Math.ceil(Number(couriers[0].rate || 79)),
        courierName: couriers[0].courier_name || "Shiprocket",
        etd: couriers[0].etd || null,
      });
    }

    if (action === "track") {
      const awb = body.awb;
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

    if (action === "create") {
      const token = await getShiprocketToken();
      const order = body.order || {};
      const addr = order.shipping_address || {};
      const items = Array.isArray(order.order_items) && order.order_items.length > 0
        ? order.order_items.map((it: any, i: number) => ({
            name: it.products?.title || `Handmade Creation ${i + 1}`,
            sku: String(it.product_id || `WC-${i + 1}`).slice(0, 24),
            units: Number(it.quantity || 1),
            selling_price: Number(it.unit_price || 0),
          }))
        : [{ name: "WishCraft Handmade Piece", sku: "WC-1", units: 1, selling_price: Number(order.subtotal || 0) }];

      const payload = {
        order_id: String(order.id || `WC-${Date.now()}`).slice(0, 32),
        order_date: new Date(order.created_at || Date.now()).toISOString().slice(0, 16).replace("T", " "),
        pickup_location: process.env.SHIPROCKET_PICKUP_NAME || "Primary",
        billing_customer_name: addr.fullName || "WishCraft Fan",
        billing_last_name: "",
        billing_address: addr.address || "Address",
        billing_city: addr.city || "Raipur",
        billing_pincode: String(addr.pincode || order.delivery_pincode || "492001").replace(/\D/g, "") || "492001",
        billing_state: addr.state || "Chhattisgarh",
        billing_country: "India",
        billing_email: "orders@wishcraft.art",
        billing_phone: String(addr.phone || "9999999999").replace(/\D/g, "").slice(-10) || "9999999999",
        shipping_is_billing: true,
        order_items: items,
        payment_method: order.payment_method === "cod" ? "COD" : "Prepaid",
        sub_total: Math.max(1, Number(order.total_amount || 108)),
        length: 15,
        breadth: 15,
        height: 10,
        weight: 0.5,
      };

      const res = await fetch("https://apiv2.shiprocket.in/v1/external/orders/create/adhoc", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.order_id) {
        return NextResponse.json(
          { ok: false, error: data?.message || "Shiprocket could not create order. Check pickup_location & address." },
          { status: 400 }
        );
      }
      return NextResponse.json({
        ok: true,
        shiprocket_order_id: String(data.order_id),
        shipment_id: data.shipment_id ? String(data.shipment_id) : null,
        awb_code: data.awb_code || null,
        courier_name: data.courier_name || "Shiprocket",
      });
    }

    return NextResponse.json({ ok: false, error: "Unsupported Shiprocket action." }, { status: 400 });
  } catch (err: any) {
    if (err?.message === "SHIPROCKET_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          ok: false,
          notConfigured: true,
          deliveryCharge: 79,
          error: "Shiprocket credentials (SHIPROCKET_EMAIL & SHIPROCKET_PASSWORD) are not yet set in Cloudflare Workers Secrets.",
        },
        { status: 200 }
      );
    }
    return NextResponse.json({ ok: false, error: err?.message || "Shiprocket request failed." }, { status: 500 });
  }
}
