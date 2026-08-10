/**
 * presets.js — Animation & Loop Preset Definitions
 * =================================================
 *
 * Maps preset names (from the DSL) to GSAP tween configurations.
 *
 * ─── How presets work ───
 *
 * ENTRANCE presets define an element's STARTING state.
 * The renderer uses `tl.from(element, vars)` — GSAP records the
 * element's current CSS as the "to" state, sets it to the "from"
 * state, and animates between them.
 *
 * LOOP presets define a repeating target state.
 * The renderer uses `tl.to(element, { ...vars, repeat: -1, yoyo })`.
 * The element oscillates between its resting state and the target.
 *
 * Each preset has:
 *   method   — 'from' (animate FROM these values) or 'to' (animate TO)
 *   vars     — the GSAP tween properties (x, y, opacity, scale, etc.)
 *   defaults — fallback duration & ease when the DSL doesn't specify them
 */

// ─── Entrance Animation Presets ──────────────────────────────────────
//
// Used with tl.from() or tl.to() depending on the `method` field.
// "from" presets define where the element STARTS — GSAP animates
// it TO its natural CSS position.

export const ENTRANCE_PRESETS = {

  // ── Fade family ────────────────────────────────────────────
  fadeIn: {
    method: 'from',
    vars: { opacity: 0 },
    defaults: { duration: 0.6, ease: 'power2.out' },
  },
  fadeOut: {
    method: 'to',
    vars: { opacity: 0 },
    defaults: { duration: 0.6, ease: 'power2.in' },
  },
  fadeUp: {
    method: 'from',
    vars: { y: 40, opacity: 0 },
    defaults: { duration: 0.8, ease: 'power3.out' },
  },
  fadeDown: {
    method: 'from',
    vars: { y: -40, opacity: 0 },
    defaults: { duration: 0.8, ease: 'power3.out' },
  },
  fadeLeft: {
    method: 'from',
    vars: { x: 40, opacity: 0 },
    defaults: { duration: 0.8, ease: 'power3.out' },
  },
  fadeRight: {
    method: 'from',
    vars: { x: -40, opacity: 0 },
    defaults: { duration: 0.8, ease: 'power3.out' },
  },

  // ── Scale family ───────────────────────────────────────────
  scaleIn: {
    method: 'from',
    vars: { scale: 0, opacity: 0 },
    defaults: { duration: 0.6, ease: 'back.out(1.7)' },
  },
  scaleOut: {
    method: 'to',
    vars: { scale: 0, opacity: 0 },
    defaults: { duration: 0.6, ease: 'back.in(1.7)' },
  },

  // ── Slide family (no opacity change) ───────────────────────
  slideUp: {
    method: 'from',
    vars: { yPercent: 100 },
    defaults: { duration: 0.7, ease: 'power3.out' },
  },
  slideDown: {
    method: 'from',
    vars: { yPercent: -100 },
    defaults: { duration: 0.7, ease: 'power3.out' },
  },
  slideLeft: {
    method: 'from',
    vars: { xPercent: 100 },
    defaults: { duration: 0.7, ease: 'power3.out' },
  },
  slideRight: {
    method: 'from',
    vars: { xPercent: -100 },
    defaults: { duration: 0.7, ease: 'power3.out' },
  },

  // ── Rotate / Bounce ────────────────────────────────────────
  rotateIn: {
    method: 'from',
    vars: { rotation: -180, scale: 0.5, opacity: 0 },
    defaults: { duration: 0.8, ease: 'power3.out' },
  },
  bounceIn: {
    method: 'from',
    vars: { scale: 0, opacity: 0 },
    defaults: { duration: 0.8, ease: 'bounce.out' },
  },

  // ── Typewriter (special case — handled separately in renderer) ──
  typewriter: {
    method: 'special',
    defaults: { duration: 1.2, ease: 'none' },
  },

  // ── Scatter In (special case — handled separately in renderer for particles) ──
  scatterIn: {
    method: 'special',
    defaults: { duration: 1.5, ease: 'power3.out' },
  },

  // ── Move (dynamic to) ──────────────────────────────────────
  moveTo: {
    method: 'to',
    vars: (anim) => ({ x: anim.x, y: anim.y }),
    defaults: { duration: 1, ease: 'power3.inOut' },
  },
}

// ─── Loop Animation Presets ──────────────────────────────────────────
//
// Used with tl.to(element, { ...vars, repeat: -1 }).
// The element oscillates between its resting state and `vars`.
// `yoyo: true` means it reverses each cycle (A→B→A→B…).
// `yoyo: false` means it replays forward (A→B, A→B, A→B…).

export const LOOP_PRESETS_MAP = {
  pulse: {
    vars: { scale: 1.06 },
    defaults: { duration: 1.5, ease: 'sine.inOut', yoyo: true },
  },
  breathe: {
    vars: { opacity: 0.5 },
    defaults: { duration: 2, ease: 'sine.inOut', yoyo: true },
  },
  spin: {
    // rotation: 360 with yoyo: false creates continuous spin.
    // 360° is visually identical to 0°, so there's no visible "jump"
    // when the tween repeats.
    vars: { rotation: 360 },
    defaults: { duration: 2, ease: 'none', yoyo: false },
  },
  bounce: {
    vars: { y: -15 },
    defaults: { duration: 0.6, ease: 'power2.out', yoyo: true },
  },
  float: {
    vars: { y: -10 },
    defaults: { duration: 2.5, ease: 'sine.inOut', yoyo: true },
  },
  shake: {
    vars: { x: 5, rotation: 2 },
    defaults: { duration: 0.1, ease: 'power1.inOut', yoyo: true },
  },
  blink: {
    vars: { opacity: 0 },
    defaults: { duration: 0.8, ease: 'steps(1)', yoyo: true },
  },
  orbit: {
    vars: (anim) => ({
      rotation: (anim.direction === 'ccw' ? -360 : 360),
      transformOrigin: `50% calc(50% + ${anim.radius ?? 50}px)`,
    }),
    defaults: { duration: 4, ease: 'none', yoyo: false },
  },
  rotate: {
    vars: (anim) => ({
      rotation: (anim.direction === 'ccw' ? -360 : 360),
    }),
    defaults: { duration: 2, ease: 'none', yoyo: false },
  },
  drift: {
    vars: (anim) => ({
      x: () => (Math.random() - 0.5) * (anim.amplitude ?? 20),
      y: () => (Math.random() - 0.5) * (anim.amplitude ?? 20),
      rotation: () => (Math.random() - 0.5) * 10,
    }),
    defaults: { duration: 3, ease: 'sine.inOut', yoyo: true, repeatRefresh: true },
  },
  morph: {
    vars: {
      attr: { d: "M43.7,-58.3C57,-50.9,65.1,-35.2,69,-18.1C72.9,-1.1,72.6,17.4,64.7,31.7C56.8,46,41.4,56.2,25.7,63.2C10,70.3,-6,74.2,-20.6,69.7C-35.2,65.2,-48.5,52.3,-58.5,39.2C-68.5,26.1,-75.3,12,-76,-2.1C-76.8,-16.2,-71.5,-31.5,-61.4,-42.6C-51.3,-53.8,-36.3,-60,-21,-59.7C-5.7,-59.5,9.1,-52.8,22.8,-54.4C36.4,-56.1,49.2,-61.3,43.7,-58.3Z" }
    },
    defaults: { duration: 4, ease: 'sine.inOut', yoyo: true },
  },
}
