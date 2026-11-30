<template>
  <page-status :error="error_message" loading-text="Randomly choosing an accession .." @retry="fetchData" />
</template>

<script>

import { fetchRandomAccession } from '@/api'
import { stopPageLoading } from '@/store/pageLoading'
import { describeError } from '@/utils/describeError'
import PageStatus from '@/components/PageStatus.vue'

export default {
  name: 'Random',
  components: { PageStatus },
  data () {
    return { error_message: null }
  },
  created () {
    // The template has no data gate -- it always shows the "choosing..."
    // message, so it's never actually a blank page.
    stopPageLoading()
    this.fetchData()
  },
  computed: {
    host() {
      return this.$route.query.host
    },
    ecological() {
      return this.$route.query.ecological
    },
    two_gbp() {
      return this.$route.query.two_gbp
    },
    exclude_strict_low_complexity() {
      return this.$route.query.exclude_strict_low_complexity
    },
    non_human_host() {
      return this.$route.query.non_human_host
    }
  },
  methods: {
    fetchData () {
      this.error_message = null
      fetchRandomAccession(this.host, this.ecological, this.two_gbp, this.exclude_strict_low_complexity, this.non_human_host)
        .then(response => {
          const acc = response.data.run
          // Keep the filters in the run URL so drawing another random run from
          // the sticky search bar reuses the same criteria.
          // replace, not push: this page only redirects, so back must not land on it again
          this.$router.replace({ name: 'Run', params: { accession: acc }, query: { ...this.$route.query } })
        })
        .catch(error => {
          this.error_message = describeError(error)
        })
    }
  },
  watch: {
    // Draw again when this page is asked again with other filters; the route also
    // changes when this page redirects to the run, which must not draw a second one.
    $route (to) {
      if (to.name === 'RunRandom') this.fetchData()
    }
  }
}
</script>
