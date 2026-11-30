<template>
  <div class="project-page">
    <div v-if="metadata !== null">
      <section class="section project-intro">
        <div class="container">
          <header class="project-header has-text-centered">
            <h1 class="title project-title">Runs related to {{ model_bioproject }}</h1>
            <p v-if="study_titles.length === 1" class="project-study">{{ study_titles[0].title }}</p>
            <details v-else-if="study_titles.length > 1" class="project-studies">
              <summary>These runs come from {{ study_titles.length.toLocaleString('en-US') }} studies</summary>
              <ul>
                <li v-for="study in study_titles" :key="study.title">
                  {{ study.title }}
                  <span class="project-study-count">{{ study.count.toLocaleString('en-US') }} {{ study.count === 1 ? 'run' : 'runs' }}</span>
                </li>
              </ul>
            </details>
            <a :href="bioproject_url" class="project-link-pill" target="_blank" rel="noopener">
              <b-icon icon="link-variant" size="is-small" />
              BioProject {{ model_bioproject }} at NCBI
            </a>
          </header>

          <dl class="project-facts">
            <div class="project-fact">
              <dt><a href="#runs" class="project-fact-link" @click.prevent="jumpToSection">Runs</a></dt>
              <dd class="project-fact-value">{{ run_count.toLocaleString('en-US') }}</dd>
              <dd class="project-fact-note">in this project</dd>
            </div>
            <div class="project-fact">
              <dt>Sequenced</dt>
              <dd class="project-fact-value">{{ total_bases.value }}</dd>
              <dd class="project-fact-note">{{ total_bases.unit }} in total</dd>
            </div>
            <div class="project-fact">
              <dt><a href="#individual-runs" class="project-fact-link" @click.prevent="jumpToSection">Geographic distribution</a></dt>
              <dd class="project-fact-value">{{ metadata.num_lat_lon_runs.toLocaleString('en-US') }}</dd>
              <dd class="project-fact-note">runs with lat/lon</dd>
            </div>
          </dl>

          <div class="project-qc">
            <run-distribution-strip label="SPF" :values="spf_values" :mean="metadata.smf_mean" />
            <run-distribution-strip label="Known species" :values="known_species_values" :mean="metadata.known_species_mean" />
          </div>

          <div v-if="metadata.study_abstract" class="project-abstract">
            <h2 class="project-label">Abstract</h2>
            <p
              id="project-abstract-text"
              ref="abstractText"
              class="project-abstract-text"
              :class="{ 'is-folded': !abstract_open }"
            >{{ metadata.study_abstract }}</p>
            <button
              v-if="abstract_overflows"
              type="button"
              class="project-abstract-toggle"
              aria-controls="project-abstract-text"
              :aria-expanded="abstract_open ? 'true' : 'false'"
              @click="toggleAbstract"
            >{{ abstract_open ? 'Show less' : 'Read the full abstract' }}</button>
          </div>
        </div>
      </section>

      <section id="individual-runs" class="section project-map-section">
        <div class="container">
          <h2 class="project-section-title">
            <a class="bd-anchor-link" href="#individual-runs"># </a>Individual runs
          </h2>
          <p v-if="metadata.num_lat_lon_runs > 0" class="individual-runs-caption">
            {{ metadata.num_lat_lon_runs.toLocaleString('en-US') }} of this project's {{ run_count.toLocaleString('en-US') }} runs
            have a latitude and longitude. The number on each marker is how many runs were collected there;
            hover a marker to list them, or click it to keep the list open.
          </p>
          <p v-else class="individual-runs-caption">
            None of this project's {{ run_count.toLocaleString('en-US') }} runs have latitude/longitude metadata.
          </p>
          <project-runs-map v-if="metadata.num_lat_lon_runs > 0" :lat_lons="metadata.lat_lons || []" />
        </div>
      </section>

      <section id="runs" class="section">
        <div class="container">
          <h2 class="project-section-title">
            <a class="bd-anchor-link" href="#runs"># </a>Runs
          </h2>
          <b-table
            :data="metadata.projects"
            :striped="true"
            :sort-icon="'arrow-up'"
            :paginated="run_count > RUNS_PER_PAGE"
            v-model:current-page="runs_page"
            :per-page="RUNS_PER_PAGE"
            pagination-simple
            scrollable
            class="project-runs-table"
            mobile-cards>

            <b-table-column field="acc" label="Run" v-slot="props" cell-class="is-nowrap" sortable>
              <b><router-link :to="{ name: 'Run', params: { accession: props.row.acc }}">{{ props.row.acc }}</router-link></b>
            </b-table-column>
            <b-table-column field="sample_name" label="Sample" v-slot="props" cell-class="is-id" sortable>
              {{ props.row.sample_name }}
            </b-table-column>
            <b-table-column v-if="!library_repeats_sample" field="library_name" label="Library" v-slot="props" cell-class="is-id" sortable>
              {{ props.row.library_name }}
            </b-table-column>
            <b-table-column field="experiment_title" label="Experiment" v-slot="props" sortable centered>
              {{ props.row.experiment_title }}
            </b-table-column>
            <b-table-column field="gbp" label="Gbp" v-slot="props" cell-class="is-nowrap" sortable numeric centered>
              {{ props.row.gbp }}
            </b-table-column>
            <b-table-column field="known_species_fraction" :label="'Known species (mean '+metadata.known_species_mean+'%)'" v-slot="props" cell-class="is-nowrap" sortable numeric centered>
              {{ props.row.known_species_fraction }}%
            </b-table-column>
            <b-table-column field="smf" :label="'SPF (mean '+metadata.smf_mean+'%)'" v-slot="props" sortable numeric centered>
              <span class="spf-bar" tabindex="0" role="img" :aria-label="spf_bar_label(props.row)"
                @mouseenter="show_spf_tip(props.row, $event)" @mouseleave="hide_spf_tip"
                @focus="show_spf_tip(props.row, $event)" @blur="hide_spf_tip">
                <b-progress :value="props.row.smf" :max="100" :type="get_smf_category1(props.row.smf, props.row.smf_warning) || 'is-off'" size="is-small" />
              </span>
            </b-table-column>
          </b-table>
          <!-- One dark tooltip for every SPF bar, fixed to the window so the table's scroll box cannot cut it off. -->
          <Teleport to="body">
            <div v-if="spf_tip" class="spf-tip" role="tooltip" :style="{ left: spf_tip.x + 'px', top: spf_tip.y + 'px' }">
              <strong class="spf-tip-value">SPF {{ spf_tip.smf }}%</strong>
              <span class="spf-tip-note">{{ spf_tip.note }}</span>
            </div>
          </Teleport>
        </div>
      </section>
    </div>

    <page-status v-else :error="error_message" loading-text="Searching .." error-title="Could not load this project" @retry="fetchData" />
  </div>
</template>

<script>

import { fetchProjectMetadata, describeError } from '@/api'
import { stopPageLoading, currentLoadingToken } from '@/store/pageLoading'
import ProjectRunsMap from '@/components/ProjectRunsMap.vue'
import PageStatus from '@/components/PageStatus.vue'
import RunDistributionStrip from '@/components/RunDistributionStrip.vue'
import { closeOnScroll } from '@/utils/closeOnScroll'

const GBP_PER_TBP = 1000
// Why a run's SPF bar is grey, on the strip and in the runs table.
const SPF_WARNING_NOTE = 'Less reliable: dominant lineages are not known to species level'
// The colour bands of the SPF bar, as get_smf_category1 draws them.
const SPF_BANDS_NOTE = 'Red below 40%, yellow 40 to 80%, green 80% and above.'
// Half the tooltip's widest, so a tooltip over a bar near the window's edge stays on screen.
const SPF_TIP_HALF_WIDTH = 120
// Rows per page of the runs table, the same as the taxonomy page's run list.
const RUNS_PER_PAGE = 100

export default {
  name: 'Project',
  components: { ProjectRunsMap, PageStatus, RunDistributionStrip },
  title () {
    return 'Project overview - Sandpiper'
  },
  data: function () {
    return {
      spf_tip: null,
      model_bioproject: null,
      metadata: null,
      RUNS_PER_PAGE,
      runs_page: 1,
      error_message: null,
      abstract_open: false,
      // True only when the folded abstract actually hides text at the current width;
      // otherwise the abstract shows in full and there is no button.
      abstract_overflows: false
    }
  },
  computed: {
    // Many projects record the same text as sample and library name; the column is then left out.
    library_repeats_sample () {
      const runs = (this.metadata && this.metadata.projects) || []
      return runs.length > 0 && runs.every(run => !run.library_name || run.library_name === run.sample_name)
    },
    run_count () {
      return this.metadata.projects.length
    },
    // Related runs are matched on the study abstract, which JGI reuses across many
    // studies, so their titles can differ. Each distinct title with its run count,
    // most runs first; empty titles are left out.
    study_titles () {
      const counts = new Map()
      for (const p of this.metadata.projects) {
        const title = (p.study_title || '').trim()
        if (title) counts.set(title, (counts.get(title) || 0) + 1)
      }
      return [...counts.entries()]
        .map(([title, count]) => ({ title, count }))
        .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title))
    },
    total_bases () {
      const gbp = this.metadata.projects.reduce((sum, p) => sum + (Number(p.gbp) || 0), 0)
      if (gbp >= GBP_PER_TBP) return { value: (gbp / GBP_PER_TBP).toFixed(2), unit: 'Tbp' }
      return { value: gbp.toFixed(1), unit: 'Gbp' }
    },
    spf_values () {
      return this.metadata.projects.map(p => ({
        acc: p.acc,
        value: p.smf,
        tone: this.get_smf_category1(p.smf, p.smf_warning) || 'is-off',
        note: p.smf_warning ? SPF_WARNING_NOTE : ''
      }))
    },
    known_species_values () {
      return this.metadata.projects.map(p => ({
        acc: p.acc,
        value: p.known_species_fraction
      }))
    },
    bioproject_url () {
      return 'https://www.ncbi.nlm.nih.gov/bioproject/' + this.model_bioproject
    }
  },
  created () {
    // fetch the data when the view is created and the data is
    // already being observed
    this.fetchData()
  },
  methods: {
    fetchData () {
      const model_bioproject = this.$route.query.model_bioproject
      this.model_bioproject = model_bioproject
      // Nothing of the previous project may show while this one loads, and a
      // failed earlier request must not outlive a new one.
      this.metadata = null
      this.error_message = null
      this.runs_page = 1
      this.abstract_open = false
      this.abstract_overflows = false

      // Captured now, not read lazily inside .finally() -- see
      // src/store/pageLoading.ts for why a stale token must not clear a
      // newer navigation's loading state.
      const loadingToken = currentLoadingToken()
      fetchProjectMetadata(model_bioproject)
        .then(response => {
          // The reader has moved on to another project since this was asked.
          if (this.model_bioproject !== model_bioproject) return
          if (response.data.error !== undefined) {
            this.error_message = String(response.data.error)
          } else {
            this.metadata = response.data
          }
        })
        .catch(error => {
          if (this.model_bioproject === model_bioproject) this.error_message = describeError(error)
        })
        // The template gates on metadata/error_message, so the page is
        // genuinely blank until this settles either way.
        .finally(() => stopPageLoading(loadingToken))
    },
    watchAbstract () {
      if (this.abstractObserver) this.abstractObserver.disconnect()
      const el = this.$refs.abstractText
      if (!el) return
      this.measureAbstract()
      if (typeof ResizeObserver !== 'undefined') {
        this.abstractObserver = new ResizeObserver(() => this.measureAbstract())
        this.abstractObserver.observe(el)
      }
    },
    // Scroll smoothly to the fact's section, as the taxonomy page does (instantly
    // when the reader prefers reduced motion).
    jumpToSection (event) {
      const id = event.currentTarget.hash.slice(1)
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' })
    },
    toggleAbstract () {
      this.abstract_open = !this.abstract_open
      if (!this.abstract_open) this.$nextTick(this.measureAbstract)
    },
    // Measured while folded: does the text run past the clamp? While open the
    // answer cannot change from what it was, so it is left alone.
    measureAbstract () {
      const el = this.$refs.abstractText
      if (!el || this.abstract_open) return
      this.abstract_overflows = el.scrollHeight > el.clientHeight + 1
    },
    // What the tooltip (and a screen reader) says about a run's SPF bar: why it is grey, or what the colours mean.
    spf_bar_note (run) {
      return run.smf_warning ? `Grey: ${SPF_WARNING_NOTE.toLowerCase()}.` : SPF_BANDS_NOTE
    },
    spf_bar_label (run) {
      return `SPF ${run.smf}%. ${this.spf_bar_note(run)}`
    },
    show_spf_tip (run, event) {
      const box = event.currentTarget.getBoundingClientRect()
      const centre = box.left + box.width / 2
      const x = Math.min(Math.max(centre, SPF_TIP_HALF_WIDTH), window.innerWidth - SPF_TIP_HALF_WIDTH)
      this.spf_tip = { smf: run.smf, note: this.spf_bar_note(run), x, y: box.top }
      if (!this.stop_spf_tip_scroll) this.stop_spf_tip_scroll = closeOnScroll(this.hide_spf_tip)
    },
    hide_spf_tip () {
      this.spf_tip = null
      if (this.stop_spf_tip_scroll) {
        this.stop_spf_tip_scroll()
        this.stop_spf_tip_scroll = null
      }
    },
    get_smf_category1: function (smf, smf_warning) {
      if (smf_warning === true) {
        return '' // i.e. grey
      } else if (smf < 40) {
        return 'is-danger'
      } else if (smf < 80) {
        return 'is-warning'
      } else {
        return 'is-success'
      }
    }
  },
  beforeUnmount () {
    if (this.abstractObserver) this.abstractObserver.disconnect()
    this.hide_spf_tip()
  },
  watch: {
    // Once a project's abstract is on the page, check (and keep checking as the
    // width changes) whether the 6-line fold hides any of it.
    metadata () {
      this.$nextTick(this.watchAbstract)
    },
    // A different project needs a new request; the route also changes when the
    // reader leaves this page, which must not fetch again.
    $route (to) {
      if (to.name === 'Project') this.fetchData()
    }
  }
}
</script>

<style scoped>
/* SPF bars: a run whose SPF carries a warning is light grey (as on the SPF strip above), not Bulma's
   near-black default, which read as a dark green beside the green bars. The span carries the hover text. */
.spf-bar {
  display: block;
  cursor: help;
  border-radius: 4px;
}
.spf-bar:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 3px;
}
/* The same dark tooltip as the SPF strip above (RunDistributionStrip). Teleported to <body>, so these
   rules are scoped by the attribute Vue still puts on the element. */
.spf-tip {
  position: fixed;
  z-index: var(--z-tooltip);
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  width: max-content;
  max-width: 220px;
  padding: 0.5rem 0.7rem;
  border-radius: 8px;
  background: var(--color-popover);
  color: var(--color-white);
  box-shadow: 0 6px 28px var(--black-50);
  font-size: 0.78rem;
  line-height: 1.45;
  text-align: left;
  pointer-events: none;
  transform: translate(-50%, calc(-100% - 10px));
}
.spf-tip-value {
  font-size: 0.9rem;
  color: var(--color-white);
}
.spf-tip-note {
  color: var(--white-80);
}
.spf-bar :deep(.progress.is-off::-webkit-progress-value) {
  background-color: var(--color-meter-off);
}
.spf-bar :deep(.progress.is-off::-moz-progress-bar) {
  background-color: var(--color-meter-off);
}
/* Sample and library names are often long identifiers with no spaces (e.g. A22_Rio_Samiria-Huishto-PV6_10_BC_...):
   let them break anywhere so they cannot stretch the table past the page. Accessions and numbers stay on one line. */
.project-runs-table :deep(td.is-id) {
  min-width: 10rem;
  overflow-wrap: anywhere;
  text-align: left;
}
.project-runs-table :deep(td.is-nowrap) {
  white-space: nowrap;
}
@media (min-width: 1440px) {
  /* The same 1152px cap as the Run page, so the two read as one family. */
  .project-page .container {
    max-width: 1152px;
  }
}
/* Opening, set like the taxonomy page: a centred display title, the study it
   comes from, a hairline, then a centred row of facts and the Run page's QC
   meters (here spread across every run), and the abstract below. */
.project-intro {
  padding-bottom: var(--space-6);
}
.project-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding-bottom: var(--space-8);
  border-bottom: 1px solid var(--color-rule);
}
.project-title {
  font-family: var(--font-display);
  font-size: clamp(2rem, 1.4rem + 2vw, 3rem);
  font-weight: 400;
  line-height: 1.1;
  color: var(--color-ink);
  overflow-wrap: break-word;
  min-width: 0;
  margin-bottom: 0 !important;
}
.project-study {
  max-width: 62ch;
  font-size: 1.1rem;
  line-height: 1.5;
  color: var(--color-ink-muted);
  text-wrap: balance;
}
/* Study titles can hold long runs with no spaces (up to ~190 characters, joined by underscores). */
.project-study,
.project-studies li {
  overflow-wrap: anywhere;
}
.project-studies {
  max-width: 62ch;
  color: var(--color-ink-muted);
}
.project-studies summary {
  cursor: pointer;
  color: var(--color-accent-strong);
  text-decoration: underline;
  text-decoration-color: var(--color-accent-rule);
  text-underline-offset: 0.3em;
}
.project-studies summary:hover {
  text-decoration-color: currentColor;
}
.project-studies summary:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 3px;
  border-radius: 2px;
}
.project-studies ul {
  margin-top: var(--space-3);
  text-align: left;
}
.project-studies li {
  padding: var(--space-2) 0;
  border-top: 1px solid var(--color-rule-soft);
}
.project-study-count {
  display: block;
  font-size: 0.85rem;
  color: var(--color-ink-soft);
}
.project-link-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.7rem;
  border: 1px solid var(--color-rule);
  border-radius: 6px;
  color: var(--color-ink-strong);
  font-size: 0.85rem;
  text-decoration: none;
  transition: border-color 0.15s, background-color 0.15s;
}
.project-link-pill:hover,
.project-link-pill:focus-visible {
  border-color: var(--color-pub-hover-edge);
  background: var(--color-pub-hover-fill);
}
.project-link-pill:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
/* The same row of facts as the taxonomy page's. */
/* Three equal columns, each fact centred in its own, so the middle one sits on the
   page's centre line whatever the widths of its neighbours. */
.project-facts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-6) var(--space-8);
  max-width: 48rem;
  margin: 0 auto;
  text-align: center;
  padding: var(--space-8) 0 var(--space-6);
}
@media (max-width: 480px) {
  .project-facts {
    grid-template-columns: minmax(0, 1fr);
  }
}
.project-fact dt {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-ink-muted);
}
.project-fact-link {
  color: inherit;
  text-decoration: none;
}
.project-fact-link:hover,
.project-fact-link:focus-visible {
  color: var(--color-accent-strong);
  text-decoration: underline;
  text-underline-offset: 0.25em;
}
.project-fact-link:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
  border-radius: 2px;
}
.project-fact-value {
  font-family: var(--font-display);
  font-size: 2rem;
  line-height: 1.15;
  color: var(--color-ink);
  font-variant-numeric: tabular-nums;
}
.project-fact-note {
  font-size: 0.9rem;
  color: var(--color-ink-muted);
}
.project-qc {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-6) var(--space-12);
  padding-bottom: var(--space-8);
  border-bottom: 1px solid var(--color-rule-soft);
}
.project-qc > * {
  flex: 0 1 18rem;
  min-width: 0;
}
.project-abstract {
  margin-top: var(--space-8);
}
.project-label {
  font-family: var(--font-system);
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-ink-muted);
  margin-bottom: var(--space-2);
}
.project-abstract-text {
  line-height: 1.7;
  color: var(--color-ink);
}
.project-abstract-text.is-folded {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 6;
  line-clamp: 6;
  overflow: hidden;
}
.project-abstract-toggle {
  appearance: none;
  margin-top: var(--space-2);
  padding: var(--space-1) 0;
  border: 0;
  background: transparent;
  font: inherit;
  font-size: 0.95rem;
  color: var(--color-accent-strong);
  text-decoration: underline;
  text-decoration-color: var(--color-accent-rule);
  text-underline-offset: 0.3em;
  cursor: pointer;
  transition: text-decoration-color 0.15s, color 0.15s;
}
.project-abstract-toggle:hover {
  text-decoration-color: currentColor;
}
.project-abstract-toggle:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 3px;
  border-radius: 2px;
}
/* Section titles set like the taxonomy page's ("# Matching samples"). */
.project-section-title {
  font-family: var(--font-display);
  font-size: clamp(1.6rem, 1.3rem + 1.2vw, 2.25rem);
  font-weight: 400;
  line-height: 1.15;
  color: var(--color-ink);
  margin-bottom: var(--space-4);
}
.project-map-section {
  padding-top: var(--space-6);
}
.project-page .section[id] {
  scroll-margin-top: var(--space-4);
}
.individual-runs-caption {
  margin-bottom: 0.4rem;
}
@media (prefers-reduced-motion: reduce) {
  .project-abstract-toggle,
  .project-link-pill {
    transition: none;
  }
}
@media (max-width: 768px) {
  .project-page :deep(.table-wrapper),
  .project-page :deep(.table),
  .project-page :deep(td) {
    max-width: 100%;
  }
  .project-page :deep(td) {
    white-space: normal;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
}
</style>
