# WAYFARER — two-player co-op prototype

A browser-based, first-person cooperative prototype. One player can be assigned limited vision while the other guides them through **The Long Road**. The frontend is static and can be hosted on GitHub Pages.

## What is included k

- Three.js low-poly forest road, first-person camera, WASD movement, mouse look, sprint, jump, simple player/rock collision and a two-player finish condition.
- Trystero Nostr strategy for peer discovery/signalling. Trystero's WebRTC data channels carry lobby state, chat and gameplay input/snapshots.
- Separate WebRTC media stream path for voice chat through Trystero's stream helpers.
- Host-authoritative movement: the guest sends input; the host simulates both players and broadcasts state snapshots.
- Private six-character room codes, two-player cap, lobby readiness, host level/blind assignment, chat, microphone controls.
- Optional Firebase Realtime Database public-room directory. Firebase is not used for gameplay.
- Settings saved locally, and local progression unlocks Level 2 after Level 1 is completed. Levels 2–10 are listed but locked/not implemented yet.

## Important limitations (read this first)

1. **No TURN service is bundled.** Trystero signalling only helps peers discover/negotiate a connection; it does not guarantee that two networks can establish a direct WebRTC path. Symmetric NATs, restrictive Wi-Fi, carrier networks, firewalls, and blocked relay endpoints can prevent connection. This project intentionally does not add a paid TURN provider or a server backend. A zero-cost, universally reliable TURN service cannot be promised.
2. The Nostr signalling strategy depends on public relays and their availability. A relay outage or filtering can prevent room discovery.
3. Firebase public rooms require your own Firebase project and anonymous authentication enabled. The Firebase web config is public by design; database rules restrict writes to the anonymous account that owns a listing. Do not add Admin SDK credentials or service-account keys.
4. This is a prototype, not a production anti-cheat system. The host is authoritative for movement and completion, but a malicious host/client can still tamper with browser code.
5. Voice requires microphone permission and a secure context (HTTPS or localhost). Some browsers/devices may block autoplay until the user interacts with the page.
6. Browser tabs should remain open while playing. A host closing their tab ends the room.

## Run locally

Use a local HTTP server; do not open `index.html` with `file://` because browser module imports and microphone permissions require a proper origin.

### Python

```bash
cd wayfarer
python -m http.server 8080
```

Open <http://localhost:8080>.

### Node (optional)

The project has no build step. If Python is unavailable, use any static file server. `npm run serve` uses Python, so it still requires Python installed.

For two-player testing, open the site in two different browsers/devices. Same-machine tabs can sometimes share browser identity or microphone resources; separate devices are a better test. For mic testing, grant microphone access to both clients.

## Firebase setup — optional, for Public Rooms only

Private room codes and direct peer gameplay do not require Firebase. Without Firebase configuration, the Public Rooms screen explains that it is unavailable.

1. Open the [Firebase Console](https://console.firebase.google.com/) and create a project. The Spark (no-cost) plan is sufficient for a small prototype, subject to Firebase quotas and terms.
2. In **Project settings → General → Your apps**, add a **Web app**. Registering a web app does not require Admin credentials.
3. Copy the web app configuration object.
4. In the project, open `firebase-config.js` and paste the values into the exported `firebaseConfig` object. Keep the object in this file; it is loaded by the browser. The values are not secrets. Never paste a service account JSON, private key, Firebase Admin credentials, or database admin token here.
5. In Firebase Console → **Authentication → Sign-in method**, enable **Anonymous** sign-in.
6. In **Realtime Database**, create a database. Copy its database URL (it normally looks like `https://YOUR-PROJECT-default-rtdb.REGION.firebasedatabase.app`) into `databaseURL` in `firebase-config.js`.
7. In Realtime Database → **Rules**, replace the rules with the contents of `database.rules.json`, then publish. The rules allow signed-in anonymous clients to read public listings, and only the anonymous owner of a listing can create/update/delete that listing. The application only writes public room metadata; private rooms are never published.
8. Reload the app and open **Public rooms**. It should now read the directory. Create a public room on one device and refresh the list on another.

### Firebase usage and costs

Firebase Spark has quotas and service limits; it is not unlimited. This app writes one small room record, refreshes it when the lobby changes, reads the directory when requested, and registers an `onDisconnect` cleanup. Avoid repeatedly creating rooms for stress tests. Monitor usage in Firebase Console. No Cloud Functions, paid database features, billing account, or Admin SDK is required by this prototype.

Stale room records are filtered out after two minutes and the public-directory client attempts to delete them. The rules permit any signed-in anonymous user to delete only records older than two minutes; fresh records remain writable/deletable only by their owner. Firebase `onDisconnect` also removes a room when its owning connection is lost. There is no privileged scheduled cleanup job.

## Deploy to GitHub Pages

1. Create a GitHub repository and upload the **contents** of this folder to its root (so `index.html` is at the repository root).
2. Commit `firebase-config.js` only after adding your Firebase web config if you want public rooms. It contains public client configuration, not a secret. If you prefer private rooms only, leave the fields blank.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select your default branch (for example `main`) and folder `/ (root)`, then Save.
5. Wait for the Pages deployment and open the generated HTTPS URL.
6. Test two different devices/networks. Microphone permission is available on HTTPS.

Run the included pure-logic smoke tests with `npm test` (Node.js 18+). There is no bundler or build command. Three.js and Trystero are loaded as browser ES modules from public CDNs; Firebase modules are imported only when the public directory is used. A network connection is required to load these dependencies.

## Controls

- **W / A / S / D** — move
- **Mouse** — look (click the game view to capture the pointer)
- **Shift** — sprint
- **Space** — jump
- **Escape** — release the mouse pointer

Key rebinding is not implemented in this prototype; the controls above are fixed.

Sensitivity, invert Y, game volume and voice volume are in Settings. The volume sliders are persisted; this visual prototype has no environmental music/SFX yet, so game volume currently has no audible effect. Voice volume applies to incoming voice streams.

## Multiplayer flow

1. One player creates a room and shares the six-character code (or creates a public room after Firebase setup).
2. The other player joins with that code or from the public directory.
3. Both players press Ready. The host selects Level 1 and chooses Host, Guest, or No one for limited vision.
4. The host starts the journey. The player assigned blind receives a narrow FOV and heavy peripheral mist; the other player can see the forest and guide them.
5. Both players must reach the finish arch to complete Level 1. The next level is marked unlocked locally on each device; Level 2–10 are still placeholders.

## Diagnostics and troubleshooting

### “Could not connect”, “peer-connect-failed”, SDP exchange fails

- Check that both devices have internet access and that the room code is exact.
- Try two different networks (for example home Wi-Fi and a mobile hotspot). Some networks block WebRTC UDP traffic or public signalling relays.
- Check browser console errors for failed WebSocket connections to Nostr relays. A blocked/unavailable relay means Trystero cannot complete signalling.
- Temporarily test without VPN, strict firewall rules, ad-blocking DNS, or captive Wi-Fi portals if permitted on your network.
- Update the browser and allow WebRTC traffic. Corporate/school networks may deliberately block it.
- If SDP is exchanged but ICE connectivity fails, the likely issue is NAT/firewall traversal. **This build has no TURN server**, so it cannot relay media/data through a third-party server when direct connectivity fails. There is no reliable client-only workaround. Do not expect every pair of networks to work.
- The app does not silently switch to Socket.IO, Firebase gameplay, or a paid relay.

### Public rooms do not load

- Confirm all required values in `firebase-config.js`, especially `databaseURL`.
- Enable **Authentication → Anonymous**.
- Confirm Realtime Database exists and the rules from `database.rules.json` are published.
- Check the browser console for `PERMISSION_DENIED`, `auth/operation-not-allowed`, or invalid database URL errors.
- Public directory is optional. Private room codes do not depend on it.

### Voice chat has no audio

- Use HTTPS or `http://localhost`, grant microphone permission, and click Enable mic.
- Check the selected microphone and OS/browser permission settings.
- Click/tap the page once if autoplay is blocked. Ensure the other player has enabled their mic and neither side is muted.
- Voice uses the same peer connectivity constraints as WebRTC generally; without TURN, some network pairs will not pass audio.

### Game performance

- The renderer uses low-poly geometry, disables antialiasing, and caps device pixel ratio at 1.5. Close heavy tabs and lower browser zoom if needed. Integrated graphics should be adequate, but performance varies by device/browser.

## What was actually checked

The source tree was checked for file presence, relative import targets, JavaScript syntax (Node parser), and ZIP integrity during packaging. A local HTTP server can serve the static files. This environment does **not** provide a real browser session with two external peers, microphone devices, Firebase project credentials, or independent NATs, so end-to-end multiplayer, Firebase rules, voice, pointer lock and GitHub Pages deployment were **not** verified here. Test those on your own devices before treating the prototype as stable.

## Project structure

```text
wayfarer/
├── index.html
├── style.css
├── firebase-config.js
├── database.rules.json
├── README.md
├── package.json
├── tests/
│   └── smoke.test.js
└── src/
    ├── main.js
    ├── app.js
    ├── config.js
    ├── network/
    │   ├── signaling.js
    │   ├── room.js
    │   ├── directory.js
    │   ├── gameSync.js
    │   ├── chat.js
    │   └── voice.js
    ├── game/
    │   ├── level1.js
    │   ├── gameManager.js
    │   ├── player.js
    │   └── progression.js
    └── ui/
        ├── common.js
        ├── menu.js
        ├── lobby.js
        ├── settings.js
        └── gameUI.js
```
