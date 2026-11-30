<template>
  <section class="section container lookup-missing">
    <status-header>
      <template #title>Nothing found for <span class="missing-term">{{ term }}</span></template>
      <p v-if="note">{{ note }}</p>
    </status-header>

    <div v-if="suggestions.length" class="missing-suggestions">
      <p class="missing-lead">Did you mean</p>
      <ul>
        <li v-for="item in suggestions" :key="item.label">
          <router-link :to="item.to">{{ item.label }}</router-link>
        </li>
      </ul>
    </div>

    <form class="missing-form" role="search" @submit.prevent="submit">
      <label for="lookup-missing-input" class="missing-label">{{ inputLabel }}</label>
      <div class="missing-row">
        <!-- With a suggestion source (the taxon page), the same dropdown as the Search page's taxonomy box. -->
        <b-autocomplete
          v-if="fetchSuggestions"
          id="lookup-missing-input"
          v-model="text"
          class="missing-autocomplete"
          name="lookup"
          :compat-fallthrough="false"
          :data="hints"
          :loading="isFetching"
          :placeholder="placeholder"
          max-height="400px"
          @typing="onTyping"
          @select="onSelect">
          <template #empty>No results found</template>
          <template v-if="hasMore" #footer>.. possibly more</template>
        </b-autocomplete>
        <input
          v-else
          id="lookup-missing-input"
          v-model="text"
          class="input"
          type="text"
          name="lookup"
          autocomplete="off"
          spellcheck="false"
          :placeholder="placeholder" />
        <button type="submit" class="button is-primary" :disabled="!text.trim()">Look up</button>
      </div>
    </form>

    <div v-if="$slots.default" class="missing-extra"><slot /></div>

    <status-report :url="reportUrl">
      <template #lead>Sure this should exist?</template>
    </status-report>
  </section>
</template>

<script>
import { reportProblemUrl } from '@/utils/reportProblem'
import StatusHeader from '@/components/StatusHeader.vue'
import StatusReport from '@/components/StatusReport.vue'
import debounce from 'lodash/debounce'

// As on the Search page: wait this long after the last key, and say "possibly more" at this many.
const HINT_DELAY_MS = 500
const HINT_PAGE_SIZE = 30

// The page shown when a look-up (an accession, a taxon) matches nothing: what was tried, likely
// corrections as links, a box to try again, and a way to report it. The caller supplies the
// words and does the look-up (`lookup` carries the typed text).
export default {
  name: 'LookupNotFound',
  components: { StatusHeader, StatusReport },
  props: {
    term: { type: String, required: true },
    note: { type: String, default: '' },
    // [{ label, to }]: links to the likely intended page.
    suggestions: { type: Array, default: () => [] },
    inputLabel: { type: String, required: true },
    placeholder: { type: String, default: '' },
    reportTitle: { type: String, required: true },
    // Optional (text) => Promise<string[]>: when given, the box suggests as you type.
    fetchSuggestions: { type: Function, default: null }
  },
  emits: ['lookup'],
  data () {
    return { text: this.term, hints: [], isFetching: false, hasMore: false, hintRequest: 0 }
  },
  created () {
    this.fetchHintsSoon = debounce(this.fetchHints, HINT_DELAY_MS)
  },
  beforeUnmount () {
    this.fetchHintsSoon.cancel()
  },
  computed: {
    reportUrl () {
      return reportProblemUrl(`${this.reportTitle}: ${this.term}`, `I looked up "${this.term}" on Sandpiper and nothing was found.`)
    }
  },
  methods: {
    onTyping (value) {
      if (!value || !value.trim()) {
        this.fetchHintsSoon.cancel()
        this.hintRequest += 1
        this.hints = []
        this.hasMore = false
        return
      }
      this.fetchHintsSoon(value.trim())
    },
    // Only the newest request may fill the list, so a slow early answer cannot replace a later one.
    fetchHints (value) {
      const request = ++this.hintRequest
      this.isFetching = true
      this.fetchSuggestions(value)
        .then(names => {
          if (request !== this.hintRequest) return
          this.hints = Array.isArray(names) ? names : []
          this.hasMore = this.hints.length >= HINT_PAGE_SIZE
        })
        .catch(error => {
          if (request !== this.hintRequest) return
          console.error('Could not load taxon suggestions', error)
          this.hints = []
          this.hasMore = false
        })
        .finally(() => {
          if (request === this.hintRequest) this.isFetching = false
        })
    },
    onSelect (option) {
      if (option) this.text = option
    },
    submit () {
      if (this.text.trim()) this.$emit('lookup', this.text.trim())
    }
  }
}
</script>

<style scoped>
.lookup-missing {
  max-width: 44rem;
  margin: clamp(var(--space-4), 4vw, var(--space-8)) auto;
}
.missing-term {
  display: block;
  margin-top: var(--space-2);
  color: var(--color-caution-ink);
  text-decoration: underline wavy var(--color-caution-mark-edge);
  text-decoration-thickness: 2px;
  text-underline-offset: 0.18em;
}
/* Everything under the box starts where the text inside it does. */
.missing-suggestions,
.missing-form,
.missing-extra {
  padding-inline: var(--status-box-inset);
}
.missing-suggestions {
  margin-bottom: var(--space-6);
}
.missing-lead {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-ink-muted);
  margin-bottom: var(--space-2);
}
.missing-suggestions ul {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
  list-style: none;
  margin: 0;
  padding: 0;
}
.missing-suggestions li {
  min-width: 0;
}
.missing-suggestions a {
  display: inline-block;
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-accent-strong);
  border-radius: 999px;
  font-weight: 600;
  color: var(--color-accent-strong);
  text-decoration: none;
  overflow-wrap: anywhere;
  transition: background-color 0.15s, color 0.15s;
}
.missing-suggestions a:hover {
  background: var(--color-accent-strong);
  color: var(--color-white);
}
.missing-form {
  margin-bottom: var(--space-6);
}
.missing-label {
  display: block;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-ink-muted);
  margin-bottom: var(--space-2);
}
.missing-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.missing-row > .input,
.missing-autocomplete {
  flex: 1 1 14rem;
  min-width: 0;
}
.missing-row > .input,
.missing-autocomplete :deep(.input) {
  font-family: var(--font-mono);
}
.lookup-missing :slotted(a) {
  color: var(--color-accent-strong);
  text-decoration: underline;
  text-underline-offset: 0.25em;
}
.missing-suggestions a:focus-visible,
.lookup-missing :slotted(a:focus-visible) {
  outline: 2px solid var(--color-accent);
  outline-offset: 3px;
  border-radius: 2px;
}
.lookup-missing :slotted(p) {
  overflow-wrap: anywhere;
  color: var(--color-ink-muted);
  margin-bottom: var(--space-3);
}
</style>
