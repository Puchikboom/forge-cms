import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const assets=new Map([['/',['index.html','text/html; charset=utf-8']],['/app.js',['app.js','text/javascript; charset=utf-8']],['/style.css',['style.css','text/css; charset=utf-8']]]);
export function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
export async function body(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw Object.assign(new Error('Expected JSON'),{status:415});
 const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>32768)throw Object.assign(new Error('Body too large'),{status:413});chunks.push(chunk);}const data=Buffer.concat(chunks).toString('utf8');
 try{return JSON.parse(data);}catch{throw Object.assign(new Error('Invalid JSON'),{status:400});}
}
export function http(handler){
 return createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");res.setHeader('Referrer-Policy','no-referrer');
  try{
   const {pathname}=new URL(req.url,'http://localhost');
   if(!['GET','HEAD'].includes(req.method)){
    const origin=req.headers.origin;if(origin&&origin!=='http://'+req.headers.host) return json(res,403,{error:'Origin rejected'});
   }
   if(req.method==='GET'&&assets.has(pathname)){const [file,type]=assets.get(pathname);res.writeHead(200,{'Content-Type':type});return res.end(await readFile(new URL('./public/'+file,import.meta.url)));}
   await handler(req,res,pathname);
  }catch(e){if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Internal error'});else res.end();}
 });
}
