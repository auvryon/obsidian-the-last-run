import {build} from 'esbuild'
import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
const license=read('node_modules/three/LICENSE')
fs.writeFileSync('THIRD_PARTY_NOTICES.md','# Three.js r170\n\n'+license+'\n## Texturas\n\nObsidian coat y Desert rock se generaron para este proyecto con GPT Image 2.6 Flare mediante Tunee. El aviso MIT anterior corresponde a Three.js.\n')
let js=(await build({entryPoints:['main.js'],loader:{".webp":"dataurl"},bundle:true,write:false,minify:true})).outputFiles[0].text
fs.writeFileSync('OBSIDIAN.html',read('screen.html')+'<script>/*!\n'+license+'*/\n'+js.replaceAll(/<\/script/gi,'<\\/script')+'</script>')
