// src/i18n/translations.txt -> src/i18n/ru.js, src/i18n/en.js
// Ishga tushirish: npm run i18n
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'i18n')
const lines = readFileSync(join(dir, 'translations.txt'), 'utf8').split(/\r?\n/)

const ru = {}
const en = {}
lines.forEach((line, i) => {
  if (!line.trim() || line.startsWith('#')) return
  const parts = line.split('|||').map((s) => s.trim())
  if (parts.length !== 3) throw new Error(`translations.txt:${i + 1}: 3 ta ustun kerak`)
  const [uz, r, e] = parts
  ru[uz] = r
  en[uz] = e
})

const header = '// Avtomatik yaratilgan — translations.txt ni tahrirlang va `npm run i18n` ni ishga tushiring.\n'
writeFileSync(join(dir, 'ru.js'), `${header}export default ${JSON.stringify(ru, null, 2)}\n`)
writeFileSync(join(dir, 'en.js'), `${header}export default ${JSON.stringify(en, null, 2)}\n`)
console.log(`i18n: ${Object.keys(ru).length} ta kalit`)
