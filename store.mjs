import {DatabaseSync} from 'node:sqlite';
export class DomainError extends Error{constructor(status,message){super(message);this.status=status;}}
const reject=(status,message)=>{throw new DomainError(status,message)};
const slugify=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,100);
function validate(input){
 if(!input||typeof input.title!=='string'||typeof input.body!=='string')reject(400,'Title and body are required');
 const title=input.title.trim(),body=input.body.trim();if(!title||title.length>100||body.length>10000)reject(400,'Invalid content length');
 const slug=slugify(title);if(!slug)reject(400,'Title needs a valid slug');return {title,body,slug};
}
export function createStore(path=':memory:'){
 const db=new DatabaseSync(path);db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
 db.exec(`
 CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY,title TEXT NOT NULL,body TEXT NOT NULL,slug TEXT NOT NULL UNIQUE,version INTEGER NOT NULL,status TEXT NOT NULL CHECK(status IN ('draft','published')),updated TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS revisions(entry_id INTEGER NOT NULL REFERENCES entries(id),version INTEGER NOT NULL,title TEXT NOT NULL,body TEXT NOT NULL,slug TEXT NOT NULL,status TEXT NOT NULL,updated TEXT NOT NULL,PRIMARY KEY(entry_id,version));
 `);
 const get=id=>db.prepare('SELECT * FROM entries WHERE id=?').get(id)||null;
 const record=r=>db.prepare('INSERT INTO revisions VALUES(?,?,?,?,?,?,?)').run(r.id,r.version,r.title,r.body,r.slug,r.status,r.updated);
 function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}
 function ensureSlug(slug,id=0){if(db.prepare('SELECT id FROM entries WHERE slug=? AND id<>?').get(slug,id))reject(409,'Slug already exists');}
 function create(input){const v=validate(input);return transaction(()=>{ensureSlug(v.slug);const r=db.prepare("INSERT INTO entries(title,body,slug,version,status,updated) VALUES(?,?,?,1,'draft',?)").run(v.title,v.body,v.slug,new Date().toISOString());const row=get(Number(r.lastInsertRowid));record(row);return row;});}
 function update(id,input,version){const v=validate(input);return transaction(()=>{const row=get(id);if(!row)reject(404,'Entry not found');if(row.version!==version)reject(409,'Stale revision; reload before editing');ensureSlug(v.slug,id);db.prepare("UPDATE entries SET title=?,body=?,slug=?,version=version+1,status='draft',updated=? WHERE id=?").run(v.title,v.body,v.slug,new Date().toISOString(),id);const next=get(id);record(next);return next;});}
 function publish(id,version){return transaction(()=>{const row=get(id);if(!row)reject(404,'Entry not found');if(row.version!==version)reject(409,'Stale revision; reload before publishing');if(row.status==='published')reject(409,'Already published');if(!row.body.trim())reject(400,'Body is required to publish');db.prepare("UPDATE entries SET status='published',version=version+1,updated=? WHERE id=?").run(new Date().toISOString(),id);const next=get(id);record(next);return next;});}
 const list=()=>db.prepare('SELECT * FROM entries ORDER BY id DESC').all();
 const revisions=id=>db.prepare('SELECT * FROM revisions WHERE entry_id=? ORDER BY version DESC').all(id);
 const published=()=>db.prepare("SELECT slug,title,body,updated FROM entries WHERE status='published' ORDER BY updated DESC").all();
 if(!list().length){const item=create({title:'A studio handbook',body:'A fictional editorial guide for building accessible digital products.'});publish(item.id,item.version);create({title:'Notes on design systems',body:'Document tokens, component contracts and accessibility decisions.'});}
 return {list,get,create,update,publish,revisions,published,close:()=>db.close()};
}
