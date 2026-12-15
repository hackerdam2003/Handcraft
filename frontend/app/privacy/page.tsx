export const metadata = {
  title: "Privacy Policy | WishCraft",
  description: "How WishCraft protects your account, portfolio data, payments, and future optional ID verification for Verified Star badges.",
};

export default function PrivacyPage() {
  return (
    <article className="sakura-card mx-auto max-w-3xl rounded-[2rem] p-6 sm:p-10 space-y-6 text-sm leading-relaxed text-[#433152]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1b1124]">Privacy Policy</h1>
        <p className="text-xs text-[#735e82] mt-1">Last updated: December 2026</p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">1. Information We Collect</h2>
        <p>
          We collect only the essential information required to run your WishCraft account, public CV-ready artist portfolio,
          and courier deliveries — including your name, email address, public bio/specialty, live-captured craft media, and
          shipping pincode/address.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">2. Optional Future Identity Verification & Verified Star / Blue Tick</h2>
        <p>
          Government ID verification is <strong>not required right now</strong> to join WishCraft. As the platform grows, we
          plan to introduce an optional government-backed identity verification step for creators. Artists who choose to
          complete this verification in the future will receive an official <strong>Verified Blue / Star Tick</strong> on their
          public profile to boost collector trust. Any verification details collected in the future will be encrypted, used
          strictly for identity confirmation and fraud prevention, and never shown publicly.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">3. Secure Payments & 7-Day Settlement Protection</h2>
        <p>
          All payments are processed through regulated third-party payment gateways. WishCraft never stores your debit/credit
          card numbers, CVV, or UPI PINs. Basic transaction metadata is used solely to manage delivery tracking, 7-day
          settlement holds, and fraud prevention.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-extrabold text-[#1b1124]">4. Your Control & Data Deletion</h2>
        <p>
          You can update your public profile details anytime inside your account settings or request permanent deletion of your
          account and associated personal data.
        </p>
      </section>
    </article>
  );
}
