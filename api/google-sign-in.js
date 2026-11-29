const {createHash, createPublicKey, verify} = require("node:crypto");

const googleKeysUrl = "https://www.googleapis.com/oauth2/v3/certs";
const googleIssuers = new Set(["https://accounts.google.com", "accounts.google.com"]);
let cachedKeys;
let keysExpireAt = 0;

async function getGoogleKeys() {
  if (cachedKeys && Date.now() < keysExpireAt) return cachedKeys;
  const response = await fetch(googleKeysUrl, {signal: AbortSignal.timeout(4000)});
  if (!response.ok) throw new Error("Google signing keys unavailable");
  const {keys} = await response.json();
  if (!Array.isArray(keys)) throw new Error("Invalid Google signing keys");
  const maxAge = Number(response.headers.get("cache-control")?.match(/max-age=(\d+)/)?.[1] || 0);
  cachedKeys = keys;
  keysExpireAt = Date.now() + maxAge * 1000;
  return keys;
}

async function verifyCredential(credential, clientId) {
  if (typeof credential !== "string" || credential.length > 8192 ||
      !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(credential)) return null;
  const [headerPart, payloadPart, signature] = credential.split(".");
  let header, payload;
  try {
    header = JSON.parse(Buffer.from(headerPart, "base64url"));
    payload = JSON.parse(Buffer.from(payloadPart, "base64url"));
  } catch {
    return null;
  }
  const now = Math.floor(Date.now() / 1000);
  if (header?.alg !== "RS256" || typeof header.kid !== "string" ||
      payload?.aud !== clientId || !googleIssuers.has(payload.iss) ||
      !Number.isInteger(payload.exp) || payload.exp <= now ||
      !Number.isInteger(payload.iat) || payload.iat > now + 60 ||
      typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 255) return null;

  const keys = await getGoogleKeys();
  const key = keys.find(item => item.kid === header.kid && item.kty === "RSA" && item.alg === "RS256");
  if (!key || !verify("RSA-SHA256", Buffer.from(`${headerPart}.${payloadPart}`),
    createPublicKey({key, format: "jwk"}), Buffer.from(signature, "base64url"))) return null;
  return createHash("sha256").update(payload.sub).digest("hex");
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return res.status(503).json({error: "Google sign-in is unavailable"});
  if (req.method === "GET") return res.status(200).json({clientId});
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({error: "Method not allowed"});
  }
  try {
    const playerId = await verifyCredential(req.body?.credential, clientId);
    return playerId
      ? res.status(200).json({playerId})
      : res.status(401).json({error: "Invalid Google credential"});
  } catch {
    return res.status(503).json({error: "Google sign-in is unavailable"});
  }
};
