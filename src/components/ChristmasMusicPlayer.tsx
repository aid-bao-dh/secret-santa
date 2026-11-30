"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

interface ChristmasMusicPlayerProps {
  autoPlay?: boolean;
  className?: string;
}

export default function ChristmasMusicPlayer({
  autoPlay = true,
  className = "",
}: ChristmasMusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const userMutedRef = useRef(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.32; // Cozy festive background music level

    // 1. Attempt initial autoplay
    if (autoPlay && !userMutedRef.current) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
          })
          .catch(() => {
            // Autoplay blocked by browser policy: play on very first user click / touch / key anywhere
            const startOnInteraction = () => {
              if (userMutedRef.current) return;
              if (audioRef.current && audioRef.current.paused) {
                audioRef.current
                  .play()
                  .then(() => setIsPlaying(true))
                  .catch(() => {});
              }
              window.removeEventListener("pointerdown", startOnInteraction);
              window.removeEventListener("keydown", startOnInteraction);
              window.removeEventListener("touchstart", startOnInteraction);
            };

            window.addEventListener("pointerdown", startOnInteraction, { once: true });
            window.addEventListener("keydown", startOnInteraction, { once: true });
            window.addEventListener("touchstart", startOnInteraction, { once: true });
          });
      }
    }

    // 2. Global pause / resume event listeners (for Warning Modal & other events)
    const handlePauseEvent = () => {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    };

    const handleResumeEvent = () => {
      if (userMutedRef.current) return;
      if (audioRef.current && audioRef.current.paused) {
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {});
      }
    };

    window.addEventListener("pause-christmas-bgm", handlePauseEvent);
    window.addEventListener("resume-christmas-bgm", handleResumeEvent);

    return () => {
      window.removeEventListener("pause-christmas-bgm", handlePauseEvent);
      window.removeEventListener("resume-christmas-bgm", handleResumeEvent);
      if (audio) {
        audio.pause();
      }
    };
  }, [autoPlay]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      userMutedRef.current = true;
    } else {
      userMutedRef.current = false;
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.warn("Audio play blocked:", err);
        });
    }
  };

  return (
    <div className={`inline-flex items-center ${className}`}>
      {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        src="/assets/christmas-bgm.mp3"
        loop
        preload="auto"
      />

      {/* Music Toggle Button */}
      <button
        onClick={togglePlay}
        className={`flex items-center gap-1.5 py-1.5 sm:py-2 px-2.5 sm:px-3 rounded-xl border text-xs font-bold transition shadow-xs active:scale-95 cursor-pointer ${
          isPlaying
            ? "bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800 shadow-emerald-500/10"
            : "bg-stone-100 hover:bg-stone-200 border-stone-300 text-stone-600"
        }`}
        title={isPlaying ? "Tạm dừng nhạc Giáng Sinh" : "Bật nhạc Giáng Sinh"}
        aria-label={isPlaying ? "Tạm dừng nhạc Giáng Sinh" : "Bật nhạc Giáng Sinh"}
      >
        {isPlaying ? (
          <>
            <Volume2 className="w-4 h-4 text-emerald-600 animate-pulse shrink-0" />
            <span className="hidden sm:inline">Nhạc Noel</span>
            {/* Animated Equalizer Soundwaves */}
            <span className="flex items-end gap-[2px] h-3 ml-0.5" aria-hidden="true">
              <span className="w-[3px] bg-emerald-600 rounded-full animate-music-bar-1" />
              <span className="w-[3px] bg-emerald-600 rounded-full animate-music-bar-2" />
              <span className="w-[3px] bg-emerald-600 rounded-full animate-music-bar-3" />
            </span>
          </>
        ) : (
          <>
            <VolumeX className="w-4 h-4 text-stone-500 shrink-0" />
            <span className="hidden sm:inline">Bật Nhạc</span>
          </>
        )}
      </button>
    </div>
  );
}
