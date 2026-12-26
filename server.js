import express from "express";
import crypto from "node:crypto";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "20kb" }));

const PORT = process.env.PORT || 10000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const APP_PASSWORD = process.env.APP_PASSWORD;

app.get("/health", (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ ok: true, service: "CAFAO Live Translator" });
});

app.get("/", (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.type("html").send(PAGE);
});

app.post("/session", async (req, res) => {
  res.set("Cache-Control", "no-store");

  if (!OPENAI_API_KEY) {
    return res.status(503).json({ error: "Máy chủ chưa được cấu hình OPENAI_API_KEY." });
  }

  if (!APP_PASSWORD) {
    return res.status(503).json({ error: "Máy chủ chưa được cấu hình APP_PASSWORD." });
  }

  const suppliedPassword = String(req.body?.password || "");
  const expected = Buffer.from(APP_PASSWORD);
  const supplied = Buffer.from(suppliedPassword);

  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) {
    return res.status(401).json({ error: "Mã truy cập chưa đúng." });
  }

  try {
    const upstream = await fetch("https://api.openai.com/v1/realtime/translations/client_secrets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        session: {
          model: "gpt-realtime-translate",
          audio: {
            output: { language: "vi" }
          }
        }
      })
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("OpenAI session error:", upstream.status, data);
      return res.status(upstream.status).json({
        error: data?.error?.message || "Không tạo được phiên dịch AI. Kiểm tra API key và quyền sử dụng API."
      });
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error("Session creation failed:", error);
    return res.status(500).json({ error: "Không kết nối được dịch vụ AI. Thử lại sau." });
  }
});

const PAGE = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#10131a">
<title>CAFAO Live Translator</title>
<style>
:root{color-scheme:dark;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
*{box-sizing:border-box}
body{margin:0;background:#10131a;color:#f4f6fb;min-height:100vh}
main{max-width:620px;margin:auto;padding:24px 18px 40px}
.brand{font-size:12px;letter-spacing:3px;color:#d5a66d;font-weight:800}
h1{font-size:30px;line-height:1.12;margin:10px 0 8px}
.sub{color:#aab2c0;line-height:1.5;margin:0 0 24px}
.panel{background:#1a202b;border:1px solid #303949;border-radius:18px;padding:18px;margin:14px 0}
label{display:block;font-size:13px;color:#b7c0ce;margin-bottom:8px}
input{width:100%;padding:14px 15px;border-radius:12px;border:1px solid #414d60;background:#111722;color:white;font-size:16px}
button{border:0;border-radius:13px;padding:14px 17px;font-weight:750;font-size:15px;cursor:pointer}
button:disabled{opacity:.45;cursor:not-allowed}
.primary{background:#d5a66d;color:#17120d;width:100%;margin-top:12px}
.secondary{background:#303949;color:#f4f6fb}
.stop{background:#743d45;color:white;width:100%;margin-top:10px}
.status{font-size:13px;color:#b9c3d2;display:flex;gap:9px;align-items:center}
.dot{width:9px;height:9px;border-radius:50%;background:#788497;display:inline-block}
.dot.live{background:#48d597;box-shadow:0 0 12px #48d597}
.caption{font-size:12px;letter-spacing:1.5px;color:#d5a66d;font-weight:800;margin-bottom:10px}
.transcript{font-size:17px;line-height:1.55;min-height:42px;white-space:pre-wrap;overflow-wrap:anywhere}
.muted{color:#8e99aa}
.note{font-size:12px;line-height:1.55;color:#98a4b5}
.row{display:flex;gap:10px;align-items:center}
.row button{flex:1}
.footer{font-size:11px;color:#788497;text-align:center;margin-top:24px;line-height:1.6}
.hidden{display:none}
</style>
</head>
<body>
<main>
  <div class="brand">CAFAO · ROAST LAB PROJECT</div>
  <h1>Live Translator</h1>
  <p class="sub">Dịch giọng nói tiếng Nhật sang tiếng Việt và phát âm thanh dịch trực tiếp.</p>

  <section class="panel">
    <label for="password">Mã truy cập do chủ ứng dụng đặt trên Render</label>
    <input id="password" type="password" autocomplete="current-password" placeholder="Nhập mã truy cập">
    <button id="start" class="primary">Bắt đầu dịch trực tiếp</button>
    <button id="stop" class="stop" disabled>Dừng dịch</button>
    <p class="status" style="margin:16px 0 0"><span id="dot" class="dot"></span><span id="status">Chưa kết nối</span></p>
  </section>

  <section class="panel">
    <div class="caption">TIẾNG NHẬT / ÂM THANH GỐC</div>
    <div id="source" class="transcript muted">Đang chờ âm thanh…</div>
  </section>

  <section class="panel">
    <div class="caption">BẢN DỊCH TIẾNG VIỆT</div>
    <div id="translated" class="transcript muted">Bản dịch sẽ xuất hiện ở đây…</div>
    <p class="note">Giọng đọc được tạo bởi AI. Có thể nghe chậm hơn lời gốc do thời gian xử lý và mạng.</p>
  </section>

  <section class="panel">
    <div class="caption">LƯU Ý KHI SỬ DỤNG TRÊN IPHONE</div>
    <p class="note">Cho phép truy cập micro và bật loa đủ lớn để micro thu được tiếng video. Đây là thu âm qua micro, không phải lấy trực tiếp âm thanh bên trong tab Safari/Chrome. Hãy thử mở video trên loa ngoài; nếu iPhone không cho thu tiếng từ tab đang phát, cần dùng một thiết bị khác phát video.</p>
  </section>
  <div class="footer">CAFAO Live Translator · Không chia sẻ mã truy cập hoặc API key.<br>Âm thanh micro được gửi đến dịch vụ AI để dịch trực tiếp.</div>
</main>
<script>
const $ = (id) => document.getElementById(id);
let pc = null;
let micStream = null;
let translatedAudio = null;
let eventsChannel = null;
let outputText = "";
let sourceText = "";

function setStatus(message, live=false) {
  $("status").textContent = message;
  $("dot").classList.toggle("live", live);
}
function addDelta(el, value) {
  const node = $(el);
  if (node.classList.contains("muted")) {
    node.textContent = "";
    node.classList.remove("muted");
  }
  node.textContent += value;
}
function showError(message) {
  setStatus(message);
  alert(message);
}

async function startTranslation() {
  $("start").disabled = true;
  setStatus("Đang xin quyền micro…");
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Trình duyệt không hỗ trợ micro. Hãy mở bằng Safari/Chrome qua HTTPS.");
    }

    const password = $("password").value;
    if (!password) throw new Error("Nhập mã truy cập trước đã.");

    // Request microphone only after the user taps the start button.
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    });

    setStatus("Đang tạo kết nối dịch AI…");
    const sessionResponse = await fetch("/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });
    const sessionData = await sessionResponse.json();
    if (!sessionResponse.ok) throw new Error(sessionData.error || "Không tạo được phiên dịch.");

    const clientSecret = sessionData.value;
    if (!clientSecret) throw new Error("Máy chủ không trả về client secret hợp lệ.");

    pc = new RTCPeerConnection();
    micStream.getAudioTracks().forEach(track => pc.addTrack(track, micStream));

    translatedAudio = new Audio();
    translatedAudio.autoplay = true;
    translatedAudio.playsInline = true;
    pc.ontrack = async (event) => {
      translatedAudio.srcObject = event.streams[0];
      try { await translatedAudio.play(); } catch (_) {
        setStatus("Đã kết nối. Chạm màn hình để bật tiếng dịch.", true);
      }
    };

    eventsChannel = pc.createDataChannel("oai-events");
    eventsChannel.onopen = () => setStatus("Đang nghe và dịch trực tiếp", true);
    eventsChannel.onmessage = ({ data }) => {
      let event;
      try { event = JSON.parse(data); } catch (_) { return; }
      if (event.type === "session.input_transcript.delta") addDelta("source", event.delta || "");
      if (event.type === "session.output_transcript.delta") addDelta("translated", event.delta || "");
      if (event.type === "session.input_transcript.done") {
        sourceText += (event.transcript || "") + "\\n";
      }
      if (event.type === "session.output_transcript.done") {
        outputText += (event.transcript || "") + "\\n";
      }
      if (event.type === "error") {
        const message = event.error?.message || "Lỗi phiên dịch AI.";
        setStatus(message);
      }
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    const sdpResponse = await fetch("https://api.openai.com/v1/realtime/translations/calls", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + clientSecret,
        "Content-Type": "application/sdp"
      },
      body: offer.sdp
    });
    if (!sdpResponse.ok) throw new Error("Kết nối AI thất bại: " + (await sdpResponse.text()));

    await pc.setRemoteDescription({ type: "answer", sdp: await sdpResponse.text() });
    $("stop").disabled = false;
    setStatus("Đã kết nối. Hãy phát tiếng Nhật gần micro.", true);
  } catch (error) {
    await stopTranslation(false);
    showError(error.message || "Không thể bắt đầu phiên dịch.");
  } finally {
    $("start").disabled = false;
  }
}

async function stopTranslation(resetStatus=true) {
  if (eventsChannel) { try { eventsChannel.close(); } catch (_) {} }
  if (pc) { try { pc.close(); } catch (_) {} }
  if (micStream) micStream.getTracks().forEach(track => track.stop());
  if (translatedAudio) { translatedAudio.pause(); translatedAudio.srcObject = null; }
  pc = null;
  micStream = null;
  translatedAudio = null;
  eventsChannel = null;
  $("stop").disabled = true;
  $("start").disabled = false;
  if (resetStatus) setStatus("Đã dừng");
}

$("start").addEventListener("click", startTranslation);
$("stop").addEventListener("click", () => stopTranslation());
</script>
</body>
</html>`;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`CAFAO Live Translator listening on ${PORT}`);
});
