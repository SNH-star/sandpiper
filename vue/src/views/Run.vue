<template>
  <div class="run-page">
    <div v-if="metadata !== null">
      <section class="section">
        <div class="container" v-if="metadata !== null">
          <h1 class="title run-study-title">{{ metadata.metadata_parsed.study_title }}</h1>

          <div class="run-subhead">
            <p class="subtitle run-subhead-sample">Sample {{ sample_name_mature }}</p>
            <router-link
              v-if="metadata.metadata_parsed.num_related_runs > 0"
              class="run-related-pill"
              :to="{ name: 'Project', query: { model_bioproject: metadata.metadata_parsed.bioproject }}"
            >
              <span v-if="metadata.metadata_parsed.num_related_runs == 1">1 related run</span>
              <span v-else>{{ metadata.metadata_parsed.num_related_runs }} related runs</span>
            </router-link>
          </div>

          <dl class="run-facts">
            <div class="run-fact">
              <dt>Organism</dt>
              <dd>{{ metadata.metadata_parsed.organism }}</dd>
            </div>
            <div class="run-fact">
              <dt>Sequencing</dt>
              <dd>{{ sequencingSummary }}</dd>
            </div>
            <div class="run-fact">
              <dt>Timeline</dt>
              <dd>
                <span v-if="metadata.metadata_parsed.collection_time !== null">Collected {{ metadata.metadata_parsed.collection_time }}, released {{ metadata.metadata_parsed.release_month }}</span>
                <span v-else>Released {{ metadata.metadata_parsed.release_month }}</span>
              </dd>
            </div>
          </dl>

          <div class="run-qc-strip">
            <div class="run-qc-meter">
              <span class="run-qc-meter-label">SPF</span>
              <span class="run-qc-meter-track">
                <span
                  class="run-qc-meter-fill"
                  :class="get_smf_category"
                  :style="{ width: Math.max(2, metadata.metadata_parsed.smf) + '%' }"
                ></span>
              </span>
              <span class="run-qc-meter-value">{{ metadata.metadata_parsed.smf }}%</span>
            </div>
            <div class="run-qc-meter">
              <span class="run-qc-meter-label">Known species</span>
              <span class="run-qc-meter-track">
                <span
                  class="run-qc-meter-fill run-qc-meter-fill-neutral"
                  :style="{ width: Math.max(2, known_species_fraction) + '%' }"
                ></span>
              </span>
              <span class="run-qc-meter-value">{{ known_species_fraction }}%</span>
            </div>
            <div v-if="qc_flags.length" class="run-qc-flags">
              <run-flag-pill
                v-for="flag in qc_flags"
                :key="flag.key"
                :flag="flag"
                :aria-describedby="qc_tooltip_key === flag.key ? 'run-qc-tooltip' : null"
                @mouseenter="showQcTooltip(flag, $event)"
                @mouseleave="hideQcTooltipDelayed"
                @focus="showQcTooltip(flag, $event)"
                @blur="hideQcTooltipDelayed"
                @keydown.esc="hideQcTooltip"
              />
            </div>
          </div>

          <div
            v-if="qc_tooltip_key"
            id="run-qc-tooltip"
            class="run-qc-tooltip"
            role="tooltip"
            :style="{ left: qc_tooltip_x + 'px', top: qc_tooltip_y + 'px' }"
            @mouseenter="keepQcTooltipOpen"
            @mouseleave="hideQcTooltipDelayed"
          >
            <strong v-if="qc_tooltip_title" class="run-qc-tooltip-title">{{ qc_tooltip_title }}</strong>
            {{ qc_tooltip_text }}
            <span v-if="qc_tooltip_search" class="run-qc-tooltip-search">Search: {{ qc_tooltip_search }}</span>
          </div>

          <div class="run-abstract">
            <p class="run-abstract-label">Abstract</p>
            <p class="has-text-justified">{{ metadata.metadata_parsed.study_abstract }}</p>
          </div>

          <div class="run-links-card">
            <div class="run-links-section">
              <p class="run-abstract-label">Identifiers</p>
              <div class="run-link-pills">
                <a :href="bioproject_url" class="run-link-pill">
                  <b-icon icon="link-variant" size="is-small" />
                  BioProject {{ metadata.metadata_parsed.bioproject }}
                </a>
                <a :href="'http://www.ncbi.nlm.nih.gov/sra?term=' + accession" class="run-link-pill">
                  <b-icon icon="link-variant" size="is-small" />
                  SRA {{ accession }}
                </a>
              </div>
            </div>

            <div class="run-links-section">
              <p class="run-abstract-label">Publications</p>
              <p v-if="publications.length===0" class="run-links-note">
                No linked publications recorded. A <a :href="scholar_search_url">search on Google Scholar</a> may find some.
              </p>
              <template v-else>
                <div class="run-link-pills">
                  <a
                    v-for="link in publications"
                    :key="link.study_id"
                    :href="publicationHref(link)"
                    :title="link.title || null"
                    :class="['run-link-pill', { 'is-gold': link.from_gold, 'is-metalog': link.from_metalog }]"
                  >
                    <span class="run-link-pill-badge">{{ publicationBadge(link) }}</span>
                    {{ link.study_id }}
                  </a>
                </div>
                <p v-if="publications.some(link => link.from_metalog)" class="run-links-note">Highlighted in green are publications recorded by <a href="https://metalog.embl.de/" target="_blank" rel="noopener">Metalog</a>.</p>
                <p v-if="publications.some(link => link.from_gold)" class="run-links-note">Highlighted in gold are publications recorded by <a :href="gold.url" target="_blank" rel="noopener">GOLD (JGI)</a>.</p>
                <p class="run-links-note">A <a :href="scholar_search_url">search on Google Scholar</a> may find further publications.</p>
              </template>
            </div>

            <div v-if="non_publication_study_links.length>0" class="run-links-section">
              <p class="run-abstract-label">Other databases</p>
              <div class="run-link-pills">
                <a v-for="link in non_publication_study_links" :key="link.label" :href="link.url" :class="['run-link-pill', { 'is-gold': isGoldLink(link) }]">
                  <b-icon icon="link-variant" size="is-small" />
                  {{ link.label }}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <page-rail :items="JUMP_ITEMS" :current="current_section" strip @jump="jumpTo" />

      <section id="taxonomic-profile" class="section">
        <div class="container">
          <h3 class="title">Taxonomic profile</h3>
          <b-field grouped v-segmented-thumb class="taxonomy-selector segmented is-coloured">
            <b-radio-button name="taxonomy-db" v-model="taxonomy_db" native-value="gtdb" @input="fetchCondensed" type="is-info">
              GTDB ({{ GTDB_VERSION }})
            </b-radio-button>
            <b-radio-button name="taxonomy-db" v-model="taxonomy_db" native-value="globdb" @input="fetchCondensed" type="is-warning" :disabled="db_availability.globdb === false" :class="{ 'taxonomy-option-missing': db_availability.globdb === false }">
              <span
                class="taxonomy-option"
                :tabindex="db_availability.globdb === false ? 0 : null"
                :aria-describedby="qc_tooltip_key === 'globdb-unavailable' ? 'run-qc-tooltip' : null"
                @mouseenter="db_availability.globdb === false && showQcTooltip(globdb_unavailable_tip, $event)"
                @focus="db_availability.globdb === false && showQcTooltip(globdb_unavailable_tip, $event)"
                @click="db_availability.globdb === false && showQcTooltip(globdb_unavailable_tip, $event)"
                @mouseleave="hideQcTooltipDelayed"
                @blur="hideQcTooltipDelayed"
                @keydown.esc="hideQcTooltip"
              >
                <span :class="{ 'taxonomy-option-name-off': db_availability.globdb === false }">GlobDB ({{ GLOBDB_VERSION }})</span>
                <svg v-if="db_availability.globdb === false" class="taxonomy-option-cross" viewBox="0 0 16 16" aria-label="No GlobDB profile" role="img">
                  <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
                </svg>
              </span>
            </b-radio-button>
          </b-field>
          <p class="taxonomy-note">
            <template v-if="taxonomy_db === 'gtdb'">
              The GTDB profile combines SingleM’s marker-gene results with Weebill’s k-mer matching.
              <template v-if="metadata.metadata_parsed.weebill_only">SingleM has no marker-gene results for this sample (none were found, or they are not in Sandpiper’s SingleM data), so the profile comes from Weebill alone.</template>
            </template>
            <template v-else>The GlobDB profile uses SingleM’s marker genes only; Weebill is not used with GlobDB.</template>
          </p>
          <p v-if="condensed_error" class="taxonomy-error" role="alert">
            {{ condensed_error }}
            <button type="button" class="taxonomy-error-retry" @click="retryCondensed">Try again</button>
          </p>
          <div>
            <template v-if="condensed_tree != null">
              <Sunburst3 :json_tree="sunburst_tree" :known_species_fraction="known_species_fraction" root_label="Prokaryotes" scope_note="Shows bacteria and archaea only. Viruses and eukaryotes are not profiled." />
            </template>
          </div>
        </div>
      </section>

      <section id="prokaryotic-fraction" class="section">
        <div class="container">
          <h3 class="title">Prokaryotic read fraction</h3>
          <div v-if="metadata.metadata_parsed.smf || metadata.metadata_parsed.smf==0">
            <br />
            <br />
            <b-progress :value="Math.max(0.5, metadata.metadata_parsed.smf)" :max="100" :type=get_smf_category size="is-medium"  />
            <p><span v-if="metadata.metadata_parsed.smf_warning">Warning!</span> SingleM Prokaryotic Fraction (<a href="https://wwood.github.io/singlem/tools/prokaryotic_fraction">SPF</a>) estimated that {{ metadata.metadata_parsed.smf }}% of the reads in this metagenome are bacterial or archaeal.
            <span v-if="metadata.metadata_parsed.smf_warning">However, this community has dominating lineages which are not known to the species level, so the estimate is less reliable.</span></p>
            <br />
            <p>If the non-prokaryotic DNA is from a sequenced genome, <a :href="'https://trace.ncbi.nlm.nih.gov/Traces/?view=run_browser&acc='+accession+'&display=analysis'">NCBI STAT</a> may provide some insight into its source(s).</p>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container is-large">
          <RunMetadata :mdata="metadata.metadata" :mdata_parsed="metadata.metadata_parsed" :accession="accession" :gold="gold" :gold_loading="gold_loading" />
        </div>
      </section>

      <section id="download" class="section">
        <div class="container is-large">
          <h3 class="title">Download</h3>

          <p>
            The taxonomic profile of this sample can be downloaded in tab-separated "SingleM condensed with extras" format, generated with <a :href="profile_csv_with_extras_link_gtdb">GTDB ({{ GTDB_VERSION }})</a> or <a :href="profile_csv_with_extras_link_globdb">GlobDB ({{ GLOBDB_VERSION }})</a> taxonomy. This details the coverage assigned to each taxon at each taxonomic level, both <a href="https://wwood.github.io/singlem/Glossary">filled and unfilled</a>, plus the relative abundance of each taxon.</p>
          <br />

          <p>Concise "SingleM condensed" format files with three columns sample name, coverage, and taxonomy are also available for download (<a :href="profile_csv_link_gtdb">GTDB ({{ GTDB_VERSION }})</a> or <a :href="profile_csv_link_globdb">GlobDB ({{ GLOBDB_VERSION }})</a>). In this format the coverage of each lineage is the coverage assigned to that taxon and not more specifically e.g. the coverage of a species is not included in the coverage shown for its genus. These taxonomic profiles can be converted to other forms (e.g. one that gives the relative abundance instead of the coverage) using the <a href="https://wwood.github.io/singlem/tools/summarise">SingleM summarise</a> tool.</p>
          <br />
          
          <p>Unfortunately, for now, the raw data behind the taxonomic profile (the OTU table and kmer composition) of {{ accession }} (GTDB ({{ GTDB_VERSION }}) annotated) cannot be downloaded directly from this website. If you are interested in these data, please get in touch over email.</p>
        </div>
      </section>
    </div>

    <!-- A run Sandpiper does not have: the same not-found page as an accession that matches nothing. -->
    <lookup-not-found
      v-else-if="not_found !== null"
      :term="not_found.accession"
      :note="not_found.message"
      input-label="Try another accession"
      placeholder="e.g. SRR12682966"
      report-title="Run not found"
      @lookup="lookUpAccession" />

    <page-status v-else :error="error_message" loading-text="Searching .." error-title="Could not load this run" @retry="fetchData" />

  </div>
</template>

<script>

// The jump bar's sections, in page order; each id is on that section's element.
// `start` opens a new group: the profile, the NCBI metadata, then data from elsewhere.
const JUMP_ITEMS = [
  { id: 'taxonomic-profile', label: 'Taxonomic profile' },
  { id: 'prokaryotic-fraction', label: 'Prokaryotic read fraction' },
  { id: 'submitter-information', label: 'Submitter', start: true },
  { id: 'sample-information', label: 'Sample information' },
  { id: 'sequencing-information', label: 'Sequencing' },
  { id: 'derived-information', label: 'Derived' },
  { id: 'other-identifiers', label: 'Identifiers' },
  { id: 'study-links', label: 'Study links' },
  { id: 'indicpiper', label: 'IndicPiper', start: true },
  { id: 'download', label: 'Download', start: true }
]

const JUMP_LINE_FRACTION = 0.33
const PIN_RELEASE_EVENTS = ['wheel', 'touchmove', 'keydown']

import PageRail from '@/components/PageRail.vue'
import Sunburst3 from '@/components/Sunburst3.vue'
import RunMetadata from '@/components/RunMetadata.vue'
import PageStatus from '@/components/PageStatus.vue'
import LookupNotFound from '@/components/LookupNotFound.vue'
import { normalised } from '@/views/Accession.vue'
import { closeOnScroll } from '@/utils/closeOnScroll'

import { api_url, fetchRunMetadata, fetchRunCondensed, fetchRunGold, describeError } from '@/api'
import { GTDB_VERSION, GLOBDB_VERSION } from '@/versions'
import { stopPageLoading, currentLoadingToken } from '@/store/pageLoading'
import RunFlagPill from '@/components/RunFlagPill.vue'
import { QC_FLAG_DEFS, ENVIRONMENT_FLAGS } from '@/components/RunFlagPill.vue'

export default {
  name: 'Run',
  title () {
    return `Run ${this.accession} - Sandpiper`
  },
  data: function () {
    return {
      JUMP_ITEMS,
      current_section: null,
      pinned_section: null,
      GTDB_VERSION,
      GLOBDB_VERSION,
      condensed_tree: null,
      condensed_cache: {},
      db_availability: { gtdb: null, globdb: null },
      // Why the taxonomic profile could not be loaded, when a request failed.
      condensed_error: null,
      metadata: null,
      // JGI GOLD rows and publications, from the database; null until (and unless) it holds this run.
      gold: null,
      // True until the GOLD request first answers, so the filter boxes do not look empty meanwhile.
      gold_loading: true,
      error_message: null,
      // { accession, message } when the server has no run of that name; null otherwise.
      not_found: null,
      taxonomy_db: 'gtdb',
      qc_tooltip_key: null,
      qc_tooltip_text: '',
      qc_tooltip_search: '',
      qc_tooltip_title: '',
      qc_tooltip_x: 0,
      qc_tooltip_y: 0,
      qc_tooltip_close_timer: null
    }
  },
  props: ['accession'],
  components: {
    LookupNotFound,
    RunFlagPill,
    PageRail,
    PageStatus,
    Sunburst3,
    RunMetadata
  },
  computed: {
    bioproject_url: function () {
      return 'https://www.ncbi.nlm.nih.gov/bioproject/' + this.metadata.metadata_parsed.bioproject
    },
    scholar_search_url: function () {
      // Unclear whether including accession helps. 
      return 'https://scholar.google.com/scholar?q=' + this.metadata.metadata_parsed.bioproject + ' OR ' + this.accession
    },
    getNumReads: function () {
      return Math.round(this.metadata.metadata_parsed.spots / 1e6)
    },
    sequencingSummary: function () {
      const parsed = this.metadata.metadata_parsed
      const parts = [
        (parsed.mbases / 1000) + ' Gbp',
        this.getNumReads === 0 ? '<1M reads' : this.getNumReads + 'M reads',
      ]
      if (parsed.read_length_summary !== null) {
        parts.push(parsed.read_length_summary)
      }
      if (parsed.instrument) {
        parts.push(parsed.instrument)
      }
      return parts.join(', ')
    },
    sunburst_tree: function () {
      return this.condensed_tree.condensed
    },
    known_species_fraction: function () {
      return this.taxonomy_db === 'gtdb'
        ? this.metadata.metadata_parsed.known_species_fraction
        : this.metadata.metadata_parsed.globdb_known_species_fraction
    },
    sample_name_mature: function () {
      return this.metadata.metadata_parsed.sample_name
      // if (this.metadata.metadata_parsed.sample_name_sam !== null) {
      //   return this.metadata.metadata.sample_name_sam
      // } else {
      //   return this.metadata.metadata.sample_name
      // }
    },
    profile_csv_link_gtdb: function () {
      return api_url() + '/condensed_csv/' + this.accession + '?taxonomy_type=gtdb'
    },
    profile_csv_link_globdb: function () {
      return api_url() + '/condensed_csv/' + this.accession + '?taxonomy_type=globdb'
    },
    profile_csv_with_extras_link_gtdb: function () {
      return api_url() + '/condensed_csv_with_extras/' + this.accession + '?taxonomy_type=gtdb'
    },
    profile_csv_with_extras_link_globdb: function () {
      return api_url() + '/condensed_csv_with_extras/' + this.accession + '?taxonomy_type=globdb'
    },
    publications: function () {
      const own = this.metadata.metadata.study_links.filter(function (link) {
        return (typeof link['database'] !== 'undefined')
      })
      const withMetalog = own.concat(this.metalog_publications(own))
      return withMetalog.concat(this.gold_publications(withMetalog))
    },
    non_publication_study_links: function () {
      return this.metadata.metadata.study_links.filter(function (link) {
        return (typeof link['label'] !== 'undefined')
      })
    },
    get_smf_category: function () {
      if (this.metadata.metadata_parsed.smf_warning === true) {
        return '' // i.e. grey
      } else if (this.metadata.metadata_parsed.smf < 40) {
        return 'is-danger'
      } else if (this.metadata.metadata_parsed.smf < 80) {
        return 'is-warning'
      } else {
        return 'is-success'
      }
    },
    // Shown in the pill tooltip on hover over the greyed-out GlobDB option.
    globdb_unavailable_tip: function () {
      const weebillOnly = Boolean(this.metadata.metadata_parsed.weebill_only)
      return {
        key: 'globdb-unavailable',
        title: 'No GlobDB profile',
        hint: weebillOnly
          ? 'SingleM has no marker-gene results for this sample (none were found, or they are not in Sandpiper’s SingleM data), and GlobDB profiles use SingleM alone. The GTDB profile comes from Weebill’s k-mer matching alone.'
          : 'This sample has no GlobDB profile.',
        search: null
      }
    },
    // The environment pill first, then a pill for each flag that is set.
    qc_flags: function () {
      const p = this.metadata.metadata_parsed
      const environment = ENVIRONMENT_FLAGS[p.host_or_not_mature]
      const environmentPills = environment
        ? [{ ...environment, key: 'environment', search: 'environment:host / environment:ecological' }]
        : []
      const flagPills = QC_FLAG_DEFS
        .filter(def => p[def.field])
        .map(def => ({ ...def, search: def.search === undefined ? def.key + ':yes / ' + def.key + ':no' : def.search }))
      return environmentPills.concat(flagPills)
    }
  },
  created () {
    // fetch the data when the view is created and the data is
    // already being observed
    this.fetchData()
    // A tooltip is placed once, so it closes rather than hang in mid-air when the page scrolls.
    this.stopClosingOnScroll = closeOnScroll(this.hideQcTooltip)
  },
  methods: {
    // From the not-found page: look the typed text up as any accession, with the usual slips fixed.
    lookUpAccession (text) {
      const accession = normalised(text)
      if (accession) this.$router.push({ name: 'Accession', params: { accession } })
    },
    jumpTo: function (id) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      // A section near the page end can't scroll up to the top, so hold the click's
      // choice as current until the reader scrolls by hand.
      this.pinned_section = id
      this.current_section = id
      document.getElementById(id)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })
    },
    // The current section is the last one whose top has passed a line a third of
    // the way down the window. At the very bottom of the page the last section
    // takes over, unless a jump-bar click pinned another one.
    updateCurrentSection: function () {
      if (this.pinned_section) return
      const line = window.innerHeight * JUMP_LINE_FRACTION
      let current = null
      JUMP_ITEMS.forEach(item => {
        const el = document.getElementById(item.id)
        if (el && el.getBoundingClientRect().top <= line) current = item.id
      })
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      if (atEnd) current = JUMP_ITEMS[JUMP_ITEMS.length - 1].id
      if (current) this.current_section = current
    },
    releasePin: function () {
      if (this.pinned_section) {
        this.pinned_section = null
        this.updateCurrentSection()
      }
    },
    observeSections: function () {
      this.unobserveSections()
      window.addEventListener('scroll', this.updateCurrentSection, { passive: true })
      window.addEventListener('resize', this.updateCurrentSection, { passive: true })
      // Hand input (not the smooth scroll a click starts) releases the pin.
      PIN_RELEASE_EVENTS.forEach(ev => window.addEventListener(ev, this.releasePin, { passive: true }))
      this.updateCurrentSection()
    },
    unobserveSections: function () {
      window.removeEventListener('scroll', this.updateCurrentSection)
      window.removeEventListener('resize', this.updateCurrentSection)
      PIN_RELEASE_EVENTS.forEach(ev => window.removeEventListener(ev, this.releasePin))
    },
    // Same fixed-position, hover/focus-driven popover pattern as
    // Search.vue's advanced-search field tooltips (.info-tooltip-box /
    // showTooltip), scaled down for a single short sentence instead of a
    // multi-column value grid -- no per-tooltip height table or
    // viewport-bottom flip needed since the QC strip sits near the top of
    // the page and the box is always small.
    showQcTooltip (flag, event) {
      clearTimeout(this.qc_tooltip_close_timer)
      const rect = event.currentTarget.getBoundingClientRect()
      const tooltipW = 260
      let x = rect.left
      if (x + tooltipW > window.innerWidth - 10) {
        x = window.innerWidth - tooltipW - 10
      }
      this.qc_tooltip_x = Math.max(10, x)
      this.qc_tooltip_y = rect.bottom + 8
      this.qc_tooltip_key = flag.key
      this.qc_tooltip_text = flag.hint
      this.qc_tooltip_search = flag.search
      this.qc_tooltip_title = flag.title || ''
    },
    hideQcTooltipDelayed () {
      clearTimeout(this.qc_tooltip_close_timer)
      this.qc_tooltip_close_timer = setTimeout(() => {
        this.qc_tooltip_key = null
      }, 200)
    },
    keepQcTooltipOpen () {
      clearTimeout(this.qc_tooltip_close_timer)
    },
    hideQcTooltip () {
      clearTimeout(this.qc_tooltip_close_timer)
      this.qc_tooltip_key = null
    },
    fetchCondensed (explicitTaxonomy) {
      const accession = this.accession
      const taxonomy = explicitTaxonomy || this.taxonomy_db

      if (this.condensed_cache[taxonomy] !== undefined) {
        if (taxonomy === this.taxonomy_db) {
          this.condensed_tree = this.condensed_cache[taxonomy]
        }
        return
      }

      fetchRunCondensed(accession, taxonomy)
        .then(response => {
          // The reader has moved to another run since this was asked.
          if (this.accession !== accession) return
          if (response.data.no_data) {
            this.db_availability = { ...this.db_availability, [taxonomy]: false }
            this.condensed_cache[taxonomy] = null
            if (taxonomy === this.taxonomy_db) {
              this.taxonomy_db = 'gtdb'
              this.condensed_tree = this.condensed_cache['gtdb'] || null
            }
          } else {
            this.db_availability = { ...this.db_availability, [taxonomy]: true }
            this.condensed_cache[taxonomy] = response.data
            if (taxonomy === this.taxonomy_db) {
              this.condensed_tree = response.data
            }
          }
        })
        .catch(error => {
          if (this.accession !== accession) return
          // Availability stays unknown (null): this is a failed request, not a run without a profile.
          this.condensed_error = `The taxonomic profile could not be loaded. ${describeError(error)}`
        })
    },
    retryCondensed () {
      this.condensed_error = null
      this.fetchCondensed(this.taxonomy_db)
    },
    fetchData () {
      const accession = this.accession

      this.gold = null
      this.gold_loading = true
      // Fetched on its own, so the rest of the page never waits for it.
      this.loadGold(accession)

      // Nothing of the previous run may show while this one loads, and an earlier
      // failure must not outlive a new request.
      this.metadata = null
      this.error_message = null
      this.not_found = null
      this.condensed_error = null
      this.hideQcTooltip()
      this.condensed_cache = {}
      this.condensed_tree = null
      this.db_availability = { gtdb: null, globdb: null }

      this.fetchCondensed('gtdb')
      this.fetchCondensed('globdb')

      // Captured now, not read lazily inside .finally() -- see
      // src/store/pageLoading.ts for why a stale token must not clear a
      // newer navigation's loading state.
      const loadingToken = currentLoadingToken()
      fetchRunMetadata(accession)
        .then(response => {
          // The reader has moved on to another run since this was asked.
          if (this.accession !== accession) return
          if (response.data.not_found) {
            this.not_found = { accession, message: String(response.data.error) }
          } else if (response.data.error !== undefined) {
            this.error_message = String(response.data.error)
          } else {
            this.metadata = response.data
          }
        })
        .catch(error => {
          if (this.accession === accession) this.error_message = describeError(error)
        })
        // The template gates on metadata/error_message, so the page is
        // genuinely blank until this settles either way.
        .finally(() => stopPageLoading(loadingToken))
    },
    // GOLD rows and publications stored in Sandpiper's database for this run (none for most runs).
    loadGold (accession) {
      fetchRunGold(accession)
        .then(response => {
          if (this.accession !== accession) return
          this.gold = response.data.gold || null
          this.gold_loading = false
        })
        .catch(() => {
          /* no GOLD rows is fine */
          if (this.accession === accession) this.gold_loading = false
        })
    },
    // Papers Metalog records for this run (its PMID and DOI fields), as the same kind of link,
    // skipping any the study links already list. A field may hold several ids.
    metalog_publications (own) {
      const known = new Set(own.map(link => String(link.study_id).toLowerCase()))
      const rows = (this.metadata.metadata.metalog_metadata || [])
      const links = []
      for (const [label, database] of [['Pmid', 'pubmed'], ['Doi', 'doi']]) {
        const row = rows.find(r => r.k === label)
        const ids = String(row ? row.v : '').split(/[;,|\s]+/)
          .map(id => id.replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:)/i, '').trim())
          .filter(Boolean)
        for (const id of ids) {
          if (known.has(id.toLowerCase())) continue
          known.add(id.toLowerCase())
          links.push({ database, study_id: id, from_metalog: true })
        }
      }
      return links
    },
    // GOLD's publications as the same kind of link, skipping any the study links already list.
    // A study link that points at GOLD (JGI), drawn in gold like the GOLD rows and publications.
    isGoldLink (link) {
      return /\bGOLD\b/i.test(link.label || '') || /(^|\.)gold\.jgi\.doe\.gov$/i.test(this.hostOf(link.url))
    },
    hostOf (url) {
      try {
        return new URL(url, window.location.href).hostname
      } catch (e) {
        return ''
      }
    },
    gold_publications (own) {
      const known = new Set(own.map(link => String(link.study_id).toLowerCase()))
      const links = []
      for (const pub of (this.gold && this.gold.publications) || []) {
        const link = pub.pubmed_id
          ? { database: 'pubmed', study_id: pub.pubmed_id }
          : { database: 'doi', study_id: pub.doi }
        const ids = [pub.pubmed_id, pub.doi].filter(Boolean).map(id => id.toLowerCase())
        if (!link.study_id || ids.some(id => known.has(id))) continue
        ids.forEach(id => known.add(id))
        links.push({ ...link, title: pub.title, from_gold: true })
      }
      return links
    },
    publicationHref (link) {
      const db = link['database'].toLowerCase()
      if (db === 'pubmed') return 'https://www.ncbi.nlm.nih.gov/pubmed?term=' + link['study_id']
      if (db === 'doi') return 'https://doi.org/' + link['study_id']
      return null
    },
    publicationBadge (link) {
      const db = link['database'].toLowerCase()
      if (db === 'pubmed') return 'PubMed'
      if (db === 'doi') return 'DOI'
      return link['database']
    }
  },
  watch: {
    // call again the method if the route changes
    // A different run needs new requests. (Watching the whole route also fired when the
    // reader left this page, and when only the query changed.)
    accession: 'fetchData',
    taxonomy_db: 'fetchCondensed',
    // The sections only exist once the run's metadata has loaded.
    metadata: function () {
      this.$nextTick(this.observeSections)
    }
  },
  beforeUnmount () {
    this.unobserveSections()
    this.stopClosingOnScroll?.()
    clearTimeout(this.qc_tooltip_close_timer)
  }
}
</script>

<style scoped>
@media (min-width: 1440px) {
  /* Content is capped at 1152px (Bulma's widescreen width) so the contents list (PageRail) fits beside it
     on laptop screens; wider screens just get wider gutters. */
  .run-page :deep(.container:not(.page-rail-inner)) {
    max-width: 1152px;
  }
}
/* A little air above a jumped-to section. */
.run-page .section[id],
.run-page :deep(.metadata-section[id]) {
  scroll-margin-top: var(--space-4);
}
.run-page,
.run-page a,
.run-study-title,
.run-links-card {
  overflow-wrap: anywhere;
}
.run-sunburst {
  max-width: 100%;
}

/* Identity: title + sample id + related-runs pill */
.run-subhead {
  display: flex;
  /* centre, not baseline, so the similarity ring's middle lines up with the
     middle of the related-runs pill and the sample id. */
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-bottom: var(--space-6);
}
/* Links to each database in the Sample information help: the same pastel
   colour as the rows they explain; hover and click go darker. */
.source-link { background-color: transparent; text-decoration: none; }
.source-link:hover, .source-link:active { text-decoration: underline; }
.source-link.src-ncbi:link, .source-link.src-ncbi:visited { color: var(--color-source-ncbi); }
.source-link.src-ncbi:hover { color: var(--color-source-ncbi-hover); }
.source-link.src-ncbi:active { color: var(--color-source-ncbi-active); }
.source-link.src-ena:link, .source-link.src-ena:visited { color: var(--color-source-ena); }
.source-link.src-ena:hover { color: var(--color-source-ena-hover); }
.source-link.src-ena:active { color: var(--color-source-ena-active); }
.source-link.src-ddbj:link, .source-link.src-ddbj:visited { color: var(--color-source-ddbj); }
.source-link.src-ddbj:hover { color: var(--color-source-ddbj-hover); }
.source-link.src-ddbj:active { color: var(--color-source-ddbj-active); }
.source-link.src-metalog:link, .source-link.src-metalog:visited { color: var(--color-source-metalog); }
.source-link.src-metalog:hover { color: var(--color-source-metalog-hover); }
.source-link.src-metalog:active { color: var(--color-source-metalog-active); }
.run-subhead-sample {
  margin-bottom: 0 !important;
  /* Sample names can be long identifiers with no spaces (up to ~130 characters). */
  min-width: 0;
  overflow-wrap: anywhere;
  /* Overrides app.scss's global .subtitle rule, which puts every subtitle
     in the serif display font -- the sample id is an identifier, not a
     headline, so it reads better in the body sans stack. */
  font-family: var(--font-system);
}
/* Same purple hue as the site's $purple token (hsl(271, 100%, 71%) --
   see .keys-columns code in Search.vue), darkened for legible white text
   on a solid pill instead of the raw bright value. */
.run-related-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.65rem;
  border-radius: 999px;
  background: var(--color-accent);
  color: var(--color-white);
  font-size: 0.85rem;
  white-space: nowrap;
  transition: background-color 0.15s;
}
.run-related-pill:hover {
  background: var(--color-accent-strong);
}

/* Specimen facts: label-over-value pairs, not run-on prose */
.run-facts {
  display: flex;
  flex-wrap: wrap;
  /* row-gap stays var(--space-8); column-gap (the horizontal space between
     Organism/Sequencing/Timeline) is 10% more than that same
     2rem base -- 2.2rem. */
  gap: var(--space-8) 2.2rem;
  /* 10% more than var(--space-6) (1.5rem) -- widens the gap between the
     specimen facts (Organism, Sequencing, ...) and the QC strip below. */
  margin: 0 0 1.65rem;
  padding-bottom: 1.65rem;
  border-bottom: 1px solid var(--color-rule-soft);
}
.run-fact {
  min-width: 0;
}
.run-fact dt {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-ink-muted);
  margin-bottom: 0.2rem;
}
.run-fact dd {
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

/* QC status strip: meters + flag chips, separated from the facts row */
.run-qc-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-6) var(--space-8);
  margin-bottom: var(--space-6);
}
.run-qc-meter {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.run-qc-meter-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-ink-muted);
  white-space: nowrap;
}
.run-qc-meter-track {
  display: inline-block;
  width: 5rem;
  height: 0.4rem;
  border-radius: 999px;
  background: var(--color-track);
  overflow: hidden;
}
.run-qc-meter-fill {
  display: block;
  height: 100%;
  background: var(--color-meter-off);
}
.run-qc-meter-fill.is-success {
  background: var(--color-meter-good);
}
.run-qc-meter-fill.is-warning {
  background: var(--color-meter-warn);
}
.run-qc-meter-fill.is-danger {
  background: var(--color-meter-bad);
}
.run-qc-meter-fill-neutral {
  background: var(--color-meter-neutral);
}
.run-qc-meter-value {
  font-variant-numeric: tabular-nums;
  font-size: 0.85rem;
  color: var(--color-ink-soft);
  white-space: nowrap;
}
.run-qc-flags {
  display: flex;
  flex-wrap: wrap;
  /* row-gap stays var(--space-2); column-gap widened so the pills sit a bit
     further apart horizontally. */
  gap: var(--space-2) 0.9rem;
}
/* The GlobDB option when there is no GlobDB profile: a red outline and cross, greyed name; hovering shows the pill
   tooltip with the reason. The outline is an inset shadow so the option does not change size. */
.taxonomy-option { display: inline-flex; align-items: center; gap: 0.5rem; cursor: inherit; }
.taxonomy-selector .b-radio.button.taxonomy-option-missing[disabled] {
  --taxonomy-missing: var(--color-status-bad);
  opacity: 0.85;
  box-shadow: inset 0 0 0 1.5px var(--taxonomy-missing);
}
.taxonomy-option-name-off { color: var(--color-ink-muted); }
.taxonomy-option-cross {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: var(--color-status-bad);
  stroke-width: 2.2;
  stroke-linecap: round;
}
.taxonomy-error {
  margin-top: var(--space-3);
  padding-left: var(--space-3);
  border-left: 3px solid var(--color-status-bad);
  color: var(--color-ink);
  font-size: 0.9rem;
}
.taxonomy-error-retry {
  font: inherit;
  margin-left: var(--space-2);
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-accent-strong);
  text-decoration: underline;
  text-underline-offset: 0.25em;
  cursor: pointer;
}
.taxonomy-error-retry:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 3px;
}
/* Which methods built the profile of the selected taxonomy database. */
.taxonomy-note {
  margin-top: var(--space-2);
  font-size: 0.9rem;
  color: var(--color-ink-muted);
}
/* Same visual language as Search.vue's .info-tooltip-box (dark fixed-
   position popover), scaled down for one short sentence instead of a
   value grid. */
.run-qc-tooltip {
  position: fixed;
  z-index: var(--z-tooltip);
  background: var(--color-popover);
  color: var(--color-white);
  border-radius: 8px;
  padding: 0.6rem 0.8rem;
  max-width: 260px;
  box-shadow: 0 6px 28px var(--black-50);
  font-size: 0.78rem;
  line-height: 1.5;
  pointer-events: auto;
}
.run-qc-tooltip-title {
  display: block;
  margin-bottom: 0.25rem;
  font-size: 0.9rem;
  font-weight: 700;
  /* A lighter red than the option's outline, so it stands out on the dark popover. */
  color: var(--color-status-bad-ink);
}
.run-qc-tooltip-search {
  display: block;
  margin-top: 0.4rem;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--white-60);
}

/* Bookends the header card (title/facts/QC strip) with a matching top rule,
   the same way .run-facts already closes it off with a bottom one -- without
   this, the QC chips ran straight into abstract prose with only a bare <br>
   between them, reading as a continuation of the same block instead of a
   new section. */
.run-abstract {
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-rule-soft);
}
.run-abstract-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-ink-muted);
  margin-bottom: var(--space-2);
}

.run-links-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  margin-top: var(--space-6);
}
.run-link-pills {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
/* A softer, non-fully-rounded chip -- distinct from the header's solid
   status pills (related-runs, QC flags), which signal state. These are
   just references out to other sites, so a quieter outline treatment. */
.run-link-pill.is-metalog { border-color: var(--color-pub-metalog-edge); background: var(--color-pub-metalog-fill); }
.run-link-pill.is-gold { border-color: var(--color-pub-gold-edge); background: var(--color-pub-gold-fill); }
.run-link-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.7rem;
  border: 1px solid var(--color-rule);
  border-radius: 6px;
  color: var(--color-ink-strong);
  font-size: 0.85rem;
  font-family: inherit;
  font-weight: 400;
  line-height: 1.3;
  white-space: nowrap;
  text-decoration: none;
  transition: border-color 0.15s, background-color 0.15s;
}
.run-link-pill:hover,
.run-link-pill:focus-visible {
  border-color: var(--color-pub-hover-edge);
  background: var(--color-pub-hover-fill);
}
.run-link-pill-badge {
  line-height: 1.3;
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--color-accent);
}
.run-links-note {
  margin-top: var(--space-2);
  color: var(--color-ink-muted);
  font-size: 0.85rem;
}

@media (max-width: 768px) {
  .run-page :deep(.section) {
    padding: 1.5rem 1rem;
  }
  .run-study-title {
    font-size: 1.5rem;
    line-height: 1.25;
  }
  .run-page :deep(.subtitle) {
    font-size: 1.1rem;
  }
  .run-abstract .has-text-justified {
    text-align: left !important;
  }
  .run-facts {
    flex-direction: column;
    gap: var(--space-4);
  }
  .run-page :deep(p),
  .run-page :deep(li) {
    overflow-wrap: anywhere;
  }
}

</style>
