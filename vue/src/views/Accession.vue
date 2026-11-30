<template>
  <lookup-not-found
    v-if="not_found !== null"
    :term="not_found"
    note="Sandpiper looked for it as a run, experiment, BioSample or sample accession, and as a BioProject or SRA study accession."
    :suggestions="suggestions"
    input-label="Try another accession"
    placeholder="e.g. SRR12682966"
    report-title="Accession not found"
    @lookup="lookUp">
    <p v-if="looks_like_words">
      That looks like a name rather than an accession.
      <router-link :to="{ name: 'Search', query: { q: not_found } }">Search the runs for “{{ not_found }}”</router-link>
      instead.
    </p>
  </lookup-not-found>

  <page-status
    v-else
    :error="error_message"
    :loading-text="`Searching for accession ${accession} ..`"
    error-title="Could not look up this accession"
    @retry="fetchData" />
</template>

<script>
import { fetchAccession } from '@/api'
import { stopPageLoading } from '@/store/pageLoading'
import { describeError } from '@/utils/describeError'
import PageStatus from '@/components/PageStatus.vue'
import LookupNotFound from '@/components/LookupNotFound.vue'

// What an accession is usually mistyped as: stray spaces, lower case, or a version suffix (SRR123.1).
function normalised (text) {
  return text.trim().toUpperCase().replace(/\.\d+$/, '')
}

export default {
  name: 'Accession',
  title: 'Accession search - Sandpiper',
  components: { PageStatus, LookupNotFound },
  created () {
    // The template always shows something (the not-found page, an error, or
    // "Searching for accession X.."), so it's never actually a blank page.
    stopPageLoading()
    this.fetchData()
  },
  data () {
    return {
      // The accession that matched nothing; null while searching or when the lookup itself failed.
      not_found: null,
      error_message: null
    }
  },
  props: [
    'accession'
  ],
  computed: {
    // The same text with the usual slips fixed, when that changes anything.
    suggestions () {
      if (this.looks_like_words) return []
      const fixed = normalised(this.not_found || '')
      return fixed && fixed !== this.not_found
        ? [{ label: fixed, to: { name: 'Accession', params: { accession: fixed } } }]
        : []
    },
    // Words and spaces rather than letters-and-digits: more likely a taxon or an organism than an accession.
    looks_like_words () {
      return Boolean(this.not_found) && /\s|^[A-Za-z]{4,}$/.test(this.not_found)
    }
  },
  methods: {
    fetchData () {
      this.error_message = null
      this.not_found = null
      fetchAccession(this.accession)
        .then(response => {
          const result_type = response.data.result_type
          if (result_type === 'fail') {
            this.not_found = this.accession.trim()
          } else {
            const acc = response.data.accession
            // replace, not push: this page only redirects, so back must not land on it again
            if (result_type === 'run') {
              this.$router.replace({ name: 'Run', params: { accession: acc } })
            } else if (result_type === 'project') {
              this.$router.replace({ name: 'Project', query: { model_bioproject: acc } })
            } else {
              this.error_message = `The server returned an unknown result type (${result_type}) for this accession.`
            }
          }
        })
        .catch(error => { this.error_message = describeError(error) })
    },
    // Search again from this page, with the usual slips (case, spaces, a .1 suffix) fixed.
    lookUp (text) {
      const accession = normalised(text)
      if (accession) this.$router.push({ name: 'Accession', params: { accession } })
    }
  },
  watch: {
    // Only a different accession needs a new search; the route also changes when
    // this page redirects away, which must not search again.
    accession: 'fetchData'
  }
}
</script>
