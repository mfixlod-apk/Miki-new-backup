import http from "node:http";
import { timingSafeEqual } from "node:crypto";

const PORT = Number(process.env.PORT || 3006);
const HOST = process.env.HOST || "0.0.0.0";
const API_TOKEN = process.env.MFIX_API_TOKEN || "";

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  res.end(body);
}

function hasValidToken(req) {
  if (!API_TOKEN) return false;
  const header = req.headers.authorization || "";
  const supplied = header.startsWith("Bearer ") ? header.slice(7) : "";
  const a = Buffer.from(supplied);
  const b = Buffer.from(API_TOKEN);
  return a.length === b.length && timingSafeEqual(a, b);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://localhost");

  if (req.method === "GET" && (url.pathname === "/health" || url.pathname === "/api/v1/health")) {
    return sendJson(res, 200, {
      service: "MFIX CLOUD",
      status: "running",
      port: PORT,
      googleOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REDIRECT_URI),
      apiAuthenticationConfigured: Boolean(API_TOKEN),
      mediaStorage: "google-photos-only"
    });
  }

  if (req.method === "GET" && url.pathname === "/api/v1/status") {
    if (!hasValidToken(req)) {
      return sendJson(res, 401, { error: "Unauthorized" });
    }
    return sendJson(res, 200, {
      service: "MFIX CLOUD",
      status: "ready-for-oauth-setup",
      googleOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REDIRECT_URI),
      tokenEncryptionConfigured: Boolean(process.env.TOKEN_ENCRYPTION_KEY),
      mediaStorage: "google-photos-only",
      features: {
        deviceRegistry: false,
        uploadQueue: false,
        googlePhotosUpload: false
      }
    });
  }

  return sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, HOST, () => {
  console.log(`MFIX CLOUD listening on http://${HOST}:${PORT}`);
});

server.on("error", (error) => {
  console.error("MFIX CLOUD server error:", error.message);
  process.exitCode = 1;
});
