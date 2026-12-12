/** Thread Polish: a cleaner chat thread for Hermes. Your messages become right-aligned accent bubbles,
 * answers get comfortable text, "Thought" / "Worked for" become pills, and every tool call is a card that
 * shows the command it ran. Display only: it adds one <style> tag and one attribute on <html>, never edits
 * the app's own elements, and switching it off (Settings > Thread Polish) puts everything back.
 *
 * desktop/plugin.js is generated from this file and desktop/skin.css by `node scripts/build.mjs`.
 */
import { atom, useValue, Switch, host, profileColor } from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'

const ID = 'thread-polish'
const VERSION = '__VERSION__'
const CSS = __CSS__
const STORE = 'thread-polish.prefs'
const DEFAULTS = { on: true, compact: false, openSteps: true, botColor: true }

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORE) || '{}') } } catch { return { ...DEFAULTS } }
}
const prefsAtom = atom(load())

function apply(p) {
  const root = document.documentElement
  let tag = document.getElementById(ID)
  if (p.on) {
    if (!tag) { tag = document.createElement('style'); tag.id = ID; tag.textContent = CSS; document.head.appendChild(tag) }
    root.setAttribute('data-thread-polish', VERSION)
    if (p.compact) root.setAttribute('data-tp-density', 'compact'); else root.removeAttribute('data-tp-density')
  } else {
    tag?.remove()
    root.removeAttribute('data-thread-polish')
    root.removeAttribute('data-tp-density')
  }
}
// ---- bubble in the bot's own colour (the same colour Hermes gives its avatar) ----
function focusedProfile() {
  try { const o = host.state.focusedSessionOwner?.get?.(); if (o?.profile) return o.profile } catch { /* older host */ }
  try { return host.state.focusedSessionProfile?.get?.() || null } catch { return null }
}
function colorOf(profile) {
  if (!profile || typeof profileColor !== 'function') return null
  let c
  try { c = profileColor(profile) } catch { return null }
  if (c && typeof c === 'object') c = c.hex || c.color || c.base || c.value
  return typeof c === 'string' && c.trim() ? c.trim() : null
}
function inkOn(color) {   // white or near-black text, whichever reads better on the bubble
  const probe = document.createElement('span'); probe.style.color = color; document.body.appendChild(probe)
  const m = getComputedStyle(probe).color.match(/[\d.]+/g); probe.remove()
  if (!m) return '#fff'
  const [r, g, b] = m.slice(0, 3).map(v => { v = +v / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#111' : '#fff'
}
let shownColor = null
function applyBotColor() {
  const p = prefsAtom.get(), root = document.documentElement
  const color = p.on && p.botColor ? colorOf(focusedProfile()) : null
  if (color === shownColor) return
  shownColor = color
  if (color) { root.style.setProperty('--tp-accent', color); root.style.setProperty('--tp-on-accent', inkOn(color)) }
  else { root.style.removeProperty('--tp-accent'); root.style.removeProperty('--tp-on-accent') }
}

function setPrefs(patch) {
  const p = { ...prefsAtom.get(), ...patch }
  prefsAtom.set(p)
  try { localStorage.setItem(STORE, JSON.stringify(p)) } catch { /* private mode: this tab only */ }
  apply(p)
  applyBotColor()
}

// "Show tool steps": open the newest turns' "Worked for …" fold once, the way a user click would, so the tool
// cards are in view. Each fold is opened at most once; closing it again sticks.
const SUMMARY = '[data-slot=aui_turn-work-summary] > [data-slot=disclosure-row] > [data-slot=disclosure-row-toggle]'
function openNewestSteps() {
  const p = prefsAtom.get()
  if (!p.on || !p.openSteps) return
  const all = [...document.querySelectorAll(SUMMARY)]
  all.forEach((b, i) => {
    if (b.hasAttribute('data-tp-seen')) return
    b.setAttribute('data-tp-seen', '')
    if (i >= all.length - 2 && b.getAttribute('aria-expanded') === 'false') b.click()
  })
}
let pending = 0
function schedule() {
  if (pending) return
  pending = setTimeout(() => { pending = 0; try { openNewestSteps() } catch { /* next change retries */ } }, 400)
}

function Toggle({ value, onChange }) {
  return typeof Switch === 'function'
    ? jsx(Switch, { checked: !!value, onCheckedChange: onChange })
    : jsx('input', { type: 'checkbox', checked: !!value, onChange: e => onChange(e.target.checked) })
}
function Row({ label, hint, value, onChange, disabled }) {
  return jsxs('label', {
    style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '8px 0', opacity: disabled ? 0.5 : 1 },
    children: [
      jsxs('span', { style: { display: 'flex', flexDirection: 'column', gap: 2 }, children: [
        jsx('span', { style: { fontWeight: 500 }, children: label }),
        jsx('span', { style: { fontSize: 12, opacity: 0.65 }, children: hint })
      ] }),
      jsx(Toggle, { value, onChange: disabled ? () => {} : onChange })
    ]
  })
}
function Settings() {
  const p = useValue(prefsAtom)
  return jsxs('div', { style: { display: 'flex', flexDirection: 'column' }, children: [
    jsx(Row, { label: 'Thread Polish', hint: 'Bubbles for your messages, roomier answers, tool calls as cards with their commands.', value: p.on, onChange: on => setPrefs({ on }) }),
    jsx(Row, { label: 'Show tool steps', hint: 'Open the newest turns’ “Worked for …” so you see each command.', value: p.openSteps, disabled: !p.on, onChange: openSteps => setPrefs({ openSteps }) }),
    jsx(Row, { label: 'Bubble in the bot’s colour', hint: 'Your messages take the colour Hermes gives the bot you are chatting with.', value: p.botColor, disabled: !p.on, onChange: botColor => setPrefs({ botColor }) }),
    jsx(Row, { label: 'Compact text', hint: 'Slightly smaller text and spacing.', value: p.compact, disabled: !p.on, onChange: compact => setPrefs({ compact }) })
  ] })
}

export default {
  id: ID,
  name: 'Thread Polish',
  register(ctx) {
    apply(prefsAtom.get())
    const mo = new MutationObserver(schedule)
    mo.observe(document.body, { childList: true, subtree: true })
    schedule()
    applyBotColor()
    const colorTimer = setInterval(applyBotColor, 1000)
    globalThis.hermesThreadPolish = Object.freeze({ version: VERSION, prefs: () => prefsAtom.get(), set: setPrefs, color: () => ({ profile: focusedProfile(), color: shownColor }) })
    ctx.onDispose?.(() => {
      mo.disconnect()
      clearInterval(colorTimer)
      shownColor = '__off'; document.documentElement.style.removeProperty('--tp-accent'); document.documentElement.style.removeProperty('--tp-on-accent')
      clearTimeout(pending)
      apply({ on: false })
      delete globalThis.hermesThreadPolish
    })
    ctx.registerSettingsPage({ id: 'settings', title: 'Thread Polish', order: 50, render: () => jsx(Settings, {}) })
  }
}
