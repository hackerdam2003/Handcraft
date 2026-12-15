export const metadata = {
  title: "Community Art, Originality & IP Policy | WishCraft",
  description: "WishCraft's independent artist community standards, human-made originality rules, and fast IP/DMCA notice-and-takedown process.",
};

export default function IpPolicyPage() {
  return (
    <article className="sakura-card mx-auto max-w-3xl rounded-[2rem] p-6 sm:p-10 space-y-6 text-sm leading-relaxed text-[#433152]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1b1124]">Community Art, Originality & Intellectual Property Policy</h1>
        <p className="text-xs text-[#735e82] mt-1">Last updated: December 2026</p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">1. Independent Creator Community & Platform Neutrality</h2>
        <p>
          WishCraft is an independent creative platform built for human artists to showcase handmade crafts, original drawings,
          paintings, and community-inspired artworks. WishCraft operates strictly as a neutral technology intermediary and does
          not claim any partnership, sponsorship, or endorsement from third-party game studios, publishers, or entertainment
          brands. All third-party trademarks and franchise names remain the property of their respective owners.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">2. Human-Made Originality & Creator Responsibility</h2>
        <p>
          Every artist publishing on WishCraft affirms that their work is genuinely handcrafted, hand-drawn, or hand-painted
          by them and complies with applicable copyright laws and published community fan-art guidelines. AI-generated art,
          factory-made bootlegs, counterfeit brand logos, and copied artwork from other creators are strictly prohibited.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">3. Respect for Rights Holders & Fast Notice-and-Takedown</h2>
        <p>
          We respect intellectual property rights worldwide. If you are a rights holder or authorized agent and believe any
          user-submitted listing infringes your copyright or trademark, please submit a written notice containing the exact
          listing URL, proof of ownership, and your contact information. Verified notices are acted on promptly, and repeat
          infringers are permanently removed from the platform.
        </p>
      </section>
    </article>
  );
}
