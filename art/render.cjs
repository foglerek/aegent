// Rasterize the editable icons with the same Chromium installed for npm test.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({channel:'chromium'});
  try {
    const page = await browser.newPage();
    const dest = path.join(__dirname, '../extension/icons');
    fs.mkdirSync(dest, {recursive:true});
    for (const size of [16, 24, 32, 48, 64, 128]) {
      const file = size <= 24 ? 'toolbar.svg' : 'aegent.svg';
      const svg = fs.readFileSync(path.join(__dirname, file), 'utf8');
      await page.setViewportSize({width:size,height:size});
      await page.setContent('<style>body{margin:0}svg{display:block;width:100%;height:100%}</style>'+svg);
      await page.screenshot({path:path.join(dest, size+'.png'),omitBackground:true});
    }
  } finally {
    await browser.close();
  }
})();
