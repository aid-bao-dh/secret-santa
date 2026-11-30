import { connection } from "next/server";
import { getSettings } from "@/lib/db";
import MissionClient from "./MissionClient";

export default async function MissionPage() {
  await connection();
  const settings = await getSettings();

  return (
    <MissionClient
      settings={{
        companyName: settings.companyName || "GLOBAL SAFE",
        companyLogo: settings.companyLogo || "/assets/logo.png",
      }}
    />
  );
}
