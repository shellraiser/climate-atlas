import assert from 'node:assert/strict'
import {lstatSync, readdirSync, readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

// Review every new public filename before allowing it into a release.
const required = 'index.html style.css app.mjs grid.mjs map.mjs model.mjs signals.mjs sources.mjs gauges.json samples.json ocean.bin'.split(' ')
required.push('coasts.bin', 'earth.jpg', 'globe.mjs', 'places.json', 'places.mjs', 'hazards.mjs', 'risks.bin', 'risks.mjs')
assert(lstatSync('public').isDirectory())
const files = readdirSync('public')
assert.deepEqual(files.sort(), required.sort(), 'Unexpected or missing public files')
for (const name of files) {
  const path = 'public/' + name
  const stat = lstatSync(path)
  assert(stat.isFile() && stat.size > 0, 'Invalid asset: ' + path)
  if (name.endsWith('.json')) JSON.parse(readFileSync(path, 'utf8'))
  if (name.endsWith('.mjs')) execFileSync(process.execPath, ['--check', path])
}
console.log('Checked', files.length, 'static files')
