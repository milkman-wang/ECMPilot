import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { repository } from './catalog.mjs'

const tag = 'v' + readFileSync('VERSION', 'utf8').trim()
const fields = 'assets,isDraft,isPrerelease,tagName,url'
const release = JSON.parse(execFileSync('gh', ['release', 'view', tag, '--repo', 'nxtrace/ECMPilot', '--json', fields], { encoding: 'utf8' }))
if (release.isDraft || release.isPrerelease || release.tagName !== tag ||
    release.url !== repository + '/releases/tag/' + tag) throw Error('Expected a stable release')
const assets = release.assets.map(({ name, size, digest, state, url }) => {
  if (state !== 'uploaded' || !/^sha256:[\da-f]{64}$/.test(digest) || size <= 0 ||
      !/^[\w.-]+$/.test(name) || url !== repository + '/releases/download/' + tag + '/' + name)
    throw Error('Incomplete release asset ' + name)
  return { name, size, sha256: digest.slice(7), url }
}).sort((a, b) => a.name < b.name ? -1 : 1)
for (const name of ['SHA256SUMS', 'SHA256SUMS.sig', 'ecmpilot.pub', 'ECMPilot-' + tag + '-x86_64.tar.gz'])
  if (!assets.some(a => a.name === name)) throw Error('Missing ' + name)
const output = JSON.stringify({ tag, url: release.url, assets }, null, 2) + '\n'
const file = 'docs/public/releases.json'
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== output) throw Error('Run node tools/docs/release.mjs to refresh the signed release metadata.')
} else writeFileSync(file, output)
