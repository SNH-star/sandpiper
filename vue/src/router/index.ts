import { defineComponent, h } from 'vue'
import { createRouter, createWebHistory, useRoute, type RouteLocationNormalized } from 'vue-router'
import { stopPageLoading } from '@/store/pageLoading'
import Home from '../views/Home.vue'

// Every view except the landing page loads on first visit to its route, so the
// first page does not download the code (maps, charts) of pages not yet opened.

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/search',
    name: 'Search',
    component: () => import('../views/Search.vue')
  },
  {
    path: '/taxonomy/:taxonomy',
    name: 'SearchResults',
    component: () => import('../views/SearchResult.vue'),
    props: true
  },
  {
    path: '/run/:accession',
    name: 'Run',
    component: () => import('../views/Run.vue'),
    props: true
  },
  {
    path: '/project',
    name: 'Project',
    component: () => import('../views/Project.vue'),
    props: true
  },
  {
    path: '/random_run',
    name: 'RunRandom',
    component: () => import('../views/RunRandom.vue')
  },
  {
    path: '/accession/:accession',
    name: 'Accession',
    component: () => import('../views/Accession.vue'),
    props: true
  },
  {
    // "Explore tabled results": the taxonomy page, but for every run
    // matching an advanced-search query (?q=) instead of one taxon.
    path: '/search/results',
    name: 'QueryResults',
    component: () => import('../views/SearchResult.vue'),
    props: (route: RouteLocationNormalized) => ({ query: route.query.q })
  },
  {
    path: '/statistics',
    name: 'Statistics',
    component: () => import('../views/Statistics.vue')
  },
  {
    path: '/about',
    name: 'About',
    component: () => import('../views/About.vue')
  },
  {
    // Any other address (a typo, an old link): the same yellow box as the other error pages, with
    // Go to search and Report it on GitHub, instead of an empty page.
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('../components/PageStatus.vue').then(({ default: PageStatus }) => defineComponent({
      name: 'NotFound',
      setup () {
        const route = useRoute()
        document.title = 'Page not found - Sandpiper'
        stopPageLoading()
        return () => h(PageStatus, {
          errorTitle: 'Page not found',
          error: `There is no page at ${route.path}. The link may be mistyped or out of date.`
        })
      }
    }))
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  // Back and forward return to where the reader was; a link to a #section scrolls
  // to it; any other navigation starts at the top. (A fixed `top: 0` ignored the
  // first two, so the page's "#" heading links jumped to the top instead.)
  scrollBehavior (to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash }
    return { top: 0 }
  }
})

export default router
