export const excludes =
  'input,textarea,button,select,audio,video,dialog,a,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="button"],[role="switch"],[role="slider"],[role="dialog"],[role="combobox"]'
/** A gesture is two distinct completed taps in the same neutral focus context. */
export function gestures(config, open) {
  let down = false,
    last = -Infinity
  const reset = () => {
    down = false
    last = -Infinity
  }
  function key(e) {
    const p = config()
    if (
      !p.enabled ||
      e.code !== (p.wakeKey || 'Space') ||
      e.repeat ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.isComposing ||
      e.defaultPrevented ||
      document.querySelector('dialog[open]') ||
      e.composedPath().some((n) => n.matches?.(excludes))
    )
      return reset()
    if (e.type === 'keydown') {
      e.preventDefault()
      if (down) return reset()
      down = true
    } else if (down) {
      down = false
      if (e.timeStamp - last <= p.interval) {
        reset()
        open()
      } else last = e.timeStamp
    }
  }
  const handlers = {
    keydown: key,
    keyup: key,
    focusin: reset,
    focusout: reset,
    blur: reset,
    pointerdown: reset,
    compositionstart: reset,
    compositionend: reset,
  }
  for (const [name, fn] of Object.entries(handlers)) window.addEventListener(name, fn, true)
  return () => {
    for (const [name, fn] of Object.entries(handlers)) window.removeEventListener(name, fn, true)
  }
}
