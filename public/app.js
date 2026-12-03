const $ = id => document.getElementById(id);
const POLL_MS = 5000;
let historyItems = [];
let temperaturePoints = [];
let lastSignature = "";
let pollBusy = false;

function clean(value) {
  if (value === null || value === undefined || value === "") return "—";
  return String(value).trim();
}
function numeric(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
function statusKind(value) {
  const s = String(value ?? "").toLowerCase();
  if (s.includes("grant") || s === "1" || s === "true" || s === "authorized") return "granted";
  if (s.includes("denied") || s.includes("reject") || s === "0" || s === "false" || s.includes("unknown")) return "denied";
  return "neutral";
}
function formatTime(value) {
  if (!value || value === "—") return "—";
  const d = new Date(value);
  if (!Number.isNaN(d.getTime())) return d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  return String(value);
}
function showToast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => $("toast").classList.remove("show"), 2600);
}
function setConnection(ok, message) {
  const banner = $("connectionBanner");
  banner.classList.toggle("connected", ok);
  banner.classList.toggle("error", !ok);
  $("connectionTitle").textContent = ok ? "Blynk Cloud connection active" : "Unable to read Blynk data";
  $("connectionMessage").textContent = message;
  $("connectionState").textContent = ok ? "API CONNECTED" : "CHECK CONFIG";
  $("sideConnection").textContent = ok ? "Cloud API reachable" : "Connection unavailable";
  $("sideDot").classList.toggle("ok", ok);
}
function addHistory(data) {
  const signature = [data.accessStatus, data.fingerprintId, data.accessCounter, data.lastAccessTime].join("|");
  if (!lastSignature) { lastSignature = signature; return; }
  if (signature === lastSignature) return;
  lastSignature = signature;
  const kind = statusKind(data.accessStatus);
  historyItems.unshift({
    status: clean(data.accessStatus),
    id: clean(data.fingerprintId),
    kind,
    time: new Date()
  });
  historyItems = historyItems.slice(0, 8);
  renderHistory();
}
function renderHistory() {
  $("historyCount").textContent = `${historyItems.length} UPDATES`;
  if (!historyItems.length) return;
  $("activityRows").innerHTML = historyItems.map(item => `
    <tr>
      <td><span class="event-cell"><i class="event-mark ${item.kind}"></i>${item.kind === "granted" ? "Authentication accepted" : item.kind === "denied" ? "Authentication denied" : "Status updated"}</span></td>
      <td>${escapeHtml(item.id)}</td>
      <td><span class="result-pill ${item.kind === "denied" ? "denied" : ""}">${escapeHtml(item.status)}</span></td>
      <td>${item.time.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",second:"2-digit"})}</td>
    </tr>`).join("");
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function render(data) {
  const kind = statusKind(data.accessStatus);
  $("accessStatus").innerHTML = `<i class="status-indicator ${kind}"></i>${escapeHtml(clean(data.accessStatus))}`;
  $("accessCaption").textContent = kind === "granted" ? "Latest scan was accepted" : kind === "denied" ? "Latest scan was rejected" : "Latest authentication result";
  $("accessTag").textContent = "V0";
  $("fingerprintId").textContent = clean(data.fingerprintId);
  $("accessCounter").textContent = clean(data.accessCounter);
  $("temperature").innerHTML = `${escapeHtml(clean(data.temperature))}<small>°C</small>`;
  const temp = numeric(data.temperature);
  $("temperatureFill").style.width = temp === null ? "0%" : `${Math.max(0, Math.min(100, ((temp + 10) / 50) * 100))}%`;
  $("authVisual").classList.toggle("denied", kind === "denied");
  $("authHeadline").textContent = kind === "granted" ? "Access granted" : kind === "denied" ? "Access denied" : "Awaiting scan";
  $("authSubline").textContent = kind === "granted" ? "Registered fingerprint recognised" : kind === "denied" ? "Fingerprint not recognised" : "Waiting for an authentication event";
  $("authFinger").textContent = clean(data.fingerprintId);
  $("authTime").textContent = formatTime(data.lastAccessTime);
  $("lastSync").textContent = new Date(data.receivedAt || Date.now()).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",second:"2-digit"});
  if (temp !== null) {
    temperaturePoints.push({ time: new Date(), value: temp });
    temperaturePoints = temperaturePoints.slice(-24);
    drawChart();
  }
  addHistory(data);
}
function drawChart() {
  const canvas = $("temperatureChart");
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, rect.width * dpr);
  canvas.height = Math.max(1, rect.height * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const w = rect.width, h = rect.height;
  const pad = {l:30,r:10,t:14,b:24};
  const vals = temperaturePoints.map(p => p.value);
  const min = vals.length ? Math.min(...vals) - 1 : 0;
  const max = vals.length ? Math.max(...vals) + 1 : 10;
  const range = Math.max(2, max - min);
  ctx.font = "9px DM Sans, sans-serif";
  ctx.strokeStyle = "rgba(133,153,180,.15)";
  ctx.fillStyle = "#71829a";
  ctx.lineWidth = 1;
  for (let i=0;i<4;i++) {
    const y = pad.t + (h-pad.t-pad.b) * i/3;
    ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();
    ctx.fillText((max - range*i/3).toFixed(1), 0, y+3);
  }
  if (temperaturePoints.length < 2) {
    $("chartEmpty").style.display = "grid";
    $("chartRange").textContent = temperaturePoints.length ? "Collecting more readings…" : "No readings yet";
    return;
  }
  $("chartEmpty").style.display = "none";
  const points = temperaturePoints.map((p,i)=>({
    x:pad.l+(w-pad.l-pad.r)*i/(temperaturePoints.length-1),
    y:pad.t+(h-pad.t-pad.b)*(max-p.value)/range
  }));
  const grad = ctx.createLinearGradient(0,pad.t,0,h-pad.b);
  grad.addColorStop(0,"rgba(57,214,160,.22)");
  grad.addColorStop(1,"rgba(57,214,160,0)");
  ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
  ctx.lineTo(points.at(-1).x,h-pad.b);ctx.lineTo(points[0].x,h-pad.b);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
  ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
  ctx.strokeStyle="#39d6a0";ctx.lineWidth=2;ctx.lineJoin="round";ctx.stroke();
  const last=points.at(-1);ctx.beginPath();ctx.arc(last.x,last.y,3.5,0,Math.PI*2);ctx.fillStyle="#39d6a0";ctx.fill();
  $("chartRange").textContent = `${temperaturePoints.length} readings · ${vals.at(-1).toFixed(1)}°C latest`;
}
async function refresh(showMessage=false) {
  if (pollBusy) return;
  pollBusy = true;
  $("refreshButton").style.opacity = ".5";
  try {
    const response = await fetch("/api/status", {cache:"no-store"});
    const payload = await response.json();
    if (!response.ok || !payload.ok) throw new Error(payload.error || "Blynk request failed.");
    render(payload.data);
    setConnection(true, "Your V0–V4 datastreams are being read securely by the website backend.");
    if (showMessage) showToast("Dashboard refreshed.");
  } catch (error) {
    setConnection(false, error.message);
    if (showMessage) showToast(error.message);
  } finally {
    pollBusy = false;
    $("refreshButton").style.opacity = "1";
  }
}
$("refreshButton").addEventListener("click", () => refresh(true));
window.addEventListener("resize", drawChart);
$("year").textContent = new Date().getFullYear();
refresh();
setInterval(refresh, POLL_MS);