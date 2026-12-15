export const metadata = {
  title: "Terms & Conditions | WishCraft",
  description: "WishCraft handmade-only standards, no-AI art rule, creator pricing freedom, and 7-day verification & payout hold.",
};

export default function TermsPage() {
  return (
    <article className="sakura-card mx-auto max-w-3xl rounded-[2rem] p-6 sm:p-10 space-y-6 text-sm leading-relaxed text-[#433152]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1b1124]">Terms & Conditions</h1>
        <p className="text-xs text-[#735e82] mt-1">Last updated: December 2026</p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">1. Platform Role as a Digital Intermediary</h2>
        <p>
          WishCraft operates as an independent online creator showcase and technology intermediary that connects verified
          handmade artists with fans and collectors. WishCraft does not manufacture, warehouse, or claim ownership of
          creations published by independent creators.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">2. Strict 100% Handmade & Human-Created Standard</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Personal Craftsmanship Only:</strong> Every craft, clay piece, resin charm, plushie, drawing, or painting submitted on WishCraft must be personally handcrafted, hand-drawn, or hand-painted by the registered creator.</li>
          <li><strong>Zero Reselling or Dropshipping:</strong> Purchasing ready-made or factory-manufactured products from local markets or other websites and re-uploading them as handmade is strictly forbidden.</li>
          <li><strong>Zero AI-Generated Art:</strong> AI-generated artwork, AI-printed posters, or automated generative designs are strictly prohibited.</li>
          <li><strong>Live Camera Authenticity:</strong> Creators must verify each listing using real-time camera capture directly from their device.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">3. Flexible Creator Pricing & Free Gift Drops</h2>
        <p>
          Artists have full freedom to choose how they share their work: they may set their own fair price (for example ₹100
          or any value reflecting their craft), publish a <strong>Free Gift Drop</strong> (creation price ₹0 where fans pay
          only courier delivery and platform handling charges), or display pieces as <strong>Portfolio Showcase</strong> only.
          All delivery and platform management fees are displayed transparently before checkout.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">4. Verification & 7-Day (1-Week) Payout Hold</h2>
        <p>
          To protect collectors and verify genuine delivery and craftsmanship, order payments are held securely for
          <strong> 7 days (1 week)</strong> following order verification and delivery confirmation. Once the 7-day verification
          window clears with no authenticity or damage dispute, the creator&apos;s earnings (after applicable platform fees) are
          released directly to their registered payout account.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">5. Off-Platform Contact & Enforcement</h2>
        <p>
          Sharing phone numbers, WhatsApp/Telegram IDs, external payment links, or off-platform solicitation handles in bios
          or listings is prohibited. WishCraft may review, hold, or remove any listing or suspend any account that breaches
          these Terms, fails authenticity verification, or receives a valid intellectual property notice.
        </p>
      </section>
    </article>
  );
}
