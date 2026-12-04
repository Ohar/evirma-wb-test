import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const listFiles = ['ls-files', '--cached', '--others', '--exclude-standard', '-z']
const files = execFileSync('git', listFiles, { encoding: 'utf8' }).split('\0')

const textFile = /\.(?:css|html|json|md|sql|toml|txt|ya?ml)$/i
const maxWidth = 100
const maxLines = 1000

for (const file of files) {
  if (!textFile.test(file) || file === 'package-lock.json' || !existsSync(file)) continue

  const lines = readFileSync(file, 'utf8').split(/\r?\n/)
  if (lines.at(-1) === '') lines.pop()

  if (lines.length > maxLines) {
    console.error(`${file} exceeds ${maxLines} lines`)
    process.exitCode = 1
  }
  for (const [index, line] of lines.entries()) {
    if ([...line].length > maxWidth) {
      console.error(`${file}:${index + 1} exceeds ${maxWidth} characters`)
      process.exitCode = 1
    }
  }
}
