import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2] || 8123);
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css" };

http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || "/").split("?")[0]);

  // Dev-only: the editor pulls sprites from /images/... on the game origin, so
  // proxy those to the live site when previewing locally.
  if (url.startsWith("/images/")) {
    fetch("https://pokerogue.net" + url).then(async (r) => {
      const buf = Buffer.from(await r.arrayBuffer());
      res.writeHead(r.status, { "Content-Type": r.headers.get("content-type") || "application/octet-stream" });
      res.end(buf);
    }).catch(() => { res.writeHead(502); res.end("proxy error"); });
    return;
  }

  const file = path.join(dir, url === "/" ? "/preview.html" : url);
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    res.end(buf);
  });
}).listen(port, () => console.log("serving " + dir + " on http://localhost:" + port));
