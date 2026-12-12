/** Thread Polish: a cleaner chat thread for Hermes. Your messages become right-aligned accent bubbles,
 * answers get comfortable text, "Thought" / "Worked for" become pills, and every tool call is a card that
 * shows the command it ran. Display only: it adds one <style> tag and one attribute on <html>, never edits
 * the app's own elements, and switching it off (Settings > Thread Polish) puts everything back.
 *
 * desktop/plugin.js is generated from this file and desktop/skin.css by `node scripts/build.mjs`.
 */
import { atom, useValue, Switch } from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'

const ID = 'thread-polish'
const VERSION = '__VERSION__'
const CSS = __CSS__
const STORE = 'thread-polish.prefs'
const DEFAULTS = { on: true, compact: false, openSteps: true }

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
function setPrefs(patch) {
  const p = { ...prefsAtom.get(), ...patch }
  prefsAtom.set(p)
  try { localStorage.setItem(STORE, JSON.stringify(p)) } catch { /* private mode: this tab only */ }
  apply(p)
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
    globalThis.hermesThreadPolish = Object.freeze({ version: VERSION, prefs: () => prefsAtom.get(), set: setPrefs })
    ctx.onDispose?.(() => {
      mo.disconnect()
      clearTimeout(pending)
      apply({ on: false })
      delete globalThis.hermesThreadPolish
    })
    ctx.registerSettingsPage({ id: 'settings', title: 'Thread Polish', order: 50, render: () => jsx(Settings, {}) })
  }
}
