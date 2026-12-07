// Ghi kết quả việc vừa làm vào trạng thái SW-NT: phân loại trang (tim), vị trí trang (quet), các dòng bảng (boc, hd). Rồi quay lại Lay_Viec.
const S = JSON.parse(JSON.stringify($input.first().json || {}));
const job = S._job, kq = S._kq || { trang_thai: 'bo', loi: '?' };
const BUOC = 8 * 1048576, THUA = 6 * 1048576, CUA = 4;
const boViecFile = function (fid) { S.viec = S.viec.filter(function (v) { return !(v.file_id === fid && (v.loai === 'tim' || v.loai === 'quet')); }); };
const noiLoi = function (s) {
  s = String(s || '').slice(0, 300);
  if (job.loai === 'tim' || job.loai === 'quet') { const f = job.loai === 'tim' ? S.tim[job.file_id] : S.hd[job.ref]; if (f) f.loi.push('cua so byte ' + job.tu + ': ' + s); }
  else if (job.loai === 'boc') (S.kq[job.key] = S.kq[job.key] || { rows: [], loi: [] }).loi.push('phan ' + job.cua + ': ' + s);
  else if (S.hd[job.ref]) S.hd[job.ref].loi.push('phan ' + job.cua + ': ' + s);
};
if (S._loi_trang) noiLoi(S._loi_trang);
if (S._bo_file) boViecFile(job.file_id);
if (S._nguyen) { boViecFile(job.file_id); if (job.loai === 'tim') S.tim[job.file_id].nguyen = true; else if (S.hd[job.ref]) S.hd[job.ref].nguyen = true; }
if (S._tiep) S.viec.unshift(Object.assign({}, job, { tu: S._tiep, b0: S._tiep, b1: Math.min(Number(job.size), Number(job.den) + THUA) - 1, bac: undefined }));
function layMang(s) {
  const out = []; const k = s.indexOf('"rows"'); if (k < 0) return out;
  let i = s.indexOf('[', k); if (i < 0) return out; i++;
  let sau = 0, bat = -1, trongChuoi = false;
  for (; i < s.length; i++) {
    const ch = s[i];
    if (trongChuoi) { if (ch === '\\') { i++; continue; } if (ch === '"') trongChuoi = false; continue; }
    if (ch === '"') { trongChuoi = true; continue; }
    if (ch === '[') { if (sau === 0) bat = i; sau++; }
    else if (ch === ']') { if (sau === 0) break; sau--; if (sau === 0 && bat >= 0) { try { out.push(JSON.parse(s.slice(bat, i + 1).replace(/[\n\r\t]/g, ' '))); } catch (e) { } bat = -1; } }
  }
  return out;
}
const tien = function (v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
  const s = String(v).trim(); if (!s || /^[-–—]+$/.test(s)) return null;
  const am = /^\(.*\)$/.test(s) || /^-/.test(s);
  const d = s.replace(/[,.]\d{1,2}\)?$/, '').replace(/[^0-9]/g, ''); if (!d) return null;
  return am ? -Number(d) : Number(d);
};
const so = function (v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return isFinite(v) ? Math.round(v * 1e6) / 1e6 : null;
  let s = String(v).trim(); if (!s || /^[-–—]+$/.test(s)) return null;
  const am = /^\(.*\)$/.test(s) || /^-/.test(s);
  s = s.replace(/[^0-9.,]/g, '');
  if (/,/.test(s) && /\./.test(s)) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (/,/.test(s)) s = s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s); if (!isFinite(n)) return null;
  return am ? -n : n;
};
const txt = function (v) { return (v === null || v === undefined || v === '') ? null : String(v).trim(); };
const LOAI = ['nhom', 'xl', 'tb', 'khac', 'tong'], TD = ['giu', 'tang', 'giam', 'moi', 'bo'];
const chuanRows = function (rows) {
  return (rows || []).filter(Array.isArray).map(function (r) {
    const lo = String(r[12] || '').toLowerCase(), td = String(r[11] || '').toLowerCase();
    return [txt(r[0]), txt(r[1]), txt(r[2]), txt(r[3]), so(r[4]), tien(r[5]), tien(r[6]), so(r[7]), so(r[8]), so(r[9]), tien(r[10]),
      TD.indexOf(td) >= 0 ? td : null, LOAI.indexOf(lo) >= 0 ? lo : (r[4] === null && r[6] === null && r[9] === null ? 'nhom' : 'xl'), txt(r[13])];
  }).filter(function (r) { return r[2] || r[6] !== null || r[10] !== null; });
};
if (kq.trang_thai === 'bo') noiLoi(kq.loi);
else if (kq.khong_goi) { if (job.loai === 'quet' && S.hd[job.ref]) S.hd[job.ref].trang = S.hd[job.ref].trang.concat(S._trang || []); }
else {
  const t = String(kq.text || '');
  let d = null;
  try { d = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch (e) { d = null; }
  const cat = kq.fr === 'MAX_TOKENS' || !d;
  if (job.loai === 'tim') {
    const f = S.tim[job.file_id];
    const ds = d && Array.isArray(d.trang) ? d.trang : [];
    if (!d) noiLoi('JSON phan loai trang hong');
    const L = ['d', 'p', 't', 'k'];
    const ghiTrang = function (base, x) {
      const o = Object.assign({}, base, { l: x && L.indexOf(String(x.l)) >= 0 ? String(x.l) : 't' });
      if (o.l === 'd') { o.so = txt(x.so); o.ngay = /^\d{4}-\d{2}-\d{2}$/.test(String(x.ngay || '')) ? x.ngay : null; o.dot = txt(x.dot); o.hd = txt(x.hd); o.goi = txt(x.goi); o.lk = !!x.lk; o.tv = txt(x.tv); o.qt = !!x.qt; }
      return o;
    };
    if (job.nguyen || S._nguyen) ds.forEach(function (x) { if (Number(x.p) > 0) f.trang.push(ghiTrang({ p: Number(x.p) }, x)); });
    else (S._trang || []).forEach(function (pg, i) { f.trang.push(ghiTrang(pg, ds.filter(function (x) { return Number(x.p) === i + 1; })[0])); });
  } else {
    const rows = chuanRows(d ? d.rows : layMang(t));
    const dich = job.loai === 'boc' ? (S.kq[job.key] = S.kq[job.key] || { rows: [], loi: [] }) : S.hd[job.ref];
    dich.rows = dich.rows.concat(rows);
    if (cat) { dich.cat = true; noiLoi('bi cat (' + (kq.fr || 'JSON hong') + '), giu ' + rows.length + ' dong'); }
    if (d) {
      if (job.loai === 'boc') { dich.meta = dich.meta || {}; ['so_hop_dong', 'goi_thau', 'ngay', 'dot', 'tong_luy_ke_vnd', 'tong_hd_vnd'].forEach(function (k) { if (d[k] !== null && d[k] !== undefined && d[k] !== '' && dich.meta[k] == null) dich.meta[k] = d[k]; }); }
      else if (d.tong_bang_vnd !== null && d.tong_bang_vnd !== undefined) dich.tong_bang_vnd = tien(d.tong_bang_vnd);
      (Array.isArray(d.uncertain) ? d.uncertain : []).slice(0, 5).forEach(function (m) { (dich.chua_ro = dich.chua_ro || []).push('phan ' + job.cua + ': ' + String(m).slice(0, 150)); });
      // PDF không phải ảnh scan: phần đầu cho biết tổng số trang, lập tiếp các cửa sổ trang
      if (job.nguyen && job.loai === 'hd' && job.cua === 1 && Number(d.so_trang) > CUA) {
        const them = [];
        for (let p = CUA + 1, c = 2; p <= Math.min(Number(d.so_trang), 400); p += CUA, c++) them.push(Object.assign({}, job, { p_tu: p, p_den: Math.min(Number(d.so_trang), p + CUA - 1), cua: c, tong_cua: Math.ceil(Number(d.so_trang) / CUA), bac: undefined }));
        S.viec = them.concat(S.viec);
      }
    }
  }
}
['_job', '_kq', '_trang', '_tiep', '_nguyen', '_bo_file', '_loi_trang', '_can_gemini', '_so_trang_pdf', '_prompt', '_model', '_bac', '_khoa', '_cho_giay'].forEach(function (k) { delete S[k]; });
return [{ json: S }];
