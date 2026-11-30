<template>
  <lookup-not-found
    :term="taxon"
    :note="reason"
    :suggestions="suggestions"
    input-label="Try another taxon"
    placeholder="e.g. g__Prochlorococcus"
    report-title="Taxon not found"
    :fetch-suggestions="taxonHints"
    @lookup="lookUp" />
</template>

<script>
import { fetchTaxonomySearchHints } from '@/api'
import LookupNotFound from '@/components/LookupNotFound.vue'

const MAX_SUGGESTIONS = 8

// A taxon page's not-found state: the server's reason, taxa whose names contain what was typed
// (as links to their pages), and a box to try another.
export default {
  name: 'TaxonNotFound',
  components: { LookupNotFound },
  props: {
    taxon: { type: String, required: true },
    // The server's explanation: not a known taxon, or known but in no sample.
    reason: { type: String, default: '' }
  },
  data () {
    return { names: [] }
  },
  computed: {
    suggestions () {
      return this.names
        .filter(name => name.toLowerCase() !== this.taxon.toLowerCase())
        .map(name => ({ label: name, to: { name: 'SearchResults', params: { taxonomy: name } } }))
    }
  },
  created () {
    this.loadSuggestions()
  },
  methods: {
    // The names are the same in GTDB and GlobDB for many taxa, so each is listed once.
    loadSuggestions () {
      if (this.taxon.length < 3) return
      fetchTaxonomySearchHints(this.taxon)
        .then(({ data }) => {
          const found = Array.isArray(data.taxonomies) ? data.taxonomies : []
          this.names = [...new Set(found)].slice(0, MAX_SUGGESTIONS)
        })
        // Suggestions are a convenience; the page works without them.
        .catch(() => { this.names = [] })
    },
    // What the "Try another taxon" box suggests as you type: the Search page's taxonomy hints.
    taxonHints (text) {
      return fetchTaxonomySearchHints(text).then(({ data }) => (Array.isArray(data.taxonomies) ? data.taxonomies : []))
    },
    lookUp (text) {
      this.$router.push({ name: 'SearchResults', params: { taxonomy: text } })
    }
  }
}
</script>
