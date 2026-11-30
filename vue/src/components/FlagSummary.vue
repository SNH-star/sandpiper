<template>
  <div class="flag-summary" :style="{ '--flag-colour': flag.colour }">
    <h4 class="flag-title">{{ title }}</h4>
    <div class="flag-summary-pill">
      <run-flag-pill v-if="pill" :flag="pill" plain />
      <span v-else class="flag-no-pill">Not shown as a pill</span>
    </div>
    <dl class="flag-bars">
      <template v-for="count in rows" :key="count.label">
        <dt>{{ count.label }}</dt>
        <dd class="flag-bar-track" role="img" :aria-label="`${count.label}: ${count.runs_text} runs, ${count.percent_text}% of all runs`">
          <span class="flag-bar-fill" :style="{ width: count.width + '%' }" />
        </dd>
        <dd class="flag-bar-value">{{ count.runs_text }} <span class="flag-bar-percent">{{ count.percent_text }}%</span></dd>
      </template>
    </dl>
  </div>
</template>

<script>
import RunFlagPill, { QC_FLAG_DEFS, flagCountsState } from '@/components/RunFlagPill.vue'

// A flag as it appears on run pages (the real pill), with how many runs carry each version of it.
export default {
  name: 'FlagSummary',
  components: { RunFlagPill },
  props: {
    title: { type: String, required: true },
    flag: { type: Object, required: true }
  },
  computed: {
    pill () { return QC_FLAG_DEFS.find(def => def.key === this.flag.pill) || null },
    rows () {
      return this.flag.counts.map(({ label, runs }) => {
        const percent = (runs / flagCountsState.totalRuns) * 100
        return {
          label,
          runs_text: runs.toLocaleString('en-US'),
          percent_text: percent.toFixed(1),
          width: percent
        }
      })
    }
  }
}
</script>

<style scoped>
/* One line per flag: its name, the pill as it appears on run pages, then a compact chart of how many runs carry it
   (the full width of a bar is all runs). The same columns every time keep the pills and charts lined up. */
.flag-summary {
  --flag-colour: var(--color-ink-muted);
  display: grid;
  grid-template-columns: 14rem 16rem 17rem;
  justify-content: start;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  max-width: 54rem;
  margin: var(--space-4) 0 var(--space-2);
  padding: var(--space-1) 0 var(--space-1) var(--space-3);
  border-left: 3px solid var(--flag-colour);
}
.flag-title { margin: 0; min-width: 0; overflow-wrap: break-word; font-size: 1rem; font-weight: 700; color: var(--color-ink); }
.flag-summary-pill { display: flex; align-items: center; justify-content: flex-start; min-width: 0; }
.flag-no-pill { display: inline-block; padding: 0.2rem 0.65rem; border: 1px dashed var(--color-ink-muted); border-radius: 999px; font-size: 0.8rem; color: var(--color-ink-muted); white-space: nowrap; }
.flag-bars { display: grid; grid-template-columns: 4.6rem minmax(3rem, 1fr) 6.2rem; align-items: center; gap: 0.2rem 0.5rem; margin: 0; }
.flag-bars dt { font-size: 0.72rem; color: var(--color-ink-muted); white-space: nowrap; }
.flag-bars dd { margin: 0; }
.flag-bar-track { height: 0.5rem; background: var(--color-track); border-radius: 3px; overflow: hidden; }
.flag-bar-fill { display: block; height: 100%; min-width: 2px; background: var(--flag-colour); border-radius: 3px; }
.flag-bar-value { font-size: 0.78rem; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; text-align: right; color: var(--color-ink); }
.flag-bar-percent { font-weight: 400; font-size: 0.72rem; color: var(--color-ink-muted); }
@media (max-width: 70rem) {
  .flag-summary { grid-template-columns: minmax(0, 1fr); gap: var(--space-2); }
  .flag-bars { max-width: 20rem; }
}
</style>
