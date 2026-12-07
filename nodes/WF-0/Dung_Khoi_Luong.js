// Dựng tab Khoi_Luong (bảng khối lượng hợp đồng, đã áp các phụ lục theo thứ tự ngày) và Nghiem_Thu (từng dòng của từng biên bản nghiệm thu)
// từ data.kl do SW-File (Gemini_Boc_KL, MODEL_MANH) bóc. Mỗi lần chạy tính lại toàn bộ và ghi đè (xóa dòng cũ ở Xoa_KL_Cu, Xoa_NT_Cu). WF-B đối chiếu (R13), WF-C dùng Nghiem_Thu cho PL03.
const did = String($('Gop_Config').first().json.dossier_id || '');
const ex = $('Doc_Exact_Store').all().map(function (i) { return i.json; }).filter(function (r) { return r && String(r.dossier_id || '') === did && r.ref_id; });
const nhomRef = {};
ex.forEach(function (r) { (nhomRef[r.ref_id] = nhomRef[r.ref_id] || []).push(r); });
const vb = [];
Object.keys(nhomRef).forEach(function (ref) {
  const a = nhomRef[ref].sort(function (x, y) { return Number(x.chunk_no) - Number(y.chunk_no); });
  const s = a.map(function (x) { return String(x.payload_json || ''); }).join('');
  if (s.indexOf('"kl"') < 0 && s.indexOf('"kl_ds"') < 0) return;
  try {
    const d = JSON.parse(s);
    if (d.kl && Array.isArray(d.kl.rows) && d.kl.rows.length) vb.push({ ref: ref, src: a[0].source_file, kl: d.kl, d: d });
    // file Excel: nhiều bảng khối lượng trong một file (bảng giá HĐ, phụ lục, quyết toán/nghiệm thu), SW-File Chon_Sheet dựng theo phân loại sheet
    (Array.isArray(d.kl_ds) ? d.kl_ds : []).forEach(function (k) { if (k && Array.isArray(k.rows) && k.rows.length) vb.push({ ref: ref, src: a[0].source_file + (k.ten_sheet ? ' [' + k.ten_sheet + ']' : ''), kl: k, d: d, excel: true }); });
  } catch (e) { }
});
// Bảng HĐ/PL bị cắt (KL_CAT) đã được SW-NT đọc lại theo cửa sổ trang (Exact_Store KC-, thay_ref): bỏ bản cũ, dùng bản đọc lại (07/12/2026)
const thay = {};
vb.forEach(function (v) { if (v.d && v.d.thay_ref) thay[String(v.d.thay_ref)] = v.ref; });
for (let i = vb.length - 1; i >= 0; i--) { if (thay[vb[i].ref] && !(vb[i].d && vb[i].d.thay_ref)) vb.splice(i, 1); }
const log = [];
Object.keys(thay).forEach(function (r) { log.push('Bang khoi luong ' + r + ' bi cat, dung ban doc lai theo cua so trang ' + thay[r]); });
const khongDau = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'); };
const chuan = function (s) { return khongDau(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
// Khóa hợp đồng: số hợp đồng bỏ dấu, chữ thường, chỉ giữ chữ số/chữ cái và dấu /
const khoaHD = function (s) { const t = khongDau(s).toUpperCase().replace(/^\s*(HOP DONG|HD)?\s*(SO)?\s*[:.]?\s*/, '').replace(/[^A-Z0-9/]/g, ''); return t || null; };
const cungHD = function (a, b) { if (!a || !b) return false; if (a === b) return true; const ng = a.length < b.length ? a : b, dai = a.length < b.length ? b : a; return ng.length >= 5 && dai.indexOf(ng) === 0; };
const tu = function (s) { return chuan(s).split(' ').filter(function (w) { return w.length > 1 || /\d/.test(w); }); };
const diceT = function (A, B) { if (!A.length || !B.length) return 0; const bb = B.slice(); let n = 0; A.forEach(function (w) { const k = bb.indexOf(w); if (k >= 0) { n++; bb.splice(k, 1); } }); return 2 * n / (A.length + B.length); };
const dice = function (a, b) { return diceT(tu(a), tu(b)); };
// Nhả CPU cho runner trả lời heartbeat (bảng khối lượng Excel vài nghìn dòng, 05/12/2026)
const nghi = typeof setImmediate === 'function' ? function () { return new Promise(function (r) { setImmediate(r); }); } : (typeof setTimeout === 'function' ? function () { return new Promise(function (r) { setTimeout(r, 0); }); } : function () { return Promise.resolve(); });
const C = ['stt', 'ma_hieu', 'ten', 'don_vi', 'kl', 'don_gia', 'thanh_tien', 'kl_truoc', 'kl_ky_nay', 'kl_luy_ke', 'tt_luy_ke', 'thay_doi', 'loai', 'nhom'];
const obj = function (r, cot) { const o = {}; (cot || C).forEach(function (k, i) { o[k] = r[i] === undefined ? null : r[i]; }); return o; };
const ngayS = function (v) { return /^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : '9999-99-99'; };
const hd = vb.filter(function (v) { return v.kl.loai === 'hop_dong'; });
const pl = vb.filter(function (v) { return v.kl.loai === 'phu_luc_hop_dong'; });
// Nghiệm thu: CHỈ biên bản nghiệm thu khối lượng hoàn thành do SW-NT tìm và bóc (nguon bbnt_klht); bảng quyết toán A-B, diễn giải, nghiệm thu do SW-File bóc không dùng (người dùng chốt 07/12/2026)
const ntBo = vb.filter(function (v) { return v.kl.loai === 'nghiem_thu' && v.kl.nguon !== 'bbnt_klht'; }).length;
const nt = vb.filter(function (v) { return v.kl.loai === 'nghiem_thu' && v.kl.nguon === 'bbnt_klht'; });
if (ntBo) log.push('Bo qua ' + ntBo + ' bang nghiem thu/quyet toan khong phai bien ban nghiem thu KLHT do SW-NT boc');
// Gộp theo hợp đồng
const goi = {};
const layGoi = function (v) {
  const so = v.kl.so_hop_dong || (v.d.hop_dong || {}).hop_dong_goc_so || (v.d.hop_dong || {}).so_hop_dong || (v.d.nghiem_thu || {}).hop_dong_so;
  let k = khoaHD(so);
  if (k) { const co = Object.keys(goi).filter(function (x) { return cungHD(x, k); })[0]; if (co) k = co; }
  if (!k) {
    // Không có số hợp đồng: ghép theo tên gói thầu giống nhất (>= 0.6), một hợp đồng duy nhất thì gắn vào đó
    const ten = v.kl.goi_thau || (v.d.hop_dong || {}).ten_goi_thau || (v.d.nghiem_thu || {}).goi_thau || '';
    let tot = null, diem = 0;
    Object.keys(goi).forEach(function (x) { const dd = dice(ten, goi[x].goi_thau); if (dd > diem) { diem = dd; tot = x; } });
    if (tot && diem >= 0.6) k = tot; else if (Object.keys(goi).length === 1) k = Object.keys(goi)[0];
    if (k) log.push(v.src + ': khong doc duoc so hop dong, gan vao hop dong ' + goi[k].so_hop_dong + ' theo ten goi thau');
    else { k = 'CHUA_RO_' + v.ref; log.push(v.src + ': khong doc duoc so hop dong, khong ghep duoc voi hop dong nao'); }
  }
  if (!goi[k]) goi[k] = { key: k, so_hop_dong: so || null, goi_thau: v.kl.goi_thau || null, loai_goi: v.kl.loai_goi || null, hd: [], pl: [], nt: [] };
  const g = goi[k];
  if (!g.goi_thau && v.kl.goi_thau) g.goi_thau = v.kl.goi_thau;
  if ((!g.loai_goi || g.loai_goi === 'chua_ro') && v.kl.loai_goi) g.loai_goi = v.kl.loai_goi;
  if (!g.so_hop_dong && so) g.so_hop_dong = so;
  return g;
};
hd.forEach(function (v) { layGoi(v).hd.push(v); });
pl.forEach(function (v) { layGoi(v).pl.push(v); });
nt.forEach(function (v) { layGoi(v).nt.push(v); });
const ra = [];
const CO_SO = function (r) { return r.loai === 'xl' || r.loai === 'tb' || r.loai === 'khac'; };
for (const k of Object.keys(goi)) {
  const g = goi[k];
  const chung = { dossier_id: did, hop_dong_key: k, so_hop_dong: g.so_hop_dong, goi_thau: g.goi_thau, loai_goi: g.loai_goi };
  // 1. Bảng gốc: hợp đồng có nhiều dòng nhất (bản hợp đồng và file bảng giá tách rời trùng số thì lấy bản đủ nhất)
  let ds = [];
  let goc = null;
  if (g.hd.length) {
    // ưu tiên bảng giá đọc từ Excel (đủ dòng, số chính xác) hơn bảng Gemini bóc từ PDF
    goc = g.hd.slice().sort(function (a, b) { return (b.excel ? 1 : 0) - (a.excel ? 1 : 0) || b.kl.rows.length - a.kl.rows.length; })[0];
    if (g.hd.length > 1) log.push('Hop dong ' + g.so_hop_dong + ': ' + g.hd.length + ' file co bang khoi luong, dung ' + goc.src + ' (' + goc.kl.rows.length + ' dong)');
    ds = goc.kl.rows.map(function (r, i) { const o = obj(r, goc.kl.cot); return { stt: o.stt, ma_hieu: o.ma_hieu, ten: o.ten, don_vi: o.don_vi, kl: o.kl, don_gia: o.don_gia, thanh_tien: o.thanh_tien, kl_hd_goc: o.kl, don_gia_hd_goc: o.don_gia, thanh_tien_hd_goc: o.thanh_tien, nguon: 'HD ' + goc.ref, thay_doi: null, loai: o.loai, nhom: o.nhom, ref_id: goc.ref }; });
  }
  // 2. Áp phụ lục theo ngày: dòng khớp (mã hiệu + tên, rồi tên, rồi tên giống >= 0.85 cùng đơn vị) thì cập nhật; dòng mới thì thêm; "bo" thì khối lượng 0
  const plSap = g.pl.slice().sort(function (a, b) { const x = ngayS(a.kl.ngay), y = ngayS(b.kl.ngay); return x < y ? -1 : (x > y ? 1 : String(a.kl.so_phu_luc || '').localeCompare(String(b.kl.so_phu_luc || ''), 'vi', { numeric: true })); });
  if (!goc && plSap.length) log.push('Hop dong ' + g.so_hop_dong + ': khong co bang khoi luong hop dong goc, dung bang cua phu luc lam goc');
  // Khóa so khớp tính một lần cho mỗi dòng (mã hiệu, tên, nhóm, đơn vị không đổi sau khi tạo); tra theo tên và đơn vị thay vì duyệt cả bảng (05/12/2026)
  const K = [], theoTen = {}, theoDv = {};
  const themK = function (d) { const i = K.length; const kk = { ma: chuan(d.ma_hieu), tn: chuan(d.ten), nh: chuan(d.nhom), dv: chuan(d.don_vi), tok: tu(d.ten), co: CO_SO(d) }; K.push(kk); (theoTen[kk.tn] = theoTen[kk.tn] || []).push(i); (theoDv[kk.dv] = theoDv[kk.dv] || []).push(i); };
  const dsPush = function (d) { ds.push(d); themK(d); };
  ds.forEach(themK);
  let demDong = 0;
  for (const p of plSap) {
    const ten = 'PL ' + (p.kl.so_phu_luc || '?') + (p.kl.ngay ? ' (' + p.kl.ngay + ')' : '');
    let capNhat = 0, them = 0, bo = 0, psinh = 0;
    const daDung = {};
    for (const o of p.kl.rows.map(function (r) { return obj(r, p.kl.cot); })) {
      if (++demDong % 200 === 0) await nghi();
      if (!CO_SO(o)) { if (!ds.length || !goc) dsPush({ stt: o.stt, ma_hieu: o.ma_hieu, ten: o.ten, don_vi: o.don_vi, kl: o.kl, don_gia: o.don_gia, thanh_tien: o.thanh_tien, kl_hd_goc: null, don_gia_hd_goc: null, thanh_tien_hd_goc: null, nguon: ten, thay_doi: null, loai: o.loai, nhom: o.nhom, ref_id: p.ref }); continue; }
      const ma = chuan(o.ma_hieu), tn = chuan(o.ten), nh = chuan(o.nhom);
      const cungTen = (theoTen[tn] || []).filter(function (i) { return !daDung[i] && K[i].co; });
      let c = cungTen.filter(function (i) { return ma && K[i].ma === ma && K[i].nh === nh; });
      if (c.length !== 1) c = cungTen.filter(function (i) { return K[i].nh === nh && (!ma || !ds[i].ma_hieu || K[i].ma === ma); });
      if (c.length !== 1) c = cungTen.filter(function (i) { return !ma || !ds[i].ma_hieu || K[i].ma === ma; });
      // Dòng phụ lục giữ nguyên (cùng đơn vị, cùng khối lượng, tên giống >= 0,6, bảng scan đọc tên lệch chữ): khớp dòng hợp đồng, không thêm dòng trùng (TEST-DS08, 07/12/2026)
      if (c.length > 1 && o.kl !== null) { const b = c.filter(function (i) { return ds[i].kl !== null && Math.abs(Number(ds[i].kl) - Number(o.kl)) < 1e-6; }); if (b.length) c = [b[0]]; }
      if (c.length !== 1 && o.kl !== null && o.kl !== 0) { const tokO = tu(o.ten); let tot = -1, diem = 0; (theoDv[chuan(o.don_vi)] || []).forEach(function (i) { if (daDung[i] || !K[i].co || ds[i].kl === null || Math.abs(Number(ds[i].kl) - Number(o.kl)) >= 1e-6) return; const dd = diceT(tokO, K[i].tok) + (nh && K[i].nh === nh ? 0.05 : 0); if (dd > diem) { diem = dd; tot = i; } }); if (tot >= 0 && diem >= 0.6) c = [tot]; }
      if (c.length !== 1) { const tokO = tu(o.ten); let tot = -1, diem = 0, hai = 0; (theoDv[chuan(o.don_vi)] || []).forEach(function (i) { if (daDung[i] || !K[i].co) return; const dd = diceT(tokO, K[i].tok) + (nh && K[i].nh === nh ? 0.05 : 0); if (dd > diem) { hai = diem; diem = dd; tot = i; } else if (dd > hai) hai = dd; }); c = (tot >= 0 && diem >= 0.85 && diem - hai >= 0.05) ? [tot] : []; }
      if (c.length === 1) {
        const d = ds[c[0]]; daDung[c[0]] = 1;
        if (o.thay_doi === 'bo') { d.kl = 0; d.thanh_tien = 0; d.thay_doi = 'bo'; d.nguon = ten; bo++; continue; }
        const doi = (o.kl !== null && o.kl !== d.kl) || (o.don_gia !== null && o.don_gia !== d.don_gia) || (o.thanh_tien !== null && o.thanh_tien !== d.thanh_tien);
        if (doi) { if (o.kl !== null) d.kl = o.kl; if (o.don_gia !== null) d.don_gia = o.don_gia; if (o.thanh_tien !== null) d.thanh_tien = o.thanh_tien; d.thay_doi = o.thay_doi || 'doi'; d.nguon = ten; capNhat++; }
      } else if (/\bphat sinh (giam|tang)\b|\bkhoi luong (giam|tang)\b/.test(nh) && goc) {
        psinh++; // bảng phát sinh tăng/giảm là phần chênh, khối lượng sau điều chỉnh đã có ở bảng chính của phụ lục
      } else if (o.thay_doi !== 'bo') {
        dsPush({ stt: o.stt, ma_hieu: o.ma_hieu, ten: o.ten, don_vi: o.don_vi, kl: o.kl, don_gia: o.don_gia, thanh_tien: o.thanh_tien, kl_hd_goc: null, don_gia_hd_goc: null, thanh_tien_hd_goc: null, nguon: ten + ' (moi)', thay_doi: 'moi', loai: o.loai, nhom: o.nhom, ref_id: p.ref });
        them++;
      }
    }
    log.push('Hop dong ' + g.so_hop_dong + ': ' + ten + ' cap nhat ' + capNhat + ', them ' + them + ', bo ' + bo + ' dong' + (psinh ? ', bo qua ' + psinh + ' dong phat sinh tang/giam' : ''));
  }
  ds.forEach(function (d, i) { ra.push({ json: Object.assign({ _dich: 'kl' }, chung, d, { thu_tu: i + 1, lech: '', ghi_chu_lech: '' }) }); });
  // 3. Nghiệm thu: mỗi hợp đồng (mỗi thành viên liên danh nếu biên bản tách theo thành viên) chỉ giữ một biên bản nghiệm thu KLHT cuối (tổng hợp các đợt trước):
  // biên bản quyết toán/cuối cùng trước, rồi ngày gần nhất, rồi nhiều dòng hơn; chép nguyên từng dòng
  const tvKey = function (kl) { const so = String(kl.so_bien_ban || ''); const i = so.lastIndexOf('/'); const d = i >= 0 ? chuan(so.slice(i + 1)) : ''; return d && /[a-z]/.test(d) ? d : chuan(kl.thanh_vien); };
  const laQT = function (kl) { const t = ' ' + chuan(String(kl.so_bien_ban || '') + ' ' + String(kl.dot || '')) + ' '; return !!kl.quyet_toan || /\bqt\b|\d+qt\b|quyet toan|cuoi cung/.test(t); };
  const ngayN = function (v) { const x = ngayS(v); return x === '9999-99-99' ? '0000' : x; };
  const theoTv = {};
  g.nt.forEach(function (v) { const t = tvKey(v.kl); (theoTv[t] = theoTv[t] || []).push(v); });
  let tvKeys = Object.keys(theoTv);
  if (tvKeys.length > 1 && theoTv['']) tvKeys = tvKeys.filter(function (t) { return t !== ''; });
  const ntSap = tvKeys.map(function (t) { return theoTv[t].slice().sort(function (a, b) { return (laQT(b.kl) ? 1 : 0) - (laQT(a.kl) ? 1 : 0) || (ngayN(a.kl.ngay) > ngayN(b.kl.ngay) ? -1 : (ngayN(a.kl.ngay) < ngayN(b.kl.ngay) ? 1 : 0)) || b.kl.rows.length - a.kl.rows.length; })[0]; });
  if (g.nt.length > ntSap.length) log.push('Hop dong ' + g.so_hop_dong + ': ' + g.nt.length + ' bien ban nghiem thu KLHT, dung ' + ntSap.map(function (v) { return (v.kl.so_bien_ban || v.ref) + (v.kl.ngay ? ' ngay ' + v.kl.ngay : ''); }).join(', '));
  ntSap.forEach(function (v) {
    v.kl.rows.forEach(function (r, i) {
      const o = obj(r, v.kl.cot);
      ra.push({ json: Object.assign({ _dich: 'nt' }, chung, { loai_goi: g.loai_goi || v.kl.loai_goi || null, dot: v.kl.dot, ngay: v.kl.ngay, stt: o.stt, ma_hieu: o.ma_hieu, ten: o.ten, don_vi: o.don_vi, kl_hd: o.kl, kl_truoc: o.kl_truoc, kl_ky_nay: o.kl_ky_nay, kl_luy_ke: o.kl_luy_ke, don_gia: o.don_gia, thanh_tien: o.thanh_tien, tt_luy_ke: o.tt_luy_ke, loai: o.loai, nhom: o.nhom, ref_id: v.ref, thu_tu: i + 1, lech: '', ghi_chu_lech: '' }) });
    });
  });
  if ((g.hd.length || g.pl.length) && !g.nt.length && (g.loai_goi === 'xay_dung' || g.loai_goi === 'thiet_bi' || g.loai_goi === 'xd' || g.loai_goi === 'tb')) log.push('Hop dong ' + g.so_hop_dong + ': KHONG TIM THAY bien ban nghiem thu khoi luong hoan thanh');
  if (!g.hd.length && !g.pl.length && g.nt.length) log.push('Hop dong ' + g.so_hop_dong + ': co bien ban nghiem thu nhung chua co bang khoi luong hop dong/phu luc');
}
const soKL = ra.filter(function (i) { return i.json._dich === 'kl'; }).length, soNT = ra.length - soKL;
ra.push({ json: { _dich: 'log', thoi_diem: new Date().toISOString(), workflow: 'WF-0_Chay_Tron_Goi', node: 'Dung_Khoi_Luong', dossier_id: did, trang_thai: 'xong', token_vao: 0, token_ra: 0, ghi_chu: (Object.keys(goi).length + ' hop dong co bang khoi luong; Khoi_Luong ' + soKL + ' dong, Nghiem_Thu ' + soNT + ' dong' + (log.length ? '. ' + log.join('; ') : '')).slice(0, 45000) } });
return ra;
