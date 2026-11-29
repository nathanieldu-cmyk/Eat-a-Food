const {createReadStream, existsSync} = require("node:fs");
const {stat} = require("node:fs/promises");
const {createServer} = require("node:http");
const {extname, posix, resolve, sep} = require("node:path");
const googleSignIn = require("../api/google-sign-in.js");

const root = resolve(__dirname, "..");
const envFile = resolve(root, ".env.local");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const host = "127.0.0.1";
const port = Number(process.env.PORT || 8765);
const origin = `http://${host}:${port}`;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".glb": "model/gltf-binary",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
};
const publicFiles = /^\/(?:index\.html|style\.css|[a-z][a-z0-9-]*\.(?:js|svg)|(?:weather|giveaway)-event\.json)$/;
const assetPaths = /^\/(?:models|vendor|audio)\//;

async function handleAuth(req, res) {
  if (req.method === "POST") {
    const chunks = [];
    let bytes = 0;
    for await (const chunk of req.iterator({destroyOnReturn: false})) {
      bytes += chunk.length;
      if (bytes > 10000) {
        req.resume();
        res.writeHead(413).end();
        return;
      }
      chunks.push(chunk);
    }
    try {
      req.body = JSON.parse(Buffer.concat(chunks));
    } catch {
      res.writeHead(400).end();
      return;
    }
  }
  res.status = code => {
    res.statusCode = code;
    return res;
  };
  res.json = body => {
    res.setHeader("Content-Type", types[".json"]);
    res.end(JSON.stringify(body));
  };
  await googleSignIn(req, res);
}

createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.headers.host !== `${host}:${port}` && req.headers.host !== `localhost:${port}`) {
    res.writeHead(403).end();
    return;
  }
  try {
    const pathname = posix.normalize(decodeURIComponent(new URL(req.url, origin).pathname));
    if (pathname === "/api/google-sign-in") {
      await handleAuth(req, res);
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, {Allow: "GET, HEAD"}).end();
      return;
    }
    const file = pathname === "/" ? "/index.html" : pathname;
    const filename = resolve(root, `.${file}`);
    const type = types[extname(file)];
    if ((!publicFiles.test(file) && !assetPaths.test(file)) || !type ||
        !filename.startsWith(root + sep) || !(await stat(filename)).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {"Content-Type": type});
    if (req.method === "HEAD") res.end();
    else createReadStream(filename).on("error", () => res.destroy()).pipe(res);
  } catch (error) {
    const code = error instanceof URIError ? 400 : error.code === "ENOENT" ? 404 : 500;
    res.writeHead(code).end();
  }
}).listen(port, host, () => console.log(`Eat a Food is running at ${origin}`));
