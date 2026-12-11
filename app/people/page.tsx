import { redirect } from "next/navigation";

export default function LegacyPeoplePage() {
  redirect("/community?tab=people");
}
