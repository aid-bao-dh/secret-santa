import Link from "next/link";
import { connection } from "next/server";
import { getSettings } from "@/lib/db";
import { surveyClosedMessage, vietnamTime } from "@/lib/survey";
import SnowEffect from "@/components/SnowEffect";
import SurveyForm from "./SurveyForm";

export default async function SurveyPage() {
  await connection();
  const settings = await getSettings().catch((error: unknown) => {
    console.error("Survey settings unavailable:", error);
    return null;
  });
  const closedMessage = settings && surveyClosedMessage(settings);
  const deadline = vietnamTime(settings?.surveyDeadline);
  const deadlineLabel = Number.isFinite(deadline) && new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", dateStyle: "medium", timeStyle: "short",
  }).format(deadline);

  return (
    <main className="relative isolate min-h-dvh bg-[#142c25] text-[#fff5e5]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(125deg,#142c25_20%,#142c25e8_65%,#142c25b8),url('/assets/event-bg.jpg')] bg-size-[cover,440px]" />
      <SnowEffect />
      <div className="relative z-20 mx-auto grid max-w-6xl items-start gap-9 px-5 py-10 sm:px-10 md:grid-cols-[0.85fr_1.15fr] md:gap-16 md:py-24">
        <header className="motion-safe:animate-fade-up">
          <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-[#f4ddac]/30 px-4 py-2 text-sm font-semibold text-[#f4ddac] hover:bg-white/10"><span aria-hidden="true">‹</span> Về trang chủ</Link>
          <p className="mt-9 text-xs font-semibold uppercase tracking-[0.2em] text-[#f4ddac]">Secret Santa · {settings?.companyName || "GLOBAL SAFE"}</p>
          <h1 className="mt-3 text-balance font-holiday text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Gửi gợi ý <span className="text-[#f4ddac]">cho Santa.</span></h1>
          <p className="mt-4 max-w-sm leading-relaxed text-[#f2e8d6]">Một vài sở thích nhỏ sẽ giúp Santa chọn món quà hợp với bạn hơn.</p>
          {deadlineLabel && <p className="mt-6 text-sm font-semibold text-[#f4ddac]">Hạn chốt: {deadlineLabel} · Giờ Việt Nam</p>}
        </header>
        <section aria-labelledby="survey-heading" className="motion-safe:animate-fade-up rounded-[2rem] bg-[#f4ddac]/15 p-1.5 ring-1 ring-[#f4ddac]/30">
          <div className="rounded-[calc(2rem-0.375rem)] bg-[#fff5e5] p-5 text-[#142c25] sm:p-8">
            <h2 id="survey-heading" className="text-xl font-extrabold sm:text-2xl">Câu hỏi Secret Santa</h2>
            {!settings ? (
              <div className="mt-4 rounded-xl bg-[#142c25]/8 p-4">
                <p role="alert" className="font-medium">Tạm thời không tải được khảo sát. Bạn chưa cần nhập thông tin.</p>
                <form action="/survey" method="get" className="mt-4">
                  <button type="submit" className="rounded-full bg-[#204c39] px-5 py-2 font-bold text-white">Thử lại</button>
                </form>
              </div>
            ) : closedMessage ? (
              <p className="mt-4 rounded-xl bg-[#142c25]/8 p-4 font-medium">{closedMessage}</p>
            ) : (
              <>
                <p className="mt-2 text-sm leading-relaxed text-[#486156]">Bạn có thể sửa đến hạn chốt. Câu trả lời có thể xuất hiện trong nhiệm vụ hoặc manh mối, nên đừng nhập thông tin nhạy cảm.</p>
                <SurveyForm />
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
