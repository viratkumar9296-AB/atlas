# Atlas

An open-source agentic AI app for Android. Chat, research, build websites, render videos and decks, and work across your apps, all from your phone.

## Use your own model

- **Sign in with ChatGPT.** Continue with your ChatGPT account and Atlas uses your ChatGPT plan. No API key, no extra bill. Manage limits in ChatGPT Settings → Usage.
- **Bring your own key.** OpenAI, Anthropic, Google Gemini, OpenRouter, Groq, Mistral, DeepSeek, or any OpenAI-compatible API.

Keys and sign-ins stay on your phone and go only to the provider they belong to. Atlas has no server that sees your chats.

## What it does

- Agent loop with planning, parallel tool calls and a step trace
- Web search, page reading and an on-device agent browser
- Websites, MP4 videos (canvas engine) and PowerPoint decks made inside chat
- Google connectors (Gmail, Calendar, Drive, Sheets, Docs) with in-app PKCE sign-in
- Skills, memory, projects, automations, voice, app lock, share-to-Atlas, home-screen widget
- Encrypted backup to your own Google Drive (appDataFolder)

## Build

```bash
python3 build_web.py                 # bundles src/ into dist/index.html
mkdir -p android/assets && cp dist/index.html android/assets/index.html
cd android && VER=1.4.1 CODE=9 KEYSTORE=... KEYSTORE_ENV=... ./build.sh
```

`build.sh` uses the Android SDK build tools directly (aapt2, javac, d8, apksigner), no Gradle. See the header of the script for the variables it reads.

## Layout

- `src/` web app (one page, plain JS): `app.js` core and agent loop, `chatgpt.js` Sign in with ChatGPT, `tools.js`, `video.js`, `artifacts.js`, `connectors.js`, `features.js`, `ui.js`, `auth.js`
- `android/` the native shell: WebView host, network bridge, loopback sign-in listener, foreground service, alarms, widget
- `worker/` optional OAuth helper for app connectors (Cloudflare Worker or Deno)
- `skills/` built-in skills the agent can load

## Sign in with ChatGPT

Atlas follows OpenAI's open-source flow: dynamic client registration, PKCE and a loopback callback on `127.0.0.1`, then streaming Responses API calls with `store: false`. Atlas never sees your password and can't read your ChatGPT conversations.

## License

MIT
