import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {faces} from './www/cards.mjs'
const dir='www/'
const read=file=>fs.readFileSync(dir+file,'utf8')
const audioFiles=['sounds','sfx'].flatMap(group=>fs.readdirSync(dir+group)
  .filter(file=>file.endsWith('.wav')).sort().map(file=>group+'/'+file))
const voices=Object.fromEntries(audioFiles.map(path=>[path,'data:audio/wav;base64,'+fs.readFileSync(dir+path).toString('base64')]))
const modules=['game.mjs','cards.mjs','audio.mjs','app.mjs']
const files=['index.html','style.css',...faces.map(f=>f.slice(2)),...modules,'manifest.webmanifest','icon-192.png','icon-512.png',...audioFiles]
const worker=fs.readFileSync('worker-source.js','utf8').replace(/\r\n/g,'\n')
const original=read('index.html').replace(/<meta name="matgo-version" content="[^"]*">\s*/,'')
const hash=createHash('sha256').update(worker)
for(const f of files)hash.update(f).update(f==='index.html'?original:fs.readFileSync(dir+f))
const release='1.3.0-'+hash.digest('hex').slice(0,8)
fs.writeFileSync(dir+'index.html',original.replace('<title>','<meta name="matgo-version" content="'+release+'">\n<title>'))
const assets=Object.fromEntries(files.map(f=>[f,createHash('sha256').update(fs.readFileSync(dir+f)).digest('base64')]))
fs.writeFileSync(dir+'sw.js','const release='+JSON.stringify(release)+'\nconst assets='+JSON.stringify(assets,null,2)+'\n'+worker)
// Use a short, stable local URL for each embedded vector across rerenders.
const deck='const faces='+JSON.stringify(faces.map(read))+".map(svg=>URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})));"
const source=modules.map(f=>f==='cards.mjs'?deck:read(f).replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
const css=read('style.css')
const html=read('index.html').replace(/<link .*?>/g,'').replace('</head>','<style>'+css+'</style></head>').replace(/<script .*?<\/script>/,()=>'<script type="module">window.localVoices='+JSON.stringify(voices)+';\n'+source+'</script>')
fs.writeFileSync('Matgo.html',html)
console.log(release)
