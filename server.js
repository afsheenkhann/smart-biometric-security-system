const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const TOKEN = process.env.BLYNK_AUTH_TOKEN;
const BLYNK_BASE_URL = (process.env.BLYNK_BASE_URL || "https://blynk.cloud").replace(/\/+$/, "");
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml"
};

function send(res, status, body, contentType = "application/json; charset=utf-8") {
  res.writeHead(status, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY"
  });
  res.end(body);
}

async function getBlynkValues() {
  if (!TOKEN) throw new Error("BLYNK_AUTH_TOKEN is not configured on the server.");

  // Blynk documents getAll as returning stored datastream values as a JSON object.
  const url = new URL("/external/api/getAll", BLYNK_BASE_URL);
  url.searchParams.set("token", TOKEN);
  const response = await fetch(url, {
    headers: { "Accept": "application/json" },
    signal: AbortSignal.timeout(10000)
  });
  const raw = await response.text();

  if (!response.ok) throw new Error("Blynk request failed. Check the device Auth Token and cloud server URL.");

  let parsed;
  try { parsed = JSON.parse(raw); }
  catch (_) { throw new Error("Blynk returned an unexpected response. Check the Auth Token and device configuration."); }

  if (parsed?.error) throw new Error("Blynk rejected the request. Check the device Auth Token.");
  return parsed;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/api/status") {
    try {
      const values = await getBlynkValues();
      const data = {
        accessStatus: values.v0 ?? values.V0 ?? null,
        fingerprintId: values.v1 ?? values.V1 ?? null,
        temperature: values.v2 ?? values.V2 ?? null,
        accessCounter: values.v3 ?? values.V3 ?? null,
        lastAccessTime: values.v4 ?? values.V4 ?? null,
        receivedAt: new Date().toISOString()
      };
      return send(res, 200, JSON.stringify({ ok: true, data }));
    } catch (error) {
      return send(res, 502, JSON.stringify({ ok: false, error: error.message }));
    }
  }

  if (req.method !== "GET") return send(res, 405, JSON.stringify({ error: "Method not allowed" }));

  const requested = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1));
  const filePath = path.resolve(PUBLIC_DIR, requested);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== path.join(PUBLIC_DIR, "index.html")) {
    return send(res, 403, "Forbidden", "text/plain; charset=utf-8");
  }

  fs.readFile(filePath, (error, content) => {
    if (error) return send(res, 404, "Not found", "text/plain; charset=utf-8");
    send(res, 200, content, MIME[path.extname(filePath)] || "application/octet-stream");
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Smart Biometric Security System running on port ${PORT}`);
});
