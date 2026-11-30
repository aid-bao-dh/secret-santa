"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import {
  Gift,
  Download,
  HelpCircle,
  Building,
  ShieldCheck,
  Check,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import { generateSecretSantaCard } from "@/lib/generateCardImage";
import { RevealData } from "@/components/UnboxForm";
import ChristmasMusicPlayer from "@/components/ChristmasMusicPlayer";
import SnowEffect from "@/components/SnowEffect";
import FairyLights from "@/components/FairyLights";

interface MissionClientProps {
  settings: {
    companyName: string;
    companyLogo: string;
  };
}

const emptySubscribe = () => () => {};

export default function MissionClient({ settings }: MissionClientProps) {
  const router = useRouter();
  const [userData, setUserData] = useState<RevealData | null>(null);
  const [activeTab, setActiveTab] = useState<"recipient" | "hints">("recipient");
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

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
      const parsed = JSON.parse(raw) as RevealData;
      setUserData(parsed);

      // Fire celebratory confetti on arrival
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.4 },
        colors: ["#dc2626", "#16a34a", "#f59e0b", "#ffffff"],
      });
    } catch {
      router.replace("/");
    }
  }, [router]);

  const handleDownload = async () => {
    if (!userData || !userData.giftRecipient) {
      alert("Chưa có thông tin người nhận để tạo thẻ!");
      return;
    }
    setIsDownloading(true);
    setDownloadSuccess(false);
    try {
      const dataUrl = await generateSecretSantaCard({
        currentUser: userData.currentUser,
        giftRecipient: userData.giftRecipient,
        santaHints: userData.santaHints || [],
        santaMysteryAvatar: userData.santaMysteryAvatar,
      });

      const link = document.createElement("a");
      const safeName = userData.currentUser.name.replace(/\s+/g, "_");
      link.download = `The-Nhiem-Vu-Secret-Santa-${safeName}.png`;
      link.href = dataUrl;
      link.click();
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 4000);
    } catch (err) {
      console.error(err);
      alert("Không thể tạo ảnh thẻ nhiệm vụ lúc này. Vui lòng thử lại!");
    } finally {
      setIsDownloading(false);
    }
  };

  if (!mounted || !userData) {
    return (
      <div className="min-h-screen bg-[#FAF7F0] flex items-center justify-center">
        <div className="text-center p-6">
          <div className="text-4xl animate-bounce mb-3">🎁</div>
          <p className="text-xs font-bold text-stone-500 uppercase tracking-widest">
            Đang mở mật thư nhiệm vụ...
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
        {/* Navigation Bar */}
        <nav className="w-full bg-white/95 border-b border-red-100 sticky top-0 z-40 transition-all shadow-xs">
          <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 overflow-hidden">
            {/* Left: Back button to Event Hub */}
            <Link
              href="/event"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-800 rounded-xl text-xs sm:text-sm font-bold shadow-xs transition active:scale-95 cursor-pointer shrink-0"
              title="Quay lại trang Đêm Tiệc"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Đêm Tiệc</span>
            </Link>

            {/* Center: Company Logo */}
            <Link href="/event" className="flex items-center gap-2 group shrink min-w-0">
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
            </Link>

            {/* Right: User Badge & Music */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="hidden min-[420px]:flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-red-600 to-rose-600 text-white border border-amber-300 rounded-xl text-xs font-bold shadow-sm">
                <span>🎅</span>
                <span className="truncate max-w-[110px]">{userData.currentUser.name}</span>
              </div>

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

        {/* ========================================================================= */}
        {/* MAIN MISSION CARD CONTAINER                                              */}
        {/* ========================================================================= */}
        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-6 sm:py-10 relative z-20">
          <div className="bg-white border-2 border-red-500/40 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.12)] overflow-hidden text-stone-900">
            {/* Festive Crimson Card Header */}
            <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-700 p-5 sm:p-7 text-center relative shadow-md text-white">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 border border-white/40 rounded-full text-xs font-bold text-white mb-2.5 shadow-xs">
                <span>✨</span>
                <span>BẢO MẬT • BẮC CỰC GỬI ĐẾN</span>
                <span>✨</span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-holiday font-black text-white tracking-wide drop-shadow">
                THẺ NHIỆM VỤ GIÁNG SINH 🎅
              </h1>

              <p className="text-xs sm:text-sm text-red-100 mt-2 font-medium">
                Giao phó cho:{" "}
                <strong className="text-white font-black underline decoration-yellow-300">
                  {userData.currentUser.name}
                </strong>{" "}
                (Phòng {userData.currentUser.department})
              </p>
            </div>

            {/* Holiday Red & Green Tabs */}
            <div className="grid grid-cols-2 bg-stone-100 p-2 gap-2 border-b border-stone-200">
              <button
                onClick={() => setActiveTab("recipient")}
                className={`py-3 px-3 text-xs sm:text-sm font-bold rounded-2xl transition flex items-center justify-center gap-2 border cursor-pointer ${
                  activeTab === "recipient"
                    ? "bg-red-600 text-white border-red-700 shadow-md shadow-red-600/30"
                    : "bg-white text-stone-600 border-stone-200 hover:text-red-700 hover:bg-stone-50"
                }`}
              >
                <Gift className="w-4 h-4 shrink-0" />
                <span>Người Bạn Tặng Quà</span>
              </button>

              <button
                onClick={() => setActiveTab("hints")}
                className={`py-3 px-3 text-xs sm:text-sm font-bold rounded-2xl transition flex items-center justify-center gap-2 border cursor-pointer ${
                  activeTab === "hints"
                    ? "bg-emerald-600 text-white border-emerald-700 shadow-md shadow-emerald-600/30"
                    : "bg-white text-stone-600 border-stone-200 hover:text-emerald-700 hover:bg-stone-50"
                }`}
              >
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>Gợi Ý Về Santa 🕵️</span>
              </button>
            </div>

            {/* TAB CONTENT */}
            <div className="p-5 sm:p-8 bg-stone-50/50">
              {activeTab === "recipient" ? (
                /* TAB 1: RECIPIENT PROFILE */
                <div key="recipient" className="space-y-4">
                  <div className="bg-white rounded-3xl p-5 sm:p-7 border-2 border-red-200 shadow-xs relative flex flex-col items-center text-center">
                    {!userData.giftRecipient ? (
                      <div className="py-8">
                        <span className="text-4xl block mb-3">⏳</span>
                        <h3 className="text-xl font-bold text-red-800 mb-2 font-holiday">
                          Đang Chuẩn Bị Ghép Cặp
                        </h3>
                        <p className="text-xs sm:text-sm text-stone-600 max-w-sm mx-auto leading-relaxed">
                          {userData.message ||
                            "Ban tổ chức đang chuẩn bị danh sách ghép cặp. Bạn vui lòng theo dõi đồng hồ đếm ngược và quay lại vào ngày công bố nhé! 🎄"}
                        </p>
                      </div>
                    ) : (
                      <>
                        <span className="inline-block px-4 py-1.5 bg-red-600 text-white font-bold rounded-full text-xs shadow-sm mb-4">
                          🎁 BẠN CHÍNH LÀ SANTA BÍ MẬT CỦA:
                        </span>

                        {/* Circular Avatar */}
                        <div className="relative inline-block mb-3">
                          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden border-4 border-red-500 shadow-md mx-auto bg-stone-100">
                            {userData.giftRecipient.avatar ? (
                              <img
                                src={userData.giftRecipient.avatar}
                                alt={userData.giftRecipient.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-5xl bg-red-600 text-white font-bold font-holiday">
                                {userData.giftRecipient.name.charAt(0)}
                              </div>
                            )}
                          </div>
                          <span className="absolute -bottom-1 -right-1 text-2xl filter drop-shadow">
                            🎄
                          </span>
                        </div>

                        {/* Recipient Name */}
                        <h2 className="text-2xl sm:text-4xl font-holiday font-black text-red-800 tracking-tight">
                          {userData.giftRecipient.name}
                        </h2>

                        {/* Department Badge */}
                        <div className="flex items-center justify-center gap-1 mt-2">
                          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-emerald-600 text-white text-xs sm:text-sm font-bold rounded-full shadow-sm">
                            <Building className="w-3.5 h-3.5" />
                            Phòng {userData.giftRecipient.department}
                          </span>
                        </div>

                        {/* Bio (if any) */}
                        {userData.giftRecipient.bio && (
                          <div className="w-full mt-4 p-4 bg-stone-50 rounded-2xl text-left border border-stone-200">
                            <span className="text-[11px] font-bold text-stone-500 uppercase block mb-1">
                              Đôi nét về đồng nghiệp:
                            </span>
                            <p className="text-xs sm:text-sm text-stone-700 leading-relaxed font-medium">
                              {userData.giftRecipient.bio}
                            </p>
                          </div>
                        )}

                        {/* Recipient's Preferences / Wishlist */}
                        {userData.giftRecipient.questions &&
                        userData.giftRecipient.questions.length > 0 ? (
                          <div className="w-full mt-5 p-4 sm:p-5 bg-stone-50 rounded-2xl text-left border border-stone-200">
                            <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs sm:text-sm uppercase tracking-wider mb-3">
                              <span>✨</span>
                              <span>Manh Mối Sở Thích Của Bạn Ấy (Gợi Ý Chọn Quà):</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {userData.giftRecipient.questions.map((q, idx) => (
                                <div
                                  key={idx}
                                  className="bg-white p-3 rounded-xl border border-stone-200 shadow-2xs hover:border-emerald-300 transition"
                                >
                                  <div className="text-[10px] font-bold text-emerald-700 uppercase tracking-wide truncate">
                                    {q.question}
                                  </div>
                                  <div className="text-xs sm:text-sm font-bold text-stone-800 mt-1 leading-snug">
                                    {q.answer}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="w-full mt-5 p-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl text-left">
                            <div className="flex items-center gap-1.5 text-amber-800 font-bold text-xs uppercase tracking-wider mb-1">
                              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                              <span>Mẹo Nhỏ Cho Santa:</span>
                            </div>
                            <p className="text-xs text-stone-600 leading-relaxed">
                              Đồng nghiệp chưa điền khảo sát sở thích. Bật mí: Bạn có thể chọn những món quà Giáng sinh thiết thực văn phòng (ly giữ nhiệt, bình nước, gối tựa lưng, nến thơm, tất Noel...) hoặc quan sát nhẹ bàn làm việc của bạn ấy nhé! 🎁
                            </p>
                          </div>
                        )}

                        {/* Budget Guideline (< 200k) */}
                        <div className="w-full mt-5 p-4 bg-red-50/70 border border-red-200 rounded-2xl shadow-inner text-left">
                          <div className="flex items-center gap-2 text-red-700 font-bold text-xs uppercase tracking-wider mb-1.5">
                            <Sparkles className="w-4 h-4 text-amber-500" />
                            <span>Gợi Ý Chuẩn Bị Quà (Dưới 200.000đ):</span>
                          </div>
                          <p className="text-stone-800 text-xs sm:text-sm leading-relaxed font-medium">
                            Mọi người tự do chọn một món quà bất ngờ, thú vị hoặc thiết thực trong khoảng giá trị{" "}
                            <strong className="text-red-700 font-bold">dưới 200.000đ</strong> để dành tặng đồng nghiệp nhé! 🎁
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 text-center flex items-center justify-center gap-2 font-medium">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Nhớ giữ bí mật danh tính để mang lại sự bất ngờ tại buổi tiệc nhé!</span>
                  </div>
                </div>
              ) : (
                /* TAB 2: HINTS ABOUT SANTA */
                <div key="hints" className="space-y-4">
                  <div className="text-center">
                    {/* Mystery Santa Blurred Avatar Frame */}
                    <div className="relative inline-block mb-2 group">
                      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-emerald-500 shadow-md mx-auto bg-stone-100 overflow-hidden relative">
                        {userData.santaMysteryAvatar ? (
                          <>
                            <img
                              src={userData.santaMysteryAvatar}
                              alt="Mystery Santa"
                              className="w-full h-full object-cover scale-105 select-none pointer-events-none transition-transform duration-300 group-hover:scale-115"
                              draggable={false}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/25 via-transparent to-transparent pointer-events-none" />
                          </>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-4xl bg-emerald-700 text-white font-bold">
                            🎅
                          </div>
                        )}

                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <span className="text-2xl sm:text-3xl font-black text-red-600 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                            ?
                          </span>
                        </div>
                      </div>

                      <span className="absolute -bottom-1 -right-1 px-2.5 py-0.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[10px] font-black rounded-full border-2 border-white shadow-md flex items-center gap-1 tracking-wider uppercase">
                        🕵️ Hồ sơ mật
                      </span>
                    </div>

                    <h3 className="text-xl sm:text-3xl font-holiday font-black text-emerald-800 mt-1">
                      Santa Bí Mật Của Bạn
                    </h3>
                    <p className="text-stone-600 text-xs sm:text-sm max-w-md mx-auto mt-1 font-sans leading-relaxed">
                      Chân dung đã được <strong>làm mờ bảo mật</strong>! Hãy kết hợp bóng dáng với{" "}
                      <strong>3 manh mối độc quyền</strong> bên dưới để truy tìm danh tính nhé! 🔍
                    </p>
                  </div>

                  <div className="space-y-3 mt-4">
                    {(userData.santaHints || []).map((hint, index) => {
                      const parts = hint.split(":");
                      const title = parts[0]?.trim();
                      const answer = parts.slice(1).join(":")?.trim();

                      return (
                        <div
                          key={index}
                          className="bg-white border-2 border-emerald-200 rounded-2xl p-4 shadow-xs flex items-start gap-3 hover:border-emerald-400 transition"
                        >
                          <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-black text-xs shrink-0 mt-0.5 shadow-sm">
                            {index + 1}
                          </span>
                          <div className="flex-1">
                            <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                              {title}
                            </div>
                            <div className="text-sm sm:text-base font-bold text-stone-800 mt-0.5 leading-snug">
                              {answer || hint}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs sm:text-sm text-emerald-800 text-center font-medium">
                    🔍 Hãy giữ kín suy đoán của bạn và chờ đến ngày khui quà để xem bạn đoán trúng không nhé!
                  </div>
                </div>
              )}
            </div>

            {/* CARD BOTTOM ACTION BAR */}
            <div className="p-4 sm:p-6 bg-stone-100 border-t border-stone-200 flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleDownload}
                disabled={isDownloading}
                className="btn-shimmer flex-1 py-3.5 sm:py-4 px-5 bg-gradient-to-r from-red-600 to-emerald-600 hover:from-red-500 hover:to-emerald-500 text-white font-black rounded-2xl transition flex items-center justify-center gap-2 shadow-lg shadow-red-600/25 hover:-translate-y-0.5 active:scale-98 disabled:opacity-50 cursor-pointer"
              >
                {downloadSuccess ? (
                  <>
                    <Check className="w-5 h-5 text-yellow-300" />
                    <span>Đã Tải Thành Công! 🎉</span>
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    <span>
                      {isDownloading ? "Đang xuất bưu thiếp..." : "Tải Bưu Thiếp Nhiệm Vụ (PNG)"}
                    </span>
                  </>
                )}
              </button>

              <Link
                href="/penalty"
                className="py-3.5 sm:py-4 px-6 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-2xl transition text-center shadow-md active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>🎯 Vòng Quay Phạt</span>
              </Link>

              <Link
                href="/event"
                className="py-3.5 sm:py-4 px-6 bg-stone-200 hover:bg-stone-300 text-stone-700 font-bold rounded-2xl transition text-center active:scale-95 cursor-pointer"
              >
                Về Đêm Tiệc
              </Link>
            </div>
          </div>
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
            <Link href="/" className="hover:text-red-600 transition">
              💌 Thư mời
            </Link>
            <Link href="/event" className="hover:text-red-600 transition">
              🎄 Đêm tiệc
            </Link>
            <Link href="/penalty" className="hover:text-red-600 transition">
              🎯 Vòng quay
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
