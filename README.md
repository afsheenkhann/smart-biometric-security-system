# Smart Biometric Security System

A responsive dark-mode web dashboard for your ESP32 + Blynk biometric security project.

## Datastream mapping

| Virtual pin | Datastream |
|---|---|
| V0 | Access_Status |
| V1 | Fingerprint_ID |
| V2 | Temperature |
| V3 | Access_Counter |
| V4 | Last_Access_Time |

## Important security note

Do **not** put your Blynk Auth Token in `public/app.js`, HTML, or any browser code. The token belongs only in the hosting provider's server-side environment variables. The browser calls this app's `/api/status` endpoint; the Node server calls Blynk.

If an Auth Token has already been pasted into a public place or shared, regenerate it in Blynk before deploying.

## Run locally

Requires Node.js 20 or newer.

1. Extract this project.
2. Open a terminal in the extracted `smart-biometric-security-website` folder.
3. Set the Blynk token as an environment variable.

Windows PowerShell:
```powershell
$env:BLYNK_AUTH_TOKEN="PASTE_YOUR_DEVICE_AUTH_TOKEN_HERE"
npm start
```

macOS / Linux:
```bash
BLYNK_AUTH_TOKEN="PASTE_YOUR_DEVICE_AUTH_TOKEN_HERE" npm start
```

4. Open `http://localhost:3000`.

Optional: if your Blynk region/server uses a different cloud hostname, set `BLYNK_BASE_URL` to that HTTPS base URL. The default is `https://blynk.cloud`.

## Deploy online with Render

This project is a Node web service, so deploy it as a **Web Service**, not as a static site. The free tier's availability and sleep behavior may change.

1. Create a private GitHub repository and upload the contents of this folder (the `package.json`, `server.js`, and `public` folder must be at the repository root).
2. In Render, choose **New + → Web Service**, then connect that repository.
3. Use these settings:
   - Runtime: Node
   - Build command: `npm install`
   - Start command: `npm start`
4. In the service's **Environment** settings, add:
   - Key: `BLYNK_AUTH_TOKEN`
   - Value: your Blynk device Auth Token
5. If needed, add `BLYNK_BASE_URL` with your Blynk HTTPS server base URL. Otherwise leave it unset.
6. Deploy. Render will provide an HTTPS URL for your website.

Keep the GitHub repository private and never commit your real token or a `.env` file. If the hosting provider asks for a port, the app reads the `PORT` environment variable automatically.

## Notes and limitations

- The dashboard polls Blynk every five seconds.
- The temperature graph is built from readings collected while the page is open; it is not historical data from Blynk.
- The Recent dashboard updates table records changes observed by the current browser session only. It is not a persistent Blynk event log.
- The Blynk connection badge confirms the cloud API can be reached. It does not independently prove the ESP32 hardware is online.
- This is a read-only monitoring dashboard. It does not enroll/delete fingerprints or unlock a door.
- Add authentication/access control at the hosting layer before sharing a live dashboard publicly. The Blynk token is protected server-side, but the displayed security telemetry should still be private.
