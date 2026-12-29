import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('CI installs Firefox and only the Chromium headless shell', () => {
  for (const workflow of ['.github/workflows/pr-ci.yml', '.github/workflows/main-ci.yml']) {
    const command = read(workflow).match(/^\s*install-command:.*$/m)?.[0]
    const install = 'npx playwright install --only-shell chromium firefox'
    assert.ok(command?.endsWith(install), `${workflow}: ${command}`)
  }
})

// The hook also runs during the CI test step, so there it must not fetch what the install step
// skipped. A local run may be headed, which needs the full Chromium.
test('pretest:browser skips the full Chromium download only in CI', {
  skip: process.platform === 'win32',
}, (t) => {
  assert.equal(
    JSON.parse(read('package.json')).scripts['pretest:browser'],
    'node scripts/install-browsers.mjs'
  )

  const bin = mkdtempSync(join(tmpdir(), 'install-browsers-'))
  t.after(() => rmSync(bin, { recursive: true }))
  writeFileSync(join(bin, 'playwright'), '#!/bin/sh\necho "$@"\n')
  chmodSync(join(bin, 'playwright'), 0o755)
  const script = fileURLToPath(new URL('../scripts/install-browsers.mjs', import.meta.url))
  const run = (CI) =>
    execFileSync(process.execPath, [script], {
      encoding: 'utf8',
      env: { ...process.env, CI, PATH: `${bin}${delimiter}${process.env.PATH}` },
    }).trim()

  assert.equal(run('true'), 'install --only-shell chromium firefox')
  assert.equal(run(''), 'install chromium firefox')
  assert.equal(run('false'), 'install chromium firefox')
})
