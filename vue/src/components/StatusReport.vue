<template>
  <!-- The "tell us" section at the foot of every not-found and load-error page: its own section
       under a rule, a bold lead (slot "lead"), one sentence and a button to a pre-filled GitHub issue. -->
  <section class="status-report">
    <h2 class="status-report-lead"><slot name="lead">Still not working?</slot></h2>
    <p class="status-report-body">
      Tell us and we will look into it. The form opens with the details already filled in;
      you need a free GitHub account to send it.
    </p>
    <a :href="url" class="button is-ink-outline" target="_blank" rel="noopener">Report it on GitHub</a>
  </section>
</template>

<script>
export default {
  name: 'StatusReport',
  props: {
    // A new GitHub issue with the details filled in (see utils/reportProblem).
    url: { type: String, required: true }
  }
}
</script>

<style scoped>
.status-report {
  margin-top: clamp(var(--space-6), 5vw, var(--space-12));
  padding: var(--space-6) var(--status-box-inset) 0;
  border-top: 2px solid var(--color-rule);
}
.status-report-lead {
  font-family: var(--font-display);
  font-size: clamp(1.25rem, 1rem + 1vw, 1.75rem);
  font-weight: 600;
  line-height: 1.15;
  color: var(--color-ink);
}
.status-report-body {
  max-width: 56ch;
  margin: var(--space-2) 0 var(--space-4);
  font-size: 1.0625rem;
  color: var(--color-ink);
}
</style>
