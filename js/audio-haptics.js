let audioCtx = null;

function ensureAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function findPreset(collection, id) {
  if (!collection) return null;
  if (Array.isArray(collection)) {
    return collection.find((item) => item.id === id) || null;
  }
  return collection[id] || null;
}

export function triggerHaptic(patternKey, hapticPatterns, enabled = true) {
  if (!enabled || patternKey === "none") return;
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  const preset = findPreset(hapticPatterns, patternKey);
  const pattern = preset?.patternMs;
  if (Array.isArray(pattern) && pattern.length > 0) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore platforms blocking vibrate
    }
  }
}

export function playTasbihSound(presetId, soundPresets, enabled = true, isMilestone = false) {
  if (!enabled || presetId === "silent") return;
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const preset = findPreset(soundPresets, presetId) || findPreset(soundPresets, "soft-wood-click");
  const volume = Math.max(0.02, Math.min(0.45, preset?.volumeDefault ?? 0.22));
  const now = ctx.currentTime;

  if (presetId === "chime-bell") {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = isMilestone ? 1046.5 : 880;

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(baseFreq * 1.5, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume * 0.7, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.75);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.8);
    osc2.stop(now + 0.8);
    return;
  }

  if (presetId === "water-drop") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isMilestone ? 1280 : 1080, now);
    osc.frequency.exponentialRampToValueAtTime(390, now + 0.22);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume * 0.85, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
    return;
  }

  // Default: soft-wood-click
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(isMilestone ? 920 : 760, now);
  osc.frequency.exponentialRampToValueAtTime(280, now + 0.055);

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(840, now);
  filter.Q.setValueAtTime(2.2, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.075);
}
