let cachedToken = null;

export async function getShiprocketToken() {
  if (cachedToken) return cachedToken;
  const res = await fetch("https://apiv2.shiprocket.in/v1/external/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.SHIPROCKET_EMAIL,
      password: process.env.SHIPROCKET_PASSWORD,
    }),
  });
  const data = await res.json();
  if (!data.token) throw new Error("Shiprocket auth failed");
  cachedToken = data.token;
  return cachedToken;
}

export async function getLiveShippingRate({ pickupPincode, deliveryPincode, weightGrams = 500 }) {
  const token = await getShiprocketToken();
  const weightKg = Math.max(0.5, weightGrams / 1000);
  const url = `https://apiv2.shiprocket.in/v1/external/courier/serviceability/?pickup_postcode=${pickupPincode}&delivery_postcode=${deliveryPincode}&weight=${weightKg}&cod=0`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const data = await res.json();
  const couriers = data?.data?.available_courier_companies || [];
  if (couriers.length === 0) return { deliveryCharge: 80, courierName: "Standard" };
  couriers.sort((a, b) => a.rate - b.rate);
  return {
    deliveryCharge: Math.ceil(couriers[0].rate),
    courierName: couriers[0].courier_name,
    courierId: couriers[0].courier_company_id,
  };
}
