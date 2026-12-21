"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { playSfx } from "@/lib/soundEngine";

const SUBJECTS = [
  "General Question",
  "Order / Delivery Help",
  "Artist / Creator Support",
  "Report an Issue / Complaint",
  "Copyright / IP Notice",
];

export default function ContactUsPage() {
  const [settings, setSettings] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [myTickets, setMyTickets] = useState<any[]>([]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    supabase
      .from("site_settings")
      .select("*")
      .eq("id", "main")
      .maybeSingle()
      .then(({ data }) => setSettings(data || null));

    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setUser(data.user);
      setEmail(data.user.email || "");
      const { data: u } = await supabase
        .from("users")
        .select("full_name, phone")
        .eq("id", data.user.id)
        .maybeSingle();
      if (u?.full_name) setName(u.full_name);
      if (u?.phone) setPhone(u.phone);

      const { data: t } = await supabase
        .from("support_tickets")
        .select("*")
        .eq("user_id", data.user.id)
        .order("created_at", { ascending: false });
      setMyTickets(t || []);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg("");
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone && cleanPhone.length !== 10) {
      playSfx("error"); setStatusMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!message.trim()) return;
    setBusy(true);
    try {
      const { data, error } = await supabase
        .from("support_tickets")
        .insert({
          user_id: user?.id || null,
          sender_role: user ? "fan" : "guest",
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: cleanPhone || null,
          subject,
          message: message.trim(),
          status: "open",
          user_read: true,
        })
        .select()
        .single();
      if (error) throw error;
      if (data && user) setMyTickets((prev) => [data, ...prev]);
      setMessage("");
      playSfx("success"); setStatusMsg("✓ Your message has been sent to the WishCraft Support Team! We will reply shortly.");
    } catch (err: any) {
      playSfx("error"); setStatusMsg(err.message || "Could not send message. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const socialLinks = [
    settings?.contact_email && {
      label: "Official Email",
      value: settings.contact_email,
      href: `mailto:${settings.contact_email}`,
      badge: "Gmail / Mail",
    },
    settings?.youtube_url && {
      label: "YouTube",
      value: "Watch & Subscribe",
      href: settings.youtube_url,
      badge: "YouTube",
    },
    settings?.instagram_url && {
      label: "Instagram",
      value: "Follow Updates",
      href: settings.instagram_url,
      badge: "Instagram",
    },
    settings?.discord_url && {
      label: "Discord Community",
      value: "Join Server",
      href: settings.discord_url,
      badge: "Discord",
    },
  ].filter(Boolean) as Array<{ label: string; value: string; href: string; badge: string }>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-black text-[#1b1421]">Contact Us & Help Center</h1>
        <p className="text-xs text-[#6c6178]">
          Have a question, complaint, or need support? Message our team directly or reach us on our official channels.
        </p>
      </div>

      {socialLinks.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-3">
          {socialLinks.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target={s.href.startsWith("mailto:") ? undefined : "_blank"}
              rel="noopener noreferrer"
              className="store-card rounded-2xl p-4 flex items-center justify-between gap-3 hover:border-pink-300 transition"
            >
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-[#fff0f6] px-2.5 py-0.5 text-[10px] font-extrabold accent-text">
                  {s.badge}
                </span>
                <div className="mt-1 text-sm font-extrabold text-[#1b1421] truncate">{s.label}</div>
                <div className="text-xs text-[#6c6178] truncate">{s.value}</div>
              </div>
              <span className="text-xs font-extrabold accent-text shrink-0">Open ↗</span>
            </a>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="store-card rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-black text-[#1b1421]">Send a Support Request</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Full Name *"
            className="sakura-input rounded-xl px-3.5 py-2.5 text-sm"
          />
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your Email Address *"
            className="sakura-input rounded-xl px-3.5 py-2.5 text-sm"
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
            placeholder="10-digit Mobile Number"
            className="sakura-input rounded-xl px-3.5 py-2.5 text-sm"
          />
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="sakura-input rounded-xl px-3.5 py-2.5 text-sm"
          >
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your problem, report, or question in detail..."
          className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
        />
        {statusMsg && (
          <p className={`text-xs font-bold ${statusMsg.startsWith("✓") ? "text-emerald-700" : "text-rose-600"}`}>
            {statusMsg}
          </p>
        )}
        <button disabled={busy} className="sakura-btn rounded-full px-7 py-2.5 text-xs font-extrabold disabled:opacity-60">
          {busy ? "Sending..." : "Send Message to Admin"}
        </button>
      </form>

      {myTickets.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-black text-[#1b1421]">Your Recent Messages</h2>
          {myTickets.map((t) => (
            <div key={t.id} className="store-card rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#1b1421]">{t.subject}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                    t.status === "resolved"
                      ? "bg-emerald-100 text-emerald-700"
                      : t.status === "in_progress"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-pink-100 text-pink-700"
                  }`}
                >
                  {t.status === "resolved" ? "✓ Solved" : t.status === "in_progress" ? "In Progress" : "Open"}
                </span>
              </div>
              <p className="text-xs text-[#4a3e54] bg-[#fcf9fb] rounded-xl p-3 border border-[#f1e6ee]">{t.message}</p>
              {t.admin_reply && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-1">
                  <div className="text-[10px] font-extrabold text-emerald-800">Admin Reply:</div>
                  <p className="text-xs text-emerald-950">{t.admin_reply}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
