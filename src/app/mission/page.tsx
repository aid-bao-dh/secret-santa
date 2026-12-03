import { connection } from "next/server";
import { redirect } from "next/navigation";
import { revealIsOpen } from "@/lib/survey";
import { getSettings } from "@/lib/db";
import MissionClient from "./MissionClient";

export default async function MissionPage() {
  await connection();
  const settings = await getSettings();
  if (!revealIsOpen(settings.revealDate)) redirect("/");

  return (
    <MissionClient
      settings={{
        companyName: settings.companyName || "GLOBAL SAFE",
        companyLogo: settings.companyLogo || "/assets/logo.png",
      }}
    />
  );
}

