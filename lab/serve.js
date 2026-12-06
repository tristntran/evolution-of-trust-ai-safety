#!/usr/bin/env node
// Minimal static server for local development: serves the repo so the lab can
// reuse the original game's art. Open http://localhost:8080/lab/
// Listens on localhost only (set HOST=0.0.0.0 to share on your network) and
// never serves files outside the repo or hidden files such as .git.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || "127.0.0.1";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".ttf": "font/ttf", ".mp3": "audio/mpeg", ".svg": "image/svg+xml" };

function resolveSafe(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath); } catch { return null; }
  if (p.includes("\0")) return null;
  if (p.endsWith("/")) p += "index.html";
  const file = path.resolve(ROOT, "." + path.posix.normalize("/" + p));
  const rel = path.relative(ROOT, file);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return null;
  if (rel.split(path.sep).some((part) => part.startsWith("."))) return null; // .git, .cache, .env…
  return file;
}

http.createServer((req, res) => {
  const file = resolveSafe(new URL(req.url, "http://x").pathname);
  if (!file) { res.writeHead(404).end("Not found"); return; }
  fs.realpath(file, (err, real) => {
    if (err || path.relative(ROOT, real).startsWith("..")) { res.writeHead(404).end("Not found"); return; } // blocks symlinks out of the repo
    fs.readFile(real, (err2, data) => {
      if (err2) { res.writeHead(404).end("Not found"); return; }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(real)] || "application/octet-stream", "X-Content-Type-Options": "nosniff" }).end(data);
    });
  });
}).listen(PORT, HOST, () => console.log(`AI Lab: http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}/lab/`));
