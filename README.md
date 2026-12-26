# CAFAO Live Translator — Cloud starter

This project serves a mobile web page and creates short-lived OpenAI Realtime Translation client secrets on the server.

## Important limitations
- The browser captures microphone audio only. It does not capture internal Safari/Chrome tab audio on iPhone.
- To translate a video, its sound must reach the microphone (for example, from a nearby speaker). On iPhone, iOS may prevent a background Safari tab from continuing to capture audio; a second device may be needed to play the video.
- Translation is streamed to Vietnamese audio and transcript using `gpt-realtime-translate`.
- Audio is sent to OpenAI for live translation. The app does not store recordings.
- OpenAI API usage is billed separately from a ChatGPT subscription.

## Deploy on Render
1. Create a **Web Service** from this GitHub repository.
2. Runtime: Node.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables:
   - `OPENAI_API_KEY` = your OpenAI API key (keep it secret; never put it in GitHub).
   - `APP_PASSWORD` = a private access code you choose.
6. Deploy. Open the Render URL on iPhone. Enter the `APP_PASSWORD` and tap Start.

Health check: `/health`

## Upload files from iPhone
Extract the ZIP in the iPhone Files app. In GitHub, open the repository, choose **Add file → Upload files**, select `package.json`, `server.js`, and `README.md`, then commit the changes to `main`.

## Security
Keep the repository free of API keys. Only store `OPENAI_API_KEY` in Render Environment settings. Choose a strong `APP_PASSWORD` and do not share it publicly.
