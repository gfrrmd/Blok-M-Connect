import { redirect } from "next/navigation";

export default function LegacyCirclesPage() {
  redirect("/community?tab=circles");
}
