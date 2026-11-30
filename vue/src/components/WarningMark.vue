<template>
  <!-- A warning triangle with an exclamation mark, always in the error red. -->
  <svg class="warning-mark" viewBox="0 0 100 90" aria-hidden="true" focusable="false">
    <path class="triangle" d="M50 7 L94 83 L6 83 Z" />
    <path class="bar" d="M50 33 V58" />
    <circle class="dot" cx="50" cy="70" r="4.5" />
  </svg>
</template>

<script>
export default { name: 'WarningMark' }
</script>

<style scoped>
.warning-mark {
  display: block;
  width: 100%;
  height: auto;
  color: var(--color-status-bad);
  overflow: visible;
  pointer-events: none;
}
.triangle {
  fill: var(--color-status-bad-fill);
  stroke: currentColor;
  stroke-width: 7;
  stroke-linejoin: round;
}
.bar {
  fill: none;
  stroke: currentColor;
  stroke-width: 8;
  stroke-linecap: round;
}
.dot {
  fill: currentColor;
}
@media (prefers-reduced-motion: no-preference) {
  .warning-mark { animation: warning-mark-in 0.45s cubic-bezier(0.2, 0.7, 0.3, 1.2) both; transform-origin: 50% 80%; }
}
@keyframes warning-mark-in {
  from { transform: scale(0.7); opacity: 0; }
}
</style>
