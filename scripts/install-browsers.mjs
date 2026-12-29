import { execSync } from 'node:child_process'

// CI runs the browser tests headless, which only needs the Chromium headless shell. Elsewhere the
// full Chromium is installed too, for `npm run test:browser -- --browser.headless=false`.
const inCI = process.env.CI && process.env.CI !== 'false'
const shellOnly = inCI ? '--only-shell ' : ''

execSync(`playwright install ${shellOnly}chromium firefox`, { stdio: 'inherit' })
