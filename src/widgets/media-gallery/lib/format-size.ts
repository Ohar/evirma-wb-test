import { bytesPerKiB, bytesPerMiB, minMiBDisplayBytes } from '../config/units'

export function formatSize(bytes: number): string {
  if (bytes < minMiBDisplayBytes) {
    return `${Math.round(bytes / bytesPerKiB)} КиБ`
  }

  return `${(bytes / bytesPerMiB).toFixed(1)} МиБ`
}
