const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')

// Execute the real page with controllable LINE/network boundaries. No LINE account needed.
function mount() {
  const state = []
  let cursor = 0
  let firstRender = true
  const effects = []
  const scripts = []
  const timers = []
  let resolveProfile
  const profile = new Promise(resolve => { resolveProfile = resolve })
  const react = {
    useState(initial) {
      const index = cursor++
      if (firstRender) state[index] = typeof initial === 'function' ? initial() : initial
      return [state[index], value => { state[index] = value }]
    },
    useEffect(effect) { if (firstRender) effects.push(effect) },
    useCallback(callback) { return callback },
  }
  const query = {
    select() { return this }, eq() { return this }, order() { return this },
    then(callback) { callback({ data: [{ id: 'service', name: 'Gel manicure', duration: 60, price: 500 }] }) },
  }
  const sdk = { init: async () => {}, isLoggedIn: () => true, getProfile: () => profile }
  const module = { exports: {} }
  const jsx = (type, props) => ({ type, props })
  const code = ts.transpileModule(fs.readFileSync('src/app/liff/booking/page.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  vm.runInNewContext(code, {
    module, exports: module.exports,
    require(name) {
      if (name === 'react') return react
      if (name === 'next/image') return { default: 'img' }
      if (name === '@/lib/booking/closures') return { bookingDates: () => ['2026-12-16'] }
      if (name === '@/lib/booking/useClosures') return { useClosures: () => ({ isClosed: () => false }) }
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx }
      if (name === '@/lib/supabase/client') return { createClient: () => ({ from: () => query }) }
      throw new Error(`Unexpected dependency: ${name}`)
    },
    process: { env: { NEXT_PUBLIC_BOOKING_LIFF_ID: 'test-liff' } },
    document: { createElement: () => ({ remove() {} }), head: { appendChild: script => scripts.push(script) } },
    window: { liff: sdk, location: { href: 'https://example.test/liff/booking', reload() {} } },
    setTimeout(callback) { timers.push(callback); return timers.length }, clearTimeout() {},
  })
  const render = () => { cursor = 0; const tree = module.exports.default(); firstRender = false; return tree }
  render()
  effects.forEach(effect => effect())
  return { render, scripts, timers, resolveProfile }
}

function contents(tree) {
  if (tree == null || typeof tree === 'boolean') return ''
  if (typeof tree !== 'object') return String(tree)
  if (Array.isArray(tree)) return tree.map(contents).join(' ')
  return contents(tree.props?.children)
}

test('services are selectable while the LINE SDK is still downloading', () => {
  const page = mount()
  assert.match(contents(page.render()), /Gel manicure/)
})

test('services remain selectable while LINE profile is still pending', async () => {
  const page = mount()
  const loaded = page.scripts[0].onload()
  await Promise.resolve()
  assert.match(contents(page.render()), /Gel manicure/)
  page.resolveProfile({ userId: 'line-user', displayName: 'Customer' })
  await loaded
})

test('SDK download failure shows recovery without hiding services', () => {
  const page = mount()
  page.scripts[0].onerror()
  const text = contents(page.render())
  assert.match(text, /โหลด LINE ไม่สำเร็จ/)
  assert.match(text, /ลองเชื่อมต่อใหม่/)
  assert.match(text, /Gel manicure/)
})

test('stalled LINE connection times out and ignores late completion', async () => {
  const page = mount()
  const loaded = page.scripts[0].onload()
  await Promise.resolve()
  page.timers[0]()
  page.resolveProfile({ userId: 'line-user', displayName: 'Customer' })
  await loaded
  const text = contents(page.render())
  assert.match(text, /เชื่อมต่อ LINE นานกว่าปกติ/)
  assert.match(text, /ลองเชื่อมต่อใหม่/)
  assert.doesNotMatch(text, /สวัสดี Customer/)
})
