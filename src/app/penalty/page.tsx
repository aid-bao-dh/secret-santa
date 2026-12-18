"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  RefreshCw,
  AlertTriangle,
  Plus,
  Trash2,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Sparkles,
} from "lucide-react";
import SnowEffect from "@/components/SnowEffect";
import FairyLights from "@/components/FairyLights";
import SantaBatchReveal from "@/components/SantaBatchReveal";

const DEFAULT_PENALTIES = [
  "Santa's Shot – Uống 1 ly.",
  "Tuần lộc mất lái – Uống 2 ngụm.",
  "Rủ rê đồng đội – Chọn 1 người cùng uống.",
  "Lucky Santa – Miễn phạt.",
  "Santa's Choice – MC chọn người uống cùng.",
  "Cheers Squad – Chọn 2 người cùng uống.",
  "Snowstorm – Bão tuyết - 3 ly",
  "Ho-ho-hốt – Cả bàn cụng ly.",
  "Boss's Cheers – Cụng ly cùng sếp - Uống cùng sếp 1 ly",
  "Santa's Target – Chỉ định 1 team uống 1 ly",
  "Cheers Across Teams – Cụng ly xuyên team",
];

const SLICE_COLORS = [
  "#DC2626", // Christmas Red
  "#059669", // Pine Green
  "#D97706", // Festive Amber
  "#E11D48", // Rose Red
  "#0D9488", // Teal Green
  "#B91C1C", // Dark Ruby
  "#16A34A", // Emerald
  "#EA580C", // Warm Orange
  "#2563EB", // Royal Blue
  "#7C3AED", // Violet
  "#C026D3", // Magenta
];

function parsePenalty(str: string): { name: string; desc: string; emoji: string } {
  let name = str;
  let desc = str;

  if (str.includes("–")) {
    const parts = str.split("–");
    name = (parts[0] || "").trim();
    desc = parts.slice(1).join("–").trim();
  } else if (str.includes("-")) {
    const parts = str.split("-");
    name = (parts[0] || "").trim();
    desc = parts.slice(1).join("-").trim();
  }

  if (!desc) desc = name;

  let emoji = "🍻";
  if (/lucky/i.test(name) || /miễn/i.test(desc)) emoji = "🍀";
  else if (/sếp|boss/i.test(name)) emoji = "👑";
  else if (/tuần lộc/i.test(name)) emoji = "🦌";
  else if (/mc/i.test(desc) || /choice/i.test(name)) emoji = "🎤";
  else if (/snowstorm|bão tuyết/i.test(name)) emoji = "❄️";
  else if (/ho-ho/i.test(name)) emoji = "🎅";
  else if (/target/i.test(name)) emoji = "🎯";
  else if (/squad|team/i.test(name)) emoji = "👥";
  else if (/shot/i.test(name)) emoji = "🥃";

  return { name, desc, emoji };
}

let audioCtx: AudioContext | null = null;
function getAudioCtx(): AudioContext | null {
  try {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx || audioCtx.state === "closed") {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTickSound() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1050, now);
    osc.frequency.exponentialRampToValueAtTime(500, now + 0.025);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  } catch {}
}

function playWinFanfare() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const startAt = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0, startAt);
      gain.gain.linearRampToValueAtTime(0.2, startAt + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.9);
    });
  } catch {}
}

export default function PenaltyPage() {
  const [penalties, setPenalties] = useState<string[]>(DEFAULT_PENALTIES);
  const [newPenalty, setNewPenalty] = useState("");
  const [isSpinning, setIsSpinning] = useState(false);
  const [selectedPenalty, setSelectedPenalty] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeTab, setActiveTab] = useState<"wheel" | "reveal">("wheel");

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const currentAngleRef = useRef(0);
  const lastTickSliceRef = useRef(-1);

  // Load penalties from backend settings (auto-fallback if legacy format)
  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings?.penalties?.length > 0) {
          const isLegacy = data.settings.penalties.some((p: string) =>
            /hát một bài|nước ngọt|ông già noel chụp|3 thứ tiếng|người nhận quà/i.test(p)
          );
          if (isLegacy) {
            setPenalties(DEFAULT_PENALTIES);
          } else {
            setPenalties(data.settings.penalties);
          }
        }
      })
      .catch(() => {});
  }, []);

  // Listen for fullscreen change
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      if (containerRef.current) {
        containerRef.current.requestFullscreen().catch(() => {});
      } else {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Draw wheel on canvas
  const drawWheel = useCallback(
    (angle: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 2, 2.5) : 2;
      const displaySize = isFullscreen ? 580 : 420;

      // Set actual buffer size for high DPI
      if (canvas.width !== displaySize * dpr || canvas.height !== displaySize * dpr) {
        canvas.width = displaySize * dpr;
        canvas.height = displaySize * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, displaySize, displaySize);

      const cx = displaySize / 2;
      const cy = displaySize / 2;
      const radius = displaySize / 2 - (isFullscreen ? 24 : 18);
      const n = penalties.length;
      const arc = (2 * Math.PI) / n;

      // 1. Outer Golden Wheel Ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 10, 0, 2 * Math.PI);
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = isFullscreen ? 10 : 8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, radius + 14, 0, 2 * Math.PI);
      ctx.strokeStyle = "#DC2626";
      ctx.lineWidth = isFullscreen ? 4 : 3;
      ctx.stroke();

      // 2. Sparkling LED light bulbs on outer rim
      const bulbCount = 36;
      for (let b = 0; b < bulbCount; b++) {
        const bAngle = (b * 2 * Math.PI) / bulbCount;
        const bx = cx + (radius + 10) * Math.cos(bAngle);
        const by = cy + (radius + 10) * Math.sin(bAngle);
        ctx.beginPath();
        ctx.arc(bx, by, isFullscreen ? 4 : 3, 0, 2 * Math.PI);
        ctx.fillStyle = b % 2 === 0 ? "#FEF08A" : "#FFFFFF";
        ctx.fill();
        ctx.strokeStyle = "#B45309";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 3. Slices
      for (let i = 0; i < n; i++) {
        const sliceAngle = angle + i * arc;
        const { name, desc, emoji } = parsePenalty(penalties[i]);

        ctx.beginPath();
        ctx.fillStyle = SLICE_COLORS[i % SLICE_COLORS.length];
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, sliceAngle, sliceAngle + arc);
        ctx.lineTo(cx, cy);
        ctx.fill();

        // White slice separator
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = isFullscreen ? 3 : 2;
        ctx.stroke();

        // Slice Text (Always upright, never upside-down)
        const midAngle = sliceAngle + arc / 2;
        const normAngle = ((midAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const isLeft = normAngle > Math.PI / 2 && normAngle < (3 * Math.PI) / 2;

        ctx.save();
        ctx.translate(cx, cy);

        // Max text width to prevent reaching the center hub
        const maxTextW = radius - (isFullscreen ? 65 : 48);

        // Shorten long desc for the slice display if needed
        let shortDesc = desc;
        if (shortDesc.includes(" - ")) {
          const parts = shortDesc.split(" - ");
          shortDesc = parts[parts.length - 1].trim();
        }

        if (!isLeft) {
          // Right hemisphere: text reads toward rim, perfectly upright
          ctx.rotate(midAngle);
          ctx.textAlign = "right";

          // Title (Option Name)
          ctx.fillStyle = "#FFFFFF";
          ctx.font = isFullscreen ? "900 13.5px system-ui, sans-serif" : "900 11px system-ui, sans-serif";
          ctx.shadowColor = "rgba(0,0,0,0.95)";
          ctx.shadowBlur = 4;
          ctx.fillText(`${emoji} ${name}`, radius - 20, isFullscreen ? -3 : -2, maxTextW);

          // Subtitle (Penalty Action)
          ctx.fillStyle = "#FDE047";
          ctx.font = isFullscreen ? "bold 11px system-ui, sans-serif" : "bold 9px system-ui, sans-serif";
          ctx.shadowColor = "rgba(0,0,0,0.9)";
          ctx.shadowBlur = 3;
          ctx.fillText(shortDesc, radius - 20, isFullscreen ? 14 : 11, maxTextW);
        } else {
          // Left hemisphere: rotate by PI so text is upright (never inverted or upside-down!)
          ctx.rotate(midAngle + Math.PI);
          ctx.textAlign = "left";

          // Title (Option Name)
          ctx.fillStyle = "#FFFFFF";
          ctx.font = isFullscreen ? "900 13.5px system-ui, sans-serif" : "900 11px system-ui, sans-serif";
          ctx.shadowColor = "rgba(0,0,0,0.95)";
          ctx.shadowBlur = 4;
          ctx.fillText(`${emoji} ${name}`, -(radius - 20), isFullscreen ? -3 : -2, maxTextW);

          // Subtitle (Penalty Action)
          ctx.fillStyle = "#FDE047";
          ctx.font = isFullscreen ? "bold 11px system-ui, sans-serif" : "bold 9px system-ui, sans-serif";
          ctx.shadowColor = "rgba(0,0,0,0.9)";
          ctx.shadowBlur = 3;
          ctx.fillText(shortDesc, -(radius - 20), isFullscreen ? 14 : 11, maxTextW);
        }

        ctx.restore();
      }

      // 4. Center Gold Hub
      ctx.beginPath();
      ctx.arc(cx, cy, isFullscreen ? 44 : 34, 0, 2 * Math.PI);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = isFullscreen ? 6 : 5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, isFullscreen ? 38 : 28, 0, 2 * Math.PI);
      ctx.fillStyle = "#DC2626";
      ctx.fill();

      // Center Icon
      ctx.fillStyle = "#FFFFFF";
      ctx.font = isFullscreen ? "24px system-ui" : "18px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("🎅", cx, cy + (isFullscreen ? 8 : 6));

      ctx.restore();
    },
    [penalties, isFullscreen]
  );

  useEffect(() => {
    if (activeTab === "wheel") {
      drawWheel(currentAngleRef.current);
    }
  }, [drawWheel, activeTab]);

  const spin = () => {
    if (isSpinning || penalties.length === 0) return;
    setIsSpinning(true);
    setSelectedPenalty(null);
    lastTickSliceRef.current = -1;

    const fullSpins = 6 + Math.floor(Math.random() * 5); // 6-10 full turns
    const extraDegrees = Math.random() * 360;
    const totalRotation = fullSpins * 360 + extraDegrees;
    const totalRad = (totalRotation * Math.PI) / 180;

    const startAngle = currentAngleRef.current;
    const targetAngle = startAngle + totalRad;
    const duration = 5200; // 5.2s cinematic spin
    const startTime = performance.now();

    function animate(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Smooth ease-out cubic
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const current = startAngle + (targetAngle - startAngle) * easeOut;
      currentAngleRef.current = current;
      drawWheel(current);

      // Check current slice crossing for tick sound
      const normalized = ((current % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const arc = (2 * Math.PI) / penalties.length;
      const pointerAngle = (2 * Math.PI - normalized) % (2 * Math.PI);
      const currentSlice = Math.floor(pointerAngle / arc) % penalties.length;

      if (currentSlice !== lastTickSliceRef.current) {
        lastTickSliceRef.current = currentSlice;
        if (soundEnabled) {
          playTickSound();
        }
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);
        const winningIndex = Math.floor(pointerAngle / arc) % penalties.length;
        const winner = penalties[winningIndex];
        setSelectedPenalty(winner);

        if (soundEnabled) {
          playWinFanfare();
        }

        confetti({
          particleCount: 160,
          spread: 90,
          origin: { y: 0.55 },
          colors: ["#DC2626", "#16A34A", "#F59E0B", "#FFFFFF", "#2563EB"],
        });
      }
    }

    requestAnimationFrame(animate);
  };

  // Keyboard shortcut: Space to spin (wheel tab), F to toggle fullscreen
  const onShortcut = useEffectEvent((e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.code === "Space" && activeTab === "wheel") {
      e.preventDefault();
      if (selectedPenalty) {
        setSelectedPenalty(null);
      } else if (!isSpinning) {
        spin();
      }
    } else if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key === "Escape" && selectedPenalty) {
      setSelectedPenalty(null);
    }
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => onShortcut(e);
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const addPenalty = () => {
    if (!newPenalty.trim()) return;
    setPenalties([...penalties, newPenalty.trim()]);
    setNewPenalty("");
  };

  const removePenalty = (index: number) => {
    if (penalties.length <= 2) {
      alert("Cần tối thiểu 2 hình phạt để quay vòng!");
      return;
    }
    setPenalties(penalties.filter((_, i) => i !== index));
  };

  const resetToDefault = () => {
    setPenalties(DEFAULT_PENALTIES);
  };

  const parsedWinner = selectedPenalty ? parsePenalty(selectedPenalty) : null;

  return (
    <main
      ref={containerRef}
      className={`min-h-screen text-stone-900 relative overflow-x-hidden transition-all duration-300 ${
        isFullscreen ? "bg-[#0f172a] text-white p-4 sm:p-8 flex flex-col justify-between" : "bg-[#fafaf9] py-6 px-4"
      }`}
    >
      {/* Background Atmosphere */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        {isFullscreen ? (
          <div className="absolute inset-0 bg-radial from-red-950/40 via-[#0a0f1d] to-[#020617]" />
        ) : (
          <>
            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-red-500/[0.04] rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-emerald-500/[0.04] rounded-full blur-3xl" />
          </>
        )}
      </div>

      <SnowEffect />
      <FairyLights />

      <div
        className={`${
          activeTab === "reveal"
            ? "w-full px-1 sm:px-4 mx-auto flex-1 flex flex-col"
            : isFullscreen
              ? "w-full max-w-7xl mx-auto flex-1 flex flex-col justify-between"
              : "max-w-5xl mx-auto"
        } relative z-20`}
      >
        {/* Top Header / Bar */}
        <div className="flex items-center justify-between mb-4 sm:mb-6 flex-wrap gap-2">
          {!isFullscreen ? (
            <div className="flex items-center gap-3">
              <Link
                href="/event"
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 hover:bg-red-100 text-xs font-bold text-red-800 rounded-xl border border-red-200 transition"
                title="Quay lại Đêm Tiệc"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Đêm Tiệc
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-stone-800 transition"
                title="Về Thư Mời"
              >
                Thư Mời
              </Link>
              <span className="text-stone-300">|</span>
              <img src="/assets/logo.png" alt="GLOBAL SAFE" className="h-6 w-auto object-contain" />
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-red-600/80 border border-red-400 text-white font-black text-xs uppercase tracking-widest rounded-full shadow-md">
                📺 MÀN HÌNH LED SỰ KIỆN • NOEL 2026
              </span>
            </div>
          )}

          {/* Action buttons (Sound & Fullscreen toggle) */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-2 sm:px-3 sm:py-1.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                soundEnabled
                  ? isFullscreen
                    ? "bg-white/10 text-white border-white/20 hover:bg-white/20"
                    : "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
                  : "bg-stone-200 text-stone-500 border-stone-300"
              }`}
              title={soundEnabled ? "Tắt âm thanh hiệu ứng" : "Bật âm thanh hiệu ứng"}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden sm:inline">{soundEnabled ? "Âm thanh: BẬT" : "Âm thanh: TẮT"}</span>
            </button>

            <button
              onClick={toggleFullscreen}
              className={`px-3.5 py-1.5 rounded-xl border font-black text-xs sm:text-sm transition flex items-center gap-1.5 shadow-md active:scale-95 cursor-pointer ${
                isFullscreen
                  ? "bg-amber-400 text-stone-900 border-amber-300 hover:bg-amber-300"
                  : "bg-red-600 text-white border-red-500 hover:bg-red-500 shadow-red-600/20"
              }`}
              title="Phím F hoặc click để bật/tắt toàn màn hình trên máy chiếu / LED"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-4 h-4" />
                  <span>Thu Nhỏ (ESC)</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4" />
                  <span>Màn Hình LED 📺</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Title Heading */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-500 text-xs font-black tracking-widest uppercase mb-2 shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>GAME SHOW GIÁNG SINH • GLOBAL SAFE</span>
            <Sparkles className="w-3.5 h-3.5" />
          </div>

          <h1
            className={`font-holiday font-black tracking-tight drop-shadow-md ${
              isFullscreen
                ? "text-4xl sm:text-6xl md:text-7xl text-yellow-300"
                : "text-3xl sm:text-5xl text-red-700"
            }`}
          >
            {activeTab === "wheel" ? "Santa Phán – You Spin! 🎯" : "Lộ Diện Secret Santa 🎅"}
          </h1>

          <p
            className={`text-xs sm:text-sm mt-1 max-w-xl mx-auto font-sans ${
              isFullscreen ? "text-stone-300" : "text-stone-600"
            }`}
          >
            {activeTab === "wheel" ? (
              <>
                Vòng quay thử thách đêm tiệc dành cho các cặp đôi Secret Santa! Nhấn nút hoặc bấm phím{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-black/20 border border-white/20 font-mono text-xs">SPACE</kbd> để quay.
              </>
            ) : (
              <>
                Công bố danh tính Secret Santa theo từng đợt <strong>5 người / lần</strong> trên màn hình sự kiện!
              </>
            )}
          </p>

          {/* Mode Switcher */}
          <div className="mt-4 inline-flex p-1 rounded-2xl border shadow-xs bg-black/10 backdrop-blur-xs border-amber-400/30">
            <button
              onClick={() => setActiveTab("wheel")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
                activeTab === "wheel"
                  ? "bg-red-600 text-white shadow-md"
                  : isFullscreen
                    ? "text-stone-300 hover:text-white"
                    : "text-stone-600 hover:text-stone-900"
              }`}
            >
              🎯 Vòng Quay Thử Thách
            </button>
            <button
              onClick={() => setActiveTab("reveal")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
                activeTab === "reveal"
                  ? "bg-emerald-600 text-white shadow-md"
                  : isFullscreen
                    ? "text-stone-300 hover:text-white"
                    : "text-stone-600 hover:text-stone-900"
              }`}
            >
              🎅 Reveal Santa (5 người/lần)
            </button>
          </div>
        </div>

        {activeTab === "reveal" ? (
          <SantaBatchReveal
            isFullscreen={isFullscreen}
            soundEnabled={soundEnabled}
            onPlayFanfare={playWinFanfare}
          />
        ) : (
          <>
            {/* Wheel & Controls Layout */}
        <div
          className={`${
            isFullscreen
              ? "flex flex-col items-center justify-center my-auto"
              : "grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          }`}
        >
          {/* Wheel Column */}
          <div className={`${isFullscreen ? "w-full max-w-2xl" : "lg:col-span-7"} flex flex-col items-center`}>
            <div className="relative p-2.5 sm:p-3 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 rounded-full shadow-[0_20px_60px_rgba(0,0,0,0.35)] border-4 border-amber-300 group">
              {/* Giant Glowing Red Pointer */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 sm:translate-x-5 z-40 filter drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                <div className="w-0 h-0 border-t-[16px] sm:border-t-[20px] border-t-transparent border-b-[16px] sm:border-b-[20px] border-b-transparent border-r-[32px] sm:border-r-[40px] border-r-red-600" />
                <div className="absolute top-1/2 -translate-y-1/2 right-1.5 w-3 h-3 rounded-full bg-white shadow-xs" />
              </div>

              <canvas
                ref={canvasRef}
                style={{
                  width: isFullscreen ? "min(78vw, 560px)" : "min(88vw, 390px)",
                  height: isFullscreen ? "min(78vw, 560px)" : "min(88vw, 390px)",
                }}
                className="max-w-full rounded-full cursor-pointer transition-transform duration-300"
                onClick={spin}
              />
            </div>

            {/* Spin CTA Button */}
            <button
              onClick={spin}
              disabled={isSpinning || penalties.length < 2}
              className={`mt-6 sm:mt-8 py-4 sm:py-5 px-10 sm:px-14 bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-black rounded-3xl shadow-2xl shadow-red-600/40 active:scale-95 transition-all duration-200 disabled:opacity-50 border-2 border-white/80 cursor-pointer flex items-center gap-3 ${
                isFullscreen ? "text-xl sm:text-2xl" : "text-base sm:text-lg"
              }`}
            >
              <span>{isSpinning ? "⏳ ĐANG QUAY SỐ..." : "🎯 QUAY THĂM NGAY!"}</span>
              <span className="hidden sm:inline-block text-xs font-semibold px-2 py-0.5 rounded-full bg-black/25 text-amber-200">
                SPACE
              </span>
            </button>
          </div>

          {/* Normal Mode: Penalty List & Edit Column */}
          {!isFullscreen && (
            <div className="lg:col-span-5 bg-white border-2 border-emerald-600/30 rounded-3xl p-5 sm:p-6 shadow-md">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-red-800 flex items-center gap-2 text-sm sm:text-base">
                  <AlertTriangle className="w-5 h-5 text-red-600" /> Danh Sách Thử Thách ({penalties.length})
                </h3>
                <button
                  onClick={resetToDefault}
                  className="text-xs text-stone-500 hover:text-red-600 flex items-center gap-1 font-semibold cursor-pointer"
                  title="Khôi phục danh sách chuẩn Santa Phán"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Mặc định
                </button>
              </div>

              {/* Input to add new penalty */}
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="Thêm thử thách mới (VD: Tên – Nội dung)..."
                  value={newPenalty}
                  onChange={(e) => setNewPenalty(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addPenalty()}
                  className="flex-1 py-2 px-3 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-800 placeholder-stone-400 outline-none focus:border-red-500 font-medium"
                />
                <button
                  onClick={addPenalty}
                  className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition shadow-xs cursor-pointer"
                  title="Thêm"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* List */}
              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                {penalties.map((item, idx) => {
                  const p = parsePenalty(item);
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 p-2 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-xl text-xs transition"
                    >
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        <span className="text-sm shrink-0">{p.emoji}</span>
                        <strong className="text-stone-900 font-bold truncate">{p.name}:</strong>
                        <span className="text-stone-600 truncate">{p.desc}</span>
                      </div>
                      <button
                        onClick={() => removePenalty(idx)}
                        className="text-stone-400 hover:text-red-600 p-1 transition cursor-pointer shrink-0"
                        title="Xóa"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Announcement Winner (Stage / LED Optimized) */}
        {selectedPenalty && parsedWinner && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-fade-in"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedPenalty(null);
            }}
          >
            <div
              className={`bg-white border-4 border-amber-400 rounded-3xl p-6 sm:p-10 w-full text-center shadow-[0_25px_80px_rgba(0,0,0,0.6)] animate-pop-in ${
                isFullscreen ? "max-w-2xl" : "max-w-md"
              }`}
            >
              <div className="text-5xl sm:text-7xl mb-3 animate-bounce">{parsedWinner.emoji}</div>

              <div className="inline-block px-4 py-1 rounded-full bg-red-100 border border-red-300 text-red-700 font-black text-xs sm:text-sm tracking-widest uppercase mb-2">
                🎉 SANTA ĐÃ PHÁN! 🎉
              </div>

              {/* Title / Name */}
              <h2 className="text-3xl sm:text-5xl font-holiday font-black text-red-700 mb-3 tracking-wide">
                {parsedWinner.name}
              </h2>

              {/* Action Description */}
              <div className="p-4 sm:p-6 bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50 border-2 border-amber-300 rounded-2xl mb-6 shadow-inner">
                <p className="text-lg sm:text-2xl font-black text-amber-950 leading-snug">
                  👉 {parsedWinner.desc} 👈
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => {
                    setSelectedPenalty(null);
                    setTimeout(() => spin(), 150);
                  }}
                  className="flex-1 py-3.5 sm:py-4 px-6 bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-black text-base sm:text-lg rounded-2xl transition shadow-lg shadow-red-600/30 cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>QUAY LƯỢT TIẾP 🎡</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-black/20 text-yellow-200">SPACE</span>
                </button>

                <button
                  onClick={() => setSelectedPenalty(null)}
                  className="py-3.5 sm:py-4 px-6 bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-sm sm:text-base rounded-2xl transition cursor-pointer"
                >
                  Đóng (ESC)
                </button>
              </div>
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </main>
  );
}
