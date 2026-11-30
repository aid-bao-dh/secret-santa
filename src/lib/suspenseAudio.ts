"use client";

let sharedAudioCtx: AudioContext | null = null;
let heartbeatInterval: NodeJS.Timeout | null = null;
let radarInterval: NodeJS.Timeout | null = null;
let droneOsc1: OscillatorNode | null = null;
let droneOsc2: OscillatorNode | null = null;
let droneGain: GainNode | null = null;

function getContext(): AudioContext | null {
  try {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playHeartbeat(ctx: AudioContext) {
  try {
    const now = ctx.currentTime;

    // Beat 1 (lub)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(80, now);
    osc1.frequency.exponentialRampToValueAtTime(36, now + 0.14);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.38, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.16);

    // Beat 2 (dub - slightly quieter and deeper)
    const beat2Time = now + 0.24;
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(70, beat2Time);
    osc2.frequency.exponentialRampToValueAtTime(30, beat2Time + 0.16);
    gain2.gain.setValueAtTime(0, beat2Time);
    gain2.gain.linearRampToValueAtTime(0.32, beat2Time + 0.02);
    gain2.gain.exponentialRampToValueAtTime(0.001, beat2Time + 0.17);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(beat2Time);
    osc2.stop(beat2Time + 0.18);
  } catch {}
}

function playRadarPing(ctx: AudioContext) {
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.08);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  } catch {}
}

/**
 * Starts dramatic, cinematic suspense soundtrack with heartbeat, dark drone, and tactical radar pings.
 * Pauses background Christmas music while active.
 */
export function startSuspenseWarning() {
  if (typeof window === "undefined") return;

  // Pause Christmas BGM
  window.dispatchEvent(new Event("pause-christmas-bgm"));

  stopSuspenseWarning(false); // Clean up existing if any

  const ctx = getContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // 1. Tension Drone (Low sinister hum)
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(120, now);

    droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0, now);
    droneGain.gain.linearRampToValueAtTime(0.16, now + 0.6);

    droneOsc1 = ctx.createOscillator();
    droneOsc1.type = "sawtooth";
    droneOsc1.frequency.setValueAtTime(50, now);

    droneOsc2 = ctx.createOscillator();
    droneOsc2.type = "sawtooth";
    droneOsc2.frequency.setValueAtTime(50.6, now); // slight detune for dramatic beating

    droneOsc1.connect(filter);
    droneOsc2.connect(filter);
    filter.connect(droneGain);
    droneGain.connect(ctx.destination);

    droneOsc1.start(now);
    droneOsc2.start(now);

    // 2. Immediate initial heartbeat + recurring loop
    playHeartbeat(ctx);
    heartbeatInterval = setInterval(() => {
      const c = getContext();
      if (c) playHeartbeat(c);
    }, 1100);

    // 3. Tactical Radar Alerts
    setTimeout(() => {
      const c = getContext();
      if (c) playRadarPing(c);
    }, 450);

    radarInterval = setInterval(() => {
      const c = getContext();
      if (c) playRadarPing(c);
    }, 2200);
  } catch (err) {
    console.warn("Suspense warning audio error", err);
  }
}

/**
 * Stops the suspense soundtrack and optionally resumes background Christmas music.
 */
export function stopSuspenseWarning(resumeBgm = true) {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }
  if (radarInterval) {
    clearInterval(radarInterval);
    radarInterval = null;
  }

  if (droneGain && sharedAudioCtx) {
    try {
      const now = sharedAudioCtx.currentTime;
      droneGain.gain.linearRampToValueAtTime(0.001, now + 0.2);
      setTimeout(() => {
        try {
          droneOsc1?.stop();
          droneOsc2?.stop();
          droneOsc1?.disconnect();
          droneOsc2?.disconnect();
          droneGain?.disconnect();
        } catch {}
        droneOsc1 = null;
        droneOsc2 = null;
        droneGain = null;
      }, 250);
    } catch {}
  }

  if (resumeBgm && typeof window !== "undefined") {
    window.dispatchEvent(new Event("resume-christmas-bgm"));
  }
}
