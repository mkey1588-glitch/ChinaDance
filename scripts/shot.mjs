#!/usr/bin/env node
/**
 * Capture full-window screenshots for mobile or desktop viewports.
 * Usage:
 *   node scripts/shot.mjs <url> <out.png> [--mobile|--desktop] [--dark] [--full-page] [--wait <ms>]
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const positional = [];
let mode = 'mobile';
let dark = false;
let fullPage = false;
let waitMs = 600;

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--mobile') mode = 'mobile';
  else if (a === '--desktop') mode = 'desktop';
  else if (a === '--dark') dark = true;
  else if (a === '--full-page') fullPage = true;
  else if (a === '--wait' && args[i + 1]) {
    waitMs = Number(args[++i]) || 600;
  } else if (!a.startsWith('-')) {
    positional.push(a);
  }
}

const [url, outPath] = positional;
if (!url || !outPath) {
  console.error('Usage: node scripts/shot.mjs <url> <out.png> [--mobile|--desktop] [--dark] [--full-page] [--wait <ms>]');
  process.exit(1);
}

const viewport =
  mode === 'desktop'
    ? { width: 1440, height: 900 }
    : { width: 390, height: 844 };

const deviceScaleFactor = mode === 'desktop' ? 1 : 3;

fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
  ],
});

try {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor,
    colorScheme: dark ? 'dark' : 'light',
    isMobile: mode === 'mobile',
    hasTouch: mode === 'mobile',
  });

  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  if (dark) {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('wuyun-theme', 'dark');
      } catch {}
    });
  } else {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('wuyun-theme', 'light');
      } catch {}
    });
  }

  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(async () => {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  });

  await page.waitForTimeout(waitMs);
  await page.screenshot({ path: outPath, fullPage });

  console.log(`Saved ${mode} (${viewport.width}x${viewport.height}@${deviceScaleFactor}x${dark ? ' dark' : ''}) -> ${outPath}`);
  if (consoleErrors.length > 0) {
    console.warn(`Console errors (${consoleErrors.length}):`, consoleErrors);
  }
  if (pageErrors.length > 0) {
    console.warn(`Page errors (${pageErrors.length}):`, pageErrors);
  }
} finally {
  await browser.close();
}
