// node --env-file=.env.local game-projects/skyports/server.cjs
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const files={'/':'index.html','/index.html':'index.html','/rules.js':'rules.js','/display.js':'display.js','/sync.js':'sync.js','/progress.js':'progress.js','/sdk/minigamehub.js':'../../sdk/minigamehub.js'}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.method==='GET'&&Object.hasOwn(files,req.url)){
   res.setHeader('Content-Type',files[req.url].endsWith('html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8')
   return fs.createReadStream(path.join(__dirname,'../../public/games/skyports',files[req.url])).pipe(res)
 }
 res.setHeader('Content-Type','application/json; charset=utf-8')
 try{
   if(req.method!=='POST'||req.url!=='/api/skyports'||req.headers['content-type']!=='application/json')throw Error('请求无效')
   let data=''
   req.setEncoding('utf8')
   for await(const chunk of req){
     data+=chunk
     if(data.length>1500000)throw Error('存档过大')
   }
   const {roomResponse}=await import('../../server/skyports.mjs')
   const {status,body}=await roomResponse(process.env,data)
   res.statusCode=status
   res.end(JSON.stringify(body))
 }catch(e){res.statusCode=400;res.end(JSON.stringify({error:e.message}))}
}).listen(Number(process.env.PORT||8787),process.env.HOST||'127.0.0.1',()=>console.log('浮空航纪服务已启动'))
