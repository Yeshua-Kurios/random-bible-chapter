import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const read = name => fs.readFileSync(new URL(name, import.meta.url), "utf8");
const app = read("app.js");
const html = read("index.html");
const css = read("style.css");
const tick = async () => { await new Promise(resolve => setImmediate(resolve)); };

function synopsisFixture(withData=true) {
  const ids = ["title","note","fields","authors","date","ideas","purpose"];
  const nodes = Object.fromEntries(ids.map(id => ["book-overview-"+id,{textContent:"",hidden:false}]));
  const ctx = vm.createContext({
    document:{getElementById:id=>nodes[id]},
    splitKey:key=>[key.substring(0,key.lastIndexOf(" ")), Number(key.split(" ").at(-1))],
  });
  if (withData) vm.runInContext(read("synopsis-nt.js")+"\n"+read("synopsis.js"),ctx);
  const start=app.indexOf("function renderBookSynopsis("), end=app.indexOf("function render() {");
  assert.ok(start>=0 && end>start,"Dedicated synopsis rendering is required");
  vm.runInContext(app.slice(start,end),ctx);
  return {nodes,render:key=>{ctx.pending=key;vm.runInContext("renderBookSynopsis(pending)",ctx);}};
}

test("book overview visibly renders all four fields, updates and has safe empty state",()=>{
  assert.match(html,/id="book-overview"[^>]*aria-labelledby="book-overview-title"/);
  for (const label of ["Authorship candidates","Approximate composition","Key ideas","Why it was written"]) assert.ok(html.includes(label));
  assert.match(app,/renderBookSynopsis\(pending\);/);
  const {nodes,render}=synopsisFixture();
  render("Genesis 1");
  assert.equal(nodes["book-overview-title"].textContent,"Book overview: Genesis");
  assert.equal(nodes["book-overview-fields"].hidden,false);
  assert.match(nodes["book-overview-authors"].textContent,/Moses/);
  for(const field of ["date","ideas","purpose"]) assert.ok(nodes["book-overview-"+field].textContent.length>5);
  const original=nodes["book-overview-ideas"].textContent;
  render("Hebrews 13");
  assert.notEqual(nodes["book-overview-ideas"].textContent,original);
  assert.equal(nodes["book-overview-title"].textContent,"Book overview: Hebrews");
  render(null);
  assert.equal(nodes["book-overview-fields"].hidden,true);
  assert.equal(nodes["book-overview-note"].hidden,false);
  assert.equal(nodes["book-overview-authors"].textContent,"");
  const unavailable=synopsisFixture(false);
  assert.doesNotThrow(()=>unavailable.render("Genesis 1"));
  assert.match(unavailable.nodes["book-overview-note"].textContent,/unavailable/);
});

function eventTarget(extra={}) {
  const callbacks={};
  return {...extra,addEventListener(name,fn){(callbacks[name]??=[]).push(fn)},fire(name,event={}){for(const fn of callbacks[name]||[])fn(event)}};
}

function updateFixture(next="old") {
  const nodes=Object.fromEntries(["update-banner","update-reload","reload-app","reload-top","build-label"].map(id=>[id,eventTarget({hidden:true,dataset:{},textContent:"",disabled:false})]));
  let reloads=0,updates=0,posted=[],checkCount=0;
  const timer=[];
  const registration=eventTarget({waiting:null,installing:null,update:async()=>{updates++}});
  const sw=eventTarget({controller:{},register:async(url,options)=>{assert.equal(url,"sw.js");assert.equal(options.updateViaCache,"none");return registration}});
  const document=eventTarget({querySelector:()=>({content:"old"}),getElementById:id=>nodes[id],visibilityState:"visible",body:{classList:{add(){},remove(){}}}});
  const window=eventTarget();
  const ctx=vm.createContext({
    document,window,navigator:{serviceWorker:sw},location:{protocol:"https:",href:"https://example.org/",reload(){reloads++}},
    fetch:async url=>{if(String(url).startsWith("version.json")){checkCount++;return {ok:true,json:async()=>({build:next})}}return {ok:true}},
    setTimeout:fn=>{timer.push(fn);return 1},setInterval:()=>1,
    Date,
  });
  vm.runInContext(read("pwa-update.js"),ctx);
  return {nodes,document,window,registration,sw,posted,stats:()=>({reloads,updates,checkCount}),setBuild:v=>{next=v},wait:()=>tick(),
    offerWorker:()=>{const worker=eventTarget({postMessage:m=>posted.push(m.type)});registration.installing=worker;registration.fire("updatefound");registration.installing=null;registration.waiting=worker;worker.fire("statechange")}};
}
test("an older foreground client gets a top banner on a new deployed build; no forced reload",async()=>{
  assert.ok(html.indexOf('id="update-banner"')<html.indexOf("<main>"),"Fixed banner must be outside transformed main");
  assert.match(css,/\.update-banner\s*\{[^}]*position:\s*fixed;[^}]*top:/s);
  assert.ok(html.indexOf('pwa-update.js?v=__BUILD__')<html.indexOf('app.js?v=__BUILD__'));
  const f=updateFixture("old");await f.wait();
  assert.equal(f.nodes["update-banner"].hidden,true);
  f.setBuild("new");f.document.fire("visibilitychange");await f.wait();
  assert.equal(f.nodes["update-banner"].hidden,false);
  assert.equal(f.nodes["update-banner"].dataset.build,"new");
  assert.equal(f.stats().reloads,0);
  f.nodes["update-reload"].fire("click");await f.wait();
  assert.equal(f.stats().reloads,1);
});
test("waiting service worker displays reload; skip waiting only on explicit tap",async()=>{
  const f=updateFixture("new");await f.wait();
  f.offerWorker();
  assert.equal(f.nodes["update-banner"].hidden,false);
  assert.equal(f.stats().reloads,0);assert.deepEqual(f.posted,[]);
  f.nodes["update-reload"].fire("click");await f.wait();
  assert.deepEqual(f.posted,["SKIP_WAITING"]);
  f.sw.fire("controllerchange");
  assert.equal(f.stats().reloads,1);
});
test("service worker installs a coherent versioned shell and bypasses build polling",async()=>{
  const handlers={};let cachedUrls=[],skipped=0,rootCached=false;
  const ROOT="https://example.org/random-bible-chapter/";
  const cache={addAll:async requests=>{cachedUrls=requests.map(r=>r.url)},put:async(url)=>{rootCached=url===ROOT},match:async()=>undefined};
  const self={location:{href:ROOT+"sw.js",origin:"https://example.org"},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:()=>skipped++,clients:{claim:async()=>{}}};
  const ctx=vm.createContext({self,URL,Request,Response,caches:{open:async()=>cache,keys:async()=>[]},fetch:async()=>new Response('<meta name="build" content="__BUILD__">')});
  vm.runInContext(read("sw.js"),ctx);
  let task;handlers.install({waitUntil:p=>task=p});await task;
  assert.equal(rootCached,true);
  for(const name of ["pwa-update.js","synopsis.js","synopsis-nt.js","app.js","style.css"]) assert.ok(cachedUrls.includes(ROOT+name+"?v=__BUILD__"));
  assert.equal(skipped,0);
  let intercepted=false;
  handlers.fetch({request:{url:ROOT+"version.json?t=1",method:"GET"},respondWith(){intercepted=true}});
  assert.equal(intercepted,false);
  handlers.message({data:{type:"SKIP_WAITING"}});assert.equal(skipped,1);
});

function historyFixture(initial={}) {
  const data=new Map(Object.entries(initial));
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};
  const ctx=vm.createContext({localStorage,Date,TextEncoder,TextDecoder,Uint8Array,btoa,atob});
  assert.ok(app.includes("let state=null;"),"Dedicated reading archive core missing");
  vm.runInContext(read("data.js")+"\n"+app.slice(0,app.indexOf("let state=null;")),ctx);
  return {data,run:code=>vm.runInContext(code,ctx),ctx};
}
test("simplified reading screen has no extra activities or destructive reset",()=>{
  for(const id of ["questions","memory","kjv27-progress","trivia-start","level-badge","streak-chip","chapter-map","notes-toggle","reset-btn","llm-usage"]) {
    assert.ok(!html.includes(`id="${id}"`),`Unexpected legacy UI: ${id}`);
  }
  for(const id of ["get-btn","mark-btn","skip-btn","book-overview","history","progress-bar","backup"]) assert.ok(html.includes(`id="${id}"`));
  assert.ok(!html.includes('src="memory.js')&&!html.includes('src="trivia.js'));
});
test("legacy readings, timestamps, pending chapter, and unrelated stored data migrate without deletion",()=>{
  const old=JSON.stringify([{k:"Genesis 1",t:123,xp:10},"Exodus 1"]);
  const memory=JSON.stringify({cards:{existing:1}});
  const f=historyFixture({"rbc:readLog":old,"rbc:pending":"John 1","rbc:memory":memory,"rbc:lifetime":JSON.stringify({bankedXp:50,completions:[42]})});
  assert.equal(f.run("loadState().cycle"),2);
  assert.equal(f.run("loadState().pending"),"John 1");
  assert.equal(f.run("loadState().entries[0].t"),123);
  assert.equal(f.run("loadState().entries[1].t"),null);
  f.run("saveState(loadState())");
  assert.equal(f.data.get("rbc:readLog"),old);
  assert.equal(f.data.get("rbc:memory"),memory);
  assert.equal(f.run("buildBackupPayload(loadState()).memory.cards.existing"),1);
  assert.equal(f.run("loadState().entries.length"),2);
});
test("all 1189 chapters read exactly once, full history retained and no immediate cycle repeat",()=>{
  const f=historyFixture();
  f.run(`var s=selectChapter(loadState(),null,()=>0), keys=[];
    for(let i=0;i<TOTAL_CHAPTERS;i++){ keys.push(s.pending); s=markRead(s,1000+i,()=>0); }
    saveState(s);`);
  assert.equal(f.run("new Set(keys).size"),1189);
  assert.equal(f.run("s.cycle"),2);
  assert.equal(f.run("s.entries.length"),1189);
  assert.equal(f.run("s.entries.at(-1).t"),2188);
  assert.equal(f.run("currentEntries(s).length"),0);
  assert.notEqual(f.run("s.pending"),f.run("keys.at(-1)"));
  assert.equal(f.run("loadState().entries.length"),1189);
  f.run("s=markRead(loadState(),9999,()=>0);saveState(s)");
  assert.equal(f.run("loadState().entries.length"),1190);
  assert.equal(f.run("loadState().entries.at(-1).cycle"),2);
  assert.equal(f.run("loadState().entries.at(-1).t"),9999);
  assert.equal(f.run("readSet(loadState()).size"),1);
});
test("random selection includes first and last unread options, excluding only skipped or completed chapters",()=>{
  const f=historyFixture();
  assert.equal(f.run("pickRandomUnread(loadState(),null,()=>0)"),"Genesis 1");
  assert.equal(f.run("pickRandomUnread(loadState(),null,n=>n-1)"),"Revelation 22");
  f.run("var s=selectChapter(loadState(),null,()=>0);s=markRead(s,10,()=>0)");
  assert.equal(f.run("s.pending"),"Genesis 2");
  assert.equal(f.run("selectChapter(s,s.pending,()=>0).pending"),"Genesis 3");
  assert.equal(f.run("selectChapter(s,s.pending,()=>0).entries.length"),1);
});
test("backups retain full archive and reject older or divergent history",()=>{
  const f=historyFixture();
  f.run("var s=selectChapter(loadState(),null,()=>0);s=markRead(s,123,()=>0);var payload=buildBackupPayload(s);");
  assert.equal(f.run("stateFromBackup(payload).entries[0].k"),"Genesis 1");
  assert.equal(f.run("containsHistory(stateFromBackup(payload),s)"),true);
  assert.equal(f.run("containsHistory(loadState(),s)"),false);
  assert.equal(f.run("containsHistory(migrateLegacy([{k:'John 1',t:123}],{}),s)"),false);
  assert.equal(f.run("stateFromBackup({log:['John 1'],lifetime:{completions:[]}}).entries[0].t"),null);
});
