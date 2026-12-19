// Both placeholders are replaced from the final site files by the build.
'use strict';
const VERSION = '1bbdcc826fad5fe4';
const FILES = {"offline-editor.html":{"size":1299341,"sha256":"24dc987b5a23be192685ef3d32a248b1b1e81ca06a3d7ac1cc4cdbae3b31059d"},"manifest.webmanifest":{"size":635,"sha256":"689a4ec7a597ce9ba46ad5835bd879ab91a6ba2f95501e7a8ce1e94e714cd9c8"},"icon-192.png":{"size":3978,"sha256":"5c560ea297ef6417be6af2d3de57dcfeafbefe798ba0b122247bc922df2993ca"},"icon-512.png":{"size":11149,"sha256":"70fbd950e0846bd415d2b3b1275fdde92ff6d973f5761e8ee140b00701b1c646"},"icon-maskable.png":{"size":11567,"sha256":"ed3d652de79469b772ddcf9e5d52b67060741b55036e784efcf008633b148fd8"},"apple-touch-icon.png":{"size":4556,"sha256":"ee017594220bd77f8662ec6624bede08d86dbb6674efb4125740dd33122567d9"},"kai.ttf":{"size":5857936,"sha256":"242de97f86bbf8e46f7c7662bef9f0b4937dfce73a9131e1d14b717cc95f686d"},"kai.woff2":{"size":3250308,"sha256":"95a1a8cee34c41796b4a18bf4dc3329ead3f6393c971762058c9b4ad22db2ffc"},"liujian.ttf":{"size":4941300,"sha256":"45d1ab547373a41a7015d7256547a11cebb4db65bfea1b5d75b0251b2dce4b55"},"liujian.woff2":{"size":2340332,"sha256":"56c7cd446744b0b2d2f352e2fc9d600350346b523780a1e07f71a803a36f8724"},"longcang.ttf":{"size":5151676,"sha256":"ed221881bb38aea397e0a27b1cf1aea018fdaee697de67fc37288332b74a73ae"},"longcang.woff2":{"size":2945080,"sha256":"694a58f9728038f3a3249ddff9fbab379796238df0c8acc49104dd6fd2b8c62b"},"pixel.ttf":{"size":7316996,"sha256":"7e93fedda2c55bb37badb2262aaf43b08e3cb5976a0e3de2d90986ce59fe902e"},"pixel.woff2":{"size":958664,"sha256":"36af87a9bfee40173d7eff551558f02258a98304b1ec74dab4773e9931682fc7"},"round.ttf":{"size":1514968,"sha256":"1cb740d8897f0f890f324608787a4b7ba434fce5139db3efe94f2633a736bf31"},"round.woff2":{"size":871484,"sha256":"904dc5cbaa9b4906115f59c9b2432d0966ad94f28bd7b3c78deb97733ba62068"},"sans-400.ttf":{"size":10595876,"sha256":"763b21e1dd3352bda26ffb81061b49c404f359731500a3270b64b9d95d6951b9"},"sans-700.ttf":{"size":10585400,"sha256":"b30157bb8191c4ac36e5a51ce5a6763a92c9e506f184318962423d47e5c93514"},"sans.woff2":{"size":7781924,"sha256":"00b5ebc472f53f5ed3ded69572b1561e3a8871b9ce63e2223160d9a4e5a5f1e9"},"serif-1.bin":{"size":13000000,"sha256":"4783d9ce3f6345fde9630dfb2fec69374bc3a493e869c8186167a098ea3ff241"},"serif-2.bin":{"size":12125512,"sha256":"282a5a2a52dfff3cddd076e3c73912058fe3233863784f01ab76a52c654058eb"},"serif.woff2":{"size":11032372,"sha256":"692ae76a6e144a999e8586e9d974b8d575a663f3ba861132f0f312bc29900fd2"},"xiaowei.ttf":{"size":8313972,"sha256":"cbe3d7f2416e3d59175d4147c432d5c4c3cd677a438ec4ececfd42a18f55c785"},"xiaowei.woff2":{"size":2469112,"sha256":"42bab768d0c9451be8e51bb5170b779fc19ae80731a3fa63a2845f63b665b8ee"},"zhimang.ttf":{"size":4052868,"sha256":"e1f4d3ff1f91533c6909e88a51f77a0924d62eea1383314b0f5d30d2f4406278"},"zhimang.woff2":{"size":2300720,"sha256":"d8ae6a7f291fbaeda78ea6e7dde4459d5b3f9fe30d4e850afe5ea04225fa220a"},"FONT-LICENSES.txt":{"size":58942,"sha256":"179db9a2fb8ebab0ad9642d877efe34dee81a819fd4eceb077435a65a4c4f7da"}};
const BASE = self.registration.scope;
const PREFIX = 'pimopi:' + BASE + ':';
const CORE = PREFIX + 'core:' + VERSION;
// Content-addressed fonts survive an app update without a second 100+ MB copy.
const ASSETS = PREFIX + 'assets';
const groups = {core:[],fonts:[],psd:[]};
const routes = new Map([[BASE,'index.html'],[new URL('index.html',BASE).href,'index.html']]);
const manifest = new Map();
for (const [name,info] of Object.entries(FILES)) {
  const url = new URL(name,BASE).href;
  const group = name.endsWith('.woff2') ? 'fonts' :
    /\.(ttf|bin)$/.test(name) || name==='FONT-LICENSES.txt' ? 'psd' : 'core';
  const cache = group==='core' ? CORE : ASSETS;
  const key = cache===CORE ? url : url+'?sha256='+info.sha256;
  groups[group].push(name);
  routes.set(url,name);
  manifest.set(name,{...info,url,key,cache,group});
}
const jobs = new Map(), batches = new Map(), failures = new Set();
const restarting = new Set();
const stalledAfter = 15000;
const offlineEditor = 'offline-editor.html';

function route(url) {
  const u = new URL(url);
  return routes.get(u.origin+u.pathname);
}
function isEditor(client) {
  return client?.type==='window' && route(client.url)==='index.html';
}
async function inventory(cacheName) {
  const cache = await caches.open(cacheName);
  return (await cache.keys()).map(request=>request.url);
}
async function status() {
  const keys = new Set((await Promise.all([inventory(CORE),inventory(ASSETS)])).flat());
  const result = {type:'PIMOPI_STATUS',version:VERSION};
  for (const [id,names] of Object.entries(groups)) {
    const group = result[id] = {
      busy:batches.has(id),total:names.length,done:0,size:0,bytes:0,
      failed:[],current:[],receiving:0,stalled:[]
    };
    for (const name of names) {
      const {key,size} = manifest.get(name);
      group.size += size;
      if (keys.has(key)) {
        group.done++;
        group.bytes += size;
      } else if (jobs.has(name)) {
        const job = jobs.get(name);
        group.current.push(name);
        group.receiving += Math.min(size,job.received);
        if (Date.now()-job.lastActivity>=stalledAfter) group.stalled.push(name);
      }
      else if (failures.has(name)) group.failed.push(name);
    }
    group.ready = group.done===group.total;
  }
  return result;
}
async function report(target) {
  const data = await status().catch(()=>({type:'PIMOPI_STATUS',version:VERSION,error:'storage'}));
  const recipients = target ? [target] :
    (await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(isEditor);
  for (const client of recipients) {
    try { client.postMessage(data) } catch { /* The window may have closed. */ }
  }
}

async function verified(file,bytes) {
  if (!(bytes instanceof ArrayBuffer) || bytes.byteLength!==file.size) throw Error('Incomplete file');
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if (Array.from(hash,v=>v.toString(16).padStart(2,'0')).join('')!==file.sha256)
    throw Error('Different build');
  return bytes;
}
async function readFile(file,job,reload) {
  // Pages can briefly serve an old index.html together with a new worker.
  // A digest mismatch gets one versioned request, never an unverified cache entry.
  const url = reload ? file.url+'?v='+file.sha256 : file.url;
  const {controller}=job;
  let timer;
  function activity(received) {
    job.lastActivity=Date.now();
    job.received=received;
    clearTimeout(timer);
    timer=setTimeout(()=>controller.abort(),35000);
  }
  activity(0);
  try {
    const r = await fetch(url,{
      credentials:'omit',mode:'same-origin',redirect:'error',
      cache:reload?'reload':'default',signal:controller.signal
    });
    if (r.status!==200) throw Error('Unavailable file');
    let buffer;
    if (r.body?.getReader) {
      const reader=r.body.getReader();
      const data=new Uint8Array(file.size);
      let offset=0;
      try {
        while (true) {
          const {done,value}=await reader.read();
          if (done) break;
          if (offset+value.length>file.size) throw Error('Unexpected file size');
          data.set(value,offset);
          offset+=value.length;
          if(value.length)activity(offset);
        }
      } finally {
        reader.cancel().catch(()=>{});
        reader.releaseLock();
      }
      if (offset!==file.size) throw Error('Incomplete file');
      buffer=data.buffer;
    } else {
      buffer=await r.arrayBuffer();
      activity(buffer.byteLength);
    }
    const bytes = await verified(file,buffer);
    return {bytes,type:r.headers.get('Content-Type') || 'application/octet-stream'};
  } finally { clearTimeout(timer) }
}
function response(data) {
  // Rebuild from decoded bytes. In particular, don't retain gzip headers.
  return new Response(data.bytes,{headers:{
    'Content-Type':data.type,'Content-Length':String(data.bytes.byteLength)
  }});
}
async function cached(file) {
  try { return await caches.match(file.key,{cacheName:file.cache}) }
  catch { return undefined }
}
async function save(file,data) {
  const cache = await caches.open(file.cache);
  await cache.put(file.key,response(data));
}
async function serveEditor(request) {
  // Offline startup uses a small shell and the font files already stored on
  // the device. Online visits to an unprepared device receive the inline fonts.
  const shell = await cached(manifest.get(offlineEditor));
  if (shell) {
    const assets = new Set(await inventory(ASSETS).catch(()=>[]));
    if (groups.fonts.every(name=>assets.has(manifest.get(name).key))) return shell;
  }
  try {
    const latest=await fetch(request);
    return latest.ok || !shell ? latest : shell;
  }
  catch (error) {
    if (shell) return shell;
    throw error;
  }
}
function startJob(name,retry) {
  const old = jobs.get(name);
  if (old && !retry) return old;
  const file = manifest.get(name);
  const job = {controller:new AbortController(),received:0,lastActivity:Date.now()};
  jobs.set(name,job);
  failures.delete(name);
  // 'reload' from the editor's retry button must break an outstanding request.
  old?.controller.abort();
  job.data = readFile(file,job,retry).catch(error=>{
    if (job.controller.signal.aborted || retry || self.navigator.onLine===false) throw error;
    return readFile(file,job,true);
  });
  job.saved = job.data.then(data=>save(file,data)).catch(async error=>{
    if (jobs.get(name)===job && !await cached(file)) failures.add(name);
    throw error;
  }).finally(()=>{
    if (jobs.get(name)===job) jobs.delete(name);
  });
  return job;
}

async function prepare(group) {
  const queue = [...groups[group]];
  for (const name of queue) failures.delete(name);
  async function next() {
    while (queue.length) {
      const name = queue.shift();
      if (await cached(manifest.get(name))) continue;
      const job = startJob(name,false);
      // Keep progress committed one file at a time across iOS suspension.
      // A batch may join a normal fetch, or the editor may supersede it.
      const done = job.saved.catch(()=>{});
      if (group!=='core') await report();
      await done;
      const replacement = jobs.get(name);
      if (replacement) await replacement.saved.catch(()=>{});
      if (group!=='core') await report();
    }
  }
  await Promise.all(Array.from({length:group==='core'?queue.length:2},next));
}
function batch(group) {
  if (!batches.has(group)) {
    const task = prepare(group).finally(async()=>{
      batches.delete(group);
      await report();
    });
    batches.set(group,task);
  }
  return batches.get(group);
}
async function retryBatch(group) {
  if (restarting.has(group)) return;
  restarting.add(group);
  try {
    for(const name of groups[group]){
      const job=jobs.get(name);
      if(job && Date.now()-job.lastActivity>=stalledAfter) {
        startJob(name,true).saved.catch(()=>{});
      }
    }
    const pending=batches.get(group);
    if(pending)await pending;
    await batch(group);
  } finally { restarting.delete(group); }
}

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    await prepare('core');
    if (!(await status()).core.ready) throw Error('Incomplete PIMOPI update');
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await self.clients.claim();
    const old = (await caches.keys()).filter(k=>k.startsWith(PREFIX+'core:') && k!==CORE);
    await Promise.all(old.map(k=>caches.delete(k)));
    const keep = new Set(Array.from(manifest.values(),item=>item.key));
    const assets = await caches.open(ASSETS);
    for (const key of await assets.keys()) if (!keep.has(key.url)) await assets.delete(key);
    await report();
  })());
});

self.addEventListener('fetch',event=>{
  const request = event.request;
  if (request.method!=='GET' || request.headers.has('range') || request.headers.has('authorization')) return;
  const name = route(request.url);
  if (name==='index.html') {
    event.respondWith(serveEditor(request));
    return;
  }
  const file = manifest.get(name);
  if (!file) return;
  const lookup = cached(file).then(hit=>hit ? {hit} :
    startJob(name,file.group==='fonts' && request.cache==='reload'));
  // Never make canvas rendering depend on a successful disk write.
  event.respondWith(lookup.then(job=>job.hit || job.data.then(response)).catch(()=>Response.error()));
  event.waitUntil(lookup.then(async job=>{
    if (!job.hit) {
      await job.saved.catch(()=>{});
      await report();
    }
  }));
});

self.addEventListener('message',event=>{
  if (!isEditor(event.source)) return;
  const {type,group} = event.data || {};
  const port = event.ports[0];
  if (type==='PIMOPI_STATUS') event.waitUntil(report(port || event.source));
  if ((type==='PIMOPI_CACHE' || type==='PIMOPI_RETRY') && Object.prototype.hasOwnProperty.call(groups,group)) {
    const task=type==='PIMOPI_RETRY'?retryBatch(group):batch(group);
    event.waitUntil(task.then(()=>port && report(port)));
  }
});
