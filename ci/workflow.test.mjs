import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {parse} from 'yaml'

const workflow = parse(readFileSync('.github/workflows/pages.yml', 'utf8'))
const {test: checks, publish} = workflow.jobs

test('only main pushes can publish after required tests', () => {
  assert.deepEqual(workflow.on, {pull_request: {branches: ['main']}, push: {branches: ['main']}})
  assert.deepEqual(workflow.permissions, {contents: 'read'})
  assert.deepEqual(Object.keys(workflow.jobs).sort(), ['publish', 'test'])
  assert.equal(checks.steps.at(-1).run, 'npm test')
  assert.doesNotMatch(JSON.stringify(checks), /secrets\.|pages deploy|continue-on-error/)
  assert.equal(publish.needs, 'test')
  assert.equal(publish.if, "github.event_name == 'push' && github.ref == 'refs/heads/main' && needs.test.result == 'success'")
  for (const job of [checks, publish]) {
    for (const step of job.steps) {
      if (step.uses) assert.match(step.uses, /@[0-9a-f]{40}$/)
      if (step.run) assert.equal(spawnSync('bash', ['-n'], {input: step.run}).status, 0)
    }
  }
})

test('broken site fails the required check, missing configuration stops upload', () => {
  // Run the real first check without a public directory.
  const script = JSON.parse(readFileSync('package.json', 'utf8')).scripts.test
  assert.match(script, /^node ci\/static\.mjs && node --test .* && node ci\/browser\.mjs$/)
  const broken = spawnSync(process.execPath, ['static.mjs'], {cwd: 'ci', encoding: 'utf8'})
  assert.equal(broken.status, 1)
  assert.match(broken.stderr, /ENOENT.*public/)
  assert.match(publish.if, /needs\.test\.result == 'success'/)
  const uploads = publish.steps.filter(step => step.run?.includes('pages deploy'))
  assert.equal(uploads.length, 1)
  assert.match(uploads[0].run, /pages deploy public --project-name=/)
  // No credentials, no executable search path and no network client.
  const empty = spawnSync('/bin/bash', ['-eo', 'pipefail', '-c', uploads[0].run],
    {env: {PATH: '/dev/null'}, cwd: 'ci', encoding: 'utf8'})
  assert.equal(empty.status, 1)
  assert.match(empty.stdout, /Pages not configured/)
})
