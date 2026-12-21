import { redirect } from "next/navigation";

export default function LegacySellerRedirect() {
  redirect("/creator");
}
