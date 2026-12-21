import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { repository } from './catalog.mjs'

const version = 'v' + readFileSync('VERSION', 'utf8').trim()
const fields = 'assets,isDraft,isPrerelease,tagName,url'
function refresh(file, tag, required) {
  const release = JSON.parse(execFileSync('gh', ['release', 'view', tag, '--repo', 'nxtrace/ECMPilot', '--json', fields], { encoding: 'utf8' }))
  if (release.isDraft || release.isPrerelease || release.tagName !== tag ||
      release.url !== repository + '/releases/tag/' + tag) throw Error('Expected a stable release')
  const assets = release.assets.map(({ name, size, digest, state, url }) => {
    if (state !== 'uploaded' || !/^sha256:[\da-f]{64}$/.test(digest) || size <= 0 ||
        !/^[\w.-]+$/.test(name) || url !== repository + '/releases/download/' + tag + '/' + name)
      throw Error('Incomplete release asset ' + name)
    return { name, size, sha256: digest.slice(7), url }
  }).sort((a, b) => a.name < b.name ? -1 : 1)
  for (const name of ['SHA256SUMS', 'SHA256SUMS.sig', 'ecmpilot.pub', ...required])
    if (!assets.some(a => a.name === name)) throw Error('Missing ' + name)
  const output = JSON.stringify({ tag, url: release.url, assets }, null, 2) + '\n'
  if (process.argv.includes('--check')) {
    if (readFileSync(file, 'utf8') !== output) throw Error('Run node tools/docs/release.mjs to refresh the signed release metadata.')
  } else writeFileSync(file, output)
}

const architectures = ['x86_64', 'aarch64_generic', 'aarch64_cortex-a53', 'aarch64_cortex-a72', 'aarch64_cortex-a76']
const revision = version.slice(1) + '-r1'
const files = ['ecmpilot.rsa.pub', 'RELEASE.md', 'ECMPilot-' + version + '-source.tar.gz']
for (const arch of architectures) {
  files.push(`ECMPilot-${version}-${arch}.tar.gz`)
  for (const name of ['ecmp-optimizer', 'luci-app-ecmp-optimizer'])
    files.push(`${name}-${revision}-${arch}.apk`, `${name}_${revision}_${arch}.ipk`)
}
refresh('docs/public/releases.json', version, files)
refresh('docs/public/panel-release.json', 'luci-v1.0.0-r2', ['ECMPilot-LuCI-v1.0.0-r2-x86_64.tar.gz'])
