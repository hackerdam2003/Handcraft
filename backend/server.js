import "dotenv/config";
import express from "express";
import cors from "cors";
import crypto from "crypto";
import Razorpay from "razorpay";
import { createClient } from "@supabase/supabase-js";
import { hasBlockedContactInfo } from "./moderation.js";
import { getLiveShippingRate } from "./shiprocket.js";

const app = express();
app.use(cors());
app.use(express.json());

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
  key_secret: process.env.RAZORPAY_KEY_SECRET || "secret_placeholder",
});

app.get("/health", (_req, res) => res.json({ ok: true }));

// 1. Server-side Anti-Social-Media Text Check
app.post("/api/moderate-text", (req, res) => {
  const { text } = req.body;
  if (hasBlockedContactInfo(text)) {
    return res.status(400).json({ valid: false, error: "Social media handles, links or phone numbers are not allowed." });
  }
  res.json({ valid: true });
});

// 2. Live Shiprocket Delivery Rate
app.post("/api/shipping-rate", async (req, res) => {
  try {
    const rate = await getLiveShippingRate(req.body);
    res.json(rate);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Create Order with Commission Split (Razorpay Route On-Hold)
app.post("/api/orders/create", async (req, res) => {
  try {
    const { productId, quantity = 1, deliveryPincode, customerId } = req.body;
    const { data: product, error } = await supabase
      .from("products")
      .select("*, sellers(*)")
      .eq("id", productId)
      .eq("status", "approved")
      .single();

    if (error || !product || product.stock < quantity) {
      return res.status(400).json({ error: "Product unavailable or out of stock" });
    }

    const { deliveryCharge } = await getLiveShippingRate({
      pickupPincode: product.sellers.pickup_pincode,
      deliveryPincode,
      weightGrams: product.weight_grams * quantity,
    });

    const subtotal = Number(product.seller_price) * quantity;
    const commissionPct = Number(product.sellers.commission_percent || 10);
    const platformCommission = Number(((subtotal * commissionPct) / 100).toFixed(2));
    const sellerPayout = Number((subtotal - platformCommission).toFixed(2));
    const totalAmount = Number((subtotal + deliveryCharge).toFixed(2));

    const orderOptions = {
      amount: Math.round(totalAmount * 100),
      currency: "INR",
      notes: { customer_id: customerId, product_id: productId },
    };

    if (product.sellers.razorpay_account_id) {
      orderOptions.transfers = [
        {
          account: product.sellers.razorpay_account_id,
          amount: Math.round(sellerPayout * 100),
          currency: "INR",
          on_hold: 1,
        },
      ];
    }

    const rpOrder = await razorpay.orders.create(orderOptions);

    await supabase.from("orders").insert({
      customer_id: customerId,
      delivery_pincode: deliveryPincode,
      subtotal,
      delivery_charge: deliveryCharge,
      platform_commission: platformCommission,
      seller_payout: sellerPayout,
      total_amount: totalAmount,
      razorpay_order_id: rpOrder.id,
      payment_status: "pending",
    });

    res.json({
      razorpayOrderId: rpOrder.id,
      subtotal,
      deliveryCharge,
      platformCommission,
      totalAmount,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Razorpay Webhook: Same-UPI Lock + Auto-Refund Protection
app.post("/api/webhooks/razorpay", async (req, res) => {
  try {
    const signature = req.headers["x-razorpay-signature"];
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET || "")
      .update(JSON.stringify(req.body))
      .digest("hex");

    if (process.env.RAZORPAY_WEBHOOK_SECRET && signature !== expected) {
      return res.status(401).json({ error: "Invalid webhook signature" });
    }

    const payment = req.body?.payload?.payment?.entity;
    if (!payment) return res.json({ status: "ignored" });

    const upiVpa = payment.vpa?.trim().toLowerCase();
    const currentUserId = payment.notes?.customer_id;

    // Enforce Same-UPI Lock across different user accounts
    if (upiVpa && currentUserId) {
      const { data: existing } = await supabase
        .from("user_upi_locks")
        .select("user_id")
        .eq("upi_vpa", upiVpa)
        .single();

      if (existing && existing.user_id !== currentUserId) {
        await razorpay.payments.refund(payment.id, {
          notes: { reason: "UPI already linked to another user account" },
        });
        return res.json({ status: "refunded_duplicate_upi" });
      }
      if (!existing) {
        await supabase.from("user_upi_locks").insert({ upi_vpa: upiVpa, user_id: currentUserId });
      }
    }

    // Mark order paid
    if (payment.order_id) {
      await supabase
        .from("orders")
        .update({ payment_status: "paid", order_status: "confirmed" })
        .eq("razorpay_order_id", payment.order_id);
    }

    res.json({ status: "ok" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Shiprocket Live Tracking Webhook
app.post("/api/webhooks/shiprocket", async (req, res) => {
  const { awb, current_status } = req.body;
  if (awb && current_status) {
    await supabase
      .from("orders")
      .update({ order_status: current_status.toLowerCase() })
      .eq("tracking_awb", awb);
  }
  res.json({ ok: true });
});

const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`Handcraft API running on port ${port}`));
