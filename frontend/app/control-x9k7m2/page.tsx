"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type AdminTab = "overview" | "inbox" | "users" | "artists" | "products" | "orders" | "reviews" | "settings";
type ChatMsg = { sender: "user" | "admin"; text: string; at: string };

function getTicketMessages(t: any): ChatMsg[] {
  if (Array.isArray(t?.messages) && t.messages.length > 0) return t.messages;
  const list: ChatMsg[] = [];
  if (t?.message) list.push({ sender: "user", text: t.message, at: t.created_at || new Date().toISOString() });
  if (t?.admin_reply) list.push({ sender: "admin", text: t.admin_reply, at: t.replied_at || t.created_at || new Date().toISOString() });
  return list;
}

export default function StandaloneAdminConsole() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [tab, setTab] = useState<AdminTab>("overview");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [loadingData, setLoadingData] = useState(false);

  const [users, setUsers] = useState<any[]>([]);
  const [sellers, setSellers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [siteSettings, setSiteSettings] = useState({
    contact_email: "",
    youtube_url: "",
    instagram_url: "",
    discord_url: "",
    google_site_verification: "",
    upi_id: "",
    upi_name: "WishCraft",
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Inline Edit States
  const [editUser, setEditUser] = useState<any | null>(null);
  const [editSeller, setEditSeller] = useState<any | null>(null);
  const [editProduct, setEditProduct] = useState<any | null>(null);
  const [editOrder, setEditOrder] = useState<any | null>(null);
  const [pushingSrId, setPushingSrId] = useState<string | null>(null);

  function flash(message: string) {
    setToast(message);
    setTimeout(() => setToast(""), 4000);
  }

  async function loadAll() {
    setLoadingData(true);
    const [uRes, sRes, pRes, oRes, rRes, tRes, setRes] = await Promise.all([
      supabase.from("users").select("*").order("created_at", { ascending: false }),
      supabase.from("sellers").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("*, sellers(store_name, store_slug)").order("created_at", { ascending: false }),
      supabase.from("orders").select("*, order_items(id, quantity, unit_price, product_id, products(title, media_urls), sellers(store_name))").order("created_at", { ascending: false }),
      supabase.from("product_reviews").select("*, products(title), users(full_name, email)").order("created_at", { ascending: false }),
      supabase.from("support_tickets").select("*, sellers(store_name, store_slug, city, kyc_status)").order("created_at", { ascending: false }),
      supabase.from("site_settings").select("*").eq("id", "main").maybeSingle(),
    ]);
    setUsers(uRes.data || []);
    setSellers(sRes.data || []);
    setProducts(pRes.data || []);
    setOrders(oRes.data || []);
    setReviews(rRes.data || []);
    setTickets(tRes.data || []);
    if (setRes.data) {
      setSiteSettings({
        contact_email: setRes.data.contact_email || "",
        youtube_url: setRes.data.youtube_url || "",
        instagram_url: setRes.data.instagram_url || "",
        discord_url: setRes.data.discord_url || "",
        google_site_verification: setRes.data.google_site_verification || "",
        upi_id: setRes.data.upi_id || "",
        upi_name: setRes.data.upi_name || "WishCraft",
      });
    }
    setLoadingData(false);
  }

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = "/control-x9k7m2/login";
        return;
      }
      const { data: u } = await supabase.from("users").select("role, email").eq("id", data.user.id).maybeSingle();
      if (u?.role === "admin") {
        setIsAdmin(true);
        setAdminEmail(u.email || data.user.email || "Admin");
        loadAll();
      } else {
        setIsAdmin(false);
      }
    });
  }, []);

  async function handleAdminSignOut() {
    await supabase.auth.signOut();
    window.location.href = "/control-x9k7m2/login";
  }

  // ---- USER CRUD ----
  async function saveUserEdit() {
    if (!editUser) return;
    const { error } = await supabase
      .from("users")
      .update({
        full_name: editUser.full_name,
        name: editUser.full_name,
        phone: editUser.phone || null,
        role: editUser.role,
        address_line: editUser.address_line || null,
        city: editUser.city || null,
        state: editUser.state || null,
        pincode: editUser.pincode || null,
      })
      .eq("id", editUser.id);
    if (error) return flash(`Error: ${error.message}`);
    setEditUser(null);
    flash("✓ User updated successfully.");
    loadAll();
  }

  async function deleteUser(id: string, email: string) {
    if (!window.confirm(`Delete user profile "${email}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("users").delete().eq("id", id);
    if (error) return flash(`Error: ${error.message}`);
    flash("✓ User deleted.");
    loadAll();
  }

  // ---- ARTIST / SELLER CRUD ----
  async function saveSellerEdit() {
    if (!editSeller) return;
    const { error } = await supabase
      .from("sellers")
      .update({
        store_name: editSeller.store_name,
        specialty: editSeller.specialty,
        phone: editSeller.phone || null,
        pickup_pincode: editSeller.pickup_pincode || null,
        kyc_status: editSeller.kyc_status,
        commission_percent: Number(editSeller.commission_percent || 10),
      })
      .eq("id", editSeller.id);
    if (error) return flash(`Error: ${error.message}`);
    setEditSeller(null);
    flash("✓ Artist studio updated.");
    loadAll();
  }

  async function quickSellerStatus(id: string, kyc_status: string) {
    const { error } = await supabase.from("sellers").update({ kyc_status }).eq("id", id);
    if (error) return flash(`Error: ${error.message}`);
    flash(`✓ Artist marked as ${kyc_status}.`);
    loadAll();
  }

  async function deleteSeller(id: string, name: string) {
    if (!window.confirm(`Delete artist studio "${name}" and its listings?`)) return;
    const { error } = await supabase.from("sellers").delete().eq("id", id);
    if (error) return flash(`Error: ${error.message}`);
    flash("✓ Artist studio deleted.");
    loadAll();
  }

  // ---- PRODUCT CRUD ----
  async function saveProductEdit() {
    if (!editProduct) return;
    const { error } = await supabase
      .from("products")
      .update({
        title: editProduct.title,
        seller_price: Number(editProduct.seller_price || 0),
        stock_qty: Number(editProduct.stock_qty || 0),
        category: editProduct.category,
        listing_mode: editProduct.listing_mode,
        status: editProduct.status,
      })
      .eq("id", editProduct.id);
    if (error) return flash(`Error: ${error.message}`);
    setEditProduct(null);
    flash("✓ Creation updated.");
    loadAll();
  }

  async function quickProductStatus(id: string, status: string) {
    const { error } = await supabase.from("products").update({ status }).eq("id", id);
    if (error) return flash(`Error: ${error.message}`);
    flash(`✓ Creation status changed to ${status}.`);
    loadAll();
  }

  async function deleteProduct(id: string, title: string) {
    if (!window.confirm(`Permanently delete creation "${title}"?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) return flash(`Error: ${error.message}`);
    flash("✓ Creation deleted.");
    loadAll();
  }

  // ---- ORDER CRUD + LIVE TRACKING & PICKUP ----
  async function saveOrderEdit() {
    if (!editOrder) return;
    const prevEvents = Array.isArray(editOrder.tracking_events) ? editOrder.tracking_events : [];
    const noteParts = [
      editOrder.courier_name ? `Courier: ${editOrder.courier_name}` : "",
      editOrder.awb_code ? `AWB: ${editOrder.awb_code}` : "",
      editOrder.pickup_scheduled_at ? `Pickup: ${editOrder.pickup_scheduled_at}` : "",
    ].filter(Boolean);
    const nextEvents = [
      ...prevEvents,
      {
        status: editOrder.status,
        title: `Status updated: ${editOrder.status.replace(/_/g, " ")}`,
        note: noteParts.join(" • ") || "Updated by WishCraft Dispatch",
        at: new Date().toISOString(),
      },
    ];
    const { error } = await supabase
      .from("orders")
      .update({
        status: editOrder.status,
        total_amount: Number(editOrder.total_amount || 0),
        shipping_address: editOrder.shipping_address,
        courier_name: editOrder.courier_name || null,
        awb_code: editOrder.awb_code || null,
        pickup_scheduled_at: editOrder.pickup_scheduled_at || null,
        pickup_agent_info: editOrder.pickup_agent_info || null,
        estimated_delivery: editOrder.estimated_delivery || null,
        tracking_url: editOrder.tracking_url || null,
        tracking_events: nextEvents,
      })
      .eq("id", editOrder.id);
    if (error) return flash(`Error: ${error.message}`);
    setEditOrder(null);
    flash("✓ Order, Courier Pickup & Live Tracking updated for Buyer & Artist!");
    loadAll();
  }

  async function quickOrderStatus(id: string, status: string) {
    const target = orders.find((x) => x.id === id);
    const prevEvents = Array.isArray(target?.tracking_events) ? target.tracking_events : [];
    const nextEvents = [
      ...prevEvents,
      {
        status,
        title: status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        note: "Updated by WishCraft Dispatch",
        at: new Date().toISOString(),
      },
    ];
    const { error } = await supabase.from("orders").update({ status, tracking_events: nextEvents }).eq("id", id);
    if (error) return flash(`Error: ${error.message}`);
    flash(`✓ Order marked ${status}. Buyer & Artist updated.`);
    loadAll();
  }

  async function pushToShiprocket(order: any) {
    setPushingSrId(order.id);
    try {
      const res = await fetch("/api/shiprocket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", order }),
      });
      const data = await res.json();
      if (!data?.ok) {
        return flash(`Shiprocket: ${data?.error || "Could not create shipment."}`);
      }
      const prevEvents = Array.isArray(order.tracking_events) ? order.tracking_events : [];
      const nextEvents = [
        ...prevEvents,
        {
          status: "pickup_scheduled",
          title: "Shiprocket Shipment Created",
          note: `SR Order #${data.shiprocket_order_id}${data.awb_code ? ` • AWB: ${data.awb_code}` : ""}`,
          at: new Date().toISOString(),
        },
      ];
      const { error } = await supabase
        .from("orders")
        .update({
          shiprocket_order_id: data.shiprocket_order_id || null,
          courier_name: data.courier_name || "Shiprocket",
          awb_code: data.awb_code || order.awb_code || null,
          status: "pickup_scheduled",
          tracking_events: nextEvents,
        })
        .eq("id", order.id);
      if (error) return flash(`Error saving Shiprocket ID: ${error.message}`);
      flash(`✓ Pushed to Shiprocket (#${data.shiprocket_order_id})! Buyer & Artist updated.`);
      loadAll();
    } catch (err: any) {
      flash(`Shiprocket Error: ${err?.message || "Failed"}`);
    } finally {
      setPushingSrId(null);
    }
  }

  async function deleteOrder(id: string) {
    if (!window.confirm(`Delete Order #${String(id).slice(0, 8)}?`)) return;
    const { error } = await supabase.from("orders").delete().eq("id", id);
    if (error) return flash(`Error: ${error.message}`);
    flash("✓ Order deleted.");
    loadAll();
  }

  // ---- REVIEW MODERATION ----
  async function deleteReview(id: string) {
    if (!window.confirm("Delete this review permanently?")) return;
    const { error } = await supabase.from("product_reviews").delete().eq("id", id);
    if (error) return flash(`Error: ${error.message}`);
    flash("✓ Review deleted.");
    loadAll();
  }

  // ---- SUPPORT INBOX ----
  async function replyTicket(ticketId: string, nextStatus: "in_progress" | "resolved") {
    const replyText = (replyDrafts[ticketId] || "").trim();
    if (!replyText && nextStatus === "in_progress") {
      return flash("Please write a reply message first.");
    }
    const finalReply = replyText || "Your issue has been reviewed and resolved by WishCraft Support.";
    const target = tickets.find((x) => x.id === ticketId);
    const now = new Date().toISOString();
    const nextMsgs: ChatMsg[] = [
      ...getTicketMessages(target),
      { sender: "admin", text: finalReply, at: now },
    ];
    const { error } = await supabase
      .from("support_tickets")
      .update({
        admin_reply: finalReply,
        messages: nextMsgs,
        status: nextStatus,
        replied_at: now,
        user_read: false,
        admin_unread: false,
      })
      .eq("id", ticketId);
    if (error) return flash(`Error: ${error.message}`);
    setReplyDrafts((prev) => ({ ...prev, [ticketId]: "" }));
    flash(nextStatus === "resolved" ? "✓ Reply sent & marked Solved! Creator notified." : "✓ Reply sent! User can reply back on this same thread.");
    loadAll();
  }

  async function deleteTicket(ticketId: string) {
    if (!window.confirm("Delete this support ticket permanently?")) return;
    const { error } = await supabase.from("support_tickets").delete().eq("id", ticketId);
    if (error) return flash(`Error: ${error.message}`);
    flash("✓ Ticket deleted.");
    loadAll();
  }

  // ---- SITE SETTINGS (SOCIAL LINKS + GOOGLE SEARCH CONSOLE TAG) ----
  async function saveSiteSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    let cleanToken = siteSettings.google_site_verification.trim();
    const match = cleanToken.match(/content=["']([^"']+)["']/i);
    if (match && match[1]) cleanToken = match[1].trim();

    const { error } = await supabase.from("site_settings").upsert({
      id: "main",
      contact_email: siteSettings.contact_email.trim() || null,
      youtube_url: siteSettings.youtube_url.trim() || null,
      instagram_url: siteSettings.instagram_url.trim() || null,
      discord_url: siteSettings.discord_url.trim() || null,
      google_site_verification: cleanToken || null,
      upi_id: siteSettings.upi_id.trim() || null,
      upi_name: siteSettings.upi_name.trim() || "WishCraft",
      updated_at: new Date().toISOString(),
    });
    setSavingSettings(false);
    if (error) return flash(`Error: ${error.message}`);
    setSiteSettings((s) => ({ ...s, google_site_verification: cleanToken }));
    flash("✓ Footer social links & Google Search Console tag saved live!");
  }

  const q = search.trim().toLowerCase();
  const filteredUsers = useMemo(
    () => users.filter((u) => !q || `${u.full_name} ${u.name} ${u.email} ${u.phone} ${u.role}`.toLowerCase().includes(q)),
    [users, q]
  );
  const filteredSellers = useMemo(
    () => sellers.filter((s) => !q || `${s.store_name} ${s.specialty} ${s.phone} ${s.pickup_pincode} ${s.kyc_status}`.toLowerCase().includes(q)),
    [sellers, q]
  );
  const filteredProducts = useMemo(
    () => products.filter((p) => !q || `${p.title} ${p.category} ${p.status} ${p.sellers?.store_name}`.toLowerCase().includes(q)),
    [products, q]
  );
  const filteredOrders = useMemo(
    () => orders.filter((o) => !q || `${o.id} ${o.status} ${JSON.stringify(o.shipping_address || {})}`.toLowerCase().includes(q)),
    [orders, q]
  );

  if (isAdmin === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1020] text-slate-400 text-xs font-bold">
        Verifying Administrator Session...
      </div>
    );
  }
  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1020] text-rose-400 text-sm font-bold">
        404 — Page Not Found
      </div>
    );
  }

  const pendingProductsCount = products.filter((p) => p.status === "pending" || p.status === "pending_review").length;
  const totalRevenue = orders.reduce((s, o) => s + Number(o.total_amount || 0), 0);

  const openTicketsCount = tickets.filter((t) => t.status !== "resolved").length;
  const navItems: { id: AdminTab; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "inbox", label: "✉ Support Inbox", count: openTicketsCount },
    { id: "users", label: "Users", count: users.length },
    { id: "artists", label: "Artists", count: sellers.length },
    { id: "products", label: "Creations", count: products.length },
    { id: "orders", label: "Orders", count: orders.length },
    { id: "reviews", label: "Reviews", count: reviews.length },
    { id: "settings", label: "⚙ Footer & SEO" },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#0b1020] text-slate-100">
      {/* Dedicated Left Admin Sidebar (Desktop) */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#0f1629] p-4 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400">
              Admin Command Center
            </div>
            <div className="text-lg font-black text-white">WishCraft OS</div>
            <div className="text-[11px] text-slate-400 truncate max-w-[180px]">{adminEmail}</div>
          </div>
          <button
            onClick={handleAdminSignOut}
            className="lg:hidden rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-[11px] font-bold text-rose-300"
          >
            Sign Out
          </button>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id);
                setSearch("");
              }}
              className={`shrink-0 flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs font-extrabold transition ${
                tab === item.id
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-900/40"
                  : "bg-[#151e36] lg:bg-transparent text-slate-300 hover:bg-slate-800"
              }`}
            >
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span className="rounded-md bg-black/25 px-1.5 py-0.5 text-[10px]">{item.count}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="hidden lg:flex flex-col gap-2 mt-auto pt-4 border-t border-slate-800">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-slate-700 bg-[#151e36] px-3.5 py-2 text-center text-xs font-bold text-slate-300 hover:text-white"
          >
            Preview Storefront ↗
          </a>
          <button
            onClick={handleAdminSignOut}
            className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-extrabold text-rose-300 hover:bg-rose-500/25"
          >
            Admin Sign Out
          </button>
        </div>
      </aside>

      {/* Main Isolated Admin Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-5">
        {/* Top Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#11182d] p-4">
          <div className="flex-1 min-w-[200px]">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search in ${tab}...`}
              className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadAll}
              disabled={loadingData}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-extrabold text-white disabled:opacity-60"
            >
              {loadingData ? "Syncing..." : "Sync Live Data"}
            </button>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="lg:hidden rounded-xl border border-slate-700 bg-[#151e36] px-3 py-2 text-xs font-bold text-slate-300"
            >
              Store ↗
            </a>
          </div>
        </div>

        {toast && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-extrabold text-emerald-300">
            {toast}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: "Total Users", val: users.length, accent: "text-indigo-400" },
                { label: "Artists", val: sellers.length, accent: "text-sky-400" },
                { label: "Creations", val: products.length, accent: "text-emerald-400" },
                { label: "Pending Approval", val: pendingProductsCount, accent: "text-amber-400" },
                { label: "Total Orders", val: orders.length, accent: "text-pink-400" },
                { label: "Order Volume", val: `₹${totalRevenue}`, accent: "text-emerald-300" },
              ].map((k) => (
                <div key={k.label} className="rounded-2xl border border-slate-800 bg-[#11182d] p-4">
                  <div className="text-[11px] font-bold text-slate-400">{k.label}</div>
                  <div className={`mt-1 text-2xl font-black ${k.accent}`}>{k.val}</div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#11182d] p-5 space-y-3">
              <h2 className="text-sm font-black text-white">Pending Creations Awaiting Approval ({pendingProductsCount})</h2>
              {pendingProductsCount === 0 ? (
                <p className="text-xs text-slate-400">All creations are reviewed. Nothing pending.</p>
              ) : (
                <div className="space-y-2.5">
                  {products
                    .filter((p) => p.status === "pending" || p.status === "pending_review")
                    .map((p) => (
                      <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b1020] p-3">
                        <div className="flex items-center gap-3">
                          {p.media_urls?.[0] && (
                            <img src={p.media_urls[0]} alt={p.title} className="h-12 w-12 rounded-lg object-cover" />
                          )}
                          <div>
                            <div className="text-xs font-extrabold text-white">{p.title}</div>
                            <div className="text-[11px] text-slate-400">₹{p.seller_price} • {p.sellers?.store_name || "Artist"}</div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => quickProductStatus(p.id, "approved")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white">
                            Approve Live
                          </button>
                          <button onClick={() => quickProductStatus(p.id, "rejected")} className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-extrabold text-white">
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* USERS TAB — FULL MANUAL EDIT / ROLE CHANGE / DELETE */}
        {tab === "users" && (
          <div className="space-y-3">
            <h2 className="text-sm font-black text-white">All Users ({filteredUsers.length})</h2>
            {filteredUsers.map((u) => (
              <div key={u.id} className="rounded-2xl border border-slate-800 bg-[#11182d] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-white">{u.full_name || u.name || "Unnamed"}</span>
                      <span className="rounded-md bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 text-[10px] font-extrabold text-indigo-300 uppercase">
                        {u.role || "customer"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {u.email} • Phone: {u.phone || "—"} • {[u.city, u.state, u.pincode].filter(Boolean).join(", ") || "No address"}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditUser({ ...u, full_name: u.full_name || u.name || "" })}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteUser(u.id, u.email)}
                      className="rounded-lg bg-rose-600/80 hover:bg-rose-600 px-3 py-1.5 text-xs font-extrabold text-white"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {editUser?.id === u.id && (
                  <div className="rounded-xl border border-indigo-500/40 bg-[#0b1020] p-4 space-y-3">
                    <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                      <input value={editUser.full_name || ""} onChange={(e) => setEditUser({ ...editUser, full_name: e.target.value })} placeholder="Full Name" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                      <input value={editUser.phone || ""} onChange={(e) => setEditUser({ ...editUser, phone: e.target.value })} placeholder="Mobile" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                      <select value={editUser.role || "customer"} onChange={(e) => setEditUser({ ...editUser, role: e.target.value })} className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white">
                        <option value="customer">customer (Fan)</option>
                        <option value="seller">seller (Artist)</option>
                        <option value="admin">admin</option>
                      </select>
                      <input value={editUser.address_line || ""} onChange={(e) => setEditUser({ ...editUser, address_line: e.target.value })} placeholder="Address" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white sm:col-span-2" />
                      <input value={editUser.pincode || ""} onChange={(e) => setEditUser({ ...editUser, pincode: e.target.value })} placeholder="Pincode" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={saveUserEdit} className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white">Save Changes</button>
                      <button onClick={() => setEditUser(null)} className="rounded-lg border border-slate-700 px-4 py-1.5 text-xs font-bold text-slate-300">Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ARTISTS TAB — FULL MANUAL EDIT / VERIFY / DELETE */}
        {tab === "artists" && (
          <div className="space-y-3">
            <h2 className="text-sm font-black text-white">Artist Studios ({filteredSellers.length})</h2>
            {filteredSellers.map((s) => (
              <div key={s.id} className="rounded-2xl border border-slate-800 bg-[#11182d] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-white">{s.store_name}</span>
                      <span className="rounded-md bg-sky-500/20 px-2 py-0.5 text-[10px] font-extrabold text-sky-300 uppercase">
                        {s.kyc_status || "pending"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {s.specialty} • Phone: {s.phone || "—"} • Pincode: {s.pickup_pincode || "—"} • Commission: {s.commission_percent ?? 10}%
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => quickSellerStatus(s.id, "approved")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white">Verify</button>
                    <button onClick={() => setEditSeller({ ...s })} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white">Edit</button>
                    <button onClick={() => deleteSeller(s.id, s.store_name)} className="rounded-lg bg-rose-600/80 px-3 py-1.5 text-xs font-extrabold text-white">Delete</button>
                  </div>
                </div>

                {editSeller?.id === s.id && (
                  <div className="rounded-xl border border-indigo-500/40 bg-[#0b1020] p-4 space-y-3">
                    <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                      <input value={editSeller.store_name || ""} onChange={(e) => setEditSeller({ ...editSeller, store_name: e.target.value })} placeholder="Studio Name" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                      <input value={editSeller.phone || ""} onChange={(e) => setEditSeller({ ...editSeller, phone: e.target.value })} placeholder="Phone" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                      <input type="number" value={editSeller.commission_percent ?? 10} onChange={(e) => setEditSeller({ ...editSeller, commission_percent: e.target.value })} placeholder="Commission %" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                      <select value={editSeller.kyc_status || "pending"} onChange={(e) => setEditSeller({ ...editSeller, kyc_status: e.target.value })} className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white">
                        <option value="pending">pending</option>
                        <option value="approved">approved (Verified)</option>
                        <option value="rejected">rejected (Suspended)</option>
                      </select>
                      <input value={editSeller.pickup_pincode || ""} onChange={(e) => setEditSeller({ ...editSeller, pickup_pincode: e.target.value })} placeholder="Pickup Pincode" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={saveSellerEdit} className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white">Save Changes</button>
                      <button onClick={() => setEditSeller(null)} className="rounded-lg border border-slate-700 px-4 py-1.5 text-xs font-bold text-slate-300">Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* CREATIONS / PRODUCTS TAB — FULL MANUAL EDIT / APPROVE / DELETE */}
        {tab === "products" && (
          <div className="space-y-3">
            <h2 className="text-sm font-black text-white">All Creations ({filteredProducts.length})</h2>
            {filteredProducts.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-800 bg-[#11182d] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {p.media_urls?.[0] && (
                      <img src={p.media_urls[0]} alt={p.title} className="h-14 w-14 rounded-xl object-cover border border-slate-700" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white truncate">{p.title}</div>
                      <div className="text-xs text-slate-400">
                        ₹{p.seller_price} • Stock: {p.stock_qty ?? 1} • {p.category} • Status: <strong className="text-amber-300">{p.status}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => quickProductStatus(p.id, "approved")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white">Approve</button>
                    <button onClick={() => quickProductStatus(p.id, "rejected")} className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-extrabold text-white">Hide</button>
                    <button onClick={() => setEditProduct({ ...p })} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white">Edit</button>
                    <button onClick={() => deleteProduct(p.id, p.title)} className="rounded-lg bg-rose-600/80 px-3 py-1.5 text-xs font-extrabold text-white">Delete</button>
                  </div>
                </div>

                {editProduct?.id === p.id && (
                  <div className="rounded-xl border border-indigo-500/40 bg-[#0b1020] p-4 space-y-3">
                    <div className="grid sm:grid-cols-4 gap-2.5 text-xs">
                      <input value={editProduct.title || ""} onChange={(e) => setEditProduct({ ...editProduct, title: e.target.value })} placeholder="Title" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white sm:col-span-2" />
                      <input type="number" value={editProduct.seller_price ?? 0} onChange={(e) => setEditProduct({ ...editProduct, seller_price: e.target.value })} placeholder="Price ₹" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                      <input type="number" value={editProduct.stock_qty ?? 1} onChange={(e) => setEditProduct({ ...editProduct, stock_qty: e.target.value })} placeholder="Stock" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                      <select value={editProduct.status || "pending"} onChange={(e) => setEditProduct({ ...editProduct, status: e.target.value })} className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white">
                        <option value="pending">pending</option>
                        <option value="approved">approved (Live)</option>
                        <option value="rejected">rejected (Hidden)</option>
                        <option value="sold">sold</option>
                      </select>
                      <select value={editProduct.listing_mode || "paid"} onChange={(e) => setEditProduct({ ...editProduct, listing_mode: e.target.value })} className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white">
                        <option value="paid">paid</option>
                        <option value="free_gift">free_gift</option>
                        <option value="showcase">showcase</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={saveProductEdit} className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white">Save Changes</button>
                      <button onClick={() => setEditProduct(null)} className="rounded-lg border border-slate-700 px-4 py-1.5 text-xs font-bold text-slate-300">Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ORDERS TAB — STATUS / EDIT / DELETE */}
        {tab === "orders" && (
          <div className="space-y-3">
            <h2 className="text-sm font-black text-white">All Orders ({filteredOrders.length})</h2>
            {filteredOrders.map((o) => {
              const a = o.shipping_address || {};
              return (
                <div key={o.id} className="rounded-2xl border border-slate-800 bg-[#11182d] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-extrabold text-white">
                      Order #{String(o.id).slice(0, 8)} • ₹{o.total_amount} • <span className="text-amber-300">{o.status}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {["confirmed", "packed", "pickup_scheduled", "shipped", "out_for_delivery", "delivered", "cancelled"].map((st) => (
                        <button
                          key={st}
                          onClick={() => quickOrderStatus(o.id, st)}
                          className={`rounded-lg px-2.5 py-1 text-[10px] font-extrabold ${
                            o.status === st ? "bg-indigo-600 text-white" : "border border-slate-700 bg-[#0b1020] text-slate-300"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                      <button
                        disabled={pushingSrId === o.id}
                        onClick={() => pushToShiprocket(o)}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-[10px] font-extrabold text-white disabled:opacity-50"
                      >
                        {pushingSrId === o.id ? "Pushing..." : "🚀 Push to Shiprocket"}
                      </button>
                      <button onClick={() => setEditOrder({ ...o })} className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-extrabold text-white">Edit</button>
                      <button onClick={() => deleteOrder(o.id)} className="rounded-lg bg-rose-600/80 px-2.5 py-1 text-[10px] font-extrabold text-white">Delete</button>
                    </div>
                  </div>
                  <div className="text-xs text-slate-400">
                    Deliver to: <strong className="text-slate-200">{a.fullName || "—"}</strong> ({a.phone || "—"}) — {a.address || "—"}, {[a.city, a.state, a.pincode].filter(Boolean).join(", ")}
                  </div>
                  {Array.isArray(o.order_items) && o.order_items.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {o.order_items.map((it: any) => (
                        <div key={it.id} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0b1020] px-2.5 py-1 text-[11px] text-slate-200">
                          {it.products?.media_urls?.[0] && (
                            <img src={it.products.media_urls[0]} alt="" className="h-6 w-6 rounded object-cover" />
                          )}
                          <span>
                            <strong>{it.products?.title || "Artwork"}</strong> × {it.quantity} (₹{it.unit_price})
                            {it.sellers?.store_name ? ` • Artist: ${it.sellers.store_name}` : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {o.razorpay_payment_id && (
                    <div className="text-[11px] text-emerald-300">
                      💳 Razorpay Paid: <strong className="font-mono text-white">{o.razorpay_payment_id}</strong>
                    </div>
                  )}
                  {o.payment_utr && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-emerald-300">
                      <span>⚡ UPI Payment UTR: <strong className="font-mono text-white">{o.payment_utr}</strong></span>
                      {o.status === "pending_payment" && (
                        <button
                          onClick={() => quickOrderStatus(o.id, "paid")}
                          className="rounded-md bg-emerald-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                        >
                          ✓ Verify UPI & Mark Paid
                        </button>
                      )}
                    </div>
                  )}
                  {(o.courier_name || o.awb_code || o.pickup_scheduled_at) && (
                    <div className="text-[11px] text-indigo-300">
                      🚚 Courier: <strong>{o.courier_name || "—"}</strong> • AWB: <strong>{o.awb_code || "—"}</strong> • Pickup: <strong>{o.pickup_scheduled_at || "—"}</strong> {o.pickup_agent_info ? `• Agent: ${o.pickup_agent_info}` : ""}
                    </div>
                  )}

                  {editOrder?.id === o.id && (
                    <div className="rounded-xl border border-indigo-500/40 bg-[#0b1020] p-3.5 space-y-2.5 text-xs">
                      <div className="text-[11px] font-extrabold text-indigo-300">Assign Shiprocket / Courier Pickup & Live Tracking</div>
                      <div className="grid sm:grid-cols-3 gap-2">
                        <input type="number" value={editOrder.total_amount ?? 0} onChange={(e) => setEditOrder({ ...editOrder, total_amount: e.target.value })} placeholder="Total ₹" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                        <select value={editOrder.status || "confirmed"} onChange={(e) => setEditOrder({ ...editOrder, status: e.target.value })} className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white">
                          <option value="confirmed">confirmed</option>
                          <option value="packed">packed</option>
                          <option value="pickup_scheduled">pickup_scheduled</option>
                          <option value="shipped">shipped (In Transit)</option>
                          <option value="out_for_delivery">out_for_delivery</option>
                          <option value="delivered">delivered</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                        <input value={editOrder.courier_name || ""} onChange={(e) => setEditOrder({ ...editOrder, courier_name: e.target.value })} placeholder="Courier (e.g. Shiprocket / Delhivery)" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                        <input value={editOrder.awb_code || ""} onChange={(e) => setEditOrder({ ...editOrder, awb_code: e.target.value })} placeholder="AWB Tracking Number" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                        <input value={editOrder.pickup_scheduled_at || ""} onChange={(e) => setEditOrder({ ...editOrder, pickup_scheduled_at: e.target.value })} placeholder="Pickup Time (e.g. Tomorrow 11 AM - 2 PM)" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                        <input value={editOrder.pickup_agent_info || ""} onChange={(e) => setEditOrder({ ...editOrder, pickup_agent_info: e.target.value })} placeholder="Pickup Agent Name & Phone" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                        <input value={editOrder.estimated_delivery || ""} onChange={(e) => setEditOrder({ ...editOrder, estimated_delivery: e.target.value })} placeholder="ETA (e.g. 25 Dec)" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white" />
                        <input value={editOrder.tracking_url || ""} onChange={(e) => setEditOrder({ ...editOrder, tracking_url: e.target.value })} placeholder="Live Tracking URL (optional)" className="rounded-lg border border-slate-700 bg-[#11182d] px-3 py-2 text-white sm:col-span-2" />
                      </div>
                      <div className="flex gap-2">
                        <button onClick={saveOrderEdit} className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white">Save Tracking & Notify</button>
                        <button onClick={() => setEditOrder(null)} className="rounded-lg border border-slate-700 px-4 py-1.5 text-xs font-bold text-slate-300">Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* REVIEWS MODERATION TAB */}
        {tab === "reviews" && (
          <div className="space-y-3">
            <h2 className="text-sm font-black text-white">Star Reviews Moderation ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-[#11182d] p-8 text-center text-xs text-slate-400">No reviews yet.</div>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="rounded-2xl border border-slate-800 bg-[#11182d] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold text-amber-400">{"★".repeat(r.rating || 5)} ({r.rating}/5) — {r.products?.title || "Creation"}</div>
                    <div className="text-xs text-slate-200">{r.comment || "No text comment"}</div>
                    <div className="text-[11px] text-slate-400">By {r.users?.full_name || r.users?.email || "Fan"}</div>
                  </div>
                  <button onClick={() => deleteReview(r.id)} className="rounded-lg bg-rose-600/80 px-3 py-1.5 text-xs font-extrabold text-white">
                    Delete Review
                  </button>
                </div>
              ))
            )}
          </div>
        )}
        {/* SUPPORT INBOX TAB */}
        {tab === "inbox" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-white">Support & Complaint Inbox ({tickets.length})</h2>
              <span className="text-[11px] font-bold text-amber-300">{openTicketsCount} Open / Pending</span>
            </div>
            {tickets.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-[#11182d] p-8 text-center text-xs text-slate-400">
                No support requests or complaints in your inbox yet.
              </div>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="rounded-2xl border border-slate-800 bg-[#11182d] p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-white">{t.subject}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          t.sender_role === "artist" ? "bg-indigo-500/20 text-indigo-300" : "bg-slate-700 text-slate-200"
                        }`}>
                          {t.sender_role || "fan"}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          t.status === "resolved" ? "bg-emerald-500/20 text-emerald-300" : t.status === "in_progress" ? "bg-amber-500/20 text-amber-300" : "bg-rose-500/20 text-rose-300"
                        }`}>
                          {t.status === "resolved" ? "✓ Solved" : t.status}
                        </span>
                        {t.admin_unread && t.status !== "resolved" && (
                          <span className="rounded-full bg-pink-500/25 border border-pink-500/40 px-2 py-0.5 text-[10px] font-extrabold text-pink-300">
                            ● New Message
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-300">
                        <strong>{t.name}</strong> • {t.email} {t.phone ? `• 📞 ${t.phone}` : ""}
                      </div>
                      {t.sellers && (
                        <div className="text-[11px] text-indigo-300">
                          Artist Studio: <strong>{t.sellers.store_name}</strong> ({t.sellers.city || "India"} • KYC: {t.sellers.kyc_status})
                        </div>
                      )}
                      <div className="text-[10px] text-slate-500">{new Date(t.created_at).toLocaleString()}</div>
                    </div>
                    <button onClick={() => deleteTicket(t.id)} className="rounded-lg bg-rose-600/80 px-3 py-1 text-[11px] font-extrabold text-white">
                      Delete
                    </button>
                  </div>

                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {getTicketMessages(t).map((m, idx) => (
                      <div
                        key={idx}
                        className={
                          m.sender === "admin"
                            ? "ml-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-100"
                            : "mr-6 rounded-xl border border-slate-700 bg-[#0b1020] p-3 text-xs text-slate-200"
                        }
                      >
                        <div className={`text-[10px] font-extrabold mb-0.5 ${m.sender === "admin" ? "text-emerald-400" : "text-indigo-300"}`}>
                          {m.sender === "admin" ? "You (Admin)" : `${t.name || "User"}`} • {new Date(m.at).toLocaleString()}
                        </div>
                        <div className="whitespace-pre-wrap">{m.text}</div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 pt-1">
                    <textarea
                      rows={2}
                      value={replyDrafts[t.id] || ""}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                      placeholder="Write your reply to the Artist / User (they will receive a notification)..."
                      className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => replyTicket(t.id, "resolved")}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-1.5 text-xs font-extrabold text-white"
                      >
                        ✓ Reply & Mark Solved (Notify User)
                      </button>
                      <button
                        type="button"
                        onClick={() => replyTicket(t.id, "in_progress")}
                        className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-1.5 text-xs font-extrabold text-white"
                      >
                        Send Reply (In Progress)
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* FOOTER SOCIAL LINKS & GOOGLE SEARCH CONSOLE SEO TAB */}
        {tab === "settings" && (
          <form onSubmit={saveSiteSettings} className="max-w-2xl rounded-2xl border border-slate-800 bg-[#11182d] p-5 space-y-5">
            <div>
              <h2 className="text-sm font-black text-white">Footer Social Handles, Contact Gmail & Google Search Console</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Links added here automatically appear in the website Footer and Contact Us page.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Official Contact Gmail / Email</label>
                <input
                  type="email"
                  value={siteSettings.contact_email}
                  onChange={(e) => setSiteSettings({ ...siteSettings, contact_email: e.target.value })}
                  placeholder="support@gmail.com"
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-3.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">YouTube Channel URL</label>
                <input
                  type="url"
                  value={siteSettings.youtube_url}
                  onChange={(e) => setSiteSettings({ ...siteSettings, youtube_url: e.target.value })}
                  placeholder="https://youtube.com/@yourchannel"
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-3.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Instagram Profile URL</label>
                <input
                  type="url"
                  value={siteSettings.instagram_url}
                  onChange={(e) => setSiteSettings({ ...siteSettings, instagram_url: e.target.value })}
                  placeholder="https://instagram.com/yourhandle"
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-3.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Discord Server Invite URL</label>
                <input
                  type="url"
                  value={siteSettings.discord_url}
                  onChange={(e) => setSiteSettings({ ...siteSettings, discord_url: e.target.value })}
                  placeholder="https://discord.gg/yourinvite"
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-3.5 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="border-t border-slate-800 pt-4 space-y-3">
              <div className="text-xs font-extrabold text-emerald-300">⚡ Direct UPI Online Payment (Checkout)</div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Official UPI ID (e.g. yourname@okaxis)</label>
                  <input
                    value={siteSettings.upi_id}
                    onChange={(e) => setSiteSettings({ ...siteSettings, upi_id: e.target.value })}
                    placeholder="wishcraft@upi"
                    className="w-full rounded-xl border border-emerald-500/40 bg-[#0b1020] px-3.5 py-2 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">UPI Account / Store Name</label>
                  <input
                    value={siteSettings.upi_name}
                    onChange={(e) => setSiteSettings({ ...siteSettings, upi_name: e.target.value })}
                    placeholder="WishCraft"
                    className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-3.5 py-2 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-4 space-y-2">
              <label className="block text-xs font-extrabold text-indigo-300">
                Google Search Console Verification Tag (HTML Tag Method)
              </label>
              <p className="text-[11px] text-slate-400">
                Paste either the full &lt;meta name=&quot;google-site-verification&quot; content=&quot;...&quot; /&gt; tag or just the code inside content=&quot;...&quot;. It automatically goes live on the main page &lt;head&gt;!
              </p>
              <input
                value={siteSettings.google_site_verification}
                onChange={(e) => setSiteSettings({ ...siteSettings, google_site_verification: e.target.value })}
                placeholder='<meta name="google-site-verification" content="abc123..." />'
                className="w-full rounded-xl border border-indigo-500/40 bg-[#0b1020] px-3.5 py-2.5 text-xs text-white font-mono"
              />
            </div>

            <button
              disabled={savingSettings}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-6 py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
            >
              {savingSettings ? "Saving..." : "Save Footer & SEO Settings"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
