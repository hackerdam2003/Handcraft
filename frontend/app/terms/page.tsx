export const metadata = {
  title: "Terms & Conditions | WishCraft",
  description: "Platform terms, creator responsibility, and delivery & handling policies for WishCraft.",
};

export default function TermsPage() {
  return (
    <article className="sakura-card mx-auto max-w-3xl rounded-3xl p-6 sm:p-10 space-y-5 text-sm leading-relaxed text-[#4d3b59]">
      <h1 className="text-2xl font-extrabold text-[#1e1326]">Terms & Conditions</h1>
      <p className="text-xs text-[#7c668a]">Last updated: December 2026</p>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1e1326]">1. Platform Role</h2>
        <p>
          WishCraft operates as an independent online showcase and technology intermediary connecting handmade craft artists
          with fans and collectors. WishCraft does not manufacture, stock, or own the fan-made creations listed by independent creators.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1e1326]">2. Artist & Creator Responsibility</h2>
        <p>
          Every creator is solely responsible for the authenticity, handmade craftsmanship, safety, and intellectual property
          compliance of their uploads. Creators must capture real-time camera photos/videos of their physical craft and must
          not share off-platform payment or contact handles.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1e1326]">3. Free Gift Drops, Delivery & Handling Charges</h2>
        <p>
          Artists may choose to offer select creations as Free Gift Drops (creation price ₹0). Fans claiming a Free Gift Drop
          or ordering a paid drop pay applicable courier delivery charges and platform management/handling fees shown transparently
          before checkout.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1e1326]">4. Verification & Removal</h2>
        <p>
          WishCraft reserves the right to review, hold, or remove any listing or account that violates community standards,
          authenticity checks, or intellectual property notices.
        </p>
      </section>
    </article>
  );
}
