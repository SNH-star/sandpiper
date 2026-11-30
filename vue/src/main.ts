import { createApp, type Directive } from 'vue'
import App from './App.vue'
import router from './router'
// import store from './store'
import './assets/scss/app.scss'

// Self-hosted so Buefy's default (mdi) icon pack has glyphs to render, and so
// the app has no runtime dependency on a third-party CDN (jsdelivr previously
// served this and was dropped during the Vue3 migration without a replacement
// -- also avoids browser Tracking Prevention warnings on the CDN origin).
import './assets/mdi-subset.css'

import 'leaflet/dist/leaflet.css'

// Only the Buefy parts the site uses are registered (and so bundled), rather than all of Buefy. Add a component
// here before using a new <b-...> tag, or it will render as an unknown element.
import {
  Autocomplete, Button, Field, Icon, Image, Input, Message, Navbar, Progress, Radio, Select, Switch, Table, Toast
} from 'buefy'
import 'buefy/dist/buefy.css'

import VueGtag from 'vue-gtag-next'

import titleMixin from './mixins/titleMixin'

// v-segmented-thumb: makes the chosen option of a segmented control (see `.segmented` in app.scss) slide to a new
// option instead of jumping. The pill is a single pseudo-element on the row of options, drawn at the chosen option's
// position and size, which this directive measures and hands to the stylesheet as --thumb-x/-y/-w/-h/-bg. Without
// it (or without scripting) each chosen option still paints its own pill, so nothing is lost.
//
// Put it on the control: the <b-field> of radio buttons, or the .buttons div of toggle buttons.

const THUMB_TRACK = '.field.is-grouped'

interface ThumbState {
  track: HTMLElement
  observer: ResizeObserver
}

// Each control's track and observer, kept off the element itself.
const thumbs = new WeakMap<HTMLElement, ThumbState>()

const trackOf = (el: HTMLElement): HTMLElement | null =>
  (el.matches('.buttons') ? el : el.querySelector<HTMLElement>(THUMB_TRACK))

function chosenIn (track: HTMLElement): HTMLElement | null {
  const pressed = track.querySelector<HTMLElement>('.button[aria-pressed="true"]')
  if (pressed) return pressed
  const input = track.querySelector<HTMLInputElement>('.b-radio.button input:checked')
  return input ? input.closest<HTMLElement>('.button') : null
}

function enableThumb (track: HTMLElement): void {
  requestAnimationFrame(() => requestAnimationFrame(() => { track.dataset.thumb = 'ready' }))
}

// Where the pill goes. The first placement of a control that was hidden (a collapsed panel) or just built jumps
// straight there; only later moves slide.
function placeThumb (track: HTMLElement): void {
  const chosen = chosenIn(track)
  track.toggleAttribute('data-thumb-empty', !chosen)
  if (!chosen) return
  const row = track.getBoundingClientRect()
  const box = chosen.getBoundingClientRect()
  if (!box.width) return
  const first = !track.style.getPropertyValue('--thumb-w')
  if (first && track.dataset.thumb === 'ready') track.dataset.thumb = 'start'
  const style = track.style
  style.setProperty('--thumb-x', `${box.left - row.left - track.clientLeft}px`)
  style.setProperty('--thumb-y', `${box.top - row.top - track.clientTop}px`)
  style.setProperty('--thumb-w', `${box.width}px`)
  style.setProperty('--thumb-h', `${box.height}px`)
  style.setProperty('--thumb-bg', getComputedStyle(chosen).getPropertyValue('--pill-bg').trim())
  if (first) enableThumb(track)
}

function attachThumb (el: HTMLElement): void {
  const track = trackOf(el)
  if (!track || thumbs.has(el)) return
  const observer = new ResizeObserver(() => placeThumb(track))
  thumbs.set(el, { track, observer })
  track.dataset.thumb = 'start'
  placeThumb(track)
  observer.observe(track)
  enableThumb(track)
  if (document.fonts) document.fonts.ready.then(() => placeThumb(track))
}

const segmentedThumb: Directive<HTMLElement> = {
  mounted: attachThumb,
  // A control that was not rendered at mount (its field not built yet) is picked up on the first update.
  updated (el) {
    attachThumb(el)
    const state = thumbs.get(el)
    if (state) placeThumb(state.track)
  },
  unmounted (el) {
    thumbs.get(el)?.observer.disconnect()
    thumbs.delete(el)
  }
}

const app = createApp(App)
app.mixin(titleMixin)
app.directive('segmented-thumb', segmentedThumb)
app.use(VueGtag, {
  property: { id: 'G-X1CBD2T8XH' }
})
for (const component of [Autocomplete, Button, Field, Icon, Image, Input, Message, Navbar, Progress, Radio, Select, Switch, Table, Toast]) {
  app.use(component)
}
app.use(router)
// app.use(store)

app.mount('#app')
