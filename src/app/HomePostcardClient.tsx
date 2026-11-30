"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import ChristmasPostcard from "@/components/ChristmasPostcard";
import { RevealData } from "@/components/UnboxForm";
import ChristmasMusicPlayer from "@/components/ChristmasMusicPlayer";
import SnowEffect from "@/components/SnowEffect";
import FairyLights from "@/components/FairyLights";

interface HomePostcardClientProps {
  settings: {
    companyName: string;
    companyLogo: string;
    rules?: string;
  };
}

const emptySubscribe = () => () => {};

export default function HomePostcardClient({ settings }: HomePostcardClientProps) {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<RevealData["currentUser"] | null>(null);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("ss_user_data");
      if (raw) {
        const parsed = JSON.parse(raw) as RevealData;
        setCurrentUser(parsed.currentUser);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleLoginSuccess = (data: RevealData) => {
    try {
      sessionStorage.setItem("ss_user_data", JSON.stringify(data));
      sessionStorage.setItem("ss_flow_step", "event");
      window.dispatchEvent(new Event("ss-session-change"));
    } catch {
      // ignore
    }
    // Navigate straight to the Event Hub!
    router.push("/event");
  };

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
        <nav className="w-full bg-white/95 border-b border-red-100 sticky top-0 z-40 transition-all shadow-xs">
          <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 overflow-hidden">
            {/* Logo */}
            <div className="flex items-center gap-2 sm:gap-3 group shrink min-w-0">
              <div className="relative flex items-center shrink-0">
                <span className="absolute -top-3.5 -left-2 text-xl select-none filter drop-shadow-sm group-hover:rotate-12 transition-transform z-10">
                  🎅
                </span>
                <img
                  src={settings.companyLogo}
                  alt={settings.companyName}
                  className="h-8 sm:h-10 max-w-[120px] sm:max-w-[160px] object-contain py-0.5"
                />
              </div>
              <span className="hidden md:inline-block text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 shrink-0">
                Thư Mời Giáng Sinh 2026 🎄
              </span>
            </div>

            {/* Right: Music & Nav actions */}
            <div className="flex items-center gap-2 shrink-0">
              {currentUser && (
                <Link
                  href="/event"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md hover:from-red-500 hover:to-rose-500 transition active:scale-95"
                  title="Vào trang Đêm Tiệc"
                >
                  <span>Vào Đêm Tiệc</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}

              <ChristmasMusicPlayer autoPlay={true} />

              <Link
                href="/penalty"
                className="inline-flex items-center gap-1 py-1.5 px-2.5 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-bold text-xs rounded-xl transition shadow-xs active:scale-95 cursor-pointer"
                title="Vòng Quay Hình Phạt"
              >
                <span>🎯</span>
                <span className="hidden sm:inline">Vòng Quay</span>
              </Link>
            </div>
          </div>
        </nav>

        <FairyLights />

        {/* Banner if already logged in */}
        {mounted && currentUser && (
          <div className="max-w-4xl mx-auto px-4 mt-4 relative z-20">
            <div className="p-3 bg-gradient-to-r from-emerald-50 via-white to-red-50 border-2 border-emerald-300 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-2 shadow-xs text-center sm:text-left">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-stone-800 font-medium">
                <span className="text-base">🎅</span>
                <span>
                  Bạn đã đăng nhập với tư cách:{" "}
                  <strong className="text-red-700 font-bold">{currentUser.name}</strong> (Phòng{" "}
                  {currentUser.department})
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/event"
                  className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center gap-1"
                >
                  <span>Vào Đêm Tiệc 🎄</span>
                </Link>
                <Link
                  href="/mission"
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center gap-1"
                >
                  <span>Xem Nhiệm Vụ 🎁</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Central Full-page Postcard Section */}
        <div className="max-w-6xl mx-auto px-2.5 sm:px-4 py-6 sm:py-10 relative z-20">
          <ChristmasPostcard
            companyName={settings.companyName}
            companyLogo={settings.companyLogo}
            customRules={settings.rules}
            currentUser={currentUser}
            onSuccess={handleLoginSuccess}
          />
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-20 border-t border-stone-200/60 bg-white/95 py-6 px-4 text-center text-xs text-stone-600 mt-8">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-medium">
            <img src={settings.companyLogo} alt={settings.companyName} className="h-6 w-auto object-contain" />
            <span>•</span>
            <span>Secret Santa © 2026</span>
          </div>

          <div className="flex items-center gap-4 font-medium">
            <Link href="/event" className="hover:text-red-600 transition">
              🎄 Đêm tiệc
            </Link>
            <Link href="/penalty" className="hover:text-red-600 transition">
              🎯 Vòng quay hình phạt
            </Link>
            <Link href="/admin" className="hover:text-stone-900 transition">
              ⚙️ Quản trị
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
