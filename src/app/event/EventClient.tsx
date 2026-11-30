"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import { Gift, ArrowRight, ShieldCheck } from "lucide-react";
import { RevealData } from "@/components/UnboxForm";
import { playChristmasChime } from "@/components/WelcomeLetter";
import SnowEffect from "@/components/SnowEffect";
import FairyLights from "@/components/FairyLights";
import Navbar from "@/components/Navbar";
import Countdown from "@/components/Countdown";
import RulesSection from "@/components/RulesSection";
import RevealOnScroll from "@/components/RevealOnScroll";

interface EventClientProps {
  settings: {
    companyName: string;
    companyLogo: string;
    revealDate: string;
    eventDate: string;
    rules?: string;
  };
}

const emptySubscribe = () => () => {};

export default function EventClient({ settings }: EventClientProps) {
  const router = useRouter();
  const [userData, setUserData] = useState<RevealData | null>(null);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("ss_user_data");
      if (!raw) {
        router.replace("/");
        return;
      }
      setUserData(JSON.parse(raw) as RevealData);
    } catch {
      router.replace("/");
    }
  }, [router]);

  const handleOpenMission = () => {
    playChristmasChime();
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.5 },
      colors: ["#dc2626", "#16a34a", "#f59e0b", "#ffffff"],
    });
    router.push("/mission");
  };

  const handleLogout = () => {
    try {
      sessionStorage.removeItem("ss_user_data");
      sessionStorage.removeItem("ss_flow_step");
    } catch {
      // ignore
    }
    router.push("/");
  };

  if (!mounted || !userData) {
    return (
      <div className="min-h-screen bg-[#FAF7F0] flex items-center justify-center">
        <div className="text-center p-6">
          <div className="text-4xl animate-bounce mb-3">🎄</div>
          <p className="text-xs font-bold text-stone-500 uppercase tracking-widest">
            Secret Santa 2026 • Đang tải...
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen relative overflow-x-hidden w-full flex flex-col justify-between">
      {/* Christmas Wallpaper Background */}
      <div
        className="fixed inset-0 pointer-events-none -z-10 overflow-hidden bg-[#FAF7F0] bg-repeat bg-top"
        style={{
          backgroundImage: "url('/assets/event-bg.jpg')",
          backgroundSize: "440px auto",
        }}
      />

      <SnowEffect />

      <div>
        {/* Top Navbar */}
        <Navbar
          companyName={settings.companyName}
          companyLogo={settings.companyLogo}
          currentUser={userData.currentUser}
          onLogout={handleLogout}
        />

        <FairyLights />

        {/* Hero Header */}
        <header className="pt-8 sm:pt-12 pb-4 text-center px-3 sm:px-4 relative z-20 max-w-4xl mx-auto w-full">
          <span
            className="hidden lg:block absolute left-2 top-14 text-3xl opacity-70 select-none pointer-events-none"
            aria-hidden="true"
          >
            🎄
          </span>
          <span
            className="hidden lg:block absolute right-2 top-20 text-3xl opacity-70 select-none pointer-events-none"
            aria-hidden="true"
          >
            🔔
          </span>

          {/* Greeting Badge */}
          <div className="inline-flex max-w-full flex-wrap justify-center items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 bg-red-600 border-2 border-emerald-600 rounded-2xl sm:rounded-full text-xs sm:text-sm font-bold text-white shadow-md mb-6 text-center leading-snug">
            <span className="text-base shrink-0">🎅</span>
            <span className="break-words">
              CHÀO BẠN: {userData.currentUser.name.toUpperCase()} • PHÒNG {userData.currentUser.department}
            </span>
            <span className="text-base shrink-0">✨</span>
          </div>

          <h1 className="text-2xl min-[380px]:text-3xl sm:text-6xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-rose-600 to-emerald-700 leading-tight sm:leading-tight mb-4 break-words">
            MÙA NOEL NÀY, BẠN LÀ SANTA CỦA AI?
          </h1>

          <p className="text-stone-700 text-xs sm:text-base max-w-xl mx-auto leading-relaxed mb-6 font-medium px-2">
            Mở hộp quà bí mật từ Bắc Cực, trao gửi món quà yêu thương (ngân sách dưới 200.000đ) và cùng thử tài thám tử giải mã danh tính Santa của bạn! ✨🎁
          </p>

          {/* COUNTDOWN */}
          <div className="animate-fade-up">
            <Countdown revealDate={settings.revealDate} eventDate={settings.eventDate} />
          </div>
        </header>

        {/* INTERACTIVE 3D GIFT BOX SECTION */}
        <section className="max-w-xl mx-auto px-3 sm:px-4 my-8 relative z-20 text-center w-full">
          <RevealOnScroll delay={80}>
            <div className="bg-white border-2 border-red-500/35 rounded-3xl p-4 sm:p-9 shadow-[0_20px_50px_rgba(0,0,0,0.08)] relative overflow-hidden">
              <div className="absolute top-3 left-4 text-2xl select-none">✨</div>
              <div className="absolute top-3 right-4 text-2xl select-none">❄️</div>

              {/* 3D Gift Box Button */}
              <div
                onClick={handleOpenMission}
                className="inline-block relative cursor-pointer select-none transition-transform duration-300 hover:scale-105 active:scale-95 my-3"
                title="Bấm để mở thẻ nhiệm vụ!"
              >
                <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl bg-gradient-to-br from-red-500 via-rose-600 to-red-800 shadow-[0_18px_36px_rgba(220,38,38,0.4)] border-3 border-amber-300 flex items-center justify-center relative">
                  <div className="absolute inset-y-0 w-7 sm:w-8 bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-500 shadow-sm" />
                  <div className="absolute inset-x-0 h-7 sm:h-8 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 shadow-sm" />
                  <div className="absolute -top-5 text-4xl sm:text-5xl filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.3)]">
                    🎀
                  </div>
                  <Gift className="w-12 h-12 sm:w-14 sm:h-14 text-white z-10 drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]" />
                  <div className="absolute -bottom-3 -right-2 bg-emerald-600 text-white text-[11px] font-black px-3 py-1 rounded-full shadow-md border border-emerald-300 rotate-[-6deg] flex items-center gap-1">
                    <span>🏷️ Mở Quà</span>
                  </div>
                </div>
              </div>

              <h2 className="text-xl sm:text-3xl font-holiday font-bold text-red-800 mt-4 drop-shadow-sm break-words">
                Hộp Quà Của {userData.currentUser.name} 🎁
              </h2>

              <p className="text-stone-600 text-xs sm:text-sm mt-1 max-w-md mx-auto leading-relaxed">
                Nhiệm vụ trao quà bí mật và 3 manh mối truy tìm Santa đã được phong ấn trong hộp quà này!
              </p>

              {/* Action Buttons */}
              <div className="mt-6 space-y-3">
                <button
                  onClick={handleOpenMission}
                  className="btn-shimmer w-full py-3.5 sm:py-4 px-3 sm:px-6 bg-gradient-to-r from-red-600 via-rose-600 to-emerald-600 hover:from-red-500 hover:to-emerald-500 text-white font-black text-xs min-[360px]:text-sm sm:text-lg rounded-2xl shadow-xl shadow-red-600/30 transition-all hover:-translate-y-0.5 active:scale-98 border-2 border-amber-200 cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Gift className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-200 shrink-0" />
                  <span className="truncate">BẤM ĐỂ MỞ HỘP QUÀ / XEM THẺ NHIỆM VỤ</span>
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                </button>

                <div className="px-3 sm:px-4 py-2.5 bg-amber-50/90 border border-amber-200/90 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-1.5 text-xs text-amber-950 font-semibold shadow-xs text-center sm:text-left">
                  <span className="flex items-center gap-1.5">
                    <span className="text-base shrink-0">🎁</span>
                    <span>
                      Ngân sách: <strong className="text-red-700 font-bold">Dưới 200.000đ</strong> (tự do chọn quà)
                    </span>
                  </span>
                  <span className="text-emerald-700 flex items-center gap-1 shrink-0">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Giữ bí mật</span>
                  </span>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </section>

        {/* EVENT RULES REFERENCE */}
        <section className="max-w-4xl mx-auto px-4 my-8 relative z-20">
          <RevealOnScroll delay={100}>
            <RulesSection customRules={settings.rules} />
          </RevealOnScroll>
        </section>
      </div>

      {/* Footer */}
      <footer className="relative z-20 border-t border-stone-200/60 bg-white/95 py-8 px-4 text-center text-xs text-stone-600 mt-12">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-medium">
            <img src={settings.companyLogo} alt={settings.companyName} className="h-6 w-auto object-contain" />
            <span>•</span>
            <span>Secret Santa © 2026</span>
          </div>

          <div className="flex items-center gap-4 font-medium">
            <Link href="/" className="hover:text-red-600 transition">
              💌 Xem lại Thư mời
            </Link>
            <Link href="/mission" className="hover:text-red-600 transition">
              🎁 Thẻ nhiệm vụ
            </Link>
            <Link href="/penalty" className="hover:text-red-600 transition">
              🎯 Vòng quay hình phạt
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
