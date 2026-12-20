window.activeSubPerangkat = 'banktp';
window.activeSubAsesmen = 'kktp';

function initApp() {
  try {
    const s = localStorage.getItem('siadmin_sdmi_data');
    if (s) appData = Object.assign(appData, JSON.parse(s));
  } catch (e) {}
  if (!appData.mapel || !appData.mapel.length) {
    appData.mapel = JSON.parse(JSON.stringify(templates.SD));
    localStorage.setItem('siadmin_sdmi_data', JSON.stringify(appData));
  }
  populateIdentitasForm();
  renderMapel();
  renderSiswa();
  updateDashboard();
  initPerangkat();
  initAsesmen();
}

function saveToStorage() {
  localStorage.setItem('siadmin_sdmi_data', JSON.stringify(appData));
  updateDashboard();
}

function showToast(msg) {
  const t = el('toast');
  if (!t) { alert(msg); return; }
  if (el('toast-msg')) el('toast-msg').textContent = msg;
  t.classList.remove('hidden');
  t.style.display = 'block';
  setTimeout(() => { t.classList.add('hidden'); t.style.display = 'none'; }, 3000);
}

function autoSetFase() {
  const k = el('in-kelas').value;
  el('in-fase').value = (k === 'Kelas 1' || k === 'Kelas 2') ? 'Fase A' : (k === 'Kelas 3' || k === 'Kelas 4') ? 'Fase B' : 'Fase C';
}

function populateIdentitasForm() {
  const id = appData.identitas || {};
  ['jenis','sekolah','npsn','alamat','kepsek','guru','kelas','fase','tapel','semester'].forEach(k => {
    if (el('in-' + k) && id[k]) el('in-' + k).value = id[k];
  });
  if (el('in-nip-kepsek')) el('in-nip-kepsek').value = id.nipKepsek || '';
  if (el('in-nip-guru')) el('in-nip-guru').value = id.nipGuru || '';
  const r = document.querySelector('input[name="metodeNilai"][value="' + (id.metodeNilai || 'rata_rata') + '"]');
  if (r) r.checked = true;
}

function saveIdentitas(e) {
  if (e) e.preventDefault();
  const r = document.querySelector('input[name="metodeNilai"]:checked');
  appData.identitas = {
    jenis: el('in-jenis').value, sekolah: el('in-sekolah').value, npsn: el('in-npsn').value, alamat: el('in-alamat').value,
    kepsek: el('in-kepsek').value, nipKepsek: el('in-nip-kepsek').value, guru: el('in-guru').value, nipGuru: el('in-nip-guru').value,
    kelas: el('in-kelas').value, fase: el('in-fase').value, tapel: el('in-tapel').value, semester: el('in-semester').value,
    metodeNilai: r ? r.value : 'rata_rata'
  };
  saveToStorage();
  ['tp-kelas-select', 'prota-kelas-select', 'promes-kelas-select'].forEach(id => { if (el(id)) el(id).value = appData.identitas.kelas; });
  showToast('Identitas & kebijakan penilaian berhasil disimpan!');
}

function applyTemplate(type) {
  if (confirm('Ganti daftar mata pelajaran dengan Template ' + type + '?')) {
    appData.mapel = JSON.parse(JSON.stringify(templates[type]));
    appData.identitas.jenis = type;
    if (el('in-jenis')) el('in-jenis').value = type;
    saveToStorage(); renderMapel(); syncMapelDropdowns();
    showToast('Template ' + type + ' berhasil diterapkan!');
  }
}

function addMapel() {
  const nama = el('new-mapel-nama').value.trim();
  const kode = el('new-mapel-kode').value.trim().toUpperCase();
  const kelompok = el('new-mapel-kelompok').value;
  const jp = parseInt(el('new-mapel-jp').value) || 2;
  if (!nama) { alert('Nama mata pelajaran tidak boleh kosong!'); return; }
  appData.mapel.push({ nama, kode: kode || nama.substring(0, 4).toUpperCase(), kelompok, jp });
  el('new-mapel-nama').value = ''; el('new-mapel-kode').value = ''; el('new-mapel-jp').value = '2';
  saveToStorage(); renderMapel(); syncMapelDropdowns();
  showToast('Mata pelajaran baru berhasil ditambahkan!');
}

function renderMapel() {
  const tbody = el('tbody-mapel'); if (!tbody) return;
  tbody.innerHTML = ''; let totalJp = 0;
  appData.mapel.forEach((m, idx) => {
    totalJp += (parseInt(m.jp) || 0);
    const tr = tbody.insertRow();
    tr.insertCell().textContent = idx + 1;
    const c2 = tr.insertCell(); const inpN = document.createElement('input'); inpN.type = 'text'; inpN.value = m.nama;
    inpN.onchange = () => { appData.mapel[idx].nama = inpN.value; saveToStorage(); syncMapelDropdowns(); }; c2.appendChild(inpN);
    const c3 = tr.insertCell(); const inpK = document.createElement('input'); inpK.type = 'text'; inpK.value = m.kode;
    inpK.onchange = () => { appData.mapel[idx].kode = inpK.value.toUpperCase(); saveToStorage(); }; c3.appendChild(inpK);
    tr.insertCell().textContent = m.kelompok;
    const c5 = tr.insertCell(); const inpJ = document.createElement('input'); inpJ.type = 'number'; inpJ.value = m.jp; inpJ.style.width = '65px';
    inpJ.onchange = () => { appData.mapel[idx].jp = parseInt(inpJ.value) || 0; saveToStorage(); renderMapel(); }; c5.appendChild(inpJ);
    tr.insertCell().textContent = (m.jp * 36) + ' JP';
    const c7 = tr.insertCell(); const btnD = document.createElement('button'); btnD.type = 'button'; btnD.textContent = 'Hapus';
    btnD.onclick = () => { if (confirm('Hapus ' + m.nama + '?')) { appData.mapel.splice(idx, 1); saveToStorage(); renderMapel(); syncMapelDropdowns(); } }; c7.appendChild(btnD);
  });
  if (el('total-jp-minggu')) el('total-jp-minggu').textContent = totalJp + ' JP';
  if (el('total-jp-tahun')) el('total-jp-tahun').textContent = (totalJp * 36) + ' JP';
}

function saveSiswa(e) {
  if (e) e.preventDefault();
  const idx = parseInt(el('edit-siswa-index').value);
  const obj = { nisn: el('sis-nisn').value.trim(), nama: el('sis-nama').value.trim(), jk: el('sis-jk').value, agama: el('sis-agama').value, ttl: el('sis-ttl').value.trim(), ortu: el('sis-ortu').value.trim() };
  if (idx >= 0) { appData.siswa[idx] = obj; showToast('Data siswa diperbarui!'); }
  else { appData.siswa.push(obj); showToast('Siswa berhasil ditambahkan!'); }
  resetFormSiswa(); saveToStorage(); renderSiswa();
}

function resetFormSiswa() {
  el('form-siswa').reset(); el('edit-siswa-index').value = '-1';
  el('btn-submit-siswa').textContent = '➕ Tambah Siswa'; el('btn-cancel-siswa').classList.add('hidden');
}

function renderSiswa() {
  const tbody = el('tbody-siswa'); if (!tbody) return;
  const kw = (el('search-siswa')?.value || '').toLowerCase();
  tbody.innerHTML = '';
  const list = appData.siswa.map((s, i) => ({ ...s, i })).filter(s => s.nama.toLowerCase().includes(kw) || s.nisn.toLowerCase().includes(kw));
  if (list.length === 0) { const tr = tbody.insertRow(); const td = tr.insertCell(); td.colSpan = 8; td.textContent = 'Belum ada data siswa.'; return; }
  list.forEach((s, no) => {
    const tr = tbody.insertRow();
    tr.insertCell().textContent = no + 1; tr.insertCell().textContent = s.nisn; tr.insertCell().textContent = s.nama;
    tr.insertCell().textContent = s.jk; tr.insertCell().textContent = s.agama || 'Islam'; tr.insertCell().textContent = s.ttl || '-'; tr.insertCell().textContent = s.ortu || '-';
    const act = tr.insertCell();
    const bEdit = document.createElement('button'); bEdit.type = 'button'; bEdit.textContent = 'Edit ';
    bEdit.onclick = () => {
      el('edit-siswa-index').value = s.i; el('sis-nisn').value = s.nisn; el('sis-nama').value = s.nama;
      el('sis-jk').value = s.jk; el('sis-agama').value = s.agama || 'Islam'; el('sis-ttl').value = s.ttl; el('sis-ortu').value = s.ortu;
      el('btn-submit-siswa').textContent = 'Update Siswa'; el('btn-cancel-siswa').classList.remove('hidden');
    };
    const bDel = document.createElement('button'); bDel.type = 'button'; bDel.textContent = 'Hapus';
    bDel.onclick = () => { if (confirm('Hapus ' + s.nama + '?')) { appData.siswa.splice(s.i, 1); saveToStorage(); renderSiswa(); } };
    act.appendChild(bEdit); act.appendChild(bDel);
  });
}

function updateDashboard() {
  const id = appData.identitas || {};
  if (el('dash-jenjang-badge')) el('dash-jenjang-badge').textContent = 'Jenjang ' + (id.jenis || 'SD');
  if (el('dash-sekolah')) el('dash-sekolah').textContent = id.sekolah || 'Nama Sekolah Belum Diatur';
  if (el('dash-guru')) el('dash-guru').textContent = 'Guru: ' + (id.guru || '-') + ' • ' + (id.kelas || '-') + ' (' + (id.fase || '-') + ') • TA ' + (id.tapel || '-') + ' • Semester ' + (id.semester || '1');
  const totalJp = appData.mapel.reduce((sum, m) => sum + (parseInt(m.jp) || 0), 0);
  if (el('dash-total-mapel')) el('dash-total-mapel').textContent = appData.mapel.length + ' Mapel';
  if (el('dash-total-jp')) el('dash-total-jp').textContent = 'Total ' + totalJp + ' JP / Minggu (' + (totalJp * 36) + ' JP/Thn)';
  const l = appData.siswa.filter(s => s.jk === 'L').length, p = appData.siswa.filter(s => s.jk === 'P').length;
  if (el('dash-total-siswa')) el('dash-total-siswa').textContent = appData.siswa.length + ' Siswa';
  if (el('dash-gender-siswa')) el('dash-gender-siswa').textContent = 'Laki-laki: ' + l + ' | Perempuan: ' + p;
  const mMap = {
    rata_rata: ['1. Sistem Rata-rata (Simple Average)', 'Nilai rapor dihitung otomatis dari rata-rata seluruh nilai TP.'],
    pembobotan: ['2. Sistem Pembobotan per TP (Weighted)', 'Nilai rapor dihitung berdasarkan persentase bobot masing-masing TP.'],
    persentase: ['3. Persentase Ketuntasan TP (Mastery)', 'Nilai rapor dihitung dari persentase jumlah TP yang tuntas mencapai KKTP.']
  };
  const info = mMap[id.metodeNilai || 'rata_rata'];
  if (el('dash-metode-nilai')) el('dash-metode-nilai').textContent = info[0];
  if (el('dash-metode-desc')) el('dash-metode-desc').textContent = info[1];
}

function exportBackup() {
  const a = document.createElement('a');
  a.href = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(appData, null, 2));
  a.download = 'backup_siadmin.json';
  document.body.appendChild(a); a.click(); a.remove();
  showToast('File backup berhasil diunduh!');
}

function importBackup(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = ev => {
    try {
      const d = JSON.parse(ev.target.result);
      if (d.identitas && d.mapel && d.siswa) {
        appData = Object.assign(appData, d);
        saveToStorage(); populateIdentitasForm(); renderMapel(); renderSiswa(); initPerangkat(); initAsesmen();
        showToast('Data berhasil dimuat!');
      }
    } catch (err) { alert('File tidak valid.'); }
  };
  r.readAsText(f);
}

const defaultKaldik = [
  { smtr: '1', bulan: 'Juli', jml: 3, tdk: 1, ket: 'MPLS & Awal Tahun Ajaran' },
  { smtr: '1', bulan: 'Agustus', jml: 4, tdk: 0, ket: 'HUT RI & Kegiatan Sekolah' },
  { smtr: '1', bulan: 'September', jml: 4, tdk: 1, ket: 'Asesmen Tengah Semester 1' },
  { smtr: '1', bulan: 'Oktober', jml: 5, tdk: 0, ket: 'Pekan Efektif Belajar' },
  { smtr: '1', bulan: 'November', jml: 4, tdk: 0, ket: 'Pekan Efektif Belajar' },
  { smtr: '1', bulan: 'Desember', jml: 4, tdk: 3, ket: 'ASAS 1, Rapor & Libur Smtr 1' },
  { smtr: '2', bulan: 'Januari', jml: 4, tdk: 0, ket: 'Awal Semester 2' },
  { smtr: '2', bulan: 'Februari', jml: 4, tdk: 0, ket: 'Pekan Efektif Belajar' },
  { smtr: '2', bulan: 'Maret', jml: 4, tdk: 2, ket: 'Libur Awal Puasa & Idul Fitri' },
  { smtr: '2', bulan: 'April', jml: 5, tdk: 1, ket: 'Asesmen Tengah Semester 2' },
  { smtr: '2', bulan: 'Mei', jml: 4, tdk: 0, ket: 'Pekan Efektif Belajar' },
  { smtr: '2', bulan: 'Juni', jml: 4, tdk: 3, ket: 'ASAT, Rapor & Libur Kenaikan' }
];

function initPerangkat() {
  if (!appData.kaldik || !appData.kaldik.length) appData.kaldik = JSON.parse(JSON.stringify(defaultKaldik));
  if (!appData.tpList || !appData.tpList.length) appData.tpList = JSON.parse(JSON.stringify(defaultMasterTP));
  const klsAktif = (appData.identitas && appData.identitas.kelas) ? appData.identitas.kelas : 'Kelas 4';
  ['tp-kelas-select', 'prota-kelas-select', 'promes-kelas-select'].forEach(id => { if (el(id)) el(id).value = klsAktif; });
  syncMapelDropdowns(); renderPerangkatAll();
}

function renderPerangkatAll() { syncMapelDropdowns(); renderBankTP(); renderKaldik(); renderProta(); renderPromes(); }

function syncMapelDropdowns() {
  ['tp-mapel-select', 'prota-mapel-select', 'promes-mapel-select', 'as-mapel-select'].forEach(id => {
    const sel = el(id); if (!sel) return;
    const prev = sel.value; sel.innerHTML = '';
    appData.mapel.forEach((m, i) => {
      const opt = document.createElement('option'); opt.value = i; opt.textContent = (i + 1) + '. ' + m.nama; sel.appendChild(opt);
    });
    if (prev && appData.mapel[prev]) sel.value = prev;
  });
}

function renderKaldik() {
  const tbody = el('tbody-kaldik'); if (!tbody) return;
  tbody.innerHTML = ''; let ef1 = 0, ef2 = 0;
  appData.kaldik.forEach((row, idx) => {
    const ef = Math.max(0, (parseInt(row.jml) || 0) - (parseInt(row.tdk) || 0));
    if (row.smtr === '1') ef1 += ef; else ef2 += ef;
    const tr = tbody.insertRow();
    tr.insertCell().textContent = 'Smtr ' + row.smtr; tr.insertCell().textContent = row.bulan;
    const c1 = tr.insertCell(); const i1 = document.createElement('input'); i1.type = 'number'; i1.value = row.jml; i1.style.width = '60px';
    i1.onchange = () => { appData.kaldik[idx].jml = parseInt(i1.value) || 0; saveToStorage(); renderKaldik(); }; c1.appendChild(i1);
    const c2 = tr.insertCell(); const i2 = document.createElement('input'); i2.type = 'number'; i2.value = row.tdk; i2.style.width = '60px';
    i2.onchange = () => { appData.kaldik[idx].tdk = parseInt(i2.value) || 0; saveToStorage(); renderKaldik(); }; c2.appendChild(i2);
    const c3 = tr.insertCell(); const b = document.createElement('b'); b.textContent = ef + ' Mgg'; c3.appendChild(b);
    const c4 = tr.insertCell(); const i4 = document.createElement('input'); i4.type = 'text'; i4.value = row.ket || '';
    i4.onchange = () => { appData.kaldik[idx].ket = i4.value; saveToStorage(); }; c4.appendChild(i4);
  });
  if (el('total-minggu-efektif')) el('total-minggu-efektif').textContent = 'Smtr 1: ' + ef1 + ' Mgg | Smtr 2: ' + ef2 + ' Mgg';
}

function addTP() {
  const kls = el('tp-kelas-select').value; const m = appData.mapel[el('tp-mapel-select').value]; if (!m) return;
  const jenjang = (appData.identitas && appData.identitas.jenis) ? appData.identitas.jenis : 'SD';
  const isPABP = jenjang === 'SD' && m.nama.toLowerCase().includes('agama');
  const agama = isPABP ? prompt('Ketik Agama untuk TP ini (Islam / Kristen / Katolik / Hindu / Buddha / Khonghucu / Penghayat Kepercayaan):', 'Islam') : 'Umum';
  const existing = appData.tpList.filter(t => t.jenjang === jenjang && t.kelas === kls && t.mapel === m.nama && (!isPABP || t.agama === agama));
  const kode = el('new-tp-kode').value.trim() || ('TP.' + (existing.length + 1));
  const deskripsi = el('new-tp-deskripsi').value.trim(); const smtr = el('new-tp-semester').value; const jp = parseInt(el('new-tp-jp').value) || 6;
  if (!deskripsi) { alert('Rumusan Tujuan Pembelajaran tidak boleh kosong!'); return; }
  appData.tpList.push({ id: Date.now(), jenjang, kelas: kls, mapel: m.nama, agama: agama || 'Umum', kode, deskripsi, smtr, jp });
  el('new-tp-kode').value = ''; el('new-tp-deskripsi').value = '';
  saveToStorage(); renderBankTP(); showToast('TP berhasil disimpan!');
}

function renderBankTP() {
  const kls = el('tp-kelas-select')?.value || 'Kelas 4'; const m = appData.mapel[el('tp-mapel-select')?.value]; const tbody = el('tbody-banktp');
  if (!tbody || !m) return;
  const jenjang = (appData.identitas && appData.identitas.jenis) ? appData.identitas.jenis : 'SD';
  const kktpObj = getKKTP(m.nama); if (el('tp-kktp-input')) el('tp-kktp-input').value = kktpObj.cukupMin;
  tbody.innerHTML = '';
  const list = appData.tpList.filter(t => (!t.jenjang || t.jenjang === jenjang) && (!t.kelas || t.kelas === kls) && t.mapel === m.nama);
  if (list.length === 0) { const r = tbody.insertRow(); const c = r.insertCell(); c.colSpan = 5; c.textContent = 'Belum ada TP untuk ' + m.nama + ' (' + kls + ').'; return; }
  list.forEach(t => {
    const tr = tbody.insertRow();
    const c1 = tr.insertCell(); const i1 = document.createElement('input'); i1.type = 'text'; i1.value = t.kode + (t.agama && t.agama !== 'Umum' ? ' (' + t.agama + ')' : '');
    i1.onchange = () => { t.kode = i1.value; saveToStorage(); }; c1.appendChild(i1);
    const c2 = tr.insertCell(); const i2 = document.createElement('input'); i2.type = 'text'; i2.value = t.deskripsi;
    i2.onchange = () => { t.deskripsi = i2.value; saveToStorage(); }; c2.appendChild(i2);
    const c3 = tr.insertCell(); const s3 = document.createElement('select');
    ['1', '2'].forEach(v => { const o = document.createElement('option'); o.value = v; o.textContent = 'Smtr ' + v; s3.appendChild(o); });
    s3.value = t.smtr; s3.onchange = () => { t.smtr = s3.value; saveToStorage(); }; c3.appendChild(s3);
    const c4 = tr.insertCell(); const i4 = document.createElement('input'); i4.type = 'number'; i4.value = t.jp; i4.style.width = '60px';
    i4.onchange = () => { t.jp = parseInt(i4.value) || 0; saveToStorage(); }; c4.appendChild(i4);
    const c5 = tr.insertCell(); const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Hapus';
    b.onclick = () => { appData.tpList = appData.tpList.filter(x => x.id !== t.id); saveToStorage(); renderBankTP(); }; c5.appendChild(b);
  });
}

function saveKKTPMapel() {
  const m = appData.mapel[el('tp-mapel-select').value]; if (!m) return;
  const val = parseFloat(el('tp-kktp-input').value) || 70;
  const k = getKKTP(m.nama); k.pbMax = +(val - 0.01).toFixed(2); k.cukupMin = val;
  appData.kktpRentang[m.nama] = k; saveToStorage(); showToast('KKTP ' + m.nama + ' diperbarui!');
}

function exportMasterTPCode() {
  const code = 'const defaultMasterTP = ' + JSON.stringify(appData.tpList) + ';';
  navigator.clipboard.writeText(code).then(() => showToast('Kode Master TP disalin!')).catch(() => prompt('Salin kode ini:', code));
}
function renderProta() {
  const area = el('area-cetak-prota'); const kls = el('prota-kelas-select')?.value || 'Kelas 4';
  const m = appData.mapel[el('prota-mapel-select')?.value]; if (!area || !m) return;
  const jenjang = (appData.identitas && appData.identitas.jenis) ? appData.identitas.jenis : 'SD';
  const list = appData.tpList.filter(t => (!t.jenjang || t.jenjang === jenjang) && (!t.kelas || t.kelas === kls) && t.mapel === m.nama);
  area.innerHTML = '';
  const hJudul = document.createElement('h4');
  hJudul.style.cssText = 'text-align:center;font-weight:700;margin:8px 0 12px;color:#1e3a8a;text-transform:uppercase;';
  hJudul.textContent = 'PROGRAM TAHUNAN (PROTA) ' + m.nama + ' (' + kls + ')';
  area.appendChild(hJudul);

  const tbl = document.createElement('table');
  const hr = tbl.createTHead().insertRow();
  ['No', 'Kode', 'Tujuan Pembelajaran (' + kls + ')', 'Semester', 'JP'].forEach(h => { const th = document.createElement('th'); th.textContent = h; hr.appendChild(th); });
  const tb = tbl.createTBody(); let tot = 0;
  if (list.length === 0) { const r = tb.insertRow(); const c = r.insertCell(); c.colSpan = 5; c.textContent = 'Belum ada TP untuk ' + m.nama + ' (' + kls + ').'; }
  list.forEach((t, i) => {
    tot += (parseInt(t.jp) || 0); const r = tb.insertRow();
    r.insertCell().textContent = i + 1; r.insertCell().textContent = t.kode; r.insertCell().textContent = t.deskripsi; r.insertCell().textContent = 'Smtr ' + t.smtr; r.insertCell().textContent = t.jp + ' JP';
  });
  const fr = tbl.createTFoot().insertRow(); const fc1 = fr.insertCell(); fc1.colSpan = 4; fc1.style.textAlign = 'right'; fc1.textContent = 'Total Alokasi Tahunan:';
  fr.insertCell().textContent = tot + ' JP'; area.appendChild(tbl);
}

function renderPromes() {
  const area = el('area-cetak-promes'); const kls = el('promes-kelas-select')?.value || 'Kelas 4';
  const m = appData.mapel[el('promes-mapel-select')?.value]; const smtr = el('promes-smtr-select')?.value || '1';
  if (!area || !m) return;
  const jenjang = (appData.identitas && appData.identitas.jenis) ? appData.identitas.jenis : 'SD';
  const smtrRomawi = smtr === '1' ? 'I (GANJIL)' : 'II (GENAP)';
  const bln = smtr === '1' ? ['Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'] : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'];
  const list = appData.tpList.filter(t => (!t.jenjang || t.jenjang === jenjang) && (!t.kelas || t.kelas === kls) && t.mapel === m.nama && t.smtr === smtr);
  area.innerHTML = '';
  const hJudul = document.createElement('h4');
  hJudul.style.cssText = 'text-align:center;font-weight:700;margin:8px 0 12px;color:#1e3a8a;text-transform:uppercase;';
  hJudul.textContent = 'PROGRAM SEMESTER (PROMES) SEMESTER ' + smtrRomawi + ' ' + m.nama + ' (' + kls + ')';
  area.appendChild(hJudul);

  const tbl = document.createElement('table');
  const hr = tbl.createTHead().insertRow();
  ['No', 'Kode', 'Tujuan Pembelajaran (Smtr ' + smtr + ')', 'JP'].concat(bln).forEach(h => { const th = document.createElement('th'); th.textContent = h; hr.appendChild(th); });
  const tb = tbl.createTBody();
  if (list.length === 0) { const r = tb.insertRow(); const c = r.insertCell(); c.colSpan = 10; c.textContent = 'Belum ada TP Semester ' + smtr + ' untuk ' + m.nama + ' (' + kls + ').'; }
  list.forEach((t, i) => {
    const r = tb.insertRow();
    r.insertCell().textContent = i + 1; r.insertCell().textContent = t.kode; r.insertCell().textContent = t.deskripsi; r.insertCell().textContent = t.jp + ' JP';
    bln.forEach((_, bi) => { const c = r.insertCell(); c.style.textAlign = 'center'; c.textContent = (i % 6 === bi) ? '✔' : ''; });
  });
  area.appendChild(tbl);
}

function getPerangkatPrintTitle() {
  const sub = window.activeSubPerangkat;
  if (sub === 'kaldik') return 'KALENDER PENDIDIKAN & MINGGU EFEKTIF';
  if (sub === 'banktp') {
    const m = appData.mapel[el('tp-mapel-select')?.value];
    const kls = el('tp-kelas-select')?.value || '';
    return 'DAFTAR TUJUAN PEMBELAJARAN (TP) ' + (m ? m.nama.toUpperCase() : '') + ' ' + kls.toUpperCase();
  }
  if (sub === 'prota') {
    const m = appData.mapel[el('prota-mapel-select')?.value];
    const kls = el('prota-kelas-select')?.value || '';
    return 'PROGRAM TAHUNAN (PROTA) ' + (m ? m.nama.toUpperCase() : '') + ' (' + kls.toUpperCase() + ')';
  }
  const m = appData.mapel[el('promes-mapel-select')?.value];
  const kls = el('promes-kelas-select')?.value || '';
  const smtr = el('promes-smtr-select')?.value === '2' ? 'SEMESTER II' : 'SEMESTER I';
  return 'PROGRAM SEMESTER (PROMES) ' + smtr + ' ' + (m ? m.nama.toUpperCase() : '') + ' (' + kls.toUpperCase() + ')';
}

function openPrintWindow(judul, isiHTML) {
  const id = appData.identitas || {};
  const kota = id.alamat ? id.alamat.split(',')[0] : 'Tidore Kepulauan';
  const lt = String.fromCharCode(60); const gt = String.fromCharCode(62);
  const css = '@page{size:215mm 330mm;margin:14mm;}body{font-family:Arial,sans-serif;font-size:10.5pt;color:#000;}h2,h3{text-align:center;margin:2px 0;}table{width:100%;border-collapse:collapse;margin-top:10px;font-size:9.5pt;}th,td{border:1px solid #000;padding:5px;}th{background:#e2e8f0;}input,select{border:none;background:transparent;width:100%;appearance:none;}button{display:none;}.ttd{width:100%;margin-top:25px;display:flex;justify-content:space-between;font-size:10pt;}';
  return [
    lt, '!DOCTYPE html', gt, lt, 'html', gt, lt, 'head', gt, lt, 'title', gt, judul, lt, '/title', gt, lt, 'style', gt, css, lt, '/style', gt, lt, '/head', gt, lt, 'body', gt,
    lt, 'h2', gt, judul, lt, '/h2', gt, lt, 'h3', gt, (id.sekolah || 'SATUAN PENDIDIKAN').toUpperCase(), lt, '/h3', gt,
    lt, 'p style="margin:10px 0;font-size:9.5pt;"', gt, 'Kelas/Fase: ', lt, 'b', gt, (id.kelas || '-'), ' (', (id.fase || '-'), ')', lt, '/b', gt, ' | TA: ', lt, 'b', gt, (id.tapel || '-'), lt, '/b', gt, ' | Semester: ', lt, 'b', gt, (id.semester || '1'), lt, '/b', gt, lt, '/p', gt,
    isiHTML,
    lt, 'div class="ttd"', gt,
    lt, 'div', gt, 'Mengetahui,', lt, 'br', gt, 'Kepala Sekolah/Madrasah', lt, 'br', gt, lt, 'br', gt, lt, 'br', gt, lt, 'br', gt, lt, 'b', gt, (id.kepsek || '...........................'), lt, '/b', gt, lt, 'br', gt, 'NIP. ', (id.nipKepsek || '-'), lt, '/div', gt,
    lt, 'div', gt, kota, ', 2026', lt, 'br', gt, 'Guru Kelas', lt, 'br', gt, lt, 'br', gt, lt, 'br', gt, lt, 'br', gt, lt, 'b', gt, (id.guru || '...........................'), lt, '/b', gt, lt, 'br', gt, 'NIP. ', (id.nipGuru || '-'), lt, '/div', gt,
    lt, '/div', gt, lt, '/body', gt, lt, '/html', gt
  ].join('');
}

function getPerangkatIsiCetak() {
  const sub = window.activeSubPerangkat || 'banktp';
  if (sub === 'kaldik') return el('sub-perangkat-kaldik')?.querySelector('table')?.outerHTML || '';
  if (sub === 'banktp') return el('sub-perangkat-banktp')?.querySelector('table')?.outerHTML || '';
  if (sub === 'prota') return el('area-cetak-prota')?.querySelector('table')?.outerHTML || el('area-cetak-prota')?.innerHTML || '';
  return el('area-cetak-promes')?.querySelector('table')?.outerHTML || el('area-cetak-promes')?.innerHTML || '';
}

function printPerangkatF4() {
  const judul = getPerangkatPrintTitle();
  const isi = getPerangkatIsiCetak();
  const w = window.open('', '_blank');
  if (!w) { alert('Izinkan pop-up pada browser untuk mencetak PDF!'); return; }
  w.document.open(); w.document.write(openPrintWindow(judul, isi)); w.document.close(); w.focus();
  setTimeout(() => { w.print(); }, 500);
}

function exportPerangkatWord() {
  const judul = getPerangkatPrintTitle();
  const isi = getPerangkatIsiCetak();
  const b = new Blob(['\ufeff', openPrintWindow(judul, isi)], { type: 'application/msword' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = judul.replace(/[^a-z0-9]/gi, '_') + '_F4.doc'; document.body.appendChild(a); a.click(); a.remove();
  showToast('Dokumen Word F4 berhasil diunduh!');
}

function getKKTP(mapelNama) {
  if (!appData.kktpRentang) appData.kktpRentang = {};
  if (!appData.kktpRentang[mapelNama]) {
    appData.kktpRentang[mapelNama] = { pbMax: 69.44, cukupMin: 69.45, cukupMax: 79.44, baikMin: 79.45, baikMax: 89.44, sbMin: 89.45 };
  }
  return appData.kktpRentang[mapelNama];
}

function getPredikatKKTP(nilai, mapelNama) {
  const k = getKKTP(mapelNama); const n = parseFloat(nilai) || 0;
  if (n >= k.sbMin) return 'sangat baik';
  if (n >= k.baikMin) return 'baik';
  if (n >= k.cukupMin) return 'cukup';
  return 'perlu bimbingan';
}

function initAsesmen() {
  syncMapelDropdowns();
  const rSel = el('rapor-siswa-select');
  if (rSel) {
    const prev = rSel.value; rSel.innerHTML = '';
    appData.siswa.forEach((s, i) => {
      const opt = document.createElement('option'); opt.value = i; opt.textContent = (i + 1) + '. ' + s.nama + ' (' + (s.agama || 'Islam') + ')';
      rSel.appendChild(opt);
    });
    if (prev && appData.siswa[prev]) rSel.value = prev;
  }
  renderAsesmenAll();
}

function renderAsesmenAll() {
  renderKKTPRentang(); renderInputNilai(); renderLeger(); renderBukuInduk(); renderRapor();
}

function renderKKTPRentang() {
  const tbody = el('tbody-kktp-rentang'); if (!tbody) return;
  tbody.innerHTML = '';
  appData.mapel.forEach((m, idx) => {
    const k = getKKTP(m.nama);
    const tr = tbody.insertRow();
    tr.insertCell().textContent = idx + 1;
    const cName = tr.insertCell(); const bName = document.createElement('b'); bName.textContent = m.nama; cName.appendChild(bName);
    const makeRange = (minVal, maxVal, onMin, onMax) => {
      const td = tr.insertCell(); td.style.whiteSpace = 'nowrap';
      const i1 = document.createElement('input'); i1.type = 'number'; i1.step = '0.01'; i1.value = minVal; i1.style.width = '68px';
      if (onMin) i1.onchange = () => { onMin(parseFloat(i1.value) || 0); saveToStorage(); }; else i1.readOnly = true;
      const sp = document.createElement('span'); sp.textContent = ' - ';
      const i2 = document.createElement('input'); i2.type = 'number'; i2.step = '0.01'; i2.value = maxVal; i2.style.width = '68px';
      if (onMax) i2.onchange = () => { onMax(parseFloat(i2.value) || 0); saveToStorage(); }; else i2.readOnly = true;
      td.appendChild(i1); td.appendChild(sp); td.appendChild(i2);
    };
    makeRange(0, k.pbMax, null, v => k.pbMax = v);
    makeRange(k.cukupMin, k.cukupMax, v => k.cukupMin = v, v => k.cukupMax = v);
    makeRange(k.baikMin, k.baikMax, v => k.baikMin = v, v => k.baikMax = v);
    makeRange(k.sbMin, 100, v => k.sbMin = v, null);
  });
}

function getTPForMapel(mapelNama, smtr, agamaFilter) {
  const id = appData.identitas || {}; const jenjang = id.jenis || 'SD'; const kls = id.kelas || 'Kelas 4';
  const isPABP = jenjang === 'SD' && mapelNama.toLowerCase().includes('agama');
  return appData.tpList.filter(t => (!t.jenjang || t.jenjang === jenjang) && (!t.kelas || t.kelas === kls) && t.mapel === mapelNama && t.smtr === smtr && (!isPABP || !agamaFilter || t.agama === agamaFilter));
}

function hitungNilaiAkhirSiswa(siswaNisn, mapelNama, smtr, agamaSiswa) {
  const id = appData.identitas || {}; const metode = id.metodeNilai || 'rata_rata';
  const tps = getTPForMapel(mapelNama, smtr, agamaSiswa);
  const keyBase = smtr + '_' + mapelNama + '_' + siswaNisn;
  const rec = (appData.nilaiAsesmen && appData.nilaiAsesmen[keyBase]) ? appData.nilaiAsesmen[keyBase] : { tp: {}, asas: '' };

  const kktp = getKKTP(mapelNama);
  let nilaiList = []; let sum = 0, count = 0, tuntasCount = 0, weightedSum = 0, totalBobot = 0;

  for (let i = 0; i < 8; i++) {
    const tpObj = tps[i];
    const slotKey = tpObj ? tpObj.id : ('slot_' + (i + 1));
    const val = parseFloat(rec.tp[slotKey]);
    if (!isNaN(val)) {
      nilaiList.push({ tp: tpObj || { kode: 'TP.' + (i + 1), deskripsi: 'materi pokok ' + (i + 1) }, val: val });
      sum += val; count++;
      if (val >= kktp.cukupMin) tuntasCount++;
      const b = (appData.bobotTP && appData.bobotTP[slotKey]) ? parseFloat(appData.bobotTP[slotKey]) : 12.5;
      weightedSum += val * b; totalBobot += b;
    }
  }

  let nilaiAkhirTP = 0;
  if (metode === 'rata_rata') nilaiAkhirTP = count > 0 ? (sum / count) : 0;
  else if (metode === 'pembobotan') nilaiAkhirTP = totalBobot > 0 ? (weightedSum / totalBobot) : 0;
  else nilaiAkhirTP = count > 0 ? ((tuntasCount / count) * 100) : 0;

  const asas = parseFloat(rec.asas);
  const nilaiAkhir = !isNaN(asas) ? Math.round((nilaiAkhirTP + asas) / 2) : Math.round(nilaiAkhirTP);
  const predikat = getPredikatKKTP(nilaiAkhir, mapelNama);

  let deskripsi = 'Belum ada nilai asesmen yang diinput.';
  if (nilaiList.length > 0) {
    nilaiList.sort((a, b) => b.val - a.val);
    const maxItem = nilaiList[0], minItem = nilaiList[nilaiList.length - 1];
    const pMax = getPredikatKKTP(maxItem.val, mapelNama);
    const cleanMax = maxItem.tp.deskripsi.replace(/^peserta didik mampu\s*/i, '');
    deskripsi = 'Menunjukkan penguasaan yang ' + pMax + ' dalam ' + cleanMax.charAt(0).toLowerCase() + cleanMax.slice(1);
    if (nilaiList.length > 1 && minItem.tp.kode !== maxItem.tp.kode) {
      const pMin = getPredikatKKTP(minItem.val, mapelNama);
      const cleanMin = minItem.tp.deskripsi.replace(/^peserta didik mampu\s*/i, '');
      if (pMin === 'perlu bimbingan') deskripsi += ', serta perlu bimbingan dalam ' + cleanMin.charAt(0).toLowerCase() + cleanMin.slice(1);
      else deskripsi += ', dan ' + pMin + ' dalam ' + cleanMin.charAt(0).toLowerCase() + cleanMin.slice(1);
    }
    deskripsi += '.';
  }
  return { nilaiTP: Math.round(nilaiAkhirTP), nilai: nilaiAkhir, predikat, deskripsi };
}

function renderInputNilai() {
  const area = el('area-tabel-nilai'); const m = appData.mapel[el('as-mapel-select')?.value];
  const smtr = el('as-smtr-select')?.value || '1';
  if (!area || !m) return;
  const id = appData.identitas || {};
  const isPABP = (id.jenis || 'SD') === 'SD' && m.nama.toLowerCase().includes('agama');
  if (el('box-as-agama')) el('box-as-agama').classList.toggle('hidden', !isPABP);
  const agamaFilter = isPABP ? (el('as-agama-select')?.value || 'Islam') : null;
  const tps = getTPForMapel(m.nama, smtr, agamaFilter);

  const boxBobot = el('box-bobot-tp'), inpBobot = el('inputs-bobot-tp');
  if (boxBobot && inpBobot) {
    boxBobot.classList.toggle('hidden', id.metodeNilai !== 'pembobotan');
    inpBobot.innerHTML = '';
    for (let i = 0; i < 8; i++) {
      const tpObj = tps[i];
      const slotKey = tpObj ? tpObj.id : ('slot_' + (i + 1));
      const wrap = document.createElement('div'); wrap.style.fontSize = '0.75rem';
      wrap.textContent = (tpObj ? tpObj.kode : 'TP.' + (i + 1)) + ' (%): ';
      const inp = document.createElement('input'); inp.type = 'number'; inp.style.width = '55px';
      inp.value = (appData.bobotTP && appData.bobotTP[slotKey]) ? appData.bobotTP[slotKey] : 12.5;
      inp.onchange = () => { if (!appData.bobotTP) appData.bobotTP = {}; appData.bobotTP[slotKey] = parseFloat(inp.value) || 0; saveToStorage(); renderInputNilai(); };
      wrap.appendChild(inp); inpBobot.appendChild(wrap);
    }
  }

  area.innerHTML = '';
  const tbl = document.createElement('table');
  const hr = tbl.createTHead().insertRow();
  const asatHeaders = [];
  for (let i = 0; i < 8; i++) asatHeaders.push(tps[i] ? tps[i].kode : 'ASAT ' + (i + 1));
  ['No', 'Nama Siswa', 'Agama'].concat(asatHeaders).concat(['N. Akhir TP', 'ASAS', 'Nilai Rapor', 'Predikat']).forEach(h => {
    const th = document.createElement('th'); th.textContent = h; hr.appendChild(th);
  });

  const tb = tbl.createTBody();
  const siswaList = isPABP ? appData.siswa.filter(s => (s.agama || 'Islam') === agamaFilter) : appData.siswa;
  if (siswaList.length === 0) { const r = tb.insertRow(); const c = r.insertCell(); c.colSpan = 15; c.textContent = 'Belum ada siswa untuk kriteria ini.'; area.appendChild(tbl); return; }

  siswaList.forEach((s, i) => {
    const keyBase = smtr + '_' + m.nama + '_' + s.nisn;
    if (!appData.nilaiAsesmen) appData.nilaiAsesmen = {};
    if (!appData.nilaiAsesmen[keyBase]) appData.nilaiAsesmen[keyBase] = { tp: {}, asas: '' };
    const rec = appData.nilaiAsesmen[keyBase];
    const r = tb.insertRow(); r.insertCell().textContent = i + 1; r.insertCell().textContent = s.nama; r.insertCell().textContent = s.agama || 'Islam';
    const cNilTP = document.createElement('td'); const cHasil = document.createElement('td'); const cPred = document.createElement('td');

    const refreshRow = () => {
      const res = hitungNilaiAkhirSiswa(s.nisn, m.nama, smtr, s.agama || 'Islam');
      cNilTP.textContent = res.nilaiTP; cNilTP.style.fontWeight = '600';
      cHasil.textContent = res.nilai; cHasil.style.fontWeight = '700'; cHasil.style.color = '#1d4ed8';
      cPred.textContent = res.predikat.toUpperCase();
    };

    for (let idx = 0; idx < 8; idx++) {
      const slotKey = tps[idx] ? tps[idx].id : ('slot_' + (idx + 1));
      const td = r.insertCell(); const inp = document.createElement('input'); inp.type = 'number'; inp.min = 0; inp.max = 100; inp.style.width = '52px';
      inp.value = rec.tp[slotKey] !== undefined ? rec.tp[slotKey] : '';
      inp.onchange = () => { rec.tp[slotKey] = inp.value; saveToStorage(); refreshRow(); };
      td.appendChild(inp);
    }

    r.appendChild(cNilTP);
    const tdAsas = r.insertCell(); const inpAsas = document.createElement('input'); inpAsas.type = 'number'; inpAsas.min = 0; inpAsas.max = 100; inpAsas.style.width = '54px';
    inpAsas.value = rec.asas !== undefined ? rec.asas : '';
    inpAsas.onchange = () => { rec.asas = inpAsas.value; saveToStorage(); refreshRow(); };
    tdAsas.appendChild(inpAsas);

    refreshRow(); r.appendChild(cHasil); r.appendChild(cPred);
  });
  area.appendChild(tbl);
}

function renderLeger() {
  const area = el('area-cetak-leger'); const smtr = el('leger-smtr-select')?.value || '1'; if (!area) return;
  area.innerHTML = ''; const tbl = document.createElement('table');
  const hr = tbl.createTHead().insertRow();
  ['No', 'NISN', 'Nama Siswa'].concat(appData.mapel.map(m => m.kode)).concat(['Jumlah', 'Rata-rata']).forEach(h => { const th = document.createElement('th'); th.textContent = h; hr.appendChild(th); });
  const tb = tbl.createTBody();
  appData.siswa.forEach((s, i) => {
    const r = tb.insertRow(); r.insertCell().textContent = i + 1; r.insertCell().textContent = s.nisn; r.insertCell().textContent = s.nama;
    let tot = 0;
    appData.mapel.forEach(m => { const res = hitungNilaiAkhirSiswa(s.nisn, m.nama, smtr, s.agama || 'Islam'); tot += res.nilai; r.insertCell().textContent = res.nilai; });
    const avg = appData.mapel.length > 0 ? (tot / appData.mapel.length).toFixed(1) : 0;
    r.insertCell().textContent = tot; r.insertCell().textContent = avg;
  });
  area.appendChild(tbl);
}

function renderBukuInduk() {
  const area = el('area-cetak-induk'); if (!area) return;
  area.innerHTML = ''; const tbl = document.createElement('table');
  const hr = tbl.createTHead().insertRow();
  ['No Induk / NISN', 'Nama Lengkap', 'L/P', 'Agama', 'Tempat, Tgl Lahir', 'Orang Tua / Wali', 'Rerata Smtr 1', 'Rerata Smtr 2'].forEach(h => { const th = document.createElement('th'); th.textContent = h; hr.appendChild(th); });
  const tb = tbl.createTBody();
  appData.siswa.forEach(s => {
    const r = tb.insertRow(); r.insertCell().textContent = s.nisn; r.insertCell().textContent = s.nama; r.insertCell().textContent = s.jk;
    r.insertCell().textContent = s.agama || 'Islam'; r.insertCell().textContent = s.ttl || '-'; r.insertCell().textContent = s.ortu || '-';
    const calcAvg = sm => appData.mapel.length ? (appData.mapel.reduce((acc, m) => acc + hitungNilaiAkhirSiswa(s.nisn, m.nama, sm, s.agama || 'Islam').nilai, 0) / appData.mapel.length).toFixed(1) : 0;
    r.insertCell().textContent = calcAvg('1'); r.insertCell().textContent = calcAvg('2');
  });
  area.appendChild(tbl);
}

function formatDeskripsiDuaParagraf(namaSiswa, siswaNisn, mapelNama, smtr, agamaSiswa) {
  const tps = getTPForMapel(mapelNama, smtr, agamaSiswa);
  const keyBase = smtr + '_' + mapelNama + '_' + siswaNisn;
  const rec = (appData.nilaiAsesmen && appData.nilaiAsesmen[keyBase]) ? appData.nilaiAsesmen[keyBase] : { tp: {}, asas: '' };
  let nilaiList = [];
  for (let i = 0; i < 8; i++) {
    const tpObj = tps[i];
    const slotKey = tpObj ? tpObj.id : ('slot_' + (i + 1));
    const val = parseFloat(rec.tp[slotKey]);
    if (!isNaN(val) && tpObj) nilaiList.push({ tp: tpObj, val: val });
  }
  if (nilaiList.length === 0) return { p1: 'Ananda ' + namaSiswa + ' belum memiliki data capaian asesmen.', p2: '' };
  nilaiList.sort((a, b) => b.val - a.val);
  const maxItem = nilaiList[0], minItem = nilaiList[nilaiList.length - 1];
  const pMax = getPredikatKKTP(maxItem.val, mapelNama);
  const cleanMax = maxItem.tp.deskripsi.replace(/^(murid|peserta didik)\s*(mampu|dapat)?\s*/i, '');
  const p1 = 'Ananda ' + namaSiswa + ' menunjukkan penguasaan yang ' + pMax + ' dalam ' + cleanMax.charAt(0).toLowerCase() + cleanMax.slice(1) + '.';

  let p2 = '';
  if (nilaiList.length > 1 && minItem.tp.id !== maxItem.tp.id) {
    const pMin = getPredikatKKTP(minItem.val, mapelNama);
    const cleanMin = minItem.tp.deskripsi.replace(/^(murid|peserta didik)\s*(mampu|dapat)?\s*/i, '');
    if (pMin === 'perlu bimbingan') {
      p2 = 'Ananda ' + namaSiswa + ' perlu bimbingan dalam ' + cleanMin.charAt(0).toLowerCase() + cleanMin.slice(1) + '.';
    } else {
      p2 = 'Ananda ' + namaSiswa + ' menunjukkan penguasaan yang ' + pMin + ' dalam ' + cleanMin.charAt(0).toLowerCase() + cleanMin.slice(1) + '.';
    }
  }
  return { p1, p2 };
}

function renderRapor() {
  const area = el('area-cetak-rapor'); const sIdx = el('rapor-siswa-select')?.value || 0;
  const smtr = el('rapor-smtr-select')?.value || '1'; const s = appData.siswa[sIdx];
  if (!area) return;
  if (!s) { area.textContent = 'Belum ada data siswa untuk ditampilkan pada Rapor.'; return; }
  const id = appData.identitas || {}; const isMI = (id.jenis === 'MI');
  const agamaSiswa = s.agama || 'Islam';
  area.innerHTML = '';

  const headDiv = document.createElement('div'); headDiv.style.textAlign = 'center'; headDiv.style.marginBottom = '16px';
  const titleH = document.createElement('h3'); titleH.style.fontWeight = '700';
  titleH.textContent = isMI ? 'LAPORAN HASIL BELAJAR PESERTA DIDIK MADRASAH IBTIDAIYAH (FORMAT RDM)' : 'LAPORAN HASIL BELAJAR PESERTA DIDIK (RAPOR)';
  headDiv.appendChild(titleH); area.appendChild(headDiv);

  const bioTbl = document.createElement('table');
  bioTbl.style.cssText = 'width:100%; border:none; margin-bottom:16px; font-size:0.9rem;';
  const addBioRow = (l1, v1, l2, v2) => {
    const r = bioTbl.insertRow();
    [l1, ': ' + v1, l2, ': ' + v2].forEach((txt, idx) => {
      const c = r.insertCell(); c.style.cssText = 'border:none; padding:3px 6px;' + (idx === 0 || idx === 2 ? 'width:18%;' : 'width:32%;');
      c.textContent = txt;
    });
  };
  addBioRow('Nama Peserta Didik', s.nama, 'Kelas', (id.kelas || '-').replace('Kelas ', ''));
  addBioRow('NISN', s.nisn, 'Fase', (id.fase || '-').replace('Fase ', ''));
  addBioRow('Sekolah', id.sekolah || '-', 'Semester', smtr === '1' ? '1 (Ganjil)' : '2 (Genap)');
  addBioRow('Alamat', id.alamat || '-', 'Tahun Pelajaran', id.tapel || '-');
  area.appendChild(bioTbl);

  const tbl = document.createElement('table'); const hr = tbl.createTHead().insertRow();
  const cols = isMI ? ['No', 'Mata Pelajaran', 'Nilai', 'Predikat', 'Capaian Kompetensi'] : ['No', 'Muatan Pelajaran', 'Nilai Akhir', 'Capaian Kompetensi'];
  cols.forEach(c => { const th = document.createElement('th'); th.style.textAlign = 'center'; th.textContent = c; hr.appendChild(th); });

  const tb = tbl.createTBody();
  let noUrut = 1;
  appData.mapel.forEach(m => {
    const namaLower = m.nama.toLowerCase();
    if (!isMI && namaLower.includes('pendidikan agama')) {
      if (!namaLower.includes(agamaSiswa.toLowerCase())) return;
    }
    const labelMapelRapor = (!isMI && namaLower.includes('pendidikan agama')) ? 'Pendidikan Agama dan Budi Pekerti' : m.nama;
    const res = hitungNilaiAkhirSiswa(s.nisn, m.nama, smtr, agamaSiswa);
    const desk = formatDeskripsiDuaParagraf(s.nama, s.nisn, m.nama, smtr, agamaSiswa);

    const r = tb.insertRow();
    const cNo = r.insertCell(); cNo.textContent = noUrut++; cNo.style.textAlign = 'center';
    r.insertCell().textContent = labelMapelRapor;
    const cNil = r.insertCell(); cNil.textContent = res.nilai; cNil.style.textAlign = 'center'; cNil.style.fontWeight = '700';
    if (isMI) {
      const pHuruf = res.predikat === 'sangat baik' ? 'A' : res.predikat === 'baik' ? 'B' : res.predikat === 'cukup' ? 'C' : 'D';
      const cP = r.insertCell(); cP.textContent = pHuruf; cP.style.textAlign = 'center';
    }
    const cDesk = r.insertCell();
    const divP1 = document.createElement('div'); divP1.textContent = desk.p1; divP1.style.paddingBottom = '6px';
    cDesk.appendChild(divP1);
    if (desk.p2) {
      const divP2 = document.createElement('div'); divP2.textContent = desk.p2;
      divP2.style.cssText = 'border-top:1px solid #cbd5e1; padding-top:6px; margin-top:4px;';
      cDesk.appendChild(divP2);
    }
  });
  area.appendChild(tbl);
}

function printAsesmenF4() {
  const sub = window.activeSubAsesmen;
  const judul = { kktp: 'KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP)', input: 'DAFTAR NILAI ASESMEN', leger: 'REKAPITULASI NILAI (LEGER)', induk: 'BUKU INDUK PESERTA DIDIK', rapor: 'LAPORAN HASIL BELAJAR (RAPOR)' }[sub];
  const isi = sub === 'kktp' ? el('sub-asesmen-kktp').querySelector('table').outerHTML : sub === 'input' ? el('area-tabel-nilai').innerHTML : sub === 'leger' ? el('area-cetak-leger').innerHTML : sub === 'induk' ? el('area-cetak-induk').innerHTML : el('area-cetak-rapor').innerHTML;
  const w = window.open('', '_blank'); w.document.write(openPrintWindow(judul, isi)); w.document.close(); setTimeout(() => w.print(), 400);
}

function exportAsesmenWord() {
  const sub = window.activeSubAsesmen;
  const judul = { kktp: 'KKTP_RENTANG_NILAI', input: 'NILAI_ASESMEN', leger: 'LEGER_NILAI', induk: 'BUKU_INDUK', rapor: 'RAPOR_SISWA' }[sub];
  const isi = sub === 'kktp' ? el('sub-asesmen-kktp').querySelector('table').outerHTML : sub === 'input' ? el('area-tabel-nilai').innerHTML : sub === 'leger' ? el('area-cetak-leger').innerHTML : sub === 'induk' ? el('area-cetak-induk').innerHTML : el('area-cetak-rapor').innerHTML;
  const b = new Blob(['\ufeff', openPrintWindow(judul, isi)], { type: 'application/msword' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = judul + '_F4.doc'; document.body.appendChild(a); a.click(); a.remove();
  showToast('Dokumen Word ukuran F4 berhasil diunduh!');
}

window.addEventListener('DOMContentLoaded', initApp);
