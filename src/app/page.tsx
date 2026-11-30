import { connection } from "next/server";
import { getSettings } from "@/lib/db";
import HomePostcardClient from "./HomePostcardClient";

export default async function HomePage() {
  await connection();
  const settings = await getSettings();

  return (
    <HomePostcardClient
      settings={{
        companyName: settings.companyName || "GLOBAL SAFE",
        companyLogo: settings.companyLogo || "/assets/logo.png",
        rules: settings.rules,
      }}
    />
  );
}
