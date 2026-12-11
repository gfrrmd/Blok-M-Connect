import { redirect } from "next/navigation";

export default function LegacySpotsPage() {
  redirect("/community?tab=spots");
}
