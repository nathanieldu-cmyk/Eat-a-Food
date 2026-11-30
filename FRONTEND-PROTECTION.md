# Production frontend protection

Run `npm ci`, `npm test`, `npm run build`, and `npm run test:production` with Node 20 or newer.
Vercel uses `vercel.json` to build and serve only `dist/`.

The build obfuscates all eleven runtime scripts, including game logic and food/relic definitions, with renamed identifiers and encoded strings. It disables source maps. Runtime assets are copied from an explicit allowlist; tests, build tools, package files, trailer tools and original game scripts are excluded from deployment. Third-party libraries keep their original code and license notices. Browser autosaves and portable backups use versioned XChaCha20-Poly1305 authenticated encryption from @noble/ciphers. Existing browser JSON is migrated automatically; portable imports accept encrypted codes only. The generated save-crypto.js is rebuilt from scripts/save-crypto-entry.mjs and its pinned dependencies. Script URLs and their version parameters remain compatible with multiplayer's update check.

Source obfuscation and client-held save encryption deter casual inspection and modification; they are not an anti-cheat boundary. Players control their browser, JavaScript runtime and localStorage. The versioned save-format key is necessarily present in the client and is not an authentication secret. Never put server credentials or other private secrets in frontend files. A determined player can still alter saves, intercept functions or run a modified client. Peer-hosted multiplayer also trusts the host's browser. Strong cheat prevention requires a trusted server to own inventory, currency, rewards, rolls and game rules, and validate every client action.

Never deploy the repository root or bypass the production build. The local Python static server still serves editable development files; preview `dist/` to inspect the protected version.

## Complete food-table concealment

Production `foods.js` now stores the complete food table as an AES-256-GCM encrypted payload. This covers names, odds, speed, growth, points, rarity, emoji, colors and model paths, including numeric values and property names. Each build generates a fresh key and nonce. The bundled browser decoder reconstructs the identical `window.FOOD_LIST` synchronously before the game starts. The decoder is additionally obfuscated with encoded strings, transformed object keys and numeric expressions. The @noble/ciphers license remains included. Editable `foods.js` stays unchanged for food editing and the existing sync tool.

The decoding key ships inside the same script because this is a browser-only game. This hides the raw table in downloaded source; it does not keep the values secret at runtime or prevent a player from reading `window.FOOD_LIST`. Server-owned rules are required for a real anti-cheat boundary. No server secrets or save-format keys are changed by this build step.
