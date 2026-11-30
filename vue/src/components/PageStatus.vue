<template>
  <section v-if="enabled" class="section container page-status" :class="{ 'is-error': error !== null }">
    <div v-if="error !== null" class="page-status-error" role="alert">
      <status-header>
        <template #title>{{ errorTitle }}</template>
        <p>{{ error }}</p>
      </status-header>
      <div class="page-status-actions">
        <button v-if="hasRetry" type="button" class="button is-primary is-medium" @click="$emit('retry')">Try again</button>
        <router-link :to="{ name: 'Search' }" class="button is-medium is-ink-outline">Go to search</router-link>
      </div>
      <status-report :url="reportUrl" />
    </div>
    <div v-else class="page-status-panel" role="status" aria-live="polite">
      <span class="page-status-ripple" aria-hidden="true"><span></span><span></span><span></span></span>
      <p class="page-status-wait">{{ loadingText }}</p>
    </div>
  </section>

  <!-- Off: the plain text and message the pages showed before this component. -->
  <section v-else class="section container">
    <b-message v-if="error !== null" title="Error" type="is-warning" :closable="false" has-icon>
      <p>{{ error }}</p>
    </b-message>
    <template v-else>{{ loadingText }}</template>
  </section>
</template>

<script>
import { reportProblemUrl } from '@/utils/reportProblem'
import StatusHeader from '@/components/StatusHeader.vue'
import StatusReport from '@/components/StatusReport.vue'

// Set to false to get the plain text and Buefy message these pages showed before; nothing else has to change.
const USE_PAGE_STATUS = true

// What a page shows while its data is on the way (error === null) or when the
// request failed (error is the message). A page that can retry listens for
// `retry`, which makes the button appear.
export default {
  name: 'PageStatus',
  components: { StatusHeader, StatusReport },
  props: {
    error: { type: String, default: null },
    loadingText: { type: String, default: 'Loading…' },
    errorTitle: { type: String, default: 'Could not load this page' }
  },
  inheritAttrs: false,
  data () {
    return { enabled: USE_PAGE_STATUS }
  },
  computed: {
    hasRetry () {
      return Boolean(this.$attrs.onRetry)
    },
    // A new GitHub issue with the page and the message already filled in, to be edited before it is sent.
    reportUrl () {
      return reportProblemUrl(this.errorTitle, this.error)
    }
  }
}
</script>

<style scoped>
.page-status-panel {
  max-width: 36rem;
  margin: var(--space-12) auto;
}
.page-status-error {
  max-width: 44rem;
  margin: clamp(var(--space-4), 4vw, var(--space-8)) auto;
}
.page-status-actions {
  padding-inline: var(--status-box-inset);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}
.page-status-wait {
  color: var(--color-ink-muted);
}
/* Rings spreading on water, as in the photograph behind the page while it loads. */
.page-status-ripple {
  position: relative;
  display: block;
  width: 6rem;
  height: 2rem;
  margin-bottom: var(--space-3);
}
.page-status-ripple span {
  position: absolute;
  inset: 0;
  border: 1.5px solid var(--color-accent);
  border-radius: 50%;
  opacity: 0;
  animation: page-status-ripple 3.6s cubic-bezier(0.2, 0.6, 0.35, 1) infinite;
}
.page-status-ripple span:nth-child(2) { animation-delay: 1.2s; }
.page-status-ripple span:nth-child(3) { animation-delay: 2.4s; }
@keyframes page-status-ripple {
  0% { transform: scale(0.1); opacity: 0.8; }
  100% { transform: scale(1); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .page-status-ripple span { animation: none; }
  .page-status-ripple span:nth-child(1) { opacity: 0.5; transform: scale(0.6); }
}
</style>
