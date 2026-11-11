import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { preview } from 'vite'

for(const file of await readdir('dist/assets')) {
 if(!file.endsWith('.js'))continue
 const content=await readFile('dist/assets/'+file,'utf8')
 for(const marker of ['LABORATORIO DE REGISTROS HIST','dev-historical-reference','Datos simulados','historical-preview-toggle']) assert.equal(content.includes(marker),false,`${file}: ${marker}`)
}
const server=await preview({preview:{host:'127.0.0.1',port:0,open:false}})
try {
 const child=spawn(process.execPath,['tmp/verify-calendar-production-ui.mjs'],{env:{...process.env,SINUMO_PREVIEW_URL:`http://127.0.0.1:${server.httpServer.address().port}`},stdio:'inherit',windowsHide:true})
 const [code]=await once(child,'exit');assert.equal(code,0)
} finally {await new Promise(resolve=>server.httpServer.close(resolve))}
