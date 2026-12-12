// ==================== PENGATURAN PASSWORD PETUGAS ====================
const PASSWORDS = {
  safeguarding: "teknologiinformasi",
  pimpinan: "teknologiinformasi"
};

// ==================== DATA AWAL (DUMMY) ====================
const STORAGE_KEY = "kotakaduan_data_v2";
const defaultReports = [
  {
    kode: "ADU-52E17E5F5D",
    kategori: "Bullying",
    tingkat: "Berat",
    anonim: true,
    nama: "Anonim",
    kontak: "-",
    alamatWali: "Jl. Teuku Umar No. 14, Meulaboh",
    waWali: "081234567890",
    tanggalKejadian: "2026-12-08",
    lokasi: "SOS Children's Village",
    waktuLaporan: "08-12-2026 11:03",
    bulan: "2026-12",
    isi: "Terjadi perundungan verbal berulang di area bermain.",
    foto: "",
    status: "Diproses",
    catatanInternal: "Sudah dijadwalkan pendampingan konselor.",
    riwayat: [
      { status: "Baru", pesan: "Laporan telah diterima.", waktu: "08-12-2026 11:03" },
      { status: "Diproses", pesan: "Laporan sedang ditinjau oleh Tim Safeguarding.", waktu: "08-12-2026 13:15" }
    ]
  },
  {
    kode: "ADU-963D7AF134",
    kategori: "Kekerasan Fisik",
    tingkat: "Darurat",
    anonim: true,
    nama: "Anonim",
    kontak: "-",
    alamatWali: "Desa Rundeng, Johan Pahlawan",
    waWali: "085298765432",
    tanggalKejadian: "2026-11-24",
    lokasi: "Lapangan Utama",
    waktuLaporan: "24-11-2026 17:31",
    bulan: "2026-11",
    isi: "Terdapat tindakan dorongan fisik hingga menyebabkan memar.",
    foto: "",
    status: "Baru",
    catatanInternal: "",
    riwayat: [
      { status: "Baru", pesan: "Laporan telah diterima.", waktu: "24-11-2026 17:31" }
    ]
  },
  {
    kode: "ADU-BD07B9D63A",
    kategori: "Kehilangan Barang",
    tingkat: "Ringan",
    anonim: false,
    nama: "Raka (Fiktif)",
    kontak: "082111223344",
    alamatWali: "Jl. Manek Roo, Meulaboh",
    waWali: "082111223399",
    tanggalKejadian: "2026-12-07",
    lokasi: "Ruang Belajar",
    waktuLaporan: "07-12-2026 13:04",
    bulan: "2026-12",
    isi: "Tas sekolah dan perlengkapan tulis hilang setelah jam istirahat.",
    foto: "",
    status: "Baru",
    catatanInternal: "",
    riwayat: [
      { status: "Baru", pesan: "Laporan telah diterima.", waktu: "07-12-2026 13:04" }
    ]
  }
];

let reports = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultReports;
let currentUser = null; // null | "safeguarding" | "pimpinan"
let activeKode = null;

function saveReports() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

// ==================== NAVIGASI ====================
function renderNav(activePage) {
  const nav = document.getElementById("nav-links");
  let html = `
    <button class="nav-link ${activePage === 'beranda' ? 'active' : ''}" onclick="showPage('beranda')">Beranda</button>
    <button class="nav-link ${activePage === 'buat' ? 'active' : ''}" onclick="showPage('buat')">Buat Aduan</button>
    <button class="nav-link ${activePage === 'lacak' ? 'active' : ''}" onclick="showPage('lacak')">Lacak Aduan</button>
  `;
  if (currentUser) {
    const dashPage = currentUser === "pimpinan" ? "pimpinan" : "dashboard";
    const isDash = activePage === "dashboard" || activePage === "pimpinan" || activePage === "detail";
    html += `
      <button class="nav-link ${isDash ? 'active' : ''}" onclick="showPage('${dashPage}')">Dashboard</button>
      <button class="nav-link accent" onclick="logout()">Keluar</button>
    `;
  } else {
    html += `<button class="nav-link accent ${activePage === 'login' ? 'active' : ''}" onclick="showPage('login')">Login Petugas</button>`;
  }
  nav.innerHTML = html;
}

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.getElementById("page-" + pageId).classList.add("active");
  renderNav(pageId);
  if (pageId === "dashboard") renderDashboard();
  if (pageId === "pimpinan") renderPimpinan();
  window.scrollTo(0, 0);
}

// ==================== HELPER BADGE & FORMAT ====================
function statusBadge(st) {
  if (st === "Baru") return `<span class="badge st-baru">Baru</span>`;
  if (st === "Diproses") return `<span class="badge st-diproses">Diproses</span>`;
  if (st === "Selesai") return `<span class="badge st-selesai">Selesai</span>`;
  return `<span class="badge st-ditolak">${st}</span>`;
}

function tingkatBadge(tk) {
  const map = {
    Ringan: "sev-ringan",
    Sedang: "sev-sedang",
    Berat: "sev-berat",
    Darurat: "sev-darurat"
  };
  return `<span class="badge ${map[tk] || 'sev-ringan'}">${tk || 'Ringan'}</span>`;
}

function formatWA(num) {
  if (!num) return "";
  let clean = num.replace(/\D/g, "");
  if (clean.startsWith("0")) clean = "62" + clean.slice(1);
  return "https://wa.me/" + clean;
}

function nowFormatted() {
  const d = new Date();
  const pad = n => String(n).padStart(2, "0");
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ==================== FORM BUAT ADUAN ====================
function toggleAnonim() {
  const checked = document.getElementById("f-anonim").checked;
  document.getElementById("pelapor-fields").classList.toggle("hidden", checked);
}

document.getElementById("form-aduan").addEventListener("submit", function (e) {
  e.preventDefault();
  const anonim = document.getElementById("f-anonim").checked;
  const kode = "ADU-" + Math.random().toString(36).substring(2, 12).toUpperCase();
  const waktu = nowFormatted();
  const d = new Date();
  const bulan = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const fotoInput = document.getElementById("f-foto");
  const fotoName = fotoInput.files[0] ? fotoInput.files[0].name : "";

  const newReport = {
    kode,
    kategori: document.getElementById("f-kategori").value,
    tingkat: document.getElementById("f-tingkat").value,
    anonim,
    nama: anonim ? "Anonim" : (document.getElementById("f-nama").value.trim() || "Anonim"),
    kontak: anonim ? "-" : (document.getElementById("f-kontak").value.trim() || "-"),
    alamatWali: document.getElementById("f-alamat-wali").value.trim() || "-",
    waWali: document.getElementById("f-wa-wali").value.trim() || "-",
    tanggalKejadian: document.getElementById("f-tanggal").value || "-",
    lokasi: document.getElementById("f-lokasi").value.trim() || "-",
    waktuLaporan: waktu,
    bulan,
    isi: document.getElementById("f-isi").value.trim(),
    foto: fotoName,
    status: "Baru",
    catatanInternal: "",
    riwayat: [{ status: "Baru", pesan: "Laporan telah diterima.", waktu }]
  };

  reports.unshift(newReport);
  saveReports();
  this.reset();
  toggleAnonim();

  const box = document.getElementById("submit-success");
  box.innerHTML = `
    <strong>Pengaduan berhasil dikirim!</strong><br/>
    Simpan kode unik berikut untuk melacak status laporanmu:
    <div style="font-size:1.25rem; font-weight:800; margin:8px 0;">${kode}</div>
    <button class="btn btn-primary" style="padding:6px 14px; font-size:0.84rem;" onclick="lacakLangsung('${kode}')">Lacak Sekarang</button>
  `;
  box.classList.remove("hidden");
  window.scrollTo(0, 0);
});

function lacakLangsung(kode) {
  document.getElementById("lacak-kode").value = kode;
  showPage("lacak");
  cekStatus();
}

// ==================== LACAK ADUAN ====================
function cekStatus() {
  const kode = document.getElementById("lacak-kode").value.trim().toUpperCase();
  const box = document.getElementById("lacak-hasil");
  const r = reports.find(item => item.kode === kode);

  box.classList.remove("hidden");
  if (!r) {
    box.innerHTML = `<p style="color:#be123c; font-weight:600;">Kode pengaduan "${kode}" tidak ditemukan.</p>`;
    return;
  }

  const timelineHtml = r.riwayat.map(h => `
    <div class="timeline-item">
      <div style="font-weight:700; color:var(--navy);">${h.status}</div>
      <div style="font-size:0.92rem; margin:2px 0;">${h.pesan}</div>
      <div style="font-size:0.8rem; color:var(--text-muted);">${h.waktu}</div>
    </div>
  `).join("");

  box.innerHTML = `
    <h3 style="font-size:1.2rem; font-weight:800; color:var(--navy); margin-bottom:14px;">Status pengaduan</h3>
    <div class="info-row"><strong>Kode:</strong> ${r.kode}</div>
    <div class="info-row"><strong>Kategori:</strong> ${r.kategori}</div>
    <div class="info-row"><strong>Tingkat Aduan:</strong> ${tingkatBadge(r.tingkat)}</div>
    <div class="info-row"><strong>Dikirim:</strong> ${r.waktuLaporan}</div>
    <div class="info-row"><strong>Status:</strong> ${statusBadge(r.status)}</div>
    <h4 style="font-size:1rem; font-weight:700; color:var(--navy); margin-top:20px;">Informasi perkembangan</h4>
    <div class="timeline">${timelineHtml}</div>
  `;
}

// ==================== LOGIN / LOGOUT ====================
function prosesLogin() {
  const role = document.getElementById("login-role").value;
  const pass = document.getElementById("login-pass").value;

  if (pass !== PASSWORDS[role]) {
    alert("Kata sandi salah! Silakan coba lagi.");
    return;
  }

  currentUser = role;
  document.getElementById("login-pass").value = "";
  showPage(currentUser === "pimpinan" ? "pimpinan" : "dashboard");
}

function logout() {
  currentUser = null;
  showPage("beranda");
}

function kembaliKeDashboard() {
  showPage(currentUser === "pimpinan" ? "pimpinan" : "dashboard");
}

// ==================== DASHBOARD SAFEGUARDING ====================
function filterSemua() {
  document.getElementById("filter-kategori").value = "";
  document.getElementById("filter-tingkat").value = "";
  renderDashboard();
}

function renderDashboard() {
  const total = reports.length;
  const baru = reports.filter(r => r.status === "Baru").length;
  const proses = reports.filter(r => r.status === "Diproses").length;
  const selesai = reports.filter(r => r.status === "Selesai").length;

  document.getElementById("sg-stats").innerHTML = `
    <div class="stat-card"><div class="stat-label">Total laporan</div><div class="stat-value">${total}</div></div>
    <div class="stat-card"><div class="stat-label">Laporan baru</div><div class="stat-value">${baru}</div></div>
    <div class="stat-card"><div class="stat-label">Diproses</div><div class="stat-value">${proses}</div></div>
    <div class="stat-card"><div class="stat-label">Selesai</div><div class="stat-value">${selesai}</div></div>
  `;
  document.getElementById("sg-notif").textContent = `Notifikasi belum dibaca: ${baru}`;

  const fKat = document.getElementById("filter-kategori").value;
  const fTkt = document.getElementById("filter-tingkat").value;
  const filtered = reports.filter(r => (!fKat || r.kategori === fKat) && (!fTkt || r.tingkat === fTkt));

  document.getElementById("sg-tbody").innerHTML = filtered.map(r => `
    <tr>
      <td style="font-weight:600;">${r.kode}</td>
      <td>${r.kategori}</td>
      <td>${tingkatBadge(r.tingkat)}</td>
      <td>${r.waktuLaporan}</td>
      <td>${statusBadge(r.status)}</td>
      <td><button class="link-action" onclick="bukaDetail('${r.kode}')">Detail</button></td>
    </tr>
  `).join("") || `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Tidak ada laporan yang cocok.</td></tr>`;
}

// ==================== DETAIL PENGADUAN ====================
function bukaDetail(kode) {
  activeKode = kode;
  const r = reports.find(item => item.kode === kode);
  if (!r) return;

  document.getElementById("detail-kode").textContent = "Kode " + r.kode;
  const waBtn = (r.waWali && r.waWali !== "-")
    ? `<a class="btn btn-wa" href="${formatWA(r.waWali)}" target="_blank">Chat WA</a>`
    : "";

  document.getElementById("detail-info").innerHTML = `
    <h3 class="card-title">Informasi laporan</h3>
    <div class="info-row"><strong>Kategori:</strong> ${r.kategori}</div>
    <div class="info-row"><strong>Tingkat Aduan:</strong> ${tingkatBadge(r.tingkat)}</div>
    <div class="info-row"><strong>Status:</strong> ${statusBadge(r.status)}</div>
    <div class="info-row"><strong>Pelapor:</strong> ${r.nama}</div>
    <div class="info-row"><strong>Kontak:</strong> ${r.kontak}</div>
    <div class="info-row"><strong>Alamat Wali / Orang Tua:</strong> ${r.alamatWali || "-"}</div>
    <div class="info-row"><strong>No. WA Wali / Orang Tua:</strong> ${r.waWali || "-"} ${waBtn}</div>
    <div class="info-row"><strong>Tanggal kejadian:</strong> ${r.tanggalKejadian}</div>
    <div class="info-row"><strong>Lokasi:</strong> ${r.lokasi}</div>
    <div class="info-row"><strong>Waktu laporan:</strong> ${r.waktuLaporan}</div>
    <div style="margin-top:18px; padding-top:14px; border-top:1px solid var(--border);">
      <div style="font-weight:700; color:var(--navy); margin-bottom:6px;">Isi pengaduan</div>
      <p style="white-space:pre-wrap; font-size:0.94rem;">${r.isi}</p>
    </div>
    <div class="info-row" style="margin-top:14px;">
      <strong>Bukti terlampir:</strong> ${r.foto ? r.foto : "Tidak ada lampiran"}
    </div>
  `;

  document.getElementById("upd-status").value = r.status;
  document.getElementById("upd-tingkat").value = r.tingkat || "Ringan";
  document.getElementById("upd-pesan").value = "";
  document.getElementById("upd-catatan").value = r.catatanInternal || "";
  showPage("detail");
}

function simpanPembaruan() {
  const r = reports.find(item => item.kode === activeKode);
  if (!r) return;

  const newStatus = document.getElementById("upd-status").value;
  const newTingkat = document.getElementById("upd-tingkat").value;
  const pesan = document.getElementById("upd-pesan").value.trim() || `Status diperbarui menjadi ${newStatus}.`;

  r.status = newStatus;
  r.tingkat = newTingkat;
  r.catatanInternal = document.getElementById("upd-catatan").value.trim();
  r.riwayat.push({ status: newStatus, pesan, waktu: nowFormatted() });

  saveReports();
  alert("Pembaruan berhasil disimpan!");
  bukaDetail(activeKode);
}

// ==================== DASHBOARD PIMPINAN ====================
function renderBarList(containerId, entries, maxVal) {
  const el = document.getElementById(containerId);
  el.innerHTML = entries.map(([label, count]) => {
    const pct = maxVal ? Math.round((count / maxVal) * 100) : 0;
    return `
      <div class="bar-row">
        <span>${label}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        <strong style="text-align:right;">${count}</strong>
      </div>
    `;
  }).join("");
}

function renderPimpinan() {
  const total = reports.length;
  const baru = reports.filter(r => r.status === "Baru").length;
  const proses = reports.filter(r => r.status === "Diproses").length;
  const selesai = reports.filter(r => r.status === "Selesai").length;

  document.getElementById("pm-stats").innerHTML = `
    <div class="stat-card"><div class="stat-label">Total laporan</div><div class="stat-value">${total}</div></div>
    <div class="stat-card"><div class="stat-label">Baru</div><div class="stat-value">${baru}</div></div>
    <div class="stat-card"><div class="stat-label">Diproses</div><div class="stat-value">${proses}</div></div>
    <div class="stat-card"><div class="stat-label">Selesai</div><div class="stat-value">${selesai}</div></div>
  `;

  const kategoriList = ["Bullying", "Kekerasan Fisik", "Pelecehan", "Kehilangan Barang", "Pengaduan Umum"];
  renderBarList("chart-kategori", kategoriList.map(k => [k, reports.filter(r => r.kategori === k).length]), total || 1);

  const statusList = ["Baru", "Diproses", "Selesai", "Tidak dapat ditindaklanjuti"];
  renderBarList("chart-status", statusList.map(s => [s, reports.filter(r => r.status === s).length]), total || 1);

  const tingkatList = ["Ringan", "Sedang", "Berat", "Darurat"];
  renderBarList("chart-tingkat", tingkatList.map(t => [t, reports.filter(r => r.tingkat === t).length]), total || 1);

  const bulanMap = {};
  reports.forEach(r => {
    bulanMap[r.bulan] = (bulanMap[r.bulan] || 0) + 1;
  });
  const bulanEntries = Object.entries(bulanMap).sort();
  const maxBulan = Math.max(...bulanEntries.map(e => e[1]), 1);
  renderBarList("chart-bulanan", bulanEntries, maxBulan);

  document.getElementById("rekap-tbody").innerHTML = reports.map(r => `
    <tr>
      <td>${r.kode}</td>
      <td>${r.kategori}</td>
      <td>${tingkatBadge(r.tingkat)}</td>
      <td>${r.alamatWali || "-"}</td>
      <td>${r.waWali || "-"}</td>
      <td>${statusBadge(r.status)}</td>
      <td>${r.waktuLaporan}</td>
    </tr>
  `).join("");
}

function toggleRekap() {
  document.getElementById("rekap-box").classList.toggle("hidden");
}

function unduhCSV() {
  const headers = ["Kode", "Kategori", "Tingkat Aduan", "Pelapor", "Alamat Wali", "WA Wali", "Lokasi", "Status", "Waktu"];
  const rows = reports.map(r => [
    r.kode, r.kategori, r.tingkat, r.nama, r.alamatWali, r.waWali, r.lokasi, r.status, r.waktuLaporan
  ].map(v => `"${String(v || "").replace(/"/g, '""')}"`).join(","));

  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "rekap_kotak_aduan.csv";
  a.click();
}

// INIT
renderNav("beranda");