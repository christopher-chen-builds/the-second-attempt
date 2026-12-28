import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
export async function serve() {
  const root = '/the-second-attempt/'
  const types = {html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2',txt:'text/plain'}
  const server = createServer(async (req,res) => {
    const file = req.url.slice(root.length) || 'index.html'
    if (req.url === '/') return res.writeHead(302,{Location:root}).end()
    if (req.url.startsWith(root) && /^[a-z-]+\.[a-z0-9]+$/.test(file)) {
      try {
        const body = await readFile('dist/'+file)
        return res.writeHead(200,{'Content-Type':types[file.split('.')[1]],'Cache-Control':'no-store'}).end(body)
      } catch {}
    }
    res.writeHead(404).end()
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  return {server, url:'http://127.0.0.1:'+server.address().port+root}
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log((await serve()).url)
