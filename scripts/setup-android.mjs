import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const isWindows = process.platform === 'win32'
const npmCommand = isWindows ? 'npm.cmd' : 'npm'
const npxCommand = isWindows ? 'npx.cmd' : 'npx'

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit', shell: isWindows })
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

console.log('\nNutriBalance Android-Projekt wird vorbereitet …\n')
if (!existsSync('node_modules')) {
  console.error('Bitte zuerst im Projektordner „npm install“ ausführen.')
  process.exit(1)
}

if (!existsSync('android')) {
  run(npxCommand, ['cap', 'add', 'android'])
} else {
  console.log('Android-Projekt ist bereits vorhanden – es wird aktualisiert.')
}

run(npmCommand, ['run', 'build'])
run(npxCommand, ['cap', 'sync', 'android'])

console.log('\nFertig! Du kannst jetzt den Ordner „android“ in Android Studio öffnen.\n')
