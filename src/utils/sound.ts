let sharedAudioCtx: AudioContext | null = null;
let liveRingIntervalId: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export function unlockAudio(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore audio unlock errors
  }
}

export function triggerAlertVibration(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([250, 120, 250, 120, 400]);
    }
  } catch {
    // Vibration unsupported or blocked
  }
}

export function triggerUrgentVibration(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([450, 120, 450, 120, 600, 150, 450]);
    }
  } catch {
    // Vibration unsupported or blocked
  }
}

export function playCompletionChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    const playPhrase = (baseOffset: number) => {
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = ctx.currentTime + baseOffset + idx * 0.13;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.18, startTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.65);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.7);
      });
    };

    playPhrase(0);
    playPhrase(0.95);
  } catch {
    // Audio playback blocked or unsupported; ignore silently
  }
}

/** Gentle two-note pop chime when checking off a task or claiming a mission. */
export function playTaskCompleteSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const notes = [659.25, 880]; // E5 -> A5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + idx * 0.085;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  } catch {
    // Ignore audio errors
  }
}

/** Sparkling ascending chime for unlocking a new achievement badge. */
export function playBadgeUnlockSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + idx * 0.075;
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  } catch {
    // Ignore audio errors
  }
}

export function playLoudLiveAlertRing(): boolean {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-10, ctx.currentTime);
    compressor.knee.setValueAtTime(12, ctx.currentTime);
    compressor.ratio.setValueAtTime(8, ctx.currentTime);
    compressor.attack.setValueAtTime(0.003, ctx.currentTime);
    compressor.release.setValueAtTime(0.15, ctx.currentTime);
    compressor.connect(ctx.destination);

    // Urgent dual-tone call ring pattern (4 loud bursts)
    const bursts = [
      { offset: 0.0, f1: 880, f2: 1174.66, dur: 0.28 },
      { offset: 0.34, f1: 1046.5, f2: 1396.91, dur: 0.28 },
      { offset: 0.76, f1: 880, f2: 1174.66, dur: 0.28 },
      { offset: 1.1, f1: 1046.5, f2: 1396.91, dur: 0.34 },
    ];

    bursts.forEach((b) => {
      const start = ctx.currentTime + b.offset;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, start);
      masterGain.gain.exponentialRampToValueAtTime(0.55, start + 0.02);
      masterGain.gain.setValueAtTime(0.52, start + b.dur - 0.05);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, start + b.dur);
      masterGain.connect(compressor);

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(b.f1, start);
      osc1.connect(masterGain);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(b.f2, start);
      osc2.connect(masterGain);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + b.dur + 0.03);
      osc2.stop(start + b.dur + 0.03);
    });

    return ctx.state === 'running';
  } catch {
    return false;
  }
}

export function startContinuousLiveRing(): void {
  stopContinuousLiveRing();
  playLoudLiveAlertRing();
  triggerUrgentVibration();
  if (typeof window !== 'undefined') {
    liveRingIntervalId = window.setInterval(() => {
      playLoudLiveAlertRing();
      triggerUrgentVibration();
    }, 2400);
  }
}

export function stopContinuousLiveRing(): void {
  if (liveRingIntervalId !== null && typeof window !== 'undefined') {
    window.clearInterval(liveRingIntervalId);
    liveRingIntervalId = null;
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(0);
    }
  } catch {
    // Ignore vibration cancel error
  }
}
