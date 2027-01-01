#!/usr/bin/env node
/* Headless smoke test: every scene and lesson, cycle result, Starve stall, texture leak. */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const port = process.env.PORT || '8792';
const base = `http://127.0.0.1:${port}/`;

function loadPlaywright() {
  const candidates = [
    'playwright-core',
    'playwright',
    path.join(root, 'node_modules/playwright-core'),
    '/tmp/pw/node_modules/playwright-core',
  ];
  for (const c of candidates) {
    try { return require(c); } catch {}
  }
  throw new Error('playwright-core is required for the smoke test');
}

async function waitForServer(url, ms = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('server did not start');
}

const server = spawn('python3', ['server.py'], {
  cwd: root,
  env: { ...process.env, PORT: String(port) },
  stdio: ['ignore', 'pipe', 'pipe'],
});

const fail = (msg) => { console.error('FAIL', msg); process.exitCode = 1; };

try {
  await waitForServer(base);
  const { chromium } = loadPlaywright();
  const chrome = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/local/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
  const browser = await chromium.launch({
    executablePath: chrome,
    headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__cgdc && window.__cgdc.ready, { timeout: 30000 });

  const boot = await page.evaluate(() => ({
    current: window.__cgdc.current(),
    scenes: window.__cgdc.scenes(),
    lessons: window.__cgdc.lessons().map(l => l.id),
    tabs: [...document.querySelectorAll('#tabs button')].map(b => b.dataset.id),
  }));
  if (boot.current !== 'machine') fail(`boot scene ${boot.current}`);
  if (!boot.tabs.includes('lessons')) fail('Lessons tab missing');
  if (boot.tabs[0] !== 'machine') fail(`first tab is ${boot.tabs[0]}`);
  if (boot.lessons.length !== 24) fail(`lesson count ${boot.lessons.length}`);

  for (const id of boot.scenes) {
    await page.evaluate(id => window.__cgdc.showScene(id), id);
    await page.waitForTimeout(200);
    const ok = await page.evaluate(id => window.__cgdc.current() === id && window.__cgdc.world().children.length > 0, id);
    if (!ok) fail(`scene ${id} did not build`);
  }

  await page.evaluate(() => window.__cgdc.showScene('lessons'));
  const lessonUi = await page.evaluate(() => document.querySelectorAll('#lesson-progress .lsn').length);
  if (lessonUi !== 24) fail(`lesson buttons ${lessonUi}`);
  for (const id of boot.lessons) {
    await page.evaluate(id => window.__cgdc.openLesson(id), id);
    const title = await page.evaluate(() => document.querySelector('#panel h1')?.textContent || '');
    if (!title) fail(`lesson ${id} did not open`);
  }

  await page.evaluate(() => window.__cgdc.showScene('cycle'));
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const c = window.__cgdc.cycle();
    c.replayTo(0);
    for (let i = 0; i < 80; i++) c.stepN(1);
  });
  const mem20 = await page.evaluate(() => window.__cgdc.mem(20));
  if (mem20 !== 12) fail(`mem[20] === ${mem20}, expected 12`);

  await page.evaluate(() => {
    window.__cgdc.cycle().replayTo(0);
    window.__cgdc.cycle().starve();
  });
  await page.waitForTimeout(2500);
  const stall = await page.evaluate(() => window.__cgdc.cycle().stall());
  if (!(stall > 4)) fail(`Starve stall ${stall}, expected > 4`);

  const tex = [];
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => window.__cgdc.showScene('machine'));
    await page.waitForTimeout(150);
    await page.evaluate(() => window.__cgdc.showScene('dashboard'));
    await page.waitForTimeout(150);
    tex.push(await page.evaluate(() => window.__cgdc.textures()));
  }
  const drift = Math.max(...tex) - Math.min(...tex);
  if (drift > 0) fail(`texture count drifted ${tex.join(', ')}`);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.__cgdc.showScene('cycle'));
  await page.waitForTimeout(200);
  const phone = await page.evaluate(() => {
    const view = document.getElementById('view').getBoundingClientRect();
    const canvas = document.getElementById('c3d').getBoundingClientRect();
    return { viewH: view.height, canvasH: canvas.height };
  });
  if (phone.viewH < 180 || phone.canvasH < 180) fail(`phone cycle view too small: ${JSON.stringify(phone)}`);

  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
  if (!process.exitCode) {
    console.log(JSON.stringify({ ok: true, scenes: boot.scenes.length, lessons: boot.lessons.length, mem20, stall, tex, phone }, null, 2));
  }
  await browser.close();
} catch (e) {
  fail(e.stack || String(e));
} finally {
  server.kill('SIGTERM');
}
