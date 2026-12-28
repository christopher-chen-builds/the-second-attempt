import {build} from 'esbuild'
import {compile} from 'svelte/compiler'
import {readFile, copyFile, mkdir, rm, writeFile} from 'node:fs/promises'
import {basename} from 'node:path'

await rm('dist', {recursive:true,force:true})
await mkdir('dist')
const bundle = await build({
  entryPoints:['src/app.ts','src/worker.ts'], outdir:'dist', bundle:true, minify:true,
  format:'esm', target:'es2022', conditions:['svelte','browser'], metafile:true,
  plugins:[{name:'svelte', setup(ctx) {
    ctx.onLoad({filter:/\.svelte$/},async ({path}) => {
      const src = await readFile(path,'utf8')
      const result = compile(src,{filename:basename(path),generate:'client'})
      return {contents:result.js.code,loader:'js'}
    })
  }}]
})
for (const f of ['index.html','style.css','mark.svg']) await copyFile('src/'+f,'dist/'+f)
const packages = new Set(Object.keys(bundle.metafile.inputs).filter(p=>p.startsWith('node_modules/')).map(p=>p.split('/')[1]))
const licenses = []
for (const pkg of [...packages].sort()) {
  const path = 'node_modules/'+pkg+'/'
  const license = await readFile(path+'LICENSE.md','utf8').catch(()=>readFile(path+'LICENSE','utf8'))
  licenses.push(pkg+'\n'+license)
}
for (const font of ['public-sans','fraunces']) {
  const path = 'node_modules/@fontsource-variable/'+font+'/'
  await copyFile(path+'files/'+font+'-latin-wght-normal.woff2','dist/'+font+'.woff2')
  licenses.push(font+'\n'+await readFile(path+'LICENSE','utf8'))
}
await writeFile('dist/notices.txt',licenses.join('\n\n'))
console.log('Bundled with notices for', [...packages].join(', '), 'and both local fonts.')
