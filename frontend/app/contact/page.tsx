"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import PhoneInput, { isValidIntlPhone } from "@/components/PhoneInput";
import { playSfx } from "@/lib/soundEngine";

const SUBJECTS = [
  "General Question",
  "Order / Delivery Help",
  "Artist / Creator Support",
  "Report an Issue / Complaint",
  "Copyright / IP Notice",
];

type ChatMsg = { sender: "user" | "admin"; text: string; at: string };

function getTicketMessages(t: any): ChatMsg[] {
  if (Array.isArray(t?.messages) && t.messages.length > 0) return t.messages;
  const list: ChatMsg[] = [];
  if (t?.message) list.push({ sender: "user", text: t.message, at: t.created_at || new Date().toISOString() });
  if (t?.admin_reply) list.push({ sender: "admin", text: t.admin_reply, at: t.replied_at || t.created_at || new Date().toISOString() });
  return list;
}

export default function ContactUsPage() {
  const [settings, setSettings] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [myTickets, setMyTickets] = useState<any[]>([]);
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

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
    const trimmedPhone = phone.trim();
    if (trimmedPhone && !isValidIntlPhone(trimmedPhone)) {
      playSfx("error");
      setStatusMsg("Please enter a valid phone number with country code (7–15 digits).");
      return;
    }
    if (!message.trim()) return;
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("support_tickets")
        .insert({
          user_id: user?.id || null,
          sender_role: user ? "fan" : "guest",
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: trimmedPhone || null,
          subject,
          message: message.trim(),
          messages: [{ sender: "user", text: message.trim(), at: now }],
          status: "open",
          user_read: true,
          admin_unread: true,
        })
        .select()
        .single();
      if (error) throw error;
      if (data && user) setMyTickets((prev) => [data, ...prev]);
      setMessage("");
      playSfx("success");
      setStatusMsg("✓ Your message has been sent to the WishCraft Support Team! We will reply shortly.");
    } catch (err: any) {
      playSfx("error");
      setStatusMsg(err.message || "Could not send message. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function sendTicketReply(ticket: any) {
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
        })
        .eq("id", ticket.id)
        .select()
        .single();
      if (error) throw error;
      setMyTickets((prev) => prev.map((t) => (t.id === ticket.id ? data : t)));
      setReplyInputs((prev) => ({ ...prev, [ticket.id]: "" }));
      playSfx("success");
    } catch (err: any) {
      playSfx("error");
      setStatusMsg(err.message || "Could not send reply.");
    } finally {
      setReplyingId(null);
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
        <h2 className="text-base font-black text-[#1b1421]">Start a New Support Request</h2>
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
          <PhoneInput value={phone} onChange={setPhone} placeholder="Phone Number (optional)" />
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
          <h2 className="text-sm font-black text-[#1b1421]">Your Support Conversations</h2>
          {myTickets.map((t) => {
            const thread = getTicketMessages(t);
            return (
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

                <div className="space-y-2">
                  {thread.map((m, idx) => (
                    <div
                      key={idx}
                      className={
                        m.sender === "admin"
                          ? "mr-4 rounded-2xl rounded-tl-sm bg-emerald-50 border border-emerald-200 p-3 space-y-0.5"
                          : "ml-4 rounded-2xl rounded-tr-sm bg-[#fff0f6] border border-pink-100 p-3 space-y-0.5"
                      }
                    >
                      <div className={`text-[10px] font-extrabold ${m.sender === "admin" ? "text-emerald-800" : "accent-text"}`}>
                        {m.sender === "admin" ? "WishCraft Admin" : "You"} • {new Date(m.at).toLocaleString()}
                      </div>
                      <p className={`text-xs whitespace-pre-wrap ${m.sender === "admin" ? "text-emerald-950" : "text-[#2d2436]"}`}>
                        {m.text}
                      </p>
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
                          sendTicketReply(t);
                        }
                      }}
                      placeholder="Reply on this same ticket..."
                      className="sakura-input flex-1 rounded-xl px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={replyingId === t.id || !(replyInputs[t.id] || "").trim()}
                      onClick={() => sendTicketReply(t)}
                      className="sakura-btn rounded-xl px-4 py-2 text-xs font-extrabold disabled:opacity-50 shrink-0"
                    >
                      {replyingId === t.id ? "..." : "Reply"}
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] font-bold text-emerald-700">✓ This issue is marked Solved. Start a new request above for a different problem.</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
