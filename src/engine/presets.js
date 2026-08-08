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
}
