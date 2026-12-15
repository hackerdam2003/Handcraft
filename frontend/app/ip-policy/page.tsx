export const metadata = {
  title: "Fan-Art & IP / DMCA Policy | WishCraft",
  description: "Unofficial fan-made craft notice, non-affiliation statement, and IP/DMCA takedown procedure.",
};

export default function IpPolicyPage() {
  return (
    <article className="sakura-card mx-auto max-w-3xl rounded-3xl p-6 sm:p-10 space-y-5 text-sm leading-relaxed text-[#4d3b59]">
      <h1 className="text-2xl font-extrabold text-[#1e1326]">Fan-Art & Intellectual Property (DMCA) Policy</h1>
      <p className="text-xs text-[#7c668a]">Last updated: December 2026</p>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1e1326]">1. Unofficial Fan-Made Showcase & Non-Affiliation</h2>
        <p>
          WishCraft is an independent community showcase for handmade crafts. WishCraft is not affiliated with, endorsed by,
          sponsored by, or officially connected to any game publisher, anime studio, or trademark holder. All third-party
          character names and franchises belong to their respective owners.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1e1326]">2. Creator Compliance</h2>
        <p>
          Creators uploading fan-inspired handmade works confirm that their items are personally handcrafted and comply with
          applicable fan-art guidelines and copyright laws. Mass-produced factory bootlegs, official logo counterfeits, and
          copied artwork are strictly prohibited.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1e1326]">3. Notice & Takedown Procedure</h2>
        <p>
          If you are a rights holder or authorized representative and believe a listing infringes your intellectual property,
          send a takedown notice with the listing URL, proof of ownership, and your contact details. Valid requests are
          reviewed and removed promptly.
        </p>
      </section>
    </article>
  );
}
