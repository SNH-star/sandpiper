<template>
  <figure class="dist-strip">
    <figcaption class="dist-strip-head">
      <span :id="labelId" class="dist-strip-label">{{ label }}</span>
      <span class="dist-strip-mean">mean {{ formatPercent(mean) }}</span>
    </figcaption>
    <!-- Hover (or focus and use the arrow keys) to pick the nearest run; click or
         Enter opens it. -->
    <div
      ref="track"
      class="dist-strip-track"
      tabindex="0"
      role="group"
      :aria-labelledby="labelId"
      :aria-describedby="summaryId"
      @pointermove="onPointerMove"
      @pointerleave="clearActive"
      @click="openActive"
      @focus="onFocus"
      @blur="clearActive"
      @keydown="onKeydown"
    >
      <!-- 0-100% runs between the track's rounded ends, so a run at 1% or 99%
           still sits on the straight part of the bar. -->
      <div ref="plot" class="dist-strip-plot">
        <span
          v-for="(tick, i) in ticks"
          :key="tick.acc + i"
          class="dist-strip-tick"
          :class="[tick.tone, { 'is-active': i === activeIndex }]"
          :style="{ left: tick.left }"
        ></span>
        <span class="dist-strip-mean-mark" :style="{ left: clampPercent(mean) + '%' }"></span>
        <div
          v-if="active"
          class="dist-strip-tooltip"
          :class="tooltipEdge"
          :style="{ left: active.left }"
          aria-hidden="true"
        >
          <strong class="dist-strip-tooltip-acc">{{ active.acc }}</strong>
          <span>{{ label }} {{ formatValue(active.value) }}</span>
          <span v-if="active.note" class="dist-strip-tooltip-note">{{ active.note }}</span>
          <span v-if="neighbourCount > 0" class="dist-strip-tooltip-note">
            {{ neighbourCount }} other {{ neighbourCount === 1 ? 'run' : 'runs' }} within {{ NEIGHBOUR_SPAN }}%
          </span>
          <span class="dist-strip-tooltip-hint">Click to open the run</span>
        </div>
      </div>
    </div>
    <p :id="summaryId" class="is-sr-only">{{ summary }} Use the arrow keys to step through the runs and Enter to open one.</p>
    <p class="is-sr-only" aria-live="polite">{{ activeAnnouncement }}</p>
    <!-- The mean's value sits under its marker, kept inside the axis; an end label
         it would touch is hidden (not removed, so nothing shifts). Hovered runs
         show their value in the tooltip instead. -->
    <div ref="axis" class="dist-strip-axis" aria-hidden="true">
      <span ref="axisStart" :class="{ 'is-covered': axisCover.start }">0%</span>
      <span ref="axisEnd" :class="{ 'is-covered': axisCover.end }">100%</span>
      <span
        ref="valueLabel"
        class="dist-strip-value"
        :style="{ transform: `translateX(${valueLabelX}px)` }"
      >{{ formatPercent(mean) }}</span>
    </div>
  </figure>
</template>

<script>
// One tick per run along a 0-100% track, with the mean marked: how a value is spread
// across a project's runs, which a mean alone hides. Each value may carry a tone
// (e.g. SPF's good / warn / bad bands) and a note for the tooltip.
const NEUTRAL_TONE = 'is-neutral'
// Runs within this many percentage points of the hovered one are counted as neighbours.
const NEIGHBOUR_SPAN = 1
// Within this share of either end the tooltip is anchored to that end, so it stays on screen.
const EDGE_PERCENT = 15
// Least space kept between the mean's label and an end label before that end label hides.
const LABEL_GAP_PX = 6
let stripCount = 0

export default {
  name: 'RunDistributionStrip',
  props: {
    label: { type: String, required: true },
    // [{ acc: string, value: number (0-100), tone?: string, note?: string }]
    values: { type: Array, required: true },
    mean: { type: Number, required: true }
  },
  data () {
    stripCount += 1
    return {
      uid: stripCount,
      activeIndex: null,
      valueLabelX: 0,
      axisCover: { start: false, end: false },
      NEIGHBOUR_SPAN
    }
  },
  watch: {
    mean () {
      this.$nextTick(this.placeValueLabel)
    }
  },
  mounted () {
    this.placeValueLabel()
    // The strip's width follows the page, so the label is re-placed when it changes.
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.placeValueLabel())
      this.resizeObserver.observe(this.$refs.axis)
    }
  },
  beforeUnmount () {
    if (this.resizeObserver) this.resizeObserver.disconnect()
  },
  computed: {
    labelId () { return `dist-strip-label-${this.uid}` },
    summaryId () { return `dist-strip-summary-${this.uid}` },
    // Sorted by value, so the arrow keys walk from lowest to highest.
    ticks () {
      return this.values
        .filter(v => typeof v.value === 'number' && !Number.isNaN(v.value))
        .map(v => ({
          acc: v.acc,
          value: v.value,
          note: v.note || '',
          left: this.clampPercent(v.value) + '%',
          tone: v.tone || NEUTRAL_TONE
        }))
        .sort((a, b) => a.value - b.value)
    },
    active () {
      return this.activeIndex === null ? null : this.ticks[this.activeIndex] || null
    },
    neighbourCount () {
      if (!this.active) return 0
      const v = this.active.value
      return this.ticks.filter(t => Math.abs(t.value - v) <= NEIGHBOUR_SPAN).length - 1
    },
    tooltipEdge () {
      if (!this.active) return ''
      const pos = this.clampPercent(this.active.value)
      if (pos < EDGE_PERCENT) return 'is-start'
      if (pos > 100 - EDGE_PERCENT) return 'is-end'
      return ''
    },
    activeAnnouncement () {
      if (!this.active) return ''
      return `${this.active.acc}, ${this.label} ${this.formatValue(this.active.value)}. ${this.active.note}`
    },
    summary () {
      const nums = this.ticks.map(t => t.value)
      if (!nums.length) return `${this.label}: no values.`
      return `${this.label} across ${nums.length} runs: from ${this.formatPercent(nums[0])} ` +
        `to ${this.formatPercent(nums[nums.length - 1])}, mean ${this.formatPercent(this.mean)}.`
    }
  },
  methods: {
    clampPercent (n) {
      return Math.min(100, Math.max(0, n))
    },
    formatPercent (n) {
      return `${Math.round(n)}%`
    },
    formatValue (n) {
      return `${Number.isInteger(n) ? n : n.toFixed(1)}%`
    },
    nearestIndex (percent) {
      let best = null
      let bestDistance = Infinity
      this.ticks.forEach((t, i) => {
        const d = Math.abs(this.clampPercent(t.value) - percent)
        if (d < bestDistance) { best = i; bestDistance = d }
      })
      return best
    },
    onPointerMove (event) {
      const box = this.$refs.plot.getBoundingClientRect()
      if (!box.width) return
      this.activeIndex = this.nearestIndex((event.clientX - box.left) / box.width * 100)
    },
    onFocus () {
      if (this.activeIndex === null && this.ticks.length) this.activeIndex = this.nearestIndex(this.mean)
    },
    clearActive () {
      this.activeIndex = null
    },
    onKeydown (event) {
      if (!this.ticks.length) return
      const last = this.ticks.length - 1
      const current = this.activeIndex ?? this.nearestIndex(this.mean)
      const moves = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }
      if (event.key in moves) {
        event.preventDefault()
        this.activeIndex = Math.min(last, Math.max(0, current + moves[event.key]))
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault()
        this.activeIndex = event.key === 'Home' ? 0 : last
      } else if (event.key === 'Enter') {
        event.preventDefault()
        this.openActive()
      } else if (event.key === 'Escape') {
        this.clearActive()
      }
    },
    // Centre the mean's label under its marker, clamp it to the axis, then hide
    // whichever end label it would overlap (with a small gap).
    placeValueLabel () {
      const { axis, valueLabel, axisStart, axisEnd } = this.$refs
      if (!axis || !valueLabel) {
        this.axisCover = { start: false, end: false }
        return
      }
      const axisWidth = axis.clientWidth
      const { plot } = this.$refs
      const labelWidth = valueLabel.offsetWidth
      // The plot is inset from the track (and so the axis) by the rounded ends.
      const centre = plot.offsetLeft + this.clampPercent(this.mean) / 100 * plot.clientWidth
      const x = Math.min(axisWidth - labelWidth, Math.max(0, centre - labelWidth / 2))
      this.valueLabelX = x
      this.axisCover = {
        start: x < axisStart.offsetWidth + LABEL_GAP_PX,
        end: x + labelWidth > axisWidth - axisEnd.offsetWidth - LABEL_GAP_PX
      }
    },
    openActive () {
      if (!this.active || !this.active.acc) return
      this.$router.push({ name: 'Run', params: { accession: this.active.acc } })
    }
  }
}
</script>

<style scoped>
/* Styled like the Run page's QC meters (label, rounded grey track, value), with
   one tick per run in place of a single fill. */
.dist-strip {
  margin: 0;
}
.dist-strip-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-4);
  margin-bottom: var(--space-2);
}
.dist-strip-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-ink-muted);
}
.dist-strip-track {
  --dist-strip-height: 1.1rem;
  position: relative;
  height: var(--dist-strip-height);
  border-radius: 999px;
  background: var(--color-track);
  cursor: pointer;
}
.dist-strip-track:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 3px;
}
.dist-strip-plot {
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(var(--dist-strip-height) / 2);
  right: calc(var(--dist-strip-height) / 2);
}
.dist-strip-tick {
  position: absolute;
  top: 3px;
  bottom: 3px;
  width: 3px;
  margin-left: -1.5px;
  border-radius: 1px;
  opacity: 0.7;
  background: var(--color-meter-neutral);
}
.dist-strip-tick.is-success { background: var(--color-meter-good); }
.dist-strip-tick.is-warning { background: var(--color-meter-warn); }
.dist-strip-tick.is-danger { background: var(--color-meter-bad); }
.dist-strip-tick.is-off { background: var(--color-meter-off); }
/* The run under the pointer (or chosen with the keys): full colour, taller, outlined. */
.dist-strip-tick.is-active {
  top: -3px;
  bottom: -3px;
  width: 5px;
  margin-left: -2.5px;
  opacity: 1;
  z-index: 2;
  box-shadow: 0 0 0 1.5px var(--color-surface), 0 0 0 3px var(--color-ink);
}
/* The site's dark popover (as on the Run page), above the track at the run's position. */
.dist-strip-tooltip {
  position: absolute;
  bottom: calc(100% + 10px);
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
  transform: translateX(-50%);
}
.dist-strip-tooltip.is-start { transform: translateX(-12px); }
.dist-strip-tooltip.is-end { transform: translateX(calc(-100% + 12px)); }
.dist-strip-tooltip-acc {
  font-size: 0.9rem;
  color: var(--color-white);
}
.dist-strip-tooltip-note {
  color: var(--white-80);
}
.dist-strip-tooltip-hint {
  margin-top: 0.15rem;
  color: var(--white-60);
}
.dist-strip-mean {
  font-size: 0.85rem;
  color: var(--color-ink-soft);
  font-variant-numeric: tabular-nums;
}
.dist-strip-mean-mark {
  position: absolute;
  top: -4px;
  bottom: -4px;
  width: 2px;
  margin-left: -1px;
  border-radius: 1px;
  background: var(--color-ink);
}
.dist-strip-axis {
  position: relative;
  display: flex;
  justify-content: space-between;
  margin-top: var(--space-1);
  font-size: 0.75rem;
  color: var(--color-ink-muted);
}
.dist-strip-axis .is-covered {
  visibility: hidden;
}
/* The mean's value again, under its marker, so the marker reads at a glance. */
.dist-strip-value {
  position: absolute;
  top: 0;
  left: 0;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-ink);
  white-space: nowrap;
}
</style>
