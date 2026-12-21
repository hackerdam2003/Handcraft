import { redirect } from "next/navigation";

export default function LegacySellerLoginRedirect() {
  redirect("/creator/login");
}
