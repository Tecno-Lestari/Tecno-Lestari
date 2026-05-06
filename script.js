const AUTH_TOKEN = "foJ_M3GQPdWrbfA82tNZkUNwWmtLgDf0";
const BASE_URL = "https://blynk.cloud/external/api/";

let currentMode = 1; // 1: Auto, 0: Manual
let currentPump = 0; // 1: On, 0: Off

function showPage(pageId, element) {
  document
    .querySelectorAll(".page")
    .forEach((p) => p.classList.remove("active"));
  document
    .querySelectorAll(".nav-link")
    .forEach((l) => l.classList.remove("active"));
  document.getElementById("page-" + pageId).classList.add("active");
  element.classList.add("active");
}

async function syncData() {
  try {
    // Ambil Data dari Blynk (V1: Level, V2: Pump, V6: Mode)
    const [resV1, resV2, resV6] = await Promise.all([
      fetch(`${BASE_URL}get?token=${AUTH_TOKEN}&V1`),
      fetch(`${BASE_URL}get?token=${AUTH_TOKEN}&V2`),
      fetch(`${BASE_URL}get?token=${AUTH_TOKEN}&V6`),
    ]);

    const level = Math.round(await resV1.text());
    currentPump = parseInt(await resV2.text());
    currentMode = parseInt(await resV6.text());

    // Update UI Monitoring
    document.getElementById("percentage-display").innerText = level + "%";
    document.getElementById("water-level").style.height = level + "%";
    document.getElementById("wave-effect").style.bottom = level + "%";

    const statusBadge = document.getElementById("water-status");
    statusBadge.className = "status-badge";
    if (level >= 90) {
      statusBadge.innerText = "PENUH";
      statusBadge.classList.add("status-full");
    } else if (level <= 20) {
      statusBadge.innerText = "REDAH";
      statusBadge.classList.add("status-low");
    } else {
      statusBadge.innerText = "NORMAL";
      statusBadge.classList.add("status-normal");
    }

    updateControlsUI();
    document.getElementById("connection-status").innerHTML =
      `<span class="dot" style="background:#00ff88"></span> ONLINE`;
  } catch (e) {
    document.getElementById("connection-status").innerHTML =
      `<span class="dot" style="background:#ff3366"></span> OFFLINE`;
  }
}

function updateControlsUI() {
  const btnMode = document.getElementById("btn-mode");
  const btnPump = document.getElementById("btn-pump");
  const manualArea = document.getElementById("manual-area");

  if (currentMode === 1) {
    btnMode.innerText = "AUTOMATIC";
    btnMode.className = "auto";
    manualArea.style.opacity = "0.3";
    manualArea.style.pointerEvents = "none";
  } else {
    btnMode.innerText = "MANUAL";
    btnMode.className = "manual";
    manualArea.style.opacity = "1";
    manualArea.style.pointerEvents = "auto";
  }

  btnPump.innerText = currentPump === 1 ? "MATIKAN" : "NYALAKAN";
  btnPump.className = currentPump === 1 ? "on" : "off";
}

async function toggleMode() {
  const nextMode = currentMode === 1 ? 0 : 1;
  await fetch(`${BASE_URL}update?token=${AUTH_TOKEN}&V6=${nextMode}`);
  currentMode = nextMode;
  updateControlsUI();
}

async function togglePump() {
  const nextPump = currentPump === 1 ? 0 : 1;
  await fetch(`${BASE_URL}update?token=${AUTH_TOKEN}&V2=${nextPump}`);
  currentPump = nextPump;
  updateControlsUI();
}

setInterval(syncData, 2000);
syncData();
