import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../server.mjs';
import {createStore} from '../store.mjs';
test('draft, publish, optimistic concurrency, unique slugs and persistence',()=>{
 const dir=mkdtempSync(join(tmpdir(),'forge-'));let s=createStore(join(dir,'test.sqlite'));
 try{const draft=s.create({title:'Demo article',body:'Content'});assert.equal(draft.status,'draft');assert(!s.published().some(e=>e.slug===draft.slug));assert.throws(()=>s.create({title:'Demo article',body:'duplicate'}),/Slug/);
 const pub=s.publish(draft.id,draft.version);assert.equal(pub.status,'published');assert(s.published().some(e=>e.slug===draft.slug));
 assert.throws(()=>s.update(draft.id,{title:'Changed',body:'x'},draft.version),/Stale/);const edit=s.update(pub.id,{title:'Demo article',body:'Revised'},pub.version);assert.equal(edit.status,'draft');assert.equal(s.revisions(edit.id).length,3);
 s.close();s=createStore(join(dir,'test.sqlite'));assert.equal(s.get(edit.id).body,'Revised');assert.equal(s.revisions(edit.id).length,3);
 }finally{s.close();rmSync(dir,{recursive:true,force:true});}
});
test('HTTP content lifecycle and published boundary',async()=>{
 const {server,store}=createApp();await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const post=(path,data,method='POST')=>fetch(url+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 try{assert.equal((await fetch(url+'/')).status,200);const a=await post('/api/entries',{title:'New release',body:'Release notes'});assert.equal(a.status,201);const draft=await a.json();
 assert(!(await (await fetch(url+'/api/published')).json()).some(x=>x.slug===draft.slug));
 const b=await post('/api/entries/'+draft.id+'/publish',{version:1});assert.equal(b.status,200);
 assert((await (await fetch(url+'/api/published')).json()).some(x=>x.slug===draft.slug));
 assert.equal((await post('/api/entries/'+draft.id,{title:'Mismatch',body:'x',version:1},'PUT')).status,409);
 assert.equal((await (await fetch(url+'/api/entries/'+draft.id+'/revisions')).json()).length,2);
 }finally{await new Promise(r=>server.close(r));store.close();}
});
