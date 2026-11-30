<template>
  <component :is="plain ? 'span' : 'button'" :type="plain ? undefined : 'button'" class="run-qc-flag" :class="[flag.cssClass, { 'is-plain': plain }]">
    <img v-if="flag.image" :src="flag.image" class="run-qc-flag-icon-img" alt="" />
    <b-icon v-else :icon="flag.icon" size="is-small" />
    {{ flag.label }}
  </component>
</template>

<script>
import rnaIcon from '@/assets/RNA-white.png'
import domainOnlyIcon from '@/assets/domain-only-white.svg'
import { reactive } from 'vue'
import { fetchFlagCounts } from '@/api'

// Flag pills appear only when the flag is set, so a typical sample shows none.
// Low complexity is the one pass/fail judgment (red); the others are categorical
// facts, each with its own colour so none implies a verdict.
export const QC_FLAG_DEFS = [
  {
    key: 'low_complexity',
    field: 'low_complexity',
    label: 'Low complexity',
    hint: 'Samples where ≥95% of the community is assigned to a single order are flagged as low complexity.',
    icon: 'flag-variant',
    cssClass: 'run-qc-flag-active'
  },
  {
    key: 'non_metagenome_organism',
    field: 'non_metagenome_organism_strict',
    label: 'Non-metagenome organism',
    hint: 'The organism recorded for this sample in NCBI (for example “Homo sapiens” or “Montipora”) names a specific species, not a metagenome or community. The sample may be an isolate or a single genome, or a community deposited under its host’s name. This is judged from the recorded name only, not from the reads.',
    icon: 'account',
    cssClass: 'run-qc-flag-organism-single'
  },
  {
    key: 'synthetic',
    field: 'synthetic',
    label: 'Synthetic',
    hint: 'This sample’s reads appear synthetic (e.g. simulated or a mock community), not a real environmental sample.',
    icon: 'flask-outline',
    cssClass: 'run-qc-flag-synthetic'
  },
  {
    key: 'weebill_only',
    field: 'weebill_only',
    label: 'Weebill only',
    hint: 'SingleM has no marker-gene results for this sample (none were found, or they are not in Sandpiper’s SingleM data), so its GTDB profile comes from Weebill’s k-mer matching alone. GlobDB profiles use SingleM alone, so there is no GlobDB profile.',
    icon: 'dna',
    cssClass: 'run-qc-flag-weebill'
  },
  {
    key: 'rna_or_non_dna',
    field: 'rna_or_non_dna_strict',
    label: 'RNA/non-DNA',
    hint: 'This sample’s reads appear to be RNA or otherwise non-DNA sequencing.',
    image: rnaIcon,
    cssClass: 'run-qc-flag-rna'
  },
  {
    key: 'domain_only',
    field: 'domain_only_both',
    label: 'Domain-only',
    hint: 'This sample’s profile does not resolve below domain level in either GTDB or GlobDB, so almost nothing in it could be classified more finely.',
    // A tree that stops at its first node: nothing below domain level.
    image: domainOnlyIcon,
    cssClass: 'run-qc-flag-domain-only'
  }
]

// The one pill every sample gets (when known), keyed by the API's host_or_not_mature value.
export const ENVIRONMENT_FLAGS = {
  'Eukaryote host-associated': {
    label: 'Eukaryote host-associated',
    hint: 'Recorded or predicted to fall under NCBI’s “organismal metagenome” taxonomy, for example gut or skin samples. The prediction is made by a machine learning model from the taxonomic profile.',
    icon: 'paw',
    cssClass: 'run-qc-flag-env-host'
  },
  ecological: {
    label: 'Ecological',
    hint: 'Not recorded or predicted as host-associated, for example soil or ocean samples. The prediction is made by a machine learning model from the taxonomic profile.',
    icon: 'earth',
    cssClass: 'run-qc-flag-env-eco'
  }
}


// The About page's figures come from the server (/flag_counts, counted from the database and cached;
// see flagCountsState below). The counts below are only what shows before it answers, or if it cannot:
// the totals for sandpiper_43 (926,082 runs) when they were last copied here. They need no update per release.
// `colour` matches the pill's background in this component's styles; `pill` is the QC_FLAG_DEFS key
// of the pill that shows the flag on run pages.
export const FLAG_TOTAL_RUNS = 926082

export const FLAG_SUMMARIES = {
  low_complexity: { pill: 'low_complexity', colour: 'hsl(348, 75%, 42%)', counts: [{ label: 'Flagged', runs: 76274 }] },
  non_metagenome_organism: { pill: 'non_metagenome_organism', colour: 'hsl(235, 45%, 50%)', counts: [{ label: 'Strict', runs: 72091 }, { label: 'Loose', runs: 78931 }] },
  synthetic: { pill: 'synthetic', colour: 'hsl(45, 70%, 38%)', counts: [{ label: 'Flagged', runs: 4568 }] },
  rna_or_non_dna: { pill: 'rna_or_non_dna', colour: 'hsl(290, 45%, 48%)', counts: [{ label: 'Strict', runs: 13007 }, { label: 'Loose', runs: 16382 }] },
  domain_only: { pill: 'domain_only', colour: 'hsl(0, 0%, 40%)', counts: [{ label: 'GTDB', runs: 8554 }, { label: 'GlobDB', runs: 14018 }, { label: 'Both', runs: 8276 }] },
  weebill_only: { pill: 'weebill_only', colour: 'hsl(185, 60%, 28%)', counts: [{ label: 'Flagged', runs: 4665 }] }
}

// How many runs carry each flag, as the server counted them from the database (cached by the
// server, and fetched here once per page load). Until it answers, or if it cannot, the figures
// recorded above are shown, so the About page is never empty.
export const flagCountsState = reactive({
  totalRuns: FLAG_TOTAL_RUNS,
  summaries: FLAG_SUMMARIES
})

let request = null

function apply (data) {
  const summaries = {}
  for (const [key, summary] of Object.entries(FLAG_SUMMARIES)) {
    const counts = data.flags && data.flags[key]
    // A flag the server could not count keeps its recorded figures.
    summaries[key] = counts && counts.length ? { ...summary, counts } : summary
  }
  flagCountsState.summaries = summaries
  if (data.total_runs) flagCountsState.totalRuns = data.total_runs
}

export function loadFlagCounts () {
  if (request === null) {
    request = fetchFlagCounts()
      .then(response => apply(response.data))
      // Ask again next time rather than remember a failure.
      .catch(() => { request = null })
  }
  return request
}

// One flag pill, as shown under a run's QC meters and described on the About page.
// `flag` is an entry of QC_FLAG_DEFS or ENVIRONMENT_FLAGS above.
export default {
  name: 'RunFlagPill',
  props: {
    flag: { type: Object, required: true },
    // A pill that only labels (the About page): not a button, no help cursor.
    plain: { type: Boolean, default: false }
  }
}
</script>

<style scoped>
.run-qc-flag {
  appearance: none;
  border: 0;
  margin: 0;
  font: inherit;
  cursor: help;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.2rem 0.65rem;
  border-radius: 999px;
  font-size: 0.8rem;
  white-space: nowrap;
}
.run-qc-flag.is-plain { cursor: default; }
.run-qc-flag:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
/* Low complexity is the one genuine pass/fail QC judgment among the flag
   pills, so it alone keeps the red verdict treatment (same red as
   .run-qc-meter-fill.is-danger above). */
.run-qc-flag-active {
  background: hsl(348, 75%, 42%);
  color: var(--color-white);
}
/* The other flags are categorical facts, not verdicts (e.g. RNA vs. DNA isn't
   "bad" -- some users want RNA specifically), so each has its own colour. */
.run-qc-flag-organism-single {
  background: hsl(235, 45%, 50%);
  color: var(--color-white);
}
.run-qc-flag-synthetic {
  background: hsl(45, 70%, 38%);
  color: var(--color-white);
}
.run-qc-flag-rna {
  background: hsl(290, 45%, 48%);
  color: var(--color-white);
}
.run-qc-flag-domain-only {
  background: hsl(25, 70%, 38%);
  color: var(--color-white);
}
.run-qc-flag-weebill {
  background: hsl(185, 60%, 28%);
  color: var(--color-white);
}
/* The environment pill: same purple and green as the host and ecological
   circles on the maps (--color-sample-host / --color-sample-ecological),
   darkened so the white text stays readable. */
.run-qc-flag-env-host {
  background: hsl(277, 29%, 40%);
  color: var(--color-white);
}
.run-qc-flag-env-eco {
  background: hsl(100, 30%, 30%);
  color: var(--color-white);
}
.run-qc-flag-icon-img {
  width: 1em;
  height: 1em;
  vertical-align: -0.125em;
}
</style>
