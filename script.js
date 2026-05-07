const AUTH_TOKEN = "foJ_M3GQPdWrbfA82tNZkUNwWmtLgDf0";
const BASE_URL = "https://blynk.cloud/external/api/";

// --- KONFIGURASI WADAH TECNO LESTARI ---
const TINGGI_WADAH_MAKS = 14; // Tinggi wadah dalam cm

let currentMode = 1; // 1: Auto, 0: Manual
let currentPump = 0; // 1: On, 0: Off

/**
 * Fungsi Navigasi Halaman
 */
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

/**
 * Fungsi Utama Sinkronisasi Data dari Blynk
 */
async function syncData() {
  try {
    // Ambil Data dari Blynk sesuai Datastream di Screenshot (V1, V2, V6)
    const [resV1, resV2, resV6] = await Promise.all([
      fetch(`${BASE_URL}get?token=${AUTH_TOKEN}&V1`),
      fetch(`${BASE_URL}get?token=${AUTH_TOKEN}&V2`),
      fetch(`${BASE_URL}get?token=${AUTH_TOKEN}&V6`),
    ]);

    // Ambil teks mentah
    const v1Text = await resV1.text();
    const v2Text = await resV2.text();
    const v6Text = await resV6.text();

    // Konversi nilai sesuai tipe data di Blynk (Double untuk V1, Integer untuk V2 & V6)
    const rawValue = parseFloat(v1Text); // Mendukung tipe Double (desimal)
    currentPump = parseInt(v2Text); // Tipe Integer
    currentMode = parseInt(v6Text); // Tipe Integer

    /* LOGIKA KALIBRASI & PRESISI 17 CM:
       Jika rawValue (jarak) semakin kecil, maka air semakin penuh.
    */
    let level;
    if (!isNaN(rawValue)) {
      // Jika rawValue adalah jarak dalam cm (0 - 17)
      if (rawValue <= TINGGI_WADAH_MAKS) {
        let calculated =
          ((TINGGI_WADAH_MAKS - rawValue) / TINGGI_WADAH_MAKS) * 100;
        level = Math.max(0, Math.min(100, Math.round(calculated)));
      } else {
        // Jika ternyata nilai V1 sudah dikirim dalam bentuk persentase (0-100) dari ESP32
        level = Math.max(0, Math.min(100, Math.round(rawValue)));
      }
    } else {
      level = 0;
    }

    // --- UPDATE UI MONITORING ---
    document.getElementById("percentage-display").innerText = level + "%";
    document.getElementById("water-level").style.height = level + "%";
    document.getElementById("wave-effect").style.bottom = level + "%";

    const statusBadge = document.getElementById("water-status");
    statusBadge.className = "status-badge";

    // Logika Status (RENDAH, NORMAL, PENUH)
    if (level >= 90) {
      statusBadge.innerText = "PENUH";
      statusBadge.classList.add("status-full");
    } else if (level <= 20) {
      statusBadge.innerText = "RENDAH";
      statusBadge.classList.add("status-low");
    } else {
      statusBadge.innerText = "NORMAL";
      statusBadge.classList.add("status-normal");
    }

    updateControlsUI();

    // Status Koneksi
    document.getElementById("connection-status").innerHTML =
      `<span class="dot" style="background:#00ff88"></span> ONLINE`;
  } catch (e) {
    console.error("Gagal sinkronisasi data Blynk:", e);
    document.getElementById("connection-status").innerHTML =
      `<span class="dot" style="background:#ff3366"></span> OFFLINE`;
  }
}

/**
 * Fungsi Update Tampilan Tombol Kontrol
 */
function updateControlsUI() {
  const btnMode = document.getElementById("btn-mode");
  const btnPump = document.getElementById("btn-pump");
  const manualArea = document.getElementById("manual-area");

  // Update UI Berdasarkan Mode (V6)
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

  // Update UI Berdasarkan Status Pompa (V2)
  btnPump.innerText = currentPump === 1 ? "MATIKAN" : "NYALAKAN";
  btnPump.className = currentPump === 1 ? "on" : "off";
}

/**
 * Fungsi Toggle Mode (V6)
 */
async function toggleMode() {
  const nextMode = currentMode === 1 ? 0 : 1;
  try {
    await fetch(`${BASE_URL}update?token=${AUTH_TOKEN}&V6=${nextMode}`);
    currentMode = nextMode;
    updateControlsUI();
  } catch (err) {
    console.error("Gagal update Mode:", err);
  }
}

/**
 * Fungsi Toggle Pompa (V2)
 */
async function togglePump() {
  const nextPump = currentPump === 1 ? 0 : 1;
  try {
    await fetch(`${BASE_URL}update?token=${AUTH_TOKEN}&V2=${nextPump}`);
    currentPump = nextPump;
    updateControlsUI();
  } catch (err) {
    console.error("Gagal update Pompa:", err);
  }
}

// Jalankan sinkronisasi setiap 2 detik agar real-time
setInterval(syncData, 2000);

// Panggil pertama kali saat halaman dibuka
syncData();
