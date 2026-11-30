const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { quote } = require("./assets/js/pricing.js");
const root = __dirname;
const names = { malbec: "Malbec", "cabernet-sauvignon": "Cabernet Sauvignon" };
const phone = process.env.WHATSAPP_NUMBER || "5491172635509";
const money = (amount) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2 }).format(amount);
const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/checkout") {
    let body = "";
    req.on("data", chunk => { body += chunk; if (body.length > 4096) req.destroy(); });
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        if (!data || typeof data !== "object" || !data.items || typeof data.items !== "object" || Array.isArray(data.items)) throw Error();
        if (Object.keys(data.items).some(id => !Object.hasOwn(names, id))) throw Error();
        const quantities = Object.keys(names).map(id => data.items[id] ?? 0);
        if (quantities.some(n => !Number.isSafeInteger(n) || n < 0 || n > 999)) throw Error();
        const result = quote(quantities.reduce((a, b) => a + b, 0));
        if (!result.quantity) throw Error();
        const lines = Object.keys(names).filter((_, i) => quantities[i]).map((id) => `${names[id]}: ${data.items[id]} botella(s)`);
        const message = `Hola, quiero hacer este pedido de Bodega Ciudad Evita:\n${lines.join("\n")}\nTotal: ${money(result.total)}\nPrecio por botella: ${money(result.unitPrice)}\nAhorro: ${money(result.savings)}`;
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        res.end(JSON.stringify({ ...result, whatsappUrl: `https://wa.me/${phone}?text=${encodeURIComponent(message)}` }));
      } catch { res.writeHead(400, { "Content-Type": "application/json" }); res.end(JSON.stringify({ error: "Pedido inválido" })); }
    });
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); res.end(); return; }
  let url;
  try { url = decodeURIComponent(new URL(req.url, "http://localhost").pathname); } catch { res.writeHead(400); res.end(); return; }
  if (url === "/") url = "/index.html";
  if (url !== "/index.html" && !/^\/assets\/(css|js|images)\//.test(url)) { res.writeHead(404); res.end(); return; }
  const filename = path.resolve(root, "." + url);
  if (!filename.startsWith(path.join(root, "assets") + path.sep) && filename !== path.join(root, "index.html")) { res.writeHead(404); res.end(); return; }
  const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml" };
  fs.readFile(filename, (error, data) => {
    if (error) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": types[path.extname(filename).toLowerCase()] || "application/octet-stream", "X-Content-Type-Options": "nosniff" });
    res.end(req.method === "HEAD" ? undefined : data);
  });
});
if (require.main === module) server.listen(process.env.PORT || 3000, () => console.log(`Servidor disponible en puerto ${process.env.PORT || 3000}`));
module.exports = server;
