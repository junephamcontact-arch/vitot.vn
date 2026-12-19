"use strict";
/* Server tĩnh tối thiểu cho Render: chỉ phục vụ index.html
   (code demo nguyên văn) + /healthz. Không lớp giao diện,
   không lớp dữ liệu, không API nghiệp vụ. */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const INDEX = path.join(__dirname, "index.html");
const VERSION = require("./package.json").version;

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  if (url.pathname === "/healthz") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({
      ok: true, service: "vitot-vn", status: "ok",
      version: "v" + VERSION
    }));
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }
  fs.stat(INDEX, (err, st) => {
    if (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("index.html missing");
      return;
    }
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Length": st.size,
      "Cache-Control": "no-cache"
    });
    if (req.method === "HEAD") { res.end(); return; }
    fs.createReadStream(INDEX).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log("vitot-vn demo nguyên văn v" + VERSION
    + " listening on " + HOST + ":" + PORT);
});
