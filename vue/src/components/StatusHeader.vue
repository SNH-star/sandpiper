<template>
  <!-- The header of every not-found and load-error page, so the three look the same: a solid
       caution-yellow box with a large display title (slot "title"), the text under it (default slot)
       and an orange warning triangle that scales with the viewport. -->
  <header class="status-header">
    <div class="status-mark"><warning-mark /></div>
    <h1 class="status-title"><slot name="title" /></h1>
    <div class="status-text"><slot /></div>
  </header>
</template>

<script>
import WarningMark from '@/components/WarningMark.vue'

export default { name: 'StatusHeader', components: { WarningMark } }
</script>

<style scoped>
.status-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  column-gap: clamp(0.5rem, 3vw, var(--space-6));
  align-items: start;
  padding: var(--status-box-inset);
  border-radius: 4px;
  background: var(--color-caution);
  margin-bottom: clamp(var(--space-4), 4vw, var(--space-8));
}
.status-mark {
  grid-column: 2;
  grid-row: 1 / span 2;
  width: clamp(2.25rem, 1rem + 5vw, 6rem);
}
.status-title {
  grid-column: 1;
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 0.7rem + 4.4vw, 4rem);
  font-weight: 600;
  line-height: 1.05;
  color: var(--color-caution-ink);
  overflow-wrap: anywhere;
  min-width: 0;
}
.status-text {
  grid-column: 1;
  min-width: 0;
}
.status-text :slotted(p) {
  margin-top: var(--space-4);
  max-width: 62ch;
  font-size: 1.125rem;
  color: var(--color-caution-ink);
  overflow-wrap: anywhere;
}
/* The triangle filled orange with a dark edge and mark, so it stands out on the yellow. */
.status-mark :deep(.triangle) {
  fill: var(--color-caution-mark);
  stroke: var(--color-caution-mark-edge);
}
.status-mark :deep(.bar) {
  stroke: var(--color-caution-ink);
}
.status-mark :deep(.dot) {
  fill: var(--color-caution-ink);
}
</style>
