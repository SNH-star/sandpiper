// A new GitHub issue for Sandpiper with the page and what went wrong already filled in.
// The reader can edit all of it before sending. Lines inside <!-- --> show in the
// editor as guidance but are hidden once the issue is posted, and the <details>
// block shows collapsed, so the posted issue reads as three short answers.
const ISSUES_URL = 'https://github.com/wwood/sandpiper/issues/new'

export interface IssueContext {
  page: string
  detail: string
  time: string
  browser: string
}

// Only the browser's name goes in the issue, never its version or operating system: the
// issue is public. Order matters, because Edge, Opera and Samsung Internet also call
// themselves Chrome and Safari, and Chrome also calls itself Safari.
const BROWSERS: Array<[RegExp, string]> = [
  [/Edg(e|A|iOS)?\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\/|Chromium\//, 'Chrome'],
  [/Safari\//, 'Safari']
]

export function browserName (userAgent: string): string {
  const match = BROWSERS.find(([pattern]) => pattern.test(userAgent))
  return match ? match[1] : 'Other'
}

interface PageContext {
  page: string
  time: string
  browser: string
}

// The collapsed block of facts the team needs, shared by every report.
function teamDetails ({ page, time, browser }: PageContext): string[] {
  return [
    '<details>',
    '<summary>Details for the Sandpiper team</summary>',
    '',
    `- Page: ${page}`,
    `- Time: ${time}`,
    `- Browser: ${browser}`,
    '',
    '</details>'
  ]
}

function currentContext (): PageContext {
  return { page: window.location.href, time: new Date().toISOString(), browser: browserName(navigator.userAgent) }
}

function issueUrl (title: string, body: string): string {
  return `${ISSUES_URL}?${new URLSearchParams({ title, body })}`
}

// Text shown exactly as typed: a fenced block whose fence is longer than any run of backticks inside it.
export function codeBlock (text: string): string {
  const longestRun = Math.max(0, ...(text.match(/`+/g) || []).map(run => run.length))
  const fence = '`'.repeat(Math.max(3, longestRun + 1))
  return `${fence}\n${text}\n${fence}`
}

export function reportProblemBody ({ page, detail, time, browser }: IssueContext): string {
  return [
    '<!-- Thank you for letting us know. Everything below is optional: add what you can, then press "Create" at the bottom. Text between these marks is hidden when the issue is posted. -->',
    '',
    '### What happened',
    detail,
    '',
    '### What were you trying to do?',
    '<!-- For example: "I was looking up a run from my study." -->',
    '',
    '',
    '### What did you expect to see?',
    '<!-- For example: "The page for that run." -->',
    '',
    '',
    ...teamDetails({ page, time, browser })
  ].join('\n')
}

export function reportProblemUrl (title: string, detail: string): string {
  const { page, time, browser } = currentContext()
  return issueUrl(title, reportProblemBody({ page, detail, time, browser }))
}

export interface NoRunsContext extends PageContext {
  query: string
}

// A search that found no runs: the search as typed, what the sender expected, and the two checks
// the sender confirms by sending (left ticked, so unticking one is a deliberate edit).
export function reportNoRunsBody ({ query, page, time, browser }: NoRunsContext): string {
  return [
    '<!-- Thank you for letting us know. Add what you can, then press "Create" at the bottom. Text between these marks is hidden when the issue is posted. -->',
    '',
    '### Search that found no runs',
    codeBlock(query),
    '',
    '### What did you expect to find?',
    '<!-- For example: "Soil runs from Australia, such as SRR12682966." -->',
    '',
    '',
    '### Checks',
    'By sending this report I confirm that:',
    '- [x] I checked the search for spelling mistakes.',
    '- [x] The search follows the query syntax described on the Search page (the List of keys and the Query Syntax guide).',
    '',
    ...teamDetails({ page, time, browser })
  ].join('\n')
}

// Titles are short; the full search is in the body.
const TITLE_QUERY_CHARS = 80

export function reportNoRunsUrl (query: string): string {
  const shown = query.length > TITLE_QUERY_CHARS ? `${query.slice(0, TITLE_QUERY_CHARS)}…` : query
  return issueUrl(`No runs found: ${shown}`, reportNoRunsBody({ query, ...currentContext() }))
}
