import {createStore} from './store.mjs';
import {http,json,body} from './http.mjs';
import {pathToFileURL} from 'node:url';
export function createApp(path=':memory:'){
 const store=createStore(path);
 const server=http(async(req,res,pathname)=>{
  if(req.method==='GET'&&pathname==='/api/entries')return json(res,200,store.list());
  if(req.method==='GET'&&pathname==='/api/published')return json(res,200,store.published());
  if(req.method==='POST'&&pathname==='/api/entries')return json(res,201,store.create(await body(req)));
  const m=pathname.match(/^\/api\/entries\/(\d+)(?:\/(publish|revisions))?$/);
  if(m){const id=Number(m[1]);if(!store.get(id))return json(res,404,{error:'Entry not found'});
   if(req.method==='GET'&&m[2]==='revisions')return json(res,200,store.revisions(id));
   if(req.method==='GET'&&!m[2])return json(res,200,store.get(id));
   if(req.method==='PUT'&&!m[2]){const input=await body(req);return json(res,200,store.update(id,input,input?.version));}
   if(req.method==='POST'&&m[2]==='publish'){const input=await body(req);return json(res,200,store.publish(id,input?.version));}
  }
  return json(res,404,{error:'Not found'});
 });return {server,store};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const {server}=createApp(process.env.DB_PATH||'forge.sqlite');server.listen(Number(process.env.PORT||4311),'127.0.0.1',()=>console.log('Forge: http://127.0.0.1:'+server.address().port));}
