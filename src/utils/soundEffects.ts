const SOUND_STORAGE_KEY = 'attenzo_ui_sound_enabled';
const HOVER_SOUND_URL = '/assets/aistudio/click_86aa0e62.wav';

let audioCtx: AudioContext | null = null;
let decodedBuffer: AudioBuffer | null = null;
let loadingBuffer = false;
let lastHoverPlayMs = 0;
let listenersBound = false;
let fallbackAudio: HTMLAudioElement | null = null;

export function isHoverCapableDevice(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function getSoundEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    audioCtx = new AudioCtor();
  }
  return audioCtx;
}

function preloadSoundBuffer(): void {
  if (decodedBuffer || loadingBuffer || typeof window === 'undefined') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  loadingBuffer = true;
  void fetch(HOVER_SOUND_URL)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((buf) => (buf ? ctx.decodeAudioData(buf) : null))
    .then((decoded) => {
      if (decoded) decodedBuffer = decoded;
    })
    .catch(() => {
      // Fallback HTMLAudioElement handles playback if decode fails
    })
    .finally(() => {
      loadingBuffer = false;
    });

  if (!fallbackAudio) {
    fallbackAudio = new Audio(HOVER_SOUND_URL);
    fallbackAudio.preload = 'auto';
    fallbackAudio.volume = 0.55;
  }
}

export function unlockAudioContext(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {
      // Ignore autoplay errors until direct user gesture
    });
  }
  preloadSoundBuffer();
}

function playUploadedClick(volume = 0.55): void {
  const ctx = getAudioContext();

  // Preferred low-latency Web Audio API path
  if (ctx && ctx.state === 'running' && decodedBuffer) {
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = decodedBuffer;
      gain.gain.value = volume;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
      return;
    } catch {
      // Fall through to HTMLAudioElement
    }
  }

  // Fallback HTMLAudioElement path
  try {
    if (!fallbackAudio) {
      fallbackAudio = new Audio(HOVER_SOUND_URL);
      fallbackAudio.preload = 'auto';
    }
    const clone = fallbackAudio.cloneNode() as HTMLAudioElement;
    clone.volume = volume;
    void clone.play().catch(() => {
      // Ignore autoplay restriction until user gesture
    });
  } catch {
    // Ignore
  }
}

export function playHoverSound(): void {
  if (!getSoundEnabled()) return;
  const nowMs = performance.now();
  if (nowMs - lastHoverPlayMs < 65) return;
  lastHoverPlayMs = nowMs;

  preloadSoundBuffer();
  playUploadedClick(0.5);
}

export function playToggleChime(enabled: boolean): void {
  unlockAudioContext();
  if (!enabled) return;

  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx
      .resume()
      .then(() => playUploadedClick(0.6))
      .catch(() => playUploadedClick(0.6));
  } else {
    playUploadedClick(0.6);
  }
}

/**
 * Sets up delegated interface hover sounds on tabs and buttons for hover-capable devices.
 * Unlocks browser audio on first click/keydown and remembers the user's choice.
 */
export function setupHoverSound(): () => void {
  if (typeof window === 'undefined' || !isHoverCapableDevice()) {
    return () => {};
  }
  if (listenersBound) {
    return () => {};
  }
  listenersBound = true;

  let lastTarget: Element | null = null;

  const handleFirstGesture = () => {
    unlockAudioContext();
  };

  const handlePointerOver = (e: PointerEvent) => {
    if (!getSoundEnabled()) return;
    const rawTarget = e.target;
    if (!(rawTarget instanceof Element)) return;
    const interactive = rawTarget.closest(
      'button, a, [role="tab"], [role="switch"]',
    );
    if (!interactive || interactive === lastTarget) return;
    if (
      interactive.hasAttribute('disabled') ||
      interactive.getAttribute('aria-disabled') === 'true'
    ) {
      return;
    }
    lastTarget = interactive;
    playHoverSound();
  };

  const handlePointerOut = (e: PointerEvent) => {
    if (
      e.relatedTarget instanceof Element &&
      lastTarget?.contains(e.relatedTarget)
    ) {
      return;
    }
    lastTarget = null;
  };

  window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
  window.addEventListener('keydown', handleFirstGesture, { passive: true });
  document.addEventListener('pointerover', handlePointerOver, { passive: true });
  document.addEventListener('pointerout', handlePointerOut, { passive: true });

  return () => {
    listenersBound = false;
    window.removeEventListener('pointerdown', handleFirstGesture);
    window.removeEventListener('keydown', handleFirstGesture);
    document.removeEventListener('pointerover', handlePointerOver);
    document.removeEventListener('pointerout', handlePointerOut);
  };
}
