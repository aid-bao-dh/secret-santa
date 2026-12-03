import { connection } from "next/server";
import { redirect } from "next/navigation";
import { revealIsOpen } from "@/lib/survey";
import { getSettings } from "@/lib/db";
import EventClient from "./EventClient";

export default async function EventPage() {
  await connection();
  const settings = await getSettings();
  if (!revealIsOpen(settings.revealDate)) redirect("/");

  return (
    <EventClient
      settings={{
        companyName: settings.companyName || "GLOBAL SAFE",
        companyLogo: settings.companyLogo || "/assets/logo.png",
        revealDate: settings.revealDate || "2026-11-27T00:00:00",
        eventDate: settings.eventDate || "2026-12-24T18:00:00",
        rules: settings.rules,
      }}
    />
  );
}

