// Screenshot a page with the installed Chrome:
//   node factory/bin/shot.mjs <url> <out.png> [width] [height]
import { openPage } from '../lib/browser.mjs';

const [url, out, width = '1280', height = '800'] = process.argv.slice(2);
if (!url || !out) {
  console.error('usage: node factory/bin/shot.mjs <url> <out.png> [width] [height]');
  process.exit(2);
}
const { page, errors, close } = await openPage(url, { width: Number(width), height: Number(height) });
try {
  await page.screenshot({ path: out });
  console.log(`${page.url()} -> ${out}`);
  for (const e of errors) console.log(`page error: ${e}`);
} finally {
  await close();
}
