/**
 * Lightweight standalone Web Audio chime effects (temple ghanti bell & reveal sparkle)
 * for GuestGate unlock, SacredJourney3D interactions, and ScratchCard unveil.
 * Kept independent from shehnaiAudio.js so background music crossfades stay untouched.
 */

let chimeCtx = null;

function getChimeCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!chimeCtx) {
    chimeCtx = new Ctx();
  }
  if (chimeCtx.state === 'suspended') {
    chimeCtx.resume().catch(() => {});
  }
  return chimeCtx;
}

function playPartial(ctx, startTime, freq, peak, decay) {
  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const g = ctx.createGain();
  const og = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.value = freq;
  overtone.type = 'sine';
  overtone.frequency.value = freq * 2.756; // Bronze temple bell partial ratio

  og.gain.value = peak * 0.32;

  g.gain.setValueAtTime(0.0001, startTime);
  g.gain.exponentialRampToValueAtTime(peak, startTime + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0001, startTime + decay);

  osc.connect(g);
  overtone.connect(og);
  og.connect(g);
  g.connect(ctx.destination);

  osc.start(startTime);
  overtone.start(startTime);
  osc.stop(startTime + decay + 0.1);
  overtone.stop(startTime + decay + 0.1);
}

export function playTempleBell() {
  try {
    const ctx = getChimeCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    playPartial(ctx, now, 528, 0.18, 4.0);
    playPartial(ctx, now + 0.02, 1056, 0.075, 2.8);
    playPartial(ctx, now + 0.22, 792, 0.085, 3.3);
  } catch {
    // Ignore autoplay errors silently
  }
}

export function playRevealSparkle() {
  try {
    const ctx = getChimeCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 698.46, 880, 1174.66, 1396.91];
    notes.forEach((f, i) => {
      playPartial(ctx, now + i * 0.09, f, 0.065, 2.1);
    });
  } catch {
    // Ignore autoplay errors silently
  }
}
