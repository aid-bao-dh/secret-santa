"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import {
  Gift,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  Eye,
  ChevronDown,
  ChevronUp,
  HelpCircle,
} from "lucide-react";
import type { IMatch, IUser } from "@/lib/types";

interface SantaBatchRevealProps {
  isFullscreen: boolean;
  soundEnabled: boolean;
  onPlayFanfare: () => void;
}

const STORAGE_KEY = "ss_santa_batch_reveal_v2";
const BATCH_SIZE = 5;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function PersonAvatar({
  user,
  name,
  variant,
  size = "lg",
}: {
  user?: IUser;
  name: string;
  variant: "santa" | "recipient";
  size?: "md" | "lg";
}) {
  const initial = (name || "?").trim().charAt(0).toUpperCase();
  const sizeClass =
    size === "lg"
      ? "w-24 h-24 sm:w-28 sm:h-28 text-3xl"
      : "w-16 h-16 sm:w-20 sm:h-20 text-xl";
  const ringClass =
    variant === "santa"
      ? "border-red-400 bg-red-600 text-white"
      : "border-emerald-400 bg-emerald-600 text-white";

  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={name}
        className={`${sizeClass} rounded-full object-cover border-4 shadow-lg shrink-0 ${
          variant === "santa" ? "border-red-400" : "border-emerald-400"
        }`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full border-4 flex items-center justify-center font-black shadow-lg shrink-0 ${ringClass}`}
    >
      {initial}
    </div>
  );
}

export default function SantaBatchReveal({
  isFullscreen,
  soundEnabled,
  onPlayFanfare,
}: SantaBatchRevealProps) {
  const [loading, setLoading] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [matches, setMatches] = useState<IMatch[]>([]);
  const [users, setUsers] = useState<IUser[]>([]);
  const [fetchError, setFetchError] = useState("");

  const [order, setOrder] = useState<string[]>([]);
  const [drawnCount, setDrawnCount] = useState(0);
  const [currentBatchIds, setCurrentBatchIds] = useState<string[]>([]);
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const userMap = useMemo(() => {
    const map = new Map<string, IUser>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const matchMap = useMemo(() => {
    const map = new Map<string, IMatch>();
    matches.forEach((m) => map.set(m.id, m));
    return map;
  }, [matches]);

  const flippedSet = useMemo(() => new Set(flippedIds), [flippedIds]);

  const persistProgress = useCallback(
    (
      nextOrder: string[],
      nextDrawn: number,
      nextBatch: string[],
      nextFlipped: string[]
    ) => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            order: nextOrder,
            drawnCount: nextDrawn,
            currentBatchIds: nextBatch,
            flippedIds: nextFlipped,
          })
        );
      } catch {
        // ignore
      }
    },
    []
  );

  const initOrderFromMatches = useCallback((loadedMatches: IMatch[]) => {
    const validIds = new Set(loadedMatches.map((m) => m.id));
    let nextOrder: string[] = [];
    let nextDrawn = 0;
    let nextBatch: string[] = [];
    let nextFlipped: string[] = [];

    try {
      const savedRaw = localStorage.getItem(STORAGE_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as {
          order?: string[];
          drawnCount?: number;
          currentBatchIds?: string[];
          flippedIds?: string[];
        };
        const savedOrder = (parsed.order || []).filter((id) => validIds.has(id));
        const missingIds = loadedMatches
          .map((m) => m.id)
          .filter((id) => !savedOrder.includes(id));

        if (savedOrder.length > 0) {
          nextOrder = [...savedOrder, ...shuffleArray(missingIds)];
          nextDrawn = Math.min(
            Math.max(0, parsed.drawnCount || 0),
            nextOrder.length
          );
          nextBatch = (parsed.currentBatchIds || []).filter((id) =>
            validIds.has(id)
          );
          nextFlipped = (parsed.flippedIds || []).filter((id) =>
            validIds.has(id)
          );
        }
      }
    } catch {
      // ignore localStorage errors
    }

    if (nextOrder.length === 0) {
      nextOrder = shuffleArray(loadedMatches.map((m) => m.id));
      nextDrawn = 0;
      nextBatch = [];
      nextFlipped = [];
    }

    setOrder(nextOrder);
    setDrawnCount(nextDrawn);
    setCurrentBatchIds(nextBatch);
    setFlippedIds(nextFlipped);
  }, []);

  const applyLoadedData = useCallback(
    (data: { matches?: IMatch[]; users?: IUser[] }) => {
      const loadedMatches: IMatch[] = data.matches || [];
      setMatches(loadedMatches);
      setUsers(data.users || []);
      initOrderFromMatches(loadedMatches);
    },
    [initOrderFromMatches]
  );

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setFetchError("");
    try {
      const res = await fetch("/api/admin/data", { cache: "no-store" });
      if (res.status === 401) {
        setNeedsAuth(true);
        return;
      }
      const data = await res.json();
      if (!data.success) {
        setFetchError(data.message || "Không thể tải danh sách ghép cặp.");
        return;
      }
      setNeedsAuth(false);
      applyLoadedData(data);
    } catch {
      setFetchError("Lỗi kết nối server khi tải dữ liệu Secret Santa.");
    } finally {
      setLoading(false);
    }
  }, [applyLoadedData]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/data", { cache: "no-store" });
        if (cancelled) return;
        if (res.status === 401) {
          setNeedsAuth(true);
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        if (!data.success) {
          setFetchError(data.message || "Không thể tải danh sách ghép cặp.");
          return;
        }
        setNeedsAuth(false);
        applyLoadedData(data);
      } catch {
        if (!cancelled) {
          setFetchError("Lỗi kết nối server khi tải dữ liệu Secret Santa.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyLoadedData]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || authLoading) return;
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: password.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.message || "Mật khẩu Admin không chính xác!");
        setAuthLoading(false);
        return;
      }
      setPassword("");
      setNeedsAuth(false);
      await loadAdminData();
    } catch {
      setAuthError("Lỗi kết nối khi xác thực.");
    } finally {
      setAuthLoading(false);
    }
  };

  const remainingToDraw = Math.max(0, order.length - drawnCount);

  const drawNextBatch = useCallback(() => {
    if (remainingToDraw <= 0) return;

    const batchSize = Math.min(BATCH_SIZE, remainingToDraw);
    const nextBatch = order.slice(drawnCount, drawnCount + batchSize);
    const nextDrawn = drawnCount + batchSize;

    setCurrentBatchIds(nextBatch);
    setDrawnCount(nextDrawn);
    persistProgress(order, nextDrawn, nextBatch, flippedIds);
  }, [drawnCount, flippedIds, order, persistProgress, remainingToDraw]);

  const revealSingleSanta = useCallback(
    (matchId: string) => {
      if (flippedSet.has(matchId)) return;
      const nextFlipped = [...flippedIds, matchId];
      setFlippedIds(nextFlipped);
      persistProgress(order, drawnCount, currentBatchIds, nextFlipped);

      if (soundEnabled) {
        onPlayFanfare();
      }

      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.6 },
        colors: ["#DC2626", "#16A34A", "#F59E0B", "#FFFFFF"],
      });
    },
    [
      currentBatchIds,
      drawnCount,
      flippedIds,
      flippedSet,
      onPlayFanfare,
      order,
      persistProgress,
      soundEnabled,
    ]
  );

  const revealAllInBatch = useCallback(() => {
    const unflipped = currentBatchIds.filter((id) => !flippedSet.has(id));
    if (unflipped.length === 0) return;
    const nextFlipped = [...flippedIds, ...unflipped];
    setFlippedIds(nextFlipped);
    persistProgress(order, drawnCount, currentBatchIds, nextFlipped);

    if (soundEnabled) {
      onPlayFanfare();
    }

    confetti({
      particleCount: 140,
      spread: 90,
      origin: { y: 0.55 },
      colors: ["#DC2626", "#16A34A", "#F59E0B", "#FFFFFF"],
    });
  }, [
    currentBatchIds,
    drawnCount,
    flippedIds,
    flippedSet,
    onPlayFanfare,
    order,
    persistProgress,
    soundEnabled,
  ]);

  // Allow SPACE to draw next 5 when in this tab
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === "Space" && !needsAuth && !loading && remainingToDraw > 0) {
        e.preventDefault();
        drawNextBatch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawNextBatch, loading, needsAuth, remainingToDraw]);

  const handleResetAndShuffle = () => {
    const freshOrder = shuffleArray(matches.map((m) => m.id));
    setOrder(freshOrder);
    setDrawnCount(0);
    setCurrentBatchIds([]);
    setFlippedIds([]);
    persistProgress(freshOrder, 0, [], []);
  };

  const currentBatchMatches = useMemo(
    () =>
      currentBatchIds
        .map((id) => matchMap.get(id))
        .filter((m): m is IMatch => Boolean(m)),
    [currentBatchIds, matchMap]
  );

  const unflippedInBatchCount = useMemo(
    () => currentBatchIds.filter((id) => !flippedSet.has(id)).length,
    [currentBatchIds, flippedSet]
  );

  const allRevealedMatches = useMemo(() => {
    const list = flippedIds
      .map((id) => matchMap.get(id))
      .filter((m): m is IMatch => Boolean(m));
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter(
      (m) =>
        m.santaName.toLowerCase().includes(q) ||
        m.recipientName.toLowerCase().includes(q) ||
        m.santaDepartment.toLowerCase().includes(q) ||
        m.recipientDepartment.toLowerCase().includes(q)
    );
  }, [flippedIds, matchMap, searchQuery]);

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="text-4xl animate-bounce mb-3">🎅</div>
        <p className={`text-sm font-bold ${isFullscreen ? "text-stone-300" : "text-stone-600"}`}>
          Đang tải danh sách Secret Santa...
        </p>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <div className="max-w-md mx-auto my-6">
        <form
          onSubmit={handleUnlock}
          className={`rounded-3xl p-6 sm:p-8 border-2 shadow-xl text-center ${
            isFullscreen
              ? "bg-slate-900/90 border-amber-400/50 text-white"
              : "bg-white border-red-200 text-stone-900"
          }`}
        >
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black mb-1">Mở Khóa Reveal Santa</h2>
          <p className={`text-xs mb-5 ${isFullscreen ? "text-stone-300" : "text-stone-500"}`}>
            Nhập mật khẩu Admin để tải danh sách ghép cặp và công bố 5 người mỗi lượt trên màn hình.
          </p>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mật khẩu Admin..."
            className={`w-full px-4 py-3 rounded-xl border text-sm font-semibold outline-none mb-3 ${
              isFullscreen
                ? "bg-slate-800 border-slate-600 text-white placeholder-slate-400 focus:border-amber-400"
                : "bg-stone-50 border-stone-300 text-stone-900 placeholder-stone-400 focus:border-red-500"
            }`}
          />

          {authError && (
            <p className="text-xs font-bold text-red-500 mb-3">{authError}</p>
          )}

          <button
            type="submit"
            disabled={authLoading || !password.trim()}
            className="w-full py-3 px-6 bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-black rounded-xl shadow-lg transition disabled:opacity-50 cursor-pointer"
          >
            {authLoading ? "Đang xác thực..." : "🔓 Mở Khóa Ngay"}
          </button>
        </form>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="max-w-md mx-auto my-8 p-6 rounded-3xl bg-red-50 border border-red-200 text-center text-red-800">
        <p className="font-bold text-sm mb-3">{fetchError}</p>
        <button
          onClick={loadAdminData}
          className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-xl cursor-pointer hover:bg-red-500"
        >
          Thử lại
        </button>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div
        className={`max-w-lg mx-auto my-8 p-8 rounded-3xl border-2 text-center ${
          isFullscreen
            ? "bg-slate-900/80 border-white/15 text-stone-200"
            : "bg-white border-amber-200 text-stone-700"
        }`}
      >
        <div className="text-5xl mb-3">🎄</div>
        <h3 className="text-lg font-black mb-1">Chưa có cặp ghép Secret Santa</h3>
        <p className="text-xs opacity-80">
          Vui lòng vào trang Admin để chạy ghép cặp trước khi bắt đầu Reveal trên sân khấu.
        </p>
      </div>
    );
  }

  const progressPct = Math.round((flippedIds.length / order.length) * 100);

  return (
    <div className="w-full flex-1 flex flex-col justify-between space-y-5">
      {/* Control & Progress Header */}
      <div
        className={`rounded-3xl p-4 sm:p-5 border-2 shadow-md ${
          isFullscreen
            ? "bg-slate-900/80 border-amber-400/30 text-white"
            : "bg-white border-emerald-600/25 text-stone-900"
        }`}
      >
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="w-full lg:flex-1">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold mb-2">
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-500" />
                <span>
                  Đã lộ diện Santa:{" "}
                  <strong className="text-amber-500 font-black">
                    {flippedIds.length} / {order.length}
                  </strong>{" "}
                  người
                </span>
              </span>
              <span className={isFullscreen ? "text-stone-300" : "text-stone-500"}>
                Chưa gọi lên: <strong>{remainingToDraw}</strong>
              </span>
            </div>

            <div
              className={`w-full h-3 rounded-full overflow-hidden ${
                isFullscreen ? "bg-slate-800" : "bg-stone-200"
              }`}
            >
              <div
                className="h-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-500 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-center shrink-0">
            {remainingToDraw > 0 ? (
              <button
                onClick={drawNextBatch}
                className="py-3 px-6 bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-black text-sm sm:text-base rounded-2xl shadow-xl shadow-red-600/30 active:scale-95 transition-all border-2 border-white/80 cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-5 h-5" />
                <span>
                  Gọi {Math.min(BATCH_SIZE, remainingToDraw)} Người Tiếp Theo
                </span>
                <span className="hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-black/25 text-amber-200">
                  SPACE
                </span>
              </button>
            ) : (
              <div className="px-4 py-2.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-400 font-black text-sm flex items-center gap-2">
                <span>🎉 ĐÃ GỌI TẤT CẢ {order.length} NGƯỜI!</span>
              </div>
            )}

            {currentBatchMatches.length > 0 && unflippedInBatchCount > 0 && (
              <button
                onClick={revealAllInBatch}
                className="py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm rounded-2xl shadow-md active:scale-95 transition cursor-pointer flex items-center gap-1.5"
                title="Mở nhanh tất cả Santa trong lượt hiện tại"
              >
                <Eye className="w-4 h-4" />
                <span>Mở cả {unflippedInBatchCount}</span>
              </button>
            )}

            <button
              onClick={handleResetAndShuffle}
              className={`p-3 rounded-2xl border font-bold text-xs transition cursor-pointer flex items-center gap-1.5 ${
                isFullscreen
                  ? "bg-white/10 border-white/20 text-white hover:bg-white/20"
                  : "bg-stone-100 border-stone-300 text-stone-700 hover:bg-stone-200"
              }`}
              title="Xáo trộn lại thứ tự & bắt đầu từ đầu"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Xáo lại</span>
            </button>
          </div>
        </div>
      </div>

      {/* Full-width 5-Card Stage Grid */}
      {currentBatchMatches.length > 0 ? (
        <div className="flex-1 flex flex-col justify-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <span
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-black uppercase tracking-widest border ${
                isFullscreen
                  ? "bg-amber-400/20 border-amber-300/40 text-amber-300"
                  : "bg-red-50 border-red-200 text-red-700"
              }`}
            >
              <Gift className="w-4 h-4" />
              Nhấn vào hình từng người để lộ diện Secret Santa!
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5 w-full">
            {currentBatchMatches.map((match, idx) => {
              const isRevealed = flippedSet.has(match.id);
              const santaUser = userMap.get(match.santaId);
              const recipientUser = userMap.get(match.recipientId);
              const batchNumber =
                drawnCount - currentBatchMatches.length + idx + 1;

              return (
                <div
                  key={match.id}
                  onClick={() => {
                    if (!isRevealed) revealSingleSanta(match.id);
                  }}
                  role={isRevealed ? undefined : "button"}
                  tabIndex={isRevealed ? undefined : 0}
                  onKeyDown={(e) => {
                    if (!isRevealed && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      revealSingleSanta(match.id);
                    }
                  }}
                  className={`relative rounded-3xl p-5 border-2 transition-all duration-300 flex flex-col items-center text-center justify-between min-h-[340px] sm:min-h-[400px] ${
                    isRevealed
                      ? isFullscreen
                        ? "bg-gradient-to-b from-slate-800/95 to-slate-900/95 border-amber-400 shadow-[0_15px_40px_rgba(245,158,11,0.25)] text-white"
                        : "bg-white border-amber-400 shadow-xl text-stone-900"
                      : isFullscreen
                        ? "bg-slate-900/90 border-emerald-400/50 hover:border-amber-400 hover:-translate-y-1.5 shadow-xl text-white cursor-pointer group"
                        : "bg-white border-emerald-300 hover:border-red-500 hover:-translate-y-1.5 shadow-lg text-stone-900 cursor-pointer group"
                  }`}
                >
                  {/* Top Badge */}
                  <div className="w-full flex items-center justify-between mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-black">
                      #{batchNumber}
                    </span>
                    <span className="text-xs font-bold opacity-75">
                      {isRevealed ? "✅ Đã lộ diện" : "👆 Nhấn để mở"}
                    </span>
                  </div>

                  {/* Recipient (Always Visible - Big Avatar) */}
                  <div className="flex flex-col items-center my-2">
                    <div className="relative mb-3 transition-transform duration-300 group-hover:scale-105">
                      <PersonAvatar
                        user={recipientUser}
                        name={match.recipientName}
                        variant="recipient"
                        size="lg"
                      />
                      <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center text-sm border-2 border-white shadow">
                        🎁
                      </span>
                    </div>

                    <p className="text-[11px] font-black uppercase tracking-widest text-emerald-500">
                      Người Nhận Quà
                    </p>
                    <h3 className="font-black text-lg sm:text-xl leading-tight mt-0.5 break-words">
                      {match.recipientName}
                    </h3>
                    <p
                      className={`text-xs font-semibold mt-0.5 ${
                        isFullscreen ? "text-stone-300" : "text-stone-500"
                      }`}
                    >
                      {match.recipientDepartment}
                    </p>
                  </div>

                  {/* Divider */}
                  <div className="w-full my-3 flex items-center gap-2">
                    <div className="h-px flex-1 bg-current opacity-15" />
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider ${
                        isRevealed
                          ? isFullscreen
                            ? "bg-amber-400/20 text-amber-300"
                            : "bg-amber-100 text-amber-800"
                          : isFullscreen
                            ? "bg-white/10 text-stone-300"
                            : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      🎅 Santa là...
                    </span>
                    <div className="h-px flex-1 bg-current opacity-15" />
                  </div>

                  {/* Santa Section (Hidden until clicked!) */}
                  {isRevealed ? (
                    <div
                      className={`w-full p-3.5 rounded-2xl border-2 flex flex-col items-center animate-pop-in ${
                        isFullscreen
                          ? "bg-red-950/60 border-red-400/60"
                          : "bg-red-50 border-red-300"
                      }`}
                    >
                      <PersonAvatar
                        user={santaUser}
                        name={match.santaName}
                        variant="santa"
                        size="md"
                      />
                      <p className="font-black text-base sm:text-lg text-red-500 mt-2 leading-tight">
                        {match.santaName}
                      </p>
                      <p
                        className={`text-xs font-semibold mt-0.5 ${
                          isFullscreen ? "text-stone-300" : "text-stone-600"
                        }`}
                      >
                        {match.santaDepartment}
                      </p>
                    </div>
                  ) : (
                    <div
                      className={`w-full py-5 px-4 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition ${
                        isFullscreen
                          ? "bg-slate-800/70 border-amber-400/50 group-hover:bg-red-950/40 group-hover:border-amber-300"
                          : "bg-amber-50/70 border-amber-300 group-hover:bg-red-50 group-hover:border-red-400"
                      }`}
                    >
                      <HelpCircle className="w-10 h-10 text-amber-500 mb-1.5 animate-pulse" />
                      <span className="font-black text-sm text-amber-500">
                        BÍ MẬT!
                      </span>
                      <span className="text-[11px] opacity-75 mt-0.5">
                        Chạm vào thẻ để mở Santa
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          className={`flex-1 flex flex-col items-center justify-center rounded-3xl p-10 sm:p-16 border-2 border-dashed text-center ${
            isFullscreen
              ? "border-amber-400/40 bg-slate-900/50 text-stone-200"
              : "border-red-300 bg-white/80 text-stone-700"
          }`}
        >
          <div className="text-6xl mb-4 animate-bounce">🎁</div>
          <h3 className="text-xl sm:text-3xl font-black mb-2">
            Sẵn Sàng Lộ Diện Secret Santa!
          </h3>
          <p className="text-xs sm:text-base opacity-80 max-w-lg mx-auto">
            Nhấn{" "}
            <strong>Gọi {Math.min(BATCH_SIZE, remainingToDraw)} Người Tiếp Theo</strong>{" "}
            (hoặc phím{" "}
            <kbd className="px-1.5 py-0.5 rounded bg-black/20 font-mono text-xs">
              SPACE
            </kbd>
            ) để đưa 5 người lên màn hình, sau đó nhấn vào hình từng người để mở Santa của họ.
          </p>
        </div>
      )}

      {/* Previously Revealed History */}
      {flippedIds.length > 0 && (
        <div
          className={`rounded-3xl border p-4 sm:p-5 ${
            isFullscreen
              ? "bg-slate-900/70 border-white/15 text-white"
              : "bg-white border-stone-200 text-stone-900 shadow-xs"
          }`}
        >
          <button
            onClick={() => setShowHistory((v) => !v)}
            className="w-full flex items-center justify-between text-sm font-black cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-amber-500" />
              <span>Danh Sách Đã Lộ Diện ({flippedIds.length})</span>
            </span>
            {showHistory ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showHistory && (
            <div className="mt-4 space-y-3">
              <div className="relative max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên hoặc phòng ban..."
                  className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs font-medium outline-none ${
                    isFullscreen
                      ? "bg-slate-800 border-slate-600 text-white placeholder-slate-400"
                      : "bg-stone-50 border-stone-300 text-stone-800 placeholder-stone-400"
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {allRevealedMatches.map((m, i) => (
                  <div
                    key={m.id}
                    className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                      isFullscreen
                        ? "bg-slate-800/80 border-slate-700"
                        : "bg-stone-50 border-stone-200"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-black text-emerald-500">
                        {m.recipientName}
                      </span>{" "}
                      <span className="opacity-60">← Santa:</span>{" "}
                      <span className="font-black text-red-500">
                        {m.santaName}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold opacity-50 shrink-0">
                      #{i + 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
