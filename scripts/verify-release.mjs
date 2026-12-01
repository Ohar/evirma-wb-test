import { readFileSync } from 'node:fs'
import { valid } from 'semver'
import { packageFiles, releaseTagPrefix } from './config/release.mjs'

const tag = process.argv[2] ?? process.env.GITHUB_REF_NAME
const manifest = JSON.parse(readFileSync(packageFiles.manifest, 'utf8'))
const lock = JSON.parse(readFileSync(packageFiles.lock, 'utf8'))
const version = tag?.slice(releaseTagPrefix.length)

if (!tag?.startsWith(releaseTagPrefix) || !version || valid(version) !== version) {
  throw new Error('Expected a canonical SemVer tag: vX.Y.Z')
}

if (
  version !== manifest.version ||
  version !== lock.version ||
  version !== lock.packages?.['']?.version
) {
  throw new Error(`Tag ${tag} must match package.json and package-lock.json versions`)
}

console.log(`Verified release ${tag}`)
