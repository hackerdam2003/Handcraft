"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { validateNoExternalContact } from "@/lib/moderation";
import { PRESET_AVATARS, UPLOAD_CATEGORIES } from "@/lib/categories";
import LiveCameraCapture from "@/components/LiveCameraCapture";
import GpsLocationPicker from "@/components/GpsLocationPicker";
import ArtistAvatar from "@/components/ArtistAvatar";
import PhoneInput, { isValidIntlPhone } from "@/components/PhoneInput";
import { playSfx } from "@/lib/soundEngine";

type ChatMsg = { sender: "user" | "admin"; text: string; at: string };

function getTicketMessages(t: any): ChatMsg[] {
  if (Array.isArray(t?.messages) && t.messages.length > 0) return t.messages;
  const list: ChatMsg[] = [];
  if (t?.message) list.push({ sender: "user", text: t.message, at: t.created_at || new Date().toISOString() });
  if (t?.admin_reply) list.push({ sender: "admin", text: t.admin_reply, at: t.replied_at || t.created_at || new Date().toISOString() });
  return list;
}

export default function CreatorStudioPage() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [myItems, setMyItems] = useState<any[]>([]);
  const [tab, setTab] = useState<"profile" | "upload" | "items" | "orders" | "support">("profile");
  const [incomingOrders, setIncomingOrders] = useState<any[]>([]);
  const [packingId, setPackingId] = useState<string | null>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [supName, setSupName] = useState("");
  const [supEmail, setSupEmail] = useState("");
  const [supPhone, setSupPhone] = useState("");
  const [supSubject, setSupSubject] = useState("Order / Delivery Issue");
  const [supMsg, setSupMsg] = useState("");
  const [supStatus, setSupStatus] = useState("");
  const [sendingTicket, setSendingTicket] = useState(false);
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

  // Profile & Private Pickup fields
  const [artistName, setArtistName] = useState("");
  const [slug, setSlug] = useState("");
  const [specialty, setSpecialty] = useState<string>(UPLOAD_CATEGORIES[0]);
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("kawaii:sakura");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [phone, setPhone] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [gpsLat, setGpsLat] = useState<number | null>(null);
  const [gpsLng, setGpsLng] = useState<number | null>(null);
  const [profileMsg, setProfileMsg] = useState("");
  const [payoutUpi, setPayoutUpi] = useState("");
  const [payoutHolder, setPayoutHolder] = useState("");
  const [payoutBank, setPayoutBank] = useState("");
  const [payoutIfsc, setPayoutIfsc] = useState("");
  const [editItem, setEditItem] = useState<any | null>(null);
  const [itemBusyId, setItemBusyId] = useState<string | null>(null);

  // Creation upload fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(UPLOAD_CATEGORIES[0]);
  const [listingMode, setListingMode] = useState<"paid" | "free_gift" | "showcase">("paid");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [materials, setMaterials] = useState("");
  const [dimensions, setDimensions] = useState("");
  const [dispatchDays, setDispatchDays] = useState("3");
  const [weightGrams, setWeightGrams] = useState("250");
  const [careInstructions, setCareInstructions] = useState("");
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [uploadMsg, setUploadMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function init() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        window.location.href = "/creator/login";
        return;
      }
      setUser(auth.user);
      setSupEmail(auth.user.email || "");
      setSupName(auth.user.user_metadata?.full_name || "");
      const { data: tList } = await supabase
        .from("support_tickets")
        .select("*")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false });
      setTickets(tList || []);

      const { data: uRow } = await supabase
        .from("users")
        .select("*")
        .eq("id", auth.user.id)
        .maybeSingle();

      if (!uRow) {
        await supabase.from("users").upsert({
          id: auth.user.id,
          email: auth.user.email,
          full_name: auth.user.user_metadata?.full_name || auth.user.email?.split("@")[0] || "Artist",
          role: "seller",
        });
      }

      const { data: s } = await supabase
        .from("sellers")
        .select("*")
        .eq("user_id", auth.user.id)
        .maybeSingle();

      if (s) {
        setProfile(s);
        setArtistName(s.store_name || "");
        setSlug(s.store_slug || "");
        setSpecialty(s.specialty || UPLOAD_CATEGORIES[0]);
        setBio(s.bio || "");
        setAvatar(s.avatar_url || uRow?.avatar_url || "kawaii:sakura");
        const syncedPhone = s.phone || uRow?.phone || "";
        setPhone(syncedPhone);
        if (s.store_name) setSupName(s.store_name);
        if (syncedPhone) setSupPhone(syncedPhone);
        setPickupAddress(s.pickup_address || uRow?.address_line || "");
        setCity(s.city || uRow?.city || "");
        setStateName(s.state || uRow?.state || "");
        setPincode(s.pickup_pincode || uRow?.pincode || "");
        setGpsLat(s.gps_lat ?? uRow?.gps_lat ?? null);
        setGpsLng(s.gps_lng ?? uRow?.gps_lng ?? null);
        setPayoutUpi(s.payout_upi || "");
        setPayoutHolder(s.payout_holder_name || "");
        setPayoutBank(s.payout_bank_account || "");
        setPayoutIfsc(s.payout_ifsc || "");

        const [{ data: prods }, { data: ordItems }] = await Promise.all([
          supabase
            .from("products")
            .select("*")
            .eq("seller_id", s.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("order_items")
            .select("*, products(id, title, slug, media_urls), orders(id, status, created_at, courier_name, awb_code, pickup_scheduled_at, pickup_agent_info, estimated_delivery, tracking_url, shipping_address)")
            .eq("seller_id", s.id)
            .order("id", { ascending: false }),
        ]);
        setMyItems(prods || []);
        setIncomingOrders(ordItems || []);
      } else if (uRow) {
        setPhone(uRow.phone || "");
        if (uRow.phone) setSupPhone(uRow.phone);
        setPickupAddress(uRow.address_line || "");
        setCity(uRow.city || "");
        setStateName(uRow.state || "");
        setPincode(uRow.pincode || "");
        setGpsLat(uRow.gps_lat ?? null);
        setGpsLng(uRow.gps_lng ?? null);
      }
    }
    init();
  }, []);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingAvatar(true);
    setProfileMsg("");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `avatars/${user.id}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("craft-media").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data: pub } = supabase.storage.from("craft-media").getPublicUrl(path);
      setAvatar(pub.publicUrl);
      setProfileMsg("✓ Profile photo uploaded! Click Save Profile below.");
    } catch (err: any) {
      playSfx("error"); setProfileMsg(err.message || "Could not upload profile photo.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  function pickRandomCuteIcon() {
    const pool = PRESET_AVATARS.filter((x) => x !== avatar);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || PRESET_AVATARS[0];
    setAvatar(chosen);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    const check = validateNoExternalContact(`${artistName} ${bio}`);
    if (!check.ok) {
      setProfileMsg(check.reason || "External links/handles are not allowed in public bio.");
      return;
    }
    const cleanPhone = phone.trim();
    if (!isValidIntlPhone(cleanPhone)) {
      playSfx("error");
      setProfileMsg("Please enter a valid phone number with country code (7–15 digits).");
      return;
    }
    const cleanSlug = (slug || artistName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!cleanSlug) {
      setProfileMsg("Please enter a valid artist name.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        user_id: user.id,
        store_name: artistName.trim(),
        store_slug: cleanSlug,
        specialty,
        bio: bio.trim(),
        avatar_url: avatar,
        phone: cleanPhone,
        pickup_address: pickupAddress.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pickup_pincode: pincode.trim(),
        gps_lat: gpsLat,
        gps_lng: gpsLng,
        payout_upi: payoutUpi.trim() || null,
        payout_holder_name: payoutHolder.trim() || null,
        payout_bank_account: payoutBank.trim() || null,
        payout_ifsc: payoutIfsc.trim().toUpperCase() || null,
      };
      if (profile) {
        const { data, error } = await supabase
          .from("sellers")
          .update(payload)
          .eq("id", profile.id)
          .select()
          .single();
        if (error) throw error;
        setProfile(data);
        setSlug(data.store_slug);
      } else {
        const { data, error } = await supabase
          .from("sellers")
          .insert({ ...payload, kyc_status: "pending" })
          .select()
          .single();
        if (error) throw error;
        setProfile(data);
        setSlug(data.store_slug);
      }
      // 2-Way Sync: also keep Account Settings (/profile) address & phone synced
      await supabase.from("users").upsert({
        id: user.id,
        email: user.email,
        phone: cleanPhone,
        address_line: pickupAddress.trim() || null,
        city: city.trim() || null,
        state: stateName.trim() || null,
        pincode: pincode.trim() || null,
        gps_lat: gpsLat,
        gps_lng: gpsLng,
      });
      playSfx("success"); setProfileMsg("✓ Artist profile, phone & address saved (synced with Account Settings)!");
    } catch (err: any) {
      playSfx("error"); setProfileMsg(err.message || "Could not save profile.");
    } finally {
      setSaving(false);
    }
  }

  async function submitCreation(e: React.FormEvent) {
    e.preventDefault();
    setUploadMsg("");
    if (!profile) {
      setUploadMsg("Please save your Artist Profile, Mobile Number & Pickup Location first.");
      return;
    }
    const check = validateNoExternalContact(`${title} ${description}`);
    if (!check.ok) {
      setUploadMsg(check.reason || "External contact details are blocked.");
      return;
    }
    if (mediaUrls.length === 0) {
      setUploadMsg("Please capture at least 1 live camera photo of your handmade craft.");
      return;
    }
    setSaving(true);
    try {
      const itemSlug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Date.now().toString(36)}`;
      const numericPrice = listingMode === "paid" ? Math.max(1, Number(price || 0)) : 0;

      const { data, error } = await supabase
        .from("products")
        .insert({
          seller_id: profile.id,
          title: title.trim(),
          slug: itemSlug,
          description: description.trim(),
          category,
          listing_mode: listingMode,
          seller_price: numericPrice,
          stock_qty: listingMode === "showcase" ? 0 : Math.max(1, Number(stock || 1)),
          media_urls: mediaUrls,
          materials: materials.trim() || null,
          dimensions: dimensions.trim() || null,
          dispatch_days: Math.max(1, Number(dispatchDays || 3)),
          weight_grams: Math.max(10, Number(weightGrams || 250)),
          care_instructions: careInstructions.trim() || null,
          status: "pending",
          sale_type: "direct",
        })
        .select()
        .single();

      if (error) throw error;
      setMyItems([data, ...myItems]);
      setTitle("");
      setDescription("");
      setPrice("");
      setMaterials("");
      setDimensions("");
      setCareInstructions("");
      setMediaUrls([]);
      playSfx("success"); setUploadMsg("✓ Submitted! Your creation will go live after quick verification.");
      setTab("items");
    } catch (err: any) {
      playSfx("error"); setUploadMsg(err.message || "Upload failed.");
    } finally {
      setSaving(false);
    }
  }

  async function sendSupportTicket(e: React.FormEvent) {
    e.preventDefault();
    setSupStatus("");
    if (!user || !supMsg.trim()) return;
    const cleanPhone = supPhone.trim();
    if (!isValidIntlPhone(cleanPhone)) {
      playSfx("error");
      setSupStatus("Please enter a valid phone number with country code (7–15 digits).");
      return;
    }
    setSendingTicket(true);
    try {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("support_tickets")
        .insert({
          user_id: user.id,
          seller_id: profile?.id || null,
          sender_role: "artist",
          name: supName.trim() || artistName || "Artist",
          email: supEmail.trim() || user.email,
          phone: cleanPhone,
          subject: supSubject,
          message: supMsg.trim(),
          messages: [{ sender: "user", text: supMsg.trim(), at: now }],
          status: "open",
          user_read: true,
          admin_unread: true,
        })
        .select()
        .single();
      if (error) throw error;
      setTickets((prev) => [data, ...prev]);
      setSupMsg("");
      playSfx("success"); setSupStatus("✓ Sent to Admin Inbox! You can chat back-and-forth on this ticket until it is solved.");
    } catch (err: any) {
      playSfx("error"); setSupStatus(err.message || "Could not send message.");
    } finally {
      setSendingTicket(false);
    }
  }

  async function replyToTicket(ticket: any) {
    const text = (replyInputs[ticket.id] || "").trim();
    if (!text) return;
    setReplyingId(ticket.id);
    try {
      const nextMsgs: ChatMsg[] = [
        ...getTicketMessages(ticket),
        { sender: "user", text, at: new Date().toISOString() },
      ];
      const { data, error } = await supabase
        .from("support_tickets")
        .update({
          messages: nextMsgs,
          admin_unread: true,
          user_read: true,
          status: ticket.status === "resolved" ? "open" : ticket.status,
        })
        .eq("id", ticket.id)
        .select()
        .single();
      if (error) throw error;
      setTickets((prev) => prev.map((t) => (t.id === ticket.id ? data : t)));
      setReplyInputs((prev) => ({ ...prev, [ticket.id]: "" }));
      playSfx("success");
    } catch (err: any) {
      playSfx("error");
      setSupStatus(err.message || "Could not send reply.");
    } finally {
      setReplyingId(null);
    }
  }

  async function markItemPacked(orderId: string, itemId: string) {
    setPackingId(itemId);
    try {
      const { error } = await supabase.rpc("creator_mark_order_packed", {
        p_order_id: orderId,
        p_item_id: itemId,
      });
      if (error) throw error;
      setIncomingOrders((prev) =>
        prev.map((row) =>
          row.id === itemId
            ? {
                ...row,
                item_status: "packed",
                orders: row.orders
                  ? {
                      ...row.orders,
                      status: ["confirmed", "paid", "pending_payment"].includes(row.orders.status)
                        ? "packed"
                        : row.orders.status,
                    }
                  : row.orders,
              }
            : row
        )
      );
      playSfx("success");
    } catch (err: any) {
      playSfx("error");
      alert(err.message || "Could not mark packed. Please make sure v23 SQL has been run in Supabase.");
    } finally {
      setPackingId(null);
    }
  }

  async function markTicketRead(ticketId: string) {
    await supabase.from("support_tickets").update({ user_read: true }).eq("id", ticketId);
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, user_read: true } : t)));
  }

  async function saveItemEdit() {
    if (!editItem) return;
    setItemBusyId(editItem.id);
    try {
      const nextPrice = editItem.listing_mode === "paid" ? Math.max(1, Number(editItem.seller_price || 0)) : 0;
      const nextStock = editItem.listing_mode === "showcase" ? 0 : Math.max(0, Number(editItem.stock_qty ?? 0));
      const { error } = await supabase
        .from("products")
        .update({
          title: String(editItem.title || "").trim(),
          seller_price: nextPrice,
          stock_qty: nextStock,
        })
        .eq("id", editItem.id);
      if (error) throw error;
      setMyItems((prev) =>
        prev.map((x) =>
          x.id === editItem.id ? { ...x, title: String(editItem.title || "").trim(), seller_price: nextPrice, stock_qty: nextStock } : x
        )
      );
      setEditItem(null);
      playSfx("success");
    } catch (err: any) {
      playSfx("error");
      alert(err.message || "Could not update creation. Make sure v25 SQL is applied in Supabase.");
    } finally {
      setItemBusyId(null);
    }
  }

  async function quickRestockItem(item: any) {
    setItemBusyId(item.id);
    try {
      const nextStock = Number(item.stock_qty ?? 0) + 1;
      const { error } = await supabase.from("products").update({ stock_qty: nextStock }).eq("id", item.id);
      if (error) throw error;
      setMyItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, stock_qty: nextStock } : x)));
      playSfx("success");
    } catch (err: any) {
      playSfx("error");
      alert(err.message || "Could not restock creation.");
    } finally {
      setItemBusyId(null);
    }
  }

  async function deleteOwnItem(item: any) {
    if (!window.confirm(`Permanently delete "${item.title}"?`)) return;
    setItemBusyId(item.id);
    try {
      const { error } = await supabase.from("products").delete().eq("id", item.id);
      if (error) throw error;
      setMyItems((prev) => prev.filter((x) => x.id !== item.id));
      playSfx("success");
    } catch (err: any) {
      playSfx("error");
      alert(err.message || "Could not delete creation. Make sure v25 SQL is applied in Supabase.");
    } finally {
      setItemBusyId(null);
    }
  }

  const unreadReplies = tickets.filter((t) => t.admin_reply && !t.user_read);
  const pendingOrderCount = incomingOrders.filter((x) => (x.item_status || "confirmed") === "confirmed" && x.orders?.status !== "cancelled").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1b1124]">Creator Studio</h1>
          <p className="text-xs text-[#655273]">Manage your CV-ready artist portfolio, private pickup details & live-captured creations.</p>
        </div>
        {profile && (
          <Link
            href={`/artist/${profile.store_slug}`}
            className="rounded-full border border-white/90 bg-white/85 px-4 py-2 text-xs font-bold accent-text shadow-sm"
          >
            View Public Portfolio ↗
          </Link>
        )}
      </div>

      {pendingOrderCount > 0 && (
        <div className="rounded-3xl border border-pink-300 bg-[#fff0f6] p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="space-y-0.5">
            <div className="text-xs font-black accent-text">
              🎉 New Artwork Order Received! ({pendingOrderCount} waiting to be packed)
            </div>
            <p className="text-[11px] text-[#544063]">
              A fan claimed your creation! Open <strong>Orders & Pickup</strong> to pack it and check courier pickup details.
            </p>
          </div>
          <button
            type="button"
            data-sfx="tab"
            onClick={() => setTab("orders")}
            className="sakura-btn rounded-full px-4 py-2 text-xs font-extrabold shrink-0"
          >
            View Orders & Pickup →
          </button>
        </div>
      )}

      {unreadReplies.length > 0 && (
        <div className="rounded-3xl border border-emerald-300 bg-emerald-50 p-4 space-y-2.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-emerald-800">
              🔔 New Update from WishCraft Admin ({unreadReplies.length})
            </span>
            <button
              type="button"
              onClick={() => setTab("support")}
              className="text-[11px] font-extrabold text-emerald-700 underline"
            >
              Open Support Chat
            </button>
          </div>
          {unreadReplies.map((t) => (
            <div key={t.id} className="rounded-2xl bg-white border border-emerald-200 p-3 flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-0.5 text-xs">
                <div className="font-extrabold text-[#1b1124]">
                  {t.subject} —{" "}
                  <span className="text-emerald-700">
                    {t.status === "resolved" ? "✓ Problem Solved" : "Admin Replied"}
                  </span>
                </div>
                <p className="text-[#4a3e54]">{t.admin_reply}</p>
              </div>
              <button
                type="button"
                onClick={() => markTicketRead(t.id)}
                className="rounded-full bg-emerald-600 px-3 py-1 text-[10px] font-extrabold text-white shrink-0"
              >
                Got it ✓
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          ["profile", "1. Profile, Mobile & GPS"],
          ["upload", "2. Upload Creation"],
          ["items", `3. My Creations (${myItems.length})`],
          ["orders", pendingOrderCount > 0 ? `4. Orders & Pickup (🔔 ${pendingOrderCount})` : `4. Orders & Pickup (${incomingOrders.length})`],
          ["support", unreadReplies.length > 0 ? `5. Support Chat (🔔 ${unreadReplies.length})` : "5. Support Chat"],
        ].map(([k, label]) => (
          <button
            key={k}
            data-sfx="tab"
            onClick={() => setTab(k as any)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
              tab === k ? "sakura-btn" : "border border-white/85 bg-white/75 text-[#544063]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <form onSubmit={saveProfile} className="sakura-card rounded-[2rem] p-6 space-y-4 max-w-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">Artist Profile & Private Pickup Details</h2>
            {profile && (
              <span className="rounded-full bg-white/90 px-3 py-0.5 text-[11px] font-bold accent-text">
                Status: {profile.kyc_status}
              </span>
            )}
          </div>

          <div className="rounded-2xl border border-[#f1e6ee] bg-white/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3.5">
              <ArtistAvatar avatarUrl={avatar} name={artistName || "Artist"} size="lg" />
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold text-[#1b1124]">Artist Profile Photo or Cute Icon</div>
                <div className="flex flex-wrap gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-pink-300 bg-[#fff0f6] px-3.5 py-1.5 text-[11px] font-extrabold accent-text hover:bg-[#ffe2ef] transition active:scale-95">
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
                    <span>{uploadingAvatar ? "Uploading..." : "Upload Own Photo"}</span>
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={uploadingAvatar} className="hidden" />
                  </label>
                  <button
                    type="button"
                    data-sfx="boing"
                    onClick={pickRandomCuteIcon}
                    className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-3.5 py-1.5 text-[11px] font-extrabold text-purple-700 hover:bg-purple-100 transition active:scale-95"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
                    </svg>
                    <span>Random Cute Icon</span>
                  </button>
                </div>
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#655273] mb-2">Or pick a cute kawaii icon:</div>
              <div className="flex flex-wrap gap-2.5">
                {PRESET_AVATARS.map((iconId) => (
                  <button
                    type="button"
                    key={iconId}
                    data-sfx="boing"
                    onClick={() => setAvatar(iconId)}
                    className={`rounded-full p-0.5 transition active:scale-90 ${
                      avatar === iconId
                        ? "ring-2 ring-pink-500 scale-110 shadow-md"
                        : "hover:scale-105 opacity-90 hover:opacity-100"
                    }`}
                  >
                    <ArtistAvatar avatarUrl={iconId} name="Icon" size="md" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Artist / Studio Name *</label>
              <input
                required
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="e.g. Sakura Clay Studio"
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Portfolio URL Slug (for CV)</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="sakura-clay-studio"
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Primary Specialty</label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {UPLOAD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Phone Number (Private — International) *</label>
              <PhoneInput required value={phone} onChange={setPhone} placeholder="Phone number" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#544063] mb-1">Public Artist Bio (No phone / Instagram handles)</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell collectors about your handmade crafts, drawings & paintings..."
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Live GPS Location Picker */}
          <GpsLocationPicker
            lat={gpsLat}
            lng={gpsLng}
            label="Detect Pickup GPS"
            onDetected={(loc) => {
              setGpsLat(loc.lat);
              setGpsLng(loc.lng);
              if (loc.address) setPickupAddress(loc.address);
              if (loc.city) setCity(loc.city);
              if (loc.state) setStateName(loc.state);
              if (loc.pincode) setPincode(loc.pincode);
            }}
          />

          <div>
            <label className="block text-xs font-bold text-[#544063] mb-1">Full Pickup Address (Private — Courier Pickup Only) *</label>
            <input
              required
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              placeholder="House/Flat no., Street, Landmark"
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">City *</label>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="sakura-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">State *</label>
              <input
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="State"
                className="sakura-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Postal / PIN *</label>
              <input
                required
                maxLength={10}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/[^a-zA-Z0-9 -]/g, ""))}
                placeholder="492001"
                className="sakura-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#f1e6ee] bg-[#fcf9fb] p-4 space-y-3">
            <div>
              <div className="text-xs font-black text-[#1b1124]">💳 Payout Account (Private — For Your Earnings)</div>
              <p className="text-[11px] text-[#655273]">
                After verified delivery + 7-day buyer protection hold, payouts settle to your UPI ID or Bank Account.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#544063] mb-1">UPI ID (GPay / PhonePe / Paytm)</label>
                <input
                  value={payoutUpi}
                  onChange={(e) => setPayoutUpi(e.target.value)}
                  placeholder="yourname@upi"
                  className="sakura-input w-full rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#544063] mb-1">Account Holder Name</label>
                <input
                  value={payoutHolder}
                  onChange={(e) => setPayoutHolder(e.target.value)}
                  placeholder="As on bank passbook"
                  className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#544063] mb-1">Bank Account Number (Optional)</label>
                <input
                  value={payoutBank}
                  onChange={(e) => setPayoutBank(e.target.value.replace(/[^0-9]/g, ""))}
                  placeholder="Account number"
                  className="sakura-input w-full rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#544063] mb-1">IFSC Code (Optional)</label>
                <input
                  value={payoutIfsc}
                  onChange={(e) => setPayoutIfsc(e.target.value.toUpperCase())}
                  placeholder="e.g. SBIN0001234"
                  className="sakura-input w-full rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {profileMsg && <p className="text-xs font-bold accent-text">{profileMsg}</p>}
          <button disabled={saving} className="sakura-btn rounded-full px-6 py-2.5 text-sm font-bold">
            {saving ? "Saving..." : "Save Artist Profile & Location"}
          </button>
        </form>
      )}

      {tab === "upload" && (
        <form onSubmit={submitCreation} className="sakura-card rounded-[2rem] p-6 space-y-4 max-w-2xl">
          <h2 className="text-base font-extrabold">Publish Live-Captured Creation</h2>

          <div>
            <label className="block text-xs font-bold text-[#544063] mb-1.5">Listing Type</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                ["paid", "Paid Drop", "Set your value (₹)"],
                ["free_gift", "Free Gift Drop", "₹0 + Delivery Fee"],
                ["showcase", "Showcase Only", "CV Portfolio only"],
              ].map(([k, label, sub]) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => setListingMode(k as any)}
                  className={`rounded-2xl border p-3 text-left transition ${
                    listingMode === k
                      ? "border-pink-400 bg-white shadow-sm"
                      : "border-white/80 bg-white/55 hover:bg-white/80"
                  }`}
                >
                  <div className="text-xs font-extrabold text-[#1b1124]">{label}</div>
                  <div className="text-[10px] text-[#655273]">{sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Creation Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Handmade Watercolor Anime Portrait"
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {UPLOAD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {listingMode !== "showcase" && (
            <div className="grid grid-cols-2 gap-3">
              {listingMode === "paid" ? (
                <div>
                  <label className="block text-xs font-bold text-[#544063] mb-1">Your Value (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="100"
                    className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              ) : (
                <div className="rounded-xl bg-white/85 border border-white px-3.5 py-2.5 text-xs accent-text font-semibold flex items-center">
                  Item Price: ₹0 (Fan pays delivery & handling)
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-[#544063] mb-1">Pieces Available</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#544063] mb-1">Description (Materials, Size, Craft Details)</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="100% hand-painted on 300gsm watercolor paper, A4 size..."
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="rounded-2xl border border-[#f1e6ee] bg-[#fcf9fb] p-4 space-y-3">
                <div className="text-xs font-black text-[#1b1421]">Craft Specifications (Shown on Product Page)</div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#544063] mb-1">Materials Used</label>
                    <input
                      value={materials}
                      onChange={(e) => setMaterials(e.target.value)}
                      placeholder="e.g. Acrylic on 300gsm paper, Polymer clay"
                      className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#544063] mb-1">Size / Dimensions</label>
                    <input
                      value={dimensions}
                      onChange={(e) => setDimensions(e.target.value)}
                      placeholder="e.g. A4 (21×30 cm) or 8 cm keychain"
                      className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#544063] mb-1">Dispatch Time (Days)</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={dispatchDays}
                      onChange={(e) => setDispatchDays(e.target.value)}
                      className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#544063] mb-1">Approx. Weight (Grams)</label>
                    <input
                      type="number"
                      min={10}
                      max={10000}
                      value={weightGrams}
                      onChange={(e) => setWeightGrams(e.target.value)}
                      className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#544063] mb-1">Handmade Care Instructions</label>
                  <input
                    value={careInstructions}
                    onChange={(e) => setCareInstructions(e.target.value)}
                    placeholder="e.g. Keep away from direct water; wipe gently with dry cloth"
                    className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <LiveCameraCapture onUploaded={(url) => setMediaUrls((prev) => [...prev, url])} />

          {mediaUrls.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {mediaUrls.map((u, i) => (
                <img key={i} src={u} alt="Captured craft" className="h-16 w-16 rounded-xl object-cover border border-white shadow-sm" />
              ))}
            </div>
          )}

          {uploadMsg && <p className="text-xs font-bold accent-text">{uploadMsg}</p>}
          <button disabled={saving} className="sakura-btn rounded-full px-6 py-2.5 text-sm font-bold">
            {saving ? "Publishing..." : "Submit for Verification"}
          </button>
        </form>
      )}

      {tab === "items" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {myItems.length === 0 ? (
            <div className="sakura-card col-span-full rounded-3xl p-8 text-center text-xs text-[#655273]">
              You haven&apos;t uploaded any creations yet.
            </div>
          ) : (
            myItems.map((p) => {
              const stockNum = Number(p.stock_qty ?? 0);
              const isEditing = editItem?.id === p.id;
              return (
                <div key={p.id} className="sakura-card rounded-2xl p-4 space-y-3">
                  <div className="flex gap-3 items-center">
                    <div className="h-16 w-16 rounded-xl bg-white/70 overflow-hidden shrink-0 border border-[#f1e6ee]">
                      {p.media_urls?.[0] && <img src={p.media_urls[0]} alt={p.title} className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="truncate text-sm font-bold">{p.title}</div>
                      <div className="text-xs accent-text font-bold">
                        {p.listing_mode === "free_gift" ? "Free Gift" : p.listing_mode === "showcase" ? "Showcase" : `₹${p.seller_price}`}
                        {p.listing_mode !== "showcase" && (
                          <span className={`ml-2 text-[10px] font-extrabold ${stockNum <= 0 ? "text-rose-600" : "text-emerald-700"}`}>
                            • {stockNum <= 0 ? "Sold Out" : `${stockNum} in stock`}
                          </span>
                        )}
                      </div>
                      <span className="inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#544063]">
                        {p.status}
                      </span>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="rounded-xl bg-[#fcf9fb] border border-[#f1e6ee] p-3 space-y-2 text-xs">
                      <input
                        value={editItem.title || ""}
                        onChange={(e) => setEditItem({ ...editItem, title: e.target.value })}
                        placeholder="Title"
                        className="sakura-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        {p.listing_mode === "paid" && (
                          <input
                            type="number"
                            min={1}
                            value={editItem.seller_price ?? 0}
                            onChange={(e) => setEditItem({ ...editItem, seller_price: e.target.value })}
                            placeholder="Price ₹"
                            className="sakura-input rounded-lg px-2.5 py-1.5 text-xs"
                          />
                        )}
                        {p.listing_mode !== "showcase" && (
                          <input
                            type="number"
                            min={0}
                            value={editItem.stock_qty ?? 0}
                            onChange={(e) => setEditItem({ ...editItem, stock_qty: e.target.value })}
                            placeholder="Stock Qty"
                            className="sakura-input rounded-lg px-2.5 py-1.5 text-xs"
                          />
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={itemBusyId === p.id}
                          onClick={saveItemEdit}
                          className="sakura-btn rounded-full px-3.5 py-1 text-[11px] font-extrabold disabled:opacity-60"
                        >
                          {itemBusyId === p.id ? "Saving..." : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditItem(null)}
                          className="rounded-full border border-[#f1e6ee] bg-white px-3 py-1 text-[11px] font-bold text-[#655273]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#f1e6ee]">
                      <button
                        type="button"
                        onClick={() => setEditItem({ ...p })}
                        className="rounded-full border border-pink-200 bg-[#fff0f6] px-3 py-1 text-[10px] font-extrabold accent-text"
                      >
                        ✎ Edit
                      </button>
                      {p.listing_mode !== "showcase" && (
                        <button
                          type="button"
                          disabled={itemBusyId === p.id}
                          onClick={() => quickRestockItem(p)}
                          className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-extrabold text-emerald-700"
                        >
                          +1 Stock
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={itemBusyId === p.id}
                        onClick={() => deleteOwnItem(p)}
                        className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[10px] font-extrabold text-rose-700 ml-auto"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
      {tab === "orders" && (
        <div className="space-y-4">
          {(() => {
            const validOrders = incomingOrders.filter((r) => r.orders?.status !== "cancelled");
            const totalSales = validOrders.reduce((s, r) => s + Number(r.unit_price || 0) * Number(r.quantity || 1), 0);
            const deliveredOrders = validOrders.filter((r) => r.orders?.status === "delivered");
            const activeHold = validOrders
              .filter((r) => r.orders?.status !== "delivered")
              .reduce((s, r) => s + Number(r.unit_price || 0) * Number(r.quantity || 1), 0);
            return (
              <div className="grid grid-cols-3 gap-3">
                <div className="sakura-card rounded-2xl p-3.5">
                  <div className="text-[10px] font-bold text-[#655273]">Total Sales</div>
                  <div className="text-lg font-black accent-text">₹{totalSales}</div>
                </div>
                <div className="sakura-card rounded-2xl p-3.5">
                  <div className="text-[10px] font-bold text-[#655273]">In Progress / Hold</div>
                  <div className="text-lg font-black text-[#1b1124]">₹{activeHold}</div>
                </div>
                <div className="sakura-card rounded-2xl p-3.5">
                  <div className="text-[10px] font-bold text-[#655273]">Completed Orders</div>
                  <div className="text-lg font-black text-emerald-700">{deliveredOrders.length}</div>
                </div>
              </div>
            );
          })()}
          <div className="sakura-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#1b1124]">Incoming Orders & Courier Pickup ({incomingOrders.length})</h2>
              <p className="text-xs text-[#655273]">
                Whenever a fan orders your drawing or craft, it appears here immediately with courier pickup time & agent details.
              </p>
            </div>
          </div>

          {incomingOrders.length === 0 ? (
            <div className="sakura-card rounded-3xl p-8 text-center text-xs text-[#655273]">
              No incoming orders yet. Once a fan claims one of your creations, you will get an instant notification here.
            </div>
          ) : (
            <div className="space-y-3">
              {incomingOrders.map((row) => {
                const ord = row.orders || {};
                const prod = row.products || {};
                const addr = ord.shipping_address || {};
                const thumb = Array.isArray(prod.media_urls) ? prod.media_urls[0] : null;
                const isPacked = row.item_status === "packed" || ["packed", "pickup_scheduled", "shipped", "out_for_delivery", "delivered"].includes(ord.status);

                return (
                  <div key={row.id} className="sakura-card rounded-3xl p-5 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1e6ee] pb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-14 w-14 rounded-2xl bg-pink-50 overflow-hidden border border-[#f1e6ee] shrink-0">
                          {thumb && <img src={thumb} alt={prod.title || "Art"} className="h-full w-full object-cover" />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-black text-[#1b1124] truncate">{prod.title || "Handmade Creation"}</div>
                          <div className="text-xs text-[#655273]">
                            Order #{String(ord.id || row.order_id).slice(0, 8)} • Qty: <strong>{row.quantity}</strong> • ₹{row.unit_price}
                          </div>
                          {ord.created_at && (
                            <div className="text-[10px] text-[#8e8299]">
                              Ordered on {new Date(ord.created_at).toLocaleString()}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                        ord.status === "delivered"
                          ? "bg-emerald-100 text-emerald-700"
                          : isPacked
                          ? "bg-indigo-100 text-indigo-700"
                          : "bg-pink-100 text-pink-700"
                      }`}>
                        {ord.status === "delivered"
                          ? "✓ Delivered"
                          : ord.status === "shipped"
                          ? "🚚 In Transit"
                          : ord.status === "pickup_scheduled"
                          ? "📦 Pickup Scheduled"
                          : isPacked
                          ? "✓ Packed — Awaiting Pickup"
                          : "🔔 New Order — Pack Now"}
                      </span>
                    </div>

                    {/* Courier Pickup Info Box */}
                    <div className="rounded-2xl border border-[#f1e6ee] bg-[#fcf9fb] p-3.5 space-y-1.5 text-xs">
                      <div className="font-black text-[#1b1124]">🚚 Courier Pickup Details (Who & When)</div>
                      {ord.courier_name || ord.pickup_scheduled_at || ord.pickup_agent_info ? (
                        <div className="space-y-1 text-[#4a3e54]">
                          {ord.courier_name && (
                            <div>Courier Partner: <strong className="text-[#1b1124]">{ord.courier_name}</strong></div>
                          )}
                          {ord.pickup_scheduled_at && (
                            <div>Pickup Time: <strong className="text-emerald-700">{ord.pickup_scheduled_at}</strong></div>
                          )}
                          {ord.pickup_agent_info && (
                            <div>Pickup Agent: <strong className="text-[#1b1124]">{ord.pickup_agent_info}</strong></div>
                          )}
                          {ord.awb_code && (
                            <div>AWB Tracking #: <strong className="font-mono text-[#1b1124]">{ord.awb_code}</strong></div>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#655273]">
                          {isPacked
                            ? "You marked this piece Packed! WishCraft Admin / Shiprocket is scheduling your pickup agent & time — details will appear right here."
                            : "Pack your artwork safely and tap the button below so courier pickup can be scheduled at your saved pickup address."}
                        </p>
                      )}
                      {addr.city && (
                        <div className="pt-1 text-[11px] text-[#655273]">
                          Destination: <strong>{[addr.city, addr.state, addr.pincode].filter(Boolean).join(", ")}</strong>
                        </div>
                      )}
                    </div>

                    {!isPacked && ord.status !== "cancelled" && (
                      <button
                        type="button"
                        disabled={packingId === row.id}
                        onClick={() => markItemPacked(ord.id || row.order_id, row.id)}
                        className="sakura-btn rounded-full px-5 py-2.5 text-xs font-extrabold disabled:opacity-60"
                      >
                        {packingId === row.id ? "Updating..." : "✓ Mark Packed & Ready for Courier Pickup"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "support" && (
        <div className="grid lg:grid-cols-2 gap-5 items-start">
          <form onSubmit={sendSupportTicket} className="sakura-card rounded-[2rem] p-5 sm:p-6 space-y-3.5">
            <div>
              <h2 className="text-base font-extrabold text-[#1b1124]">Direct Chat with Admin Support</h2>
              <p className="text-xs text-[#655273]">Report any problem, complaint, or question. Admin will review your profile & reply directly here.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                required
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="Your Name *"
                className="sakura-input rounded-xl px-3.5 py-2 text-sm"
              />
              <input
                required
                type="email"
                value={supEmail}
                onChange={(e) => setSupEmail(e.target.value)}
                placeholder="Your Email *"
                className="sakura-input rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <PhoneInput required value={supPhone} onChange={setSupPhone} placeholder="Phone number *" />
              <select
                value={supSubject}
                onChange={(e) => setSupSubject(e.target.value)}
                className="sakura-input rounded-xl px-3.5 py-2 text-sm"
              >
                <option value="Order / Delivery Issue">Order / Delivery Issue</option>
                <option value="Payout / Payment Query">Payout / Payment Query</option>
                <option value="Creation Approval Help">Creation Approval Help</option>
                <option value="Report Bug / Complaint">Report Bug / Complaint</option>
                <option value="Other Help">Other Help</option>
              </select>
            </div>
            <textarea
              required
              rows={4}
              value={supMsg}
              onChange={(e) => setSupMsg(e.target.value)}
              placeholder="Write your problem or complaint clearly..."
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
            {supStatus && (
              <p className={`text-xs font-bold ${supStatus.startsWith("✓") ? "text-emerald-700" : "text-rose-600"}`}>
                {supStatus}
              </p>
            )}
            <button disabled={sendingTicket} className="sakura-btn rounded-full px-6 py-2.5 text-xs font-extrabold disabled:opacity-60">
              {sendingTicket ? "Sending..." : "Send to Admin Support"}
            </button>
          </form>

          <div className="sakura-card rounded-[2rem] p-5 sm:p-6 space-y-3">
            <h2 className="text-base font-extrabold text-[#1b1124]">My Support Chat History ({tickets.length})</h2>
            {tickets.length === 0 ? (
              <p className="text-xs text-[#655273] py-6 text-center">No support requests yet. Use the form to message Admin anytime.</p>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {tickets.map((t) => (
                  <div key={t.id} className="rounded-2xl border border-[#f1e6ee] bg-white/90 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#1b1124]">{t.subject}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          t.status === "resolved"
                            ? "bg-emerald-100 text-emerald-700"
                            : t.status === "in_progress"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-pink-100 text-pink-700"
                        }`}
                      >
                        {t.status === "resolved" ? "✓ Solved" : t.status === "in_progress" ? "In Progress" : "Pending"}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {getTicketMessages(t).map((m, idx) => (
                        <div
                          key={idx}
                          className={
                            m.sender === "admin"
                              ? "mr-4 rounded-2xl rounded-tl-sm bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-emerald-950 space-y-0.5"
                              : "ml-4 rounded-2xl rounded-tr-sm bg-[#fff0f6] border border-pink-100 p-2.5 text-xs text-[#2d2436] space-y-0.5"
                          }
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-[10px] font-extrabold ${m.sender === "admin" ? "text-emerald-800" : "accent-text"}`}>
                              {m.sender === "admin" ? "Admin Support" : "You"} • {new Date(m.at).toLocaleString()}
                            </span>
                            {m.sender === "admin" && !t.user_read && idx === getTicketMessages(t).length - 1 && (
                              <button type="button" onClick={() => markTicketRead(t.id)} className="text-[10px] font-extrabold text-emerald-700 underline">
                                Mark Read
                              </button>
                            )}
                          </div>
                          <p className="whitespace-pre-wrap">{m.text}</p>
                        </div>
                      ))}
                    </div>
                    {t.status !== "resolved" ? (
                      <div className="flex gap-2 pt-1">
                        <input
                          value={replyInputs[t.id] || ""}
                          onChange={(e) => setReplyInputs((prev) => ({ ...prev, [t.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              replyToTicket(t);
                            }
                          }}
                          placeholder="Reply on this same problem..."
                          className="sakura-input flex-1 rounded-xl px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          disabled={replyingId === t.id || !(replyInputs[t.id] || "").trim()}
                          onClick={() => replyToTicket(t)}
                          className="sakura-btn rounded-xl px-4 py-2 text-xs font-extrabold disabled:opacity-50 shrink-0"
                        >
                          {replyingId === t.id ? "..." : "Reply"}
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] font-bold text-emerald-700">✓ Problem Solved. Start a new ticket on the left for a new issue.</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}