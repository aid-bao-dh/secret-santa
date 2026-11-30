"use client";

import Link from "next/link";
import ChristmasMusicPlayer from "./ChristmasMusicPlayer";

interface NavbarProps {
  companyName?: string;
  companyLogo?: string;
  currentUser?: {
    name: string;
    department: string;
  } | null;
  onLogout?: () => void;
  onReopenLetter?: () => void;
}

export default function Navbar({ companyName = "GLOBAL SAFE", companyLogo = "/assets/logo.png", currentUser, onLogout, onReopenLetter }: NavbarProps) {
  const handleLetterClick = () => {
    if (onReopenLetter) {
      onReopenLetter();
    } else {
      window.dispatchEvent(new Event("reopen-welcome-letter"));
    }
  };
  return (
    <nav className="w-full bg-white/98 border-b border-red-100 sticky top-0 z-40 transition-all shadow-xs">
      <div className="max-w-6xl mx-auto px-2.5 sm:px-6 h-16 flex items-center justify-between gap-1.5 sm:gap-4 overflow-hidden">
        {/* Left: Company Logo with Festive Santa Hat */}
        <Link href="/" className="flex items-center gap-2 sm:gap-3 group shrink min-w-0">
          <div className="relative flex items-center shrink-0">
            {/* Small Santa Hat over logo */}
            <span className="absolute -top-3.5 -left-2 text-xl select-none filter drop-shadow-sm group-hover:rotate-12 transition-transform z-10">🎅</span>

            {companyLogo ? (
              <img src={companyLogo} alt={companyName} className="h-9 sm:h-11 max-w-[110px] min-[390px]:max-w-[135px] sm:max-w-[170px] object-contain py-0.5" />
            ) : (
              /* Stylish Company Logo Badge */
              <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 bg-red-50 border border-red-200 rounded-xl group-hover:border-red-400 transition">
                <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-red-600 text-white flex items-center justify-center font-black text-xs shadow-xs">{companyName.charAt(0) || "G"}</div>
                <span className="font-extrabold text-xs sm:text-sm text-stone-800 tracking-wide uppercase truncate">{companyName}</span>
              </div>
            )}
          </div>

          <span className="hidden md:inline-block text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 shrink-0">Sự Kiện Nội Bộ 🎄</span>
        </Link>

        {/* Right: Quick Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {currentUser && (
            <div className="flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white border border-amber-300 rounded-xl text-xs sm:text-sm font-black shadow-md max-w-[95px] min-[380px]:max-w-[125px] sm:max-w-none">
              <span className="text-xs sm:text-sm shrink-0">🎅</span>
              <span className="truncate">{currentUser.name}</span>
              <span className="hidden sm:inline text-amber-200 text-xs font-semibold shrink-0">({currentUser.department})</span>
            </div>
          )}

          {/* Background Christmas Music Player (Active by default) */}
          <ChristmasMusicPlayer autoPlay={true} />

          <Link
            href="/"
            className="flex items-center gap-1 py-1.5 sm:py-2 px-2 sm:px-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-bold text-xs rounded-xl transition shadow-xs active:scale-95 cursor-pointer shrink-0"
            title="Xem lại Thư Mời"
          >
            <span>💌</span>
            <span className="hidden sm:inline">Thư Mời</span>
          </Link>

          <Link
            href="/penalty"
            className="flex items-center gap-1 py-1.5 sm:py-2 px-2 sm:px-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-bold text-xs rounded-xl transition shadow-xs active:scale-95 cursor-pointer shrink-0"
            title="Vòng Quay Hình Phạt"
          >
            <span>🎯</span>
            <span className="hidden sm:inline">Vòng Quay</span>
          </Link>
        </div>
      </div>
    </nav>
  );
}
