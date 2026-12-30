// ออกเลขเวอร์ชันจากเนื้อไฟล์ทั้งหมด: รัน `npm run version` ก่อนอัปขึ้นเว็บทุกครั้ง หน้าเว็บที่เปิดค้างจะรู้เองว่ามีของใหม่
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), OUT = 'assets/js/version.js';
export function build() {
  const files = ['index.html', ...readdirSync(root + 'assets', { recursive: true }).map(f => 'assets/' + String(f).replaceAll('\\', '/')).filter(f => /\.(js|css)$/.test(f) && f !== OUT)].sort();
  const h = createHash('sha256');
  for (const f of files) h.update(f).update(readFileSync(root + f));
  const v = h.digest('hex').slice(0, 10);
  return { js: `// สร้างโดย tools/version.mjs ห้ามแก้เอง\nexport const VERSION = '${v}';\n`, json: JSON.stringify({ v, files: [...files, OUT] }) + '\n' };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { js, json } = build();
  writeFileSync(root + OUT, js);
  writeFileSync(root + 'version.json', json);
  console.log(js.match(/'(\w+)'/)[1]);
}
