<template>
  <!-- Offered under a search that found no runs, as soon as it finds none. It opens a GitHub issue with the search
       filled in and the sender's confirmation that the spelling and the query syntax were checked.
       `compact` is the one-line form for the search bar at the top of Run pages. -->
  <span v-if="hasQuery && compact" class="no-runs-report is-compact">
    <a :href="reportUrl" target="_blank" rel="noopener">Report</a>
  </span>
  <div v-else-if="hasQuery" class="no-runs-report">
    <p class="no-runs-report-text">
      Check the spelling and the query syntax; otherwise report the issue and we will get back to you.
    </p>
    <a :href="reportUrl" class="button is-small no-runs-report-button" target="_blank" rel="noopener">Report it on GitHub</a>
  </div>
</template>

<script>
import { reportNoRunsUrl } from '@/utils/reportProblem'

export default {
  name: 'NoRunsReport',
  props: {
    // The search exactly as typed.
    query: { type: String, required: true },
    compact: { type: Boolean, default: false }
  },
  computed: {
    hasQuery () {
      return this.query.trim().length > 0
    },
    reportUrl () {
      return reportNoRunsUrl(this.query)
    }
  }
}
</script>

<style scoped>
.no-runs-report {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  margin-top: var(--space-3);
}
/* The same colour as the message it sits in. */
.no-runs-report-text {
  flex: 1 1 20rem;
  min-width: 0;
  color: inherit;
}
.button.no-runs-report-button {
  border: 0;
  background: var(--color-status-bad);
  color: var(--color-white);
  font-weight: 600;
}
.button.no-runs-report-button:hover {
  background: var(--color-status-bad-deep);
  color: var(--color-white);
}
.button.no-runs-report-button:focus-visible {
  outline: 2px solid var(--color-status-bad);
  outline-offset: 3px;
}
.no-runs-report.is-compact {
  display: inline;
  margin: 0 0 0 var(--space-2);
}
.no-runs-report.is-compact a {
  font-weight: 600;
  color: var(--color-status-bad);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
.no-runs-report.is-compact a:hover {
  color: var(--color-status-bad-deep);
}
.no-runs-report.is-compact a:focus-visible {
  outline: 2px solid var(--color-status-bad);
  outline-offset: 2px;
}
</style>
