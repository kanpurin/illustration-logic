import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { webkit, devices } from 'playwright';

const root = resolve('.');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const path = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
  if (path !== root && !path.startsWith(root + sep)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const bytes = await readFile(path);
    res.writeHead(200, { 'Content-Type': (types[extname(path)] || 'text/plain') + '; charset=utf-8' });
    res.end(bytes);
  } catch {
    res.writeHead(404).end('Not found');
  }
});
await new Promise((res, rej) => {
  server.once('error', rej);
  server.listen(0, '127.0.0.1', res);
});
const url = process.env.ILLUSTRATION_TEST_URL || 'http://127.0.0.1:' + server.address().port + '/';
let browser;
try {
  browser = await webkit.launch();
  const context = await browser.newContext(devices['iPhone 13']);
  const page = await context.newPage();
  const errors = [], workerUrls = [];
  page.on('worker', worker => workerUrls.push(worker.url()));
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  await page.locator('#board svg').waitFor({ timeout: 30000 });
  assert.equal(await page.locator('#difficulty').textContent(),'上級');
  assert.match(await page.locator('#difficulty').getAttribute('title'),/組合せ推論 [1-9]\d*手/);
  assert(await page.locator('#autoCross').isChecked());
  assert.equal(await page.locator('.tile.filled').count(),0);
  await page.locator('#autoCross').uncheck();
  assert(await page.locator('#new').isEnabled());
  assert(await page.locator('button').evaluateAll(buttons => buttons.every(button => getComputedStyle(button).touchAction === 'manipulation')));
  assert.equal(await page.locator('#board').evaluate(board => getComputedStyle(board).touchAction), 'none');
  const initialScale = await page.evaluate(() => visualViewport.scale);
  await page.locator('#crossMode').tap();
  await page.locator('#crossMode').tap();
  assert.equal(await page.evaluate(() => visualViewport.scale), initialScale);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  assert(workerUrls.some(url=>url.includes('worker.bundle.js')));
  assert(workerUrls.every(url=>!url.includes('worker.mjs')));  await page.locator('#fillMode').tap();
  await page.locator('[data-cell="0"] rect').tap();
  assert.equal(await page.locator('.tile.filled').count(), 1);
  await page.locator('#auto').check();
  assert((await page.locator('.tile.filled').count()) >= 1);
  const autoState = await page.locator('[data-cell]').evaluateAll(cells => cells.map(cell => cell.getAttribute('aria-label')));
  await page.locator('#undo').tap();
  assert.equal(await page.locator('.tile.filled').count(), 1);
  await page.locator('#redo').tap();
  assert.deepEqual(await page.locator('[data-cell]').evaluateAll(cells => cells.map(cell => cell.getAttribute('aria-label'))), autoState);
  await page.locator('#undo').tap();
  await page.locator('#hint').tap();
  assert(await page.locator('#hintPanel').isVisible());
  await page.locator('#hint').tap();
  assert(!(await page.locator('#hintPanel').isVisible()));
  assert.deepEqual(errors, []);
  console.log('Mobile WebKit startup, touch input, auto marks, hint and Undo passed.');
  await page.locator('#auto').uncheck();
  await page.locator('#autoCross').check();
  await page.locator('#size').selectOption('15');
  await page.locator('[data-cell="224"]').waitFor({timeout:30000});
  assert.equal(await page.locator('#difficulty').textContent(),'上級');
  assert.match(await page.locator('#difficulty').getAttribute('title'),/組合せ推論 [1-9]\d*手/);
  assert(await page.locator('#new').isEnabled());
  console.log('Mobile WebKit advanced 15×15 generation passed.');
  await page.goto(new URL('solver.html',url).href);
  await page.locator('#input').fill('2\n1 1\n\n2\n1\n1');
  await page.getByRole('button',{name:'解く',exact:true}).tap();
  await page.getByText('唯一解',{exact:true}).waitFor({timeout:30000});
  assert(await page.locator('#autoCross').isChecked());
  await page.locator('#reset').tap();
  assert.equal(await page.locator('#board .cross').count(),0);
  await page.locator('[data-cell="0"] rect').tap();
  assert.equal(await page.locator('#board .cross').count(),0);
  await page.locator('[data-cell="1"] rect').tap();
  assert.equal(await page.locator('#board .cross').count(),2);
  assert.equal(await page.locator('[data-cell="2"] .cross').count(),1);
  assert.equal(await page.locator('[data-cell="4"] .cross').count(),1);
  await page.locator('#input').fill('1\n1\n\n1\n1');
  await page.getByRole('button',{name:'解く',exact:true}).tap();
  await page.getByText('複数解',{exact:true}).waitFor({timeout:30000});
  assert(await page.locator('#board svg').isVisible());
  assert(await page.locator('#autoCross').isChecked());
  await page.locator('#reset').tap();
  await page.locator('[data-cell="0"] rect').tap();
  assert.equal(await page.locator('.tile.filled').count(),1);
  assert.equal(await page.locator('#board .cross').count(),2);
  await page.locator('#eraseMode').tap();
  await page.locator('[data-cell="0"] rect').tap();
  assert.equal(await page.locator('#board .cross').count(),0);
  await page.locator('#undo').tap();
  assert.equal(await page.locator('#board .cross').count(),2);
  await page.locator('#redo').tap();
  assert.equal(await page.locator('#board .cross').count(),0);
  await page.locator('#autoCross').uncheck();
  await page.locator('#fillMode').tap();
  await page.locator('#reset').tap();
  await page.locator('[data-cell="0"] rect').tap();
  await page.locator('[data-cell="1"] rect').tap();
  assert.equal(await page.locator('.conflict-clue').count(),0);
  await page.locator('#undo').tap();
  await page.waitForTimeout(1600);
  assert.equal(await page.locator('.conflict-clue').count(),0);
  await page.locator('#redo').tap();
  assert.equal(await page.locator('.conflict-clue').count(),0);
  await page.locator('[data-row-clue="0"].conflict-clue').waitFor({timeout:3000});
  assert.equal(await page.locator('[data-row-clue="0"]').evaluate(clue=>getComputedStyle(clue).fill),'rgb(253, 220, 222)');
  assert.equal(await page.locator('[data-col-clue].conflict-clue').count(),0);
  assert.equal(await page.locator('.conflict-cell').count(),2);
  await page.locator('[data-cell="2"] rect').tap();
  assert.equal(await page.locator('[data-col-clue="0"].conflict-clue').count(),0);
  await page.locator('[data-col-clue="0"].conflict-clue').waitFor({timeout:3000});
  assert.equal(await page.locator('.conflict-cell').count(),3);
  assert.equal(await page.locator('#status').textContent(),'矛盾：1行目、1列目');
  await page.locator('#undo').tap();
  assert.equal(await page.locator('[data-col-clue].conflict-clue').count(),0);
  await page.locator('#redo').tap();
  assert.equal(await page.locator('[data-col-clue="0"].conflict-clue').count(),0);
  await page.locator('[data-col-clue="0"].conflict-clue').waitFor({timeout:3000});
  await page.locator('#reset').tap();
  assert.equal(await page.locator('.conflict-clue').count(),0);
  await page.locator('#crossMode').tap();
  await page.locator('[data-cell="0"] rect').tap();
  await page.locator('[data-cell="1"] rect').tap();
  assert.equal(await page.locator('[data-row-clue="0"].conflict-clue').count(),0);
  await page.locator('[data-row-clue="0"].conflict-clue').waitFor({timeout:3000});
  await page.locator('#undo').tap();
  assert.equal(await page.locator('.conflict-clue').count(),0);
  assert.deepEqual(errors,[]);
  console.log('Mobile WebKit solver, default auto crosses and delayed contradictions passed.');
  await context.close();

  // A double click followed by a drag is one continuous white-mark operation.
  const dragPage = await browser.newPage();
  await dragPage.goto(url);
  await dragPage.locator('#board svg').waitFor({ timeout: 30000 });
  await dragPage.locator('#autoCross').uncheck();
  await dragPage.locator('[data-cell="0"] rect').scrollIntoViewIfNeeded();
  const first = await dragPage.locator('[data-cell="0"] rect').boundingBox();
  const third = await dragPage.locator('[data-cell="2"] rect').boundingBox();
  const x = first.x + first.width / 2, y = first.y + first.height / 2;
  await dragPage.mouse.click(x, y);
  await dragPage.mouse.down();
  await dragPage.mouse.move(third.x + third.width / 2, y, { steps: 10 });
  await dragPage.mouse.up();
  assert.equal(await dragPage.locator('#board .cross').count(), 3);
  assert.equal(await dragPage.locator('.tile.filled').count(), 0);
  await dragPage.locator('#undo').click();
  assert.equal(await dragPage.locator('#board .cross').count(), 0);
  assert.equal(await dragPage.locator('.tile.filled').count(), 0);
  await dragPage.locator('#redo').click();
  assert.equal(await dragPage.locator('#board .cross').count(), 3);
  assert(await dragPage.locator('#redo').isDisabled());
  await dragPage.locator('#reset').click();
  assert.equal(await dragPage.locator('#board .cross').count(), 0);
  await dragPage.locator('#undo').click();
  assert.equal(await dragPage.locator('#board .cross').count(), 3);
  await dragPage.locator('#undo').click();
  assert.equal(await dragPage.locator('#board .cross').count(), 0);
  await dragPage.locator('#redo').click();
  assert.equal(await dragPage.locator('#board .cross').count(), 3);
  await dragPage.locator('#redo').click();
  assert.equal(await dragPage.locator('#board .cross').count(), 0);
  await dragPage.locator('#undo').click();
  await dragPage.locator('#undo').click();
  await dragPage.mouse.dblclick(x, y);
  assert.equal(await dragPage.locator('#board .cross').count(), 1);
  assert(await dragPage.locator('#redo').isDisabled());
  await dragPage.locator('#new').click();
  await dragPage.locator('#new:not([disabled])').waitFor({ timeout: 30000 });
  assert(await dragPage.locator('#undo').isDisabled());
  assert(await dragPage.locator('#redo').isDisabled());
  await dragPage.locator('#size').selectOption('5');
  await dragPage.locator('#new:not([disabled])').waitFor({timeout:30000});
  assert.equal(await dragPage.locator('[data-cell]').count(),25);
  let jointHint=false;
  for(let i=0;i<25;i++){
    await dragPage.locator('#hint').click();
    if((await dragPage.locator('#hintText').textContent()).startsWith('行・列の組合せ')){
      assert.equal(await dragPage.locator('.joint-corner').count(),4);
      assert.equal(await dragPage.locator('.active-clue').count(),4);
      assert(await dragPage.locator('#apply').isVisible());
      await dragPage.locator('#apply').click();
      jointHint=true;
      break;
    }
    await dragPage.locator('#apply').click();
  }
  assert(jointHint);
  await dragPage.close();
  console.log('Double-click drag, Undo, Redo and joint deduction hint passed.');

  // Emulate an environment that does not support workers at all.
  const fallbackContext = await browser.newContext(devices['iPhone 13']);
  await fallbackContext.addInitScript(() => {
    window.Worker = function () { throw new Error('Worker unavailable in regression test'); };
  });
  const fallbackPage = await fallbackContext.newPage();
  await fallbackPage.goto(url);
  await fallbackPage.locator('#board svg').waitFor({ timeout: 30000 });
  await fallbackPage.locator('#new').tap();
  await fallbackPage.locator('#new:not([disabled])').waitFor({ timeout: 30000 });
  assert(await fallbackPage.locator('#board svg').isVisible());
  console.log('Worker-unavailable compatibility fallback passed.');
  await fallbackContext.close();

  // Startup remains readable when an asset cannot be loaded.
  const failureContext = await browser.newContext(devices['iPhone 13']);
  await failureContext.route('**/app.bundle.js?*', route => route.abort());
  const failedPage = await failureContext.newPage();
  await failedPage.goto(url);
  await failedPage.getByText('アプリを読み込めませんでした。再読み込みしてください。古いiOSの場合はOSを更新してください。').waitFor({ timeout: 15000 });
  assert(await failedPage.locator('#startup-retry').isVisible());
  console.log('Failed-script startup message passed.');
  await failureContext.close();
} finally {
  if (browser) await browser.close();
  await new Promise(res => server.close(res));
}

