export const releaseTagPrefix = 'v'

export const packageFiles = {
  manifest: new URL('../../package.json', import.meta.url),
  lock: new URL('../../package-lock.json', import.meta.url),
}
