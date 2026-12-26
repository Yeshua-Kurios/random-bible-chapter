/* Real Chromium test of the mobile reader and old-client SW upgrade.
 * This fixture serves only repository files and synthetic browser state. */
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

const root = __dirname;
let build = "fixture-old";
const types = {".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml",".png":"image/png"};
const server = http.createServer(async (req,res)=>{
  try {
    const url = new URL(req.url,"http://localhost");
    const relative = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1));
    if(relative==="version.json"){
      res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"});
      return res.end(JSON.stringify({build}));
    }
    const file = path.resolve(root,relative);
    if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
    let data = await fs.readFile(file);
    if(relative==="index.html" || relative==="sw.js") data=Buffer.from(data.toString("utf8").replaceAll("__BUILD__",build));
    res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream","Cache-Control":"no-store"});
    res.end(data);
  } catch { res.writeHead(404);res.end(); }
});

(async()=>{
  let browser;
  try {
    await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
    const origin="http://127.0.0.1:"+server.address().port;
    browser=await chromium.launch({headless:true,...(process.env.RBC_CHROMIUM_PATH?{executablePath:process.env.RBC_CHROMIUM_PATH,args:["--no-sandbox"]}:{})});
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await context.route("**/*",r=>r.request().url().startsWith(origin)?r.continue():r.abort());
    const page=await context.newPage();
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(origin,{waitUntil:"domcontentloaded"});
    await page.locator("#book-overview").waitFor({state:"visible"});
    assert.equal(await page.locator("#book-overview-title").innerText(),"Book overview");
    await page.locator("#get-btn").click();
    const chapter=await page.locator("#chapter-display").innerText();
    assert.match(chapter,/\d+$/);
    await page.locator("#book-overview-fields").waitFor({state:"visible"});
    for(const id of ["authors","date","ideas","purpose"]) assert.ok((await page.locator("#book-overview-"+id).innerText()).trim());
    assert.match(await page.locator("#book-overview-title").innerText(),/Book overview:/);
    for(const id of ["questions","memory","kjv27-progress","trivia-start","level-badge","streak-chip","chapter-map","notes-toggle","reset-btn","llm-usage"]) assert.equal(await page.locator("#"+id).count(),0);
    // The owner hid the KJV reader (2026-12-25). It must stay out of sight with a chapter chosen.
    assert.equal(await page.locator("#reader").isVisible(),false,"KJV reader should be hidden");
    await page.locator("#mark-btn").click();
    const afterMark=await page.locator("#chapter-display").innerText();
    assert.notEqual(afterMark,chapter);
    await page.locator("#history summary").click();
    assert.match(await page.locator("#history-list").innerText(),new RegExp(chapter));
    assert.equal(await page.locator("#history-list time").count(),1);
    assert.match(await page.locator("#progress-text").innerText(),/1 \/ 1,189 chapters/);
    await page.locator("#skip-btn").click();
    const retainedChapter=await page.locator("#chapter-display").innerText();
    assert.notEqual(retainedChapter,chapter);assert.notEqual(retainedChapter,afterMark);
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{},{timeout:25000});
    await page.evaluate(()=>localStorage.setItem("rbc:browser-test-marker","keep"));
    build="fixture-new";
    await page.evaluate(()=>window.dispatchEvent(new Event("online")));
    await page.locator("#update-banner").waitFor({state:"visible",timeout:25000});
    const rect=await page.locator("#update-banner").boundingBox(); assert.ok(rect && rect.y<100,"reload banner not at top");
    assert.equal(await page.locator('meta[name="build"]').getAttribute("content"),"fixture-old","unexpected automatic reload");
    await page.waitForFunction(async()=>Boolean((await navigator.serviceWorker.getRegistration())?.waiting),{},{timeout:25000});
    await page.locator("#update-reload").click();
    await page.waitForFunction(()=>document.querySelector('meta[name="build"]')?.content==="fixture-new",{},{timeout:30000});
    await page.locator("#book-overview-fields").waitFor({state:"visible"});
    assert.equal(await page.locator("#chapter-display").innerText(),retainedChapter);
    await page.locator("#history summary").click();
    assert.equal(await page.locator("#history-list time").count(),1);
    assert.match(await page.locator("#history-list").innerText(),new RegExp(chapter));
    assert.equal(await page.evaluate(()=>localStorage.getItem("rbc:browser-test-marker")),"keep");
    await page.locator("#update-banner").waitFor({state:"hidden",timeout:10000});
    assert.deepEqual(errors,[]);
    const legacy=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await legacy.route("**/*",r=>r.request().url().startsWith(origin)?r.continue():r.abort());
    const seed=await fs.readFile(path.join(root,"data.js"),"utf8");
    const keys=require("node:vm").runInNewContext(seed+"\nBIBLE_BOOKS.flatMap(([b,n])=>Array.from({length:n},(_,i)=>b+' '+(i+1)))");
    await legacy.addInitScript(({keys})=>{
      if(localStorage.getItem("seeded"))return;
      localStorage.setItem("seeded","yes");
      localStorage.setItem("rbc:readLog",JSON.stringify(keys.slice(0,-1).map((k,i)=>({k,t:1000+i}))));
      localStorage.setItem("rbc:pending",keys.at(-1));
      localStorage.setItem("rbc:memory",JSON.stringify({legacy:true}));
    },{keys});
    const old=await legacy.newPage(); await old.goto(origin,{waitUntil:"domcontentloaded"});
    assert.equal(await old.locator("#chapter-display").innerText(),keys.at(-1));
    await old.locator("#mark-btn").click();
    assert.notEqual(await old.locator("#chapter-display").innerText(),keys.at(-1));
    assert.match(await old.locator("#progress-text").innerText(),/0 \/ 1,189 chapters · Cycle 2/);
    await old.reload({waitUntil:"domcontentloaded"});
    await old.locator("#history summary").click();
    assert.match(await old.locator("#history-count").innerText(),/1,189/);
    assert.equal(await old.locator("#history-list time").count(),50);
    assert.equal(await old.evaluate(()=>JSON.parse(localStorage.getItem("rbc:memory")).legacy),true);
    console.log("BROWSER PASS: simple UI, hidden KJV reader, timestamped history, full-cycle migration, old-client reload and preserved state");
  } finally {
    if(browser) await browser.close();
    server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
