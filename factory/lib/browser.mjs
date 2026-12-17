// Opens a page in its own headless Chrome, so parallel agents never share a browser.
import { chromium } from 'playwright-core';

export async function openPage(url, { width = 1280, height = 800 } = {}) {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // Not networkidle: Socket.IO keeps the connection busy.
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    return { browser, page, errors, close: () => browser.close() };
  } catch (e) {
    await browser.close();
    throw e;
  }
}
