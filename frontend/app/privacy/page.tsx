export const metadata = {
  title: "Privacy Policy | WishCraft",
  description: "How WishCraft handles account profiles, uploads, and shipping information.",
};

export default function PrivacyPage() {
  return (
    <article className="sakura-card mx-auto max-w-3xl rounded-3xl p-6 sm:p-10 space-y-5 text-sm leading-relaxed text-[#4d3b59]">
      <h1 className="text-2xl font-extrabold text-[#1e1326]">Privacy Policy</h1>
      <p>
        We collect only the information needed to operate your WishCraft account, public artist portfolio, and courier deliveries
        (such as name, email, public profile details, and shipping address/pincode).
      </p>
      <p>
        Payments are processed securely through third-party payment gateways; WishCraft does not store your card or UPI PINs.
        You may update your profile details anytime or request account deletion.
      </p>
    </article>
  );
}
