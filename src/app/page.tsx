import { connection } from "next/server";
import { getSettings } from "@/lib/db";
import HomePostcardClient from "./HomePostcardClient";
import Link from "next/link";
import Image from "next/image";
import Countdown from "@/components/Countdown";
import SnowEffect from "@/components/SnowEffect";
import { revealIsOpen, surveyClosedMessage, vietnamTime } from "@/lib/survey";

export default async function HomePage() {
  await connection();
  const settings = await getSettings().catch((error: unknown) => {
    console.error("Home settings unavailable:", error);
    return null;
  });
  if (!settings) {
    return (
      <main className="mx-auto max-w-xl px-5 py-16 text-stone-900">
        <h1 className="text-2xl font-bold">Secret Santa</h1>
        <p role="alert" className="mt-4">Tạm thời không tải được lịch sự kiện.</p>
        <form action="/" className="mt-4">
          <button type="submit" className="rounded-full bg-red-800 px-5 py-2 font-bold text-white">Thử lại</button>
        </form>
        <Link href="/survey" prefetch={false} className="mt-4 inline-block text-red-800 underline">Đến trang khảo sát</Link>
      </main>
    );
  }

  if (!revealIsOpen(settings.revealDate)) {
    const surveyMessage = surveyClosedMessage(settings);
    const revealTime = vietnamTime(settings.revealDate);
    const revealParts = Number.isFinite(revealTime) ? new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(revealTime) : [];
    const { hour, minute, day, month } = Object.fromEntries(revealParts.map(({ type, value }) => [type, value]));
    const revealLabel = hour && `${hour}:${minute} · ${day}/${month}`;

    return (
      <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-[#142c25] text-[#fff5e5]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(120deg,#142c25_15%,#142c25eb_60%,#142c25bd),url('/assets/event-bg.jpg')] bg-size-[cover,440px]" />
        <SnowEffect />
        <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center gap-4 px-5 pt-6 sm:px-10 sm:pt-10">
          <div className="rounded-full bg-[#fff5e5] px-4 py-2">
            <Image src={settings.companyLogo || "/assets/logo.png"} alt="" width={90} height={28} unoptimized className="h-5 w-auto max-w-24 object-contain" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f4ddac]">{settings.companyName || "GLOBAL SAFE"}</span>
        </header>
        <div className="relative z-20 mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 py-16 sm:px-10 md:grid-cols-[1.05fr_0.95fr] md:gap-14 md:py-24">
          <section className="motion-safe:animate-fade-up">
            <p className="mb-5 inline-block rounded-full border border-[#f4ddac]/30 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f4ddac]">Secret Santa · 2026</p>
            <h1 className="max-w-xl text-balance font-holiday text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">Thiệp mời <span className="text-[#f4ddac]">sắp mở.</span></h1>
            <p className="mt-5 max-w-md text-pretty text-base leading-relaxed text-[#f2e8d6] sm:text-lg">Một món quà đang chờ được trao. Đến giờ mở cổng, bạn sẽ biết mình là Secret Santa của ai.</p>
            <Link href="/survey" prefetch={false} className="group mt-7 inline-flex items-center gap-4 rounded-full bg-[#f4ddac] py-2 pr-2 pl-5 font-bold text-[#142c25] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4ddac] motion-safe:active:scale-[0.98]">
              {surveyMessage ? "Xem trang khảo sát" : "Điền khảo sát Secret Santa"} <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-[#142c25]/10">›</span>
            </Link>
            {surveyMessage && <p className="mt-3 text-sm font-medium text-[#f4ddac]">{surveyMessage}</p>}
          </section>
          <section aria-label="Đếm ngược mở thiệp" className="motion-safe:animate-fade-up rounded-[2rem] bg-[#f4ddac]/15 p-1.5 ring-1 ring-[#f4ddac]/30">
            <div className="rounded-[calc(2rem-0.375rem)] bg-[#fff5e5] px-4 py-6 text-[#142c25] sm:px-7 sm:py-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#87502c]">Giờ mở thiệp</p>
              {revealLabel && <p className="mt-2 text-xl font-extrabold tabular-nums">{revealLabel} <span className="text-xs font-medium">· Giờ Việt Nam</span></p>}
              {revealLabel ? (
                <>
                  <Countdown revealDate={settings.revealDate} eventDate={settings.eventDate} variant="lobby" />
                  <p className="mt-4 text-sm text-[#486156]">Tải lại trang khi đếm ngược kết thúc để mở thiệp.</p>
                </>
              ) : <p className="mt-4 text-sm text-[#486156]">Ban tổ chức chưa công bố giờ mở thiệp.</p>}
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <HomePostcardClient
      settings={{
        companyName: settings.companyName || "GLOBAL SAFE",
        companyLogo: settings.companyLogo || "/assets/logo.png",
        rules: settings.rules,
        eventDate: settings.eventDate,
      }}
    />
  );
}
