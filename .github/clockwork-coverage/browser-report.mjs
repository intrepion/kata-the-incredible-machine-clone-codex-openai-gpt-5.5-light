import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { expect } from '@playwright/test';

const root = fileURLToPath(new URL('../../', import.meta.url));
const tool = path.join(root, 'tools/coverage');
const require = createRequire(path.join(tool, 'package.json'));
const { createInstrumenter } = require('istanbul-lib-instrument');
const { createCoverageMap } = require('istanbul-lib-coverage');
const scope = JSON.parse(fs.readFileSync(path.join(tool, 'scope.json'), 'utf8')).scope;
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'clockwork-browser-report-'));
const base = path.join(folder, 'baseline.json');
let server, browser;
try {
  const env = {...process.env, KATA_COVERAGE_CONFIG:path.join(tool,'scope.json')};
  delete env.KATA_COVERAGE_RUN;
  const tests=fs.readdirSync(path.join(tool,'tests')).filter(name=>name.endsWith('.case.mjs')).sort();
  execFileSync(process.execPath,['--import',pathToFileURL(path.join(tool,'loader.mjs')).href,
    '--import',pathToFileURL(path.join(tool,'tests/fixture-loader.mjs')).href,
    '--test',...tests.map(name=>path.join(tool,'tests',name))],
    {cwd:root, env:{...env,KATA_COVERAGE_RUN:folder}, stdio:'inherit'});
  execFileSync(process.execPath,[path.join(tool,'report.mjs'),folder,base],
    {cwd:root,env,stdio:'inherit'});
  const merged = createCoverageMap(JSON.parse(fs.readFileSync(base, 'utf8')));
  const shipped = process.argv.includes('--shipped');
  server = await createServer({root, server:{host:'127.0.0.1',port:0}, plugins: shipped ? [] : [{
    name:'clockwork-instrumented-authored-source', enforce:'pre',
    transform(source,id) {
      const file=path.relative(root,id).split(path.sep).join('/');
      if (!Object.hasOwn(scope,file)) return;
      const instrumenter=createInstrumenter({esModules:scope[file]==='module',parserPlugins:['typescript'],
        compact:false,coverageGlobalScope:'globalThis',coverageGlobalScopeFunc:false});
      return {code:instrumenter.instrumentSync(source,file),map:null};
    }
  }]});
  await server.listen();
  const origin='http://127.0.0.1:'+server.httpServer.address().port;
  browser=await chromium.launch({chromiumSandbox:process.env.COVERAGE_LOCAL_SANDBOX === "1",executablePath:process.env.CLOCKWORK_CHROMIUM});
  const page=await browser.newPage({viewport:{width:1280,height:960}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const entry=origin+(shipped?'/':'/dev.html');
  await page.goto(entry);
  const game=()=>page.evaluate(()=>window.clockworkMischiefTest.snapshot());
  const run=()=>page.evaluate(()=>{window.clockworkMischiefTest.start();});
  const place=part=>page.evaluate(part=>window.clockworkMischiefTest.placePart(part),part);
  const ramp={id:'ramp-solution',kind:'ramp',position:{x:300,y:270},angle:.35};
  const reset=()=>page.evaluate(()=>window.clockworkMischiefTest.reset());
  const load=level=>page.evaluate(level=>window.clockworkMischiefTest.loadLevel(level),level);
  await expect(page.getByRole('heading',{name:'Basket Case'})).toBeVisible();
  await expect(page.getByTestId('machine-board')).toBeVisible();
  assert.equal((await game()).outcome,'idle');
  await run();
  await expect.poll(async()=>(await game()).outcome,{timeout:8000}).toBe('soft-failure');
  await reset();
  assert.ok((await place(ramp)).placedParts.some(part=>part.id===ramp.id));
  await run();
  await expect.poll(async()=>(await game()).outcome,{timeout:8000}).toBe('success');
  await expect(page.getByText('Success!',{exact:true})).toBeVisible();
  const getReport=()=>page.evaluate(()=>JSON.parse(JSON.stringify(globalThis.__coverage__)));
  const first=shipped ? null : await getReport();
  await page.reload();
  assert.ok((await game()).completedLevels.includes('level-1'));
  assert.ok((await game()).placedParts.some(part=>part.id===ramp.id));
  await load('level-2');
  assert.equal((await game()).levelId,'level-2');
  await load('level-4');
  await place({id:'ramp-4',kind:'ramp',position:{x:300,y:270},angle:.35});
  await place({id:'fan-4',kind:'fan',position:{x:560,y:455},angle:0});
  await run();
  await expect.poll(async()=>(await game()).outcome,{timeout:8000}).toBe('success');
  await load('level-5');
  await place({id:'ramp-5',kind:'ramp',position:{x:200,y:270},angle:.35});
  await place({id:'button-5',kind:'button',position:{x:395,y:470},angle:0});
  await place({id:'conveyor-5',kind:'conveyor',position:{x:590,y:470},angle:0});
  await run();
  await expect.poll(async()=>(await game()).outcome,{timeout:8000}).toBe('success');
  if (!shipped) {
    const current=await getReport();
    assert.ok(first && current);
    for (const data of [first,current]) for (const [file,fileCoverage] of Object.entries(data)) {
      const original=merged.fileCoverageFor(file).toJSON();
      for (const key of ['statementMap','fnMap','branchMap']) assert.deepEqual(fileCoverage[key],original[key],file+': '+key);
    }
    merged.merge(first);
    merged.merge(current);
    console.log('COMBINED',JSON.stringify(merged.getCoverageSummary().toJSON()));
    const reportArg=process.argv.slice(2).find(arg=>arg!=='--shipped');
    if (reportArg) fs.writeFileSync(reportArg,JSON.stringify(merged.toJSON()));
  }
  assert.deepEqual(errors,[]);
  console.log('Clockwork localhost physics and persistence passed:',shipped?'published entry':'instrumented development entry');
} finally {
  await browser?.close();
  await server?.close();
  for (const name of fs.readdirSync(folder)) fs.unlinkSync(path.join(folder,name));
  fs.rmdirSync(folder);
}
