// The reading archive is canonical and append-only. Legacy storage remains
// intact so upgrading never erases reading, trivia, questions or memory data.
const HISTORY_KEY = "rbc:readingHistory:v1";
const LEGACY_LOG = "rbc:readLog";
const LEGACY_PENDING = "rbc:pending";
const SYNC_SECRET_KEY = "rbc:syncSecret";
const LAST_BACKUP_KEY = "rbc:lastBackupAt";
const SYNC_API = "https://api.github.com/repos/yeshuakurios/ai-bible-commentary/contents/";
const ARCHIVE_FIELDS = {
  achievements:"rbc:achievements", lifetime:"rbc:lifetime", freezes:"rbc:freezes",
  trivia:"rbc:trivia", questions:"rbc:questions", memory:"rbc:memory"
};
const ALL_KEYS = BIBLE_BOOKS.flatMap(([book, count]) => Array.from({length:count},(_,i)=>`${book} ${i+1}`));
const VALID_KEYS = new Set(ALL_KEYS);
const TOTAL_CHAPTERS = ALL_KEYS.length;
function splitKey(key) {
  const i=key.lastIndexOf(" ");
  return [key.slice(0,i),Number(key.slice(i+1))];
}
function readJSON(key, fallback=null) {
  const raw=localStorage.getItem(key);
  return raw===null ? fallback : JSON.parse(raw);
}
function validEntry(value, cycle) {
  const row=typeof value==="string"?{k:value,t:null}:value;
  if(!row || !VALID_KEYS.has(row.k)) throw new Error("Unrecognized chapter in reading history.");
  const t=row.t==null?null:row.t;
  if(t!==null && (!Number.isFinite(t) || !Number.isFinite(new Date(t).getTime()))) throw new Error("Invalid reading timestamp.");
  return {...row,k:row.k,t,cycle};
}
function migrateLegacy(log, lifetime, pending=null) {
  if(!Array.isArray(log)) throw new Error("Invalid reading history.");
  const completions=Array.isArray(lifetime?.completions)?[...lifetime.completions]:[];
  const cycle=completions.length+1;
  const state={v:1,cycle,completions,entries:log.map(row=>validEntry(row,cycle)),pending:VALID_KEYS.has(pending)?pending:null};
  return normalizeState(state);
}
function currentEntries(state) { return state.entries.filter(row=>row.cycle===state.cycle); }
function readSet(state) { return new Set(currentEntries(state).map(row=>row.k)); }
function normalizeState(raw) {
  if(!raw || raw.v!==1 || !Array.isArray(raw.entries) || !Array.isArray(raw.completions) ||
      !Number.isInteger(raw.cycle) || raw.cycle<1 || raw.cycle!==raw.completions.length+1) throw new Error("Invalid reading archive.");
  const entries=raw.entries.map(row=>{
    if(!Number.isInteger(row?.cycle)||row.cycle<1||row.cycle>raw.cycle) throw new Error("Invalid reading cycle.");
    return validEntry(row,row.cycle);
  });
  const state={v:1,cycle:raw.cycle,completions:[...raw.completions],entries,pending:VALID_KEYS.has(raw.pending)?raw.pending:null};
  let seen=readSet(state);
  if(seen.size===TOTAL_CHAPTERS) {
    state.completions.push(currentEntries(state).at(-1)?.t??null);
    state.cycle++;
    state.pending=null;
    seen=readSet(state);
  }
  const last=state.entries.at(-1)?.k;
  if(seen.has(state.pending) || (!seen.size && state.pending===last)) state.pending=null;
  return state;
}
function loadState() {
  const saved=readJSON(HISTORY_KEY);
  if(saved!==null) return normalizeState(saved);
  return migrateLegacy(readJSON(LEGACY_LOG,[]),readJSON(ARCHIVE_FIELDS.lifetime,{}),localStorage.getItem(LEGACY_PENDING));
}
// One atomic setItem keeps the archive, pending chapter and cycle consistent.
function saveState(state) { localStorage.setItem(HISTORY_KEY,JSON.stringify(state)); }
function secureRandomInt(max) {
  const range=Math.floor(4294967296/max)*max;
  const buf=new Uint32Array(1);
  do { crypto.getRandomValues(buf); } while(buf[0]>=range);
  return buf[0]%max;
}
function pickRandomUnread(state, skip=null, random=secureRandomInt) {
  const seen=readSet(state);
  const last=state.entries.at(-1)?.k;
  let choices=ALL_KEYS.filter(k=>!seen.has(k) && (seen.size>0 || k!==last));
  if(!choices.length) return null;
  if(skip && choices.length>1) choices=choices.filter(k=>k!==skip);
  return choices[random(choices.length)];
}
function selectChapter(state, skip=null, random=secureRandomInt) {
  return {...state,pending:pickRandomUnread(state,skip,random)};
}
function markRead(state, timestamp=Date.now(), random=secureRandomInt) {
  const k=state.pending;
  if(!VALID_KEYS.has(k)||readSet(state).has(k)) return state;
  const next=normalizeState({...state,entries:[...state.entries,{k,t:timestamp,cycle:state.cycle}],pending:null});
  return selectChapter(next,null,random);
}
function entryIdentity(row) { return JSON.stringify([row.cycle,row.k,row.t]); }
function containsHistory(candidate, previous) {
  if(candidate.cycle<previous.cycle) return false;
  const counts=new Map();
  for(const row of candidate.entries) counts.set(entryIdentity(row),(counts.get(entryIdentity(row))||0)+1);
  for(const row of previous.entries) {
    const key=entryIdentity(row), count=counts.get(key)||0;
    if(!count) return false;
    counts.set(key,count-1);
  }
  return true;
}
function stateFromBackup(payload) {
  if(!payload||typeof payload!=="object") throw new Error("Invalid backup.");
  if(payload.readingHistory) return normalizeState(payload.readingHistory);
  return migrateLegacy(payload.log,payload.lifetime);
}
function buildBackupPayload(state) {
  const payload={v:6,readingHistory:state,log:currentEntries(state).map(({cycle,...row})=>row)};
  for(const [field,key] of Object.entries(ARCHIVE_FIELDS)) {
    const value=readJSON(key);
    if(value!==null) payload[field]=value;
  }
  payload.lifetime={...(payload.lifetime||{}),completions:state.completions};
  return payload;
}
function toBase64(str) {
  const bytes=new TextEncoder().encode(str);
  let binary="";
  for(let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
}
function fromBase64(str) {return new TextDecoder().decode(Uint8Array.from(atob(str),c=>c.charCodeAt(0)));}
function githubHeaders(token) {return {Authorization:`Bearer ${token}`,Accept:"application/vnd.github+json"};}
async function getCloud(path, token) {
  const res=await fetch(SYNC_API+path,{headers:githubHeaders(token),cache:"no-store"});
  if(res.status===404) return {sha:null,payload:null};
  if(!res.ok) throw new Error(`GitHub ${res.status}`);
  const data=await res.json();
  return {sha:data.sha,payload:JSON.parse(fromBase64(data.content.replace(/\s/g,"")))};
}
async function putCloud(path,token,sha,payload,message) {
  const res=await fetch(SYNC_API+path,{method:"PUT",headers:{...githubHeaders(token),"Content-Type":"application/json"},
    body:JSON.stringify({message,content:toBase64(JSON.stringify(payload)),...(sha?{sha}:{})})});
  if(!res.ok) throw new Error(`GitHub ${res.status}`);
}
function localDateKey(date) {
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
}

let state=null;
let readerToken=0;
let historyLimit=50;
let syncChain=Promise.resolve();
const el=id=>document.getElementById(id);
const status=(id,text)=>{el(id).textContent=text;};
function readingMessage(text) {status("reading-status",text);el("reading-status").hidden=!text;}

function bookSlug(book) {return book.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
const kjvCache=new Map();
async function loadKjv(book,chapter) {
  const slug=bookSlug(book);
  if(!kjvCache.has(slug)) {
    const promise=fetch(`kjv/${slug}.json`).then(res=>{if(!res.ok)throw Error("Chapter unavailable");return res.json();});
    promise.catch(()=>kjvCache.delete(slug));
    kjvCache.set(slug,promise);
  }
  const data=await kjvCache.get(slug);
  if(!Array.isArray(data.chapters?.[chapter-1])) throw Error("Chapter unavailable");
  return data.chapters[chapter-1];
}
let readerKey=null;
async function renderReader(pending) {
  el("reader").hidden=!pending;
  if(readerKey===pending) return;
  readerKey=pending;
  const token=++readerToken;
  const out=el("reader-text");
  out.replaceChildren();
  if(!pending) return;
  status("reader-summary",`Read ${pending} · KJV`);
  out.textContent="Loading chapter…";
  try {
    const verses=await loadKjv(...splitKey(pending));
    if(token!==readerToken)return;
    const fragment=document.createDocumentFragment();
    verses.forEach((raw,index)=>{
      const p=document.createElement("p"),n=document.createElement("sup");
      n.textContent=String(index+1)+" ";
      p.append(n,document.createTextNode(raw.replace(/^#\s*/,"").replace(/[\[\]]/g,"")));
      fragment.append(p);
    });
    out.replaceChildren(fragment);
  } catch {
    if(token===readerToken)out.textContent="Chapter text unavailable offline. Your chapter and reading progress are still saved.";
  }
}
function renderBookSynopsis(pending) {
  const fields = document.getElementById("book-overview-fields");
  const note = document.getElementById("book-overview-note");
  const book = pending ? splitKey(pending)[0] : "";
  const info = book && typeof BOOK_SYNOPSIS === "object" && BOOK_SYNOPSIS
    ? BOOK_SYNOPSIS[book] : null;
  document.getElementById("book-overview-title").textContent = book
    ? `Book overview: ${book}` : "Book overview";
  const values = [
    ["authors", Array.isArray(info?.authors) ? info.authors.join(", ") : ""],
    ["date", info?.date || ""],
    ["ideas", info?.ideas || ""],
    ["purpose", info?.purpose || ""],
  ];
  for (const [field, value] of values) {
    document.getElementById(`book-overview-${field}`).textContent = value;
  }
  fields.hidden = !info;
  note.hidden = Boolean(info);
  note.textContent = book ? "Book overview unavailable. Reload the app to try again."
    : "Choose a chapter to see its book's background.";
}

function render() {
  if(!state) return;
  const pending=state.pending;
  status("chapter-display",pending||"Ready when you are");
  el("get-btn").hidden=Boolean(pending);
  el("action-row").hidden=!pending;
  renderBookSynopsis(pending);
  renderReader(pending);
  const count=readSet(state).size;
  status("progress-text",`${count.toLocaleString()} / ${TOTAL_CHAPTERS.toLocaleString()} chapters · Cycle ${state.cycle}`);
  el("progress-bar").max=TOTAL_CHAPTERS;
  el("progress-bar").value=count;
  status("lifetime-text",`${state.completions.length} full Bible read-throughs completed`);
  renderHistory();
}
function renderHistory() {
  const list=el("history-list");
  list.replaceChildren();
  status("history-count",`(${state.entries.length.toLocaleString()})`);
  const missing=state.completions.length-new Set(state.entries.filter(e=>e.cycle<state.cycle).map(e=>e.cycle)).size;
  el("history-note").hidden=missing<=0;
  if(missing>0)status("history-note","Earlier completed cycles are counted, but individual entries weren't retained by the previous app.");
  for(const row of state.entries.slice(-historyLimit).reverse()) {
    const item=document.createElement("li");
    const ref=document.createElement("strong");
    ref.textContent=row.k;
    const date=document.createElement("span");
    if(row.t===null) date.textContent=`Date not recorded · Cycle ${row.cycle}`;
    else {
      const time=document.createElement("time");
      time.dateTime=new Date(row.t).toISOString();time.textContent=new Date(row.t).toLocaleString();
      date.append(time,document.createTextNode(` · Cycle ${row.cycle}`));
    }
    item.append(ref,date);list.append(item);
  }
  if(!state.entries.length) {const item=document.createElement("li");item.textContent="No chapters logged yet.";list.append(item);}
  el("history-more").hidden=state.entries.length<=historyLimit;
}
function commit(next) {
  try {
    saveState(next);
    state=next;
    el("get-btn").disabled=false;
    render();
    return true;
  } catch {
    readingMessage("Reading history could not be saved. Keep this page open and try again.");
    return false;
  }
}
function handleGet() {
  if(!state || state.pending)return;
  try {
    const latest=loadState();
    if(commit(latest.pending?latest:selectChapter(latest)))readingMessage("");
  } catch {readingMessage("Reading history could not be loaded. Restore a backup before continuing.");}
}
function handleSkip() {
  if(!state?.pending)return;
  try {
    const latest=loadState();
    if(latest.pending!==state.pending){state=latest;render();return;}
    if(commit(selectChapter(latest,latest.pending)))readingMessage("");
  } catch {readingMessage("Reading history could not be loaded.");}
}
function handleMark() {
  if(!state?.pending)return;
  try {
    const latest=loadState();
    if(latest.pending!==state.pending){state=latest;render();return;}
    const k=latest.pending, t=Date.now();
    const next=markRead(latest,t);
    if(next===latest)return;
    if(commit(next)) {
      readingMessage(next.cycle>latest.cycle?"Bible complete! Your history is saved. A new cycle has begun.":`${k} logged as read.`);
      scheduleCloud(k,t,next);
    }
  } catch {readingMessage("Reading history could not be loaded. Your chapter was not marked.");}
}
function token() {return localStorage.getItem(SYNC_SECRET_KEY);}
function renderCloudStatus() {
  const at=Number(localStorage.getItem(LAST_BACKUP_KEY));
  status("cloud-status",!token()?"Private sync is off.":at?`Last backup: ${new Date(at).toLocaleString()}`:"Private sync is on.");
}
function handleSyncSave() {
  const key=el("sync-secret-input").value.trim();
  if(key)localStorage.setItem(SYNC_SECRET_KEY,key);else localStorage.removeItem(SYNC_SECRET_KEY);
  el("sync-secret-input").value="";
  status("sync-status",key?"Sync key saved on this device.":"Sync key cleared.");
  renderCloudStatus();
}
function scheduleCloud(k,t,snapshot) {
  const key=token();
  if(!key)return;
  syncChain=syncChain.then(async()=>{
    if(token()!==key)return;
    // The existing reading-log endpoint stays compatible with the private
    // commentary pipeline. Writes are serialized and conflicts fail safely.
    try {
      const {sha,payload}=await getCloud("reading-log.json",key);
      if(payload!==null&&!Array.isArray(payload)) throw Error("Invalid remote log");
      const log=payload||[];
      if(!log.some(row=>row.k===k&&row.t===t)) {
        await putCloud("reading-log.json",key,sha,[...log,{k,t,date:localDateKey(new Date(t))}],`Log read: ${k}`);
      }
    } catch {status("cloud-status","Reading log sync failed. Your local history is saved.");}
    try {
      const {sha,payload}=await getCloud("app-backup.json",key);
      if(payload && !containsHistory(snapshot,stateFromBackup(payload))) {
        status("cloud-status","Cloud backup contains other history. It was not overwritten.");return;
      }
      const local=buildBackupPayload(snapshot);
      // Retain any older archived feature data held only in the cloud.
      await putCloud("app-backup.json",key,sha,{...local,...payload,v:6,readingHistory:snapshot,log:local.log,lifetime:{...(payload?.lifetime||local.lifetime),completions:snapshot.completions}},"Back up reading history");
      localStorage.setItem(LAST_BACKUP_KEY,String(Date.now()));
      renderCloudStatus();
    } catch {status("cloud-status","Cloud backup failed. Your local history is saved.");}
  }).catch(()=>{status("cloud-status","Private sync failed. Your local history is saved.");});
}
function restorePayload(payload,statusId) {
  try {
    const candidate=stateFromBackup(payload);
    if(state && !containsHistory(candidate,state)) throw Error("This backup would discard recorded chapters. Current history was kept.");
    // The old features are archived, not erased. Only fill fields missing
    // locally, and do not replace the existing sync token.
    if(!commit(candidate))throw Error("Could not save restored history.");
    for(const [field,key] of Object.entries(ARCHIVE_FIELDS)) {
      if(payload[field]!==undefined && localStorage.getItem(key)===null) {
        localStorage.setItem(key,JSON.stringify(payload[field]));
      }
    }
    status(statusId,"Reading history restored.");
  } catch(e) {status(statusId,e.message||"Invalid backup. Current history was kept.");}
}
async function handleBackup() {
  if(!state)return;
  const field=el("backup-output");
  field.value=toBase64(JSON.stringify(buildBackupPayload(state)));
  field.hidden=false;field.select();
  try {await navigator.clipboard.writeText(field.value);status("backup-status","Backup copied. Keep it somewhere safe.");}
  catch {status("backup-status","Select and copy the backup code below.");}
}
function handleRestore() {
  try {restorePayload(JSON.parse(fromBase64(el("restore-input").value.trim())),"backup-status");}
  catch {status("backup-status","Invalid backup code. Current history was kept.");}
}
async function handleCloudRestore() {
  const key=token();
  if(!key){status("cloud-status","Save your sync key first.");return;}
  status("cloud-status","Checking cloud backup…");
  try {
    const {payload}=await getCloud("app-backup.json",key);
    if(!payload){status("cloud-status","No cloud backup found.");return;}
    restorePayload(payload,"cloud-status");
  } catch {status("cloud-status","Cloud backup could not be loaded. Current history was kept.");}
}
async function checkCloudOnLoad() {
  const key=token();
  if(!key||!state||state.entries.length||state.completions.length)return;
  try {
    const {payload}=await getCloud("app-backup.json",key);
    if(!payload)return;
    const remote=stateFromBackup(payload);
    if((remote.entries.length||remote.completions.length) && state.entries.length===0 && state.completions.length===0) {
      readingMessage("A cloud reading backup is available. Open Backup & sync to restore it before reading.");
    }
  } catch {}
}
function initialize() {
  try {state=loadState();saveState(state);render();}
  catch {
    readingMessage("Your saved history could not be loaded. It has not been erased. Restore a valid backup to continue.");
    el("get-btn").disabled=true;
  }
  renderCloudStatus();
  checkCloudOnLoad();
  if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{});
}
for(const [id,handler] of Object.entries({"get-btn":handleGet,"mark-btn":handleMark,"mark-btn-2":handleMark,
  "skip-btn":handleSkip,"backup-btn":handleBackup,"restore-btn":handleRestore,"sync-save-btn":handleSyncSave,"cloud-restore-btn":handleCloudRestore}))el(id).addEventListener("click",handler);
el("history-more").addEventListener("click",()=>{historyLimit+=50;renderHistory();});
window.addEventListener("storage",e=>{if(e.key===HISTORY_KEY){
  try{state=loadState();render();}catch{readingMessage("Reading history could not be loaded.");}
}});
initialize();
