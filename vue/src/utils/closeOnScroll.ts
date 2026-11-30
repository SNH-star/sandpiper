// Calls `close` whenever the page scrolls, so a popover placed with fixed
// coordinates never hangs in mid-air once what it points at has moved.
// Scrolling inside the popover itself (a long value list) does not count:
// scroll events do not bubble, so only the page's own scroll reaches here.
// Returns the function that stops listening; call it when the view unmounts.
export function closeOnScroll (close: () => void): () => void {
  window.addEventListener('scroll', close, { passive: true })
  return () => window.removeEventListener('scroll', close)
}
