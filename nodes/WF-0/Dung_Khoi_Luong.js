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
const laMucLon = function (stt, ten) { const st = String(stt === null || stt === undefined ? '' : stt).trim().toUpperCase(); if (st) return /^[IVXL]+$/.test(st); return /^[IVXL]+\s+\S/.test(String(ten || '').trim()); };
const tenMuc = function (o) { return ((o.stt !== null && o.stt !== undefined && String(o.stt).trim() ? String(o.stt).trim() + ' ' : '') + String(o.ten || '').trim()).trim(); };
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
    let mucG = null;
    ds = goc.kl.rows.map(function (r, i) { const o = obj(r, goc.kl.cot); if (o.loai === 'nhom' && laMucLon(o.stt, o.ten)) mucG = tenMuc(o); return { _muc: mucG, stt: o.stt, ma_hieu: o.ma_hieu, ten: o.ten, don_vi: o.don_vi, kl: o.kl, don_gia: o.don_gia, thanh_tien: o.thanh_tien, kl_hd_goc: o.kl, don_gia_hd_goc: o.don_gia, thanh_tien_hd_goc: o.thanh_tien, nguon: 'HD ' + goc.ref, thay_doi: null, loai: o.loai, nhom: o.nhom, ref_id: goc.ref }; });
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
    let mucP = null;
    for (const o of p.kl.rows.map(function (r) { return obj(r, p.kl.cot); })) {
      if (++demDong % 200 === 0) await nghi();
      if (o.loai === 'nhom' && laMucLon(o.stt, o.ten)) mucP = tenMuc(o);
      if (!CO_SO(o)) { if (!ds.length || !goc) dsPush({ _muc: mucP, stt: o.stt, ma_hieu: o.ma_hieu, ten: o.ten, don_vi: o.don_vi, kl: o.kl, don_gia: o.don_gia, thanh_tien: o.thanh_tien, kl_hd_goc: null, don_gia_hd_goc: null, thanh_tien_hd_goc: null, nguon: ten, thay_doi: null, loai: o.loai, nhom: o.nhom, ref_id: p.ref }); continue; }
      const ma = chuan(o.ma_hieu), tn = chuan(o.ten), nh = chuan(o.nhom);
      const cungTen = (theoTen[tn] || []).filter(function (i) { return !daDung[i] && K[i].co; });
      let c = cungTen.filter(function (i) { return ma && K[i].ma === ma && K[i].nh === nh; });
      if (c.length !== 1) c = cungTen.filter(function (i) { return K[i].nh === nh && (!ma || !ds[i].ma_hieu || K[i].ma === ma); });
      if (c.length !== 1) c = cungTen.filter(function (i) { return !ma || !ds[i].ma_hieu || K[i].ma === ma; });
      // Dòng phụ lục giữ nguyên (cùng đơn vị, cùng khối lượng, tên giống >= 0,6, bảng scan đọc tên lệch chữ): khớp dòng hợp đồng, không thêm dòng trùng (TEST-DS08, 07/12/2026)
      if (c.length > 1 && o.kl !== null) { const b = c.filter(function (i) { return ds[i].kl !== null && Math.abs(Number(ds[i].kl) - Number(o.kl)) < 1e-6; }); if (b.length) c = [b[0]]; }
      if (c.length !== 1 && o.kl !== null && o.kl !== 0) { const tokO = tu(o.ten); let tot = -1, diem = 0; (theoDv[chuan(o.don_vi)] || []).forEach(function (i) { if (daDung[i] || !K[i].co || ds[i].kl === null || Math.abs(Number(ds[i].kl) - Number(o.kl)) >= 1e-6) return; const dd = diceT(tokO, K[i].tok) + (nh && K[i].nh === nh ? 0.05 : 0); if (dd > diem) { diem = dd; tot = i; } }); if (tot >= 0 && diem >= 0.6) c = [tot]; }
      if (c.length !== 1) { const tokO = tu(o.ten); let tot = -1, diem = 0, hai = 0; (theoDv[chuan(o.don_vi)] || []).forEach(function (i) { if (daDung[i] || !K[i].co) return; const dd = diceT(tokO, K[i].tok) + (nh && K[i].nh === nh ? 0.05 : 0); if (dd > diem) { hai = diem; diem = dd; tot = i; } else if (dd > hai) hai = dd; }); c = (tot >= 0 && diem >= 0.85 && diem - hai >= 0.05) ? [tot] : []; }
      // Cùng nhóm, cùng khối lượng, cùng đơn giá, tên giống >= 0,6 mà đơn vị viết khác ("cái"/"bình"): vẫn là một dòng (15/12/2026)
      if (c.length !== 1 && o.kl !== null && o.kl !== 0 && o.don_gia !== null && o.don_gia !== 0) { const tokO = tu(o.ten); const b = []; ds.forEach(function (d, i) { if (daDung[i] || !K[i].co || K[i].nh !== nh || d.kl === null || d.don_gia === null || Math.abs(Number(d.kl) - Number(o.kl)) >= 1e-6 || Math.abs(Number(d.don_gia) - Number(o.don_gia)) >= 0.5) return; if (diceT(tokO, K[i].tok) >= 0.6) b.push(i); }); if (b.length === 1) c = b; }
      if (c.length === 1) {
        const d = ds[c[0]]; daDung[c[0]] = 1;
        if (o.thay_doi === 'bo') { d.kl = 0; d.thanh_tien = 0; d.thay_doi = 'bo'; d.nguon = ten; bo++; continue; }
        const doi = (o.kl !== null && o.kl !== d.kl) || (o.don_gia !== null && o.don_gia !== d.don_gia) || (o.thanh_tien !== null && o.thanh_tien !== d.thanh_tien);
        if (doi) { if (o.kl !== null) d.kl = o.kl; if (o.don_gia !== null) d.don_gia = o.don_gia; if (o.thanh_tien !== null) d.thanh_tien = o.thanh_tien; d.thay_doi = o.thay_doi || 'doi'; d.nguon = ten; capNhat++; }
      } else if (/\bphat sinh (giam|tang)\b|\bkhoi luong (giam|tang)\b/.test(nh) && goc) {
        psinh++; // bảng phát sinh tăng/giảm là phần chênh, khối lượng sau điều chỉnh đã có ở bảng chính của phụ lục
      } else if (o.thay_doi !== 'bo') {
        dsPush({ _muc: mucP, stt: o.stt, ma_hieu: o.ma_hieu, ten: o.ten, don_vi: o.don_vi, kl: o.kl, don_gia: o.don_gia, thanh_tien: o.thanh_tien, kl_hd_goc: null, don_gia_hd_goc: null, thanh_tien_hd_goc: null, nguon: ten + ' (moi)', thay_doi: 'moi', loai: o.loai, nhom: o.nhom, ref_id: p.ref });
        them++;
      }
    }
    log.push('Hop dong ' + g.so_hop_dong + ': ' + ten + ' cap nhat ' + capNhat + ', them ' + them + ', bo ' + bo + ' dong' + (psinh ? ', bo qua ' + psinh + ' dong phat sinh tang/giam' : ''));
  }
  // Phần thiết bị (người dùng chốt 08/12/2026, giống WF-0 Tong_Hop_Thong_Tin): dòng thuộc mục lớn (số La Mã) cuối cùng có tên "thiết bị" của bảng giá;
  // dòng thiết bị nằm trong hạng mục thi công vẫn là xây dựng. Bảng không có mục thiết bị: gói thiết bị thì cả bảng, gói khác theo cột loai của dòng.
  const tienCua = function (d) { const v = Number(d.thanh_tien); return d.thanh_tien !== null && d.thanh_tien !== '' && isFinite(v) ? v : null; };
  const mucTB = (function () { const s = {}; ds.forEach(function (d) { if (d._muc && /thiet bi/.test(chuan(d._muc)) && CO_SO(d)) s[chuan(d._muc)] = (s[chuan(d._muc)] || 0) + (tienCua(d) || 0); }); let m = null; ds.forEach(function (d) { if (d._muc && s[chuan(d._muc)] > 0) m = chuan(d._muc); }); return m; })();
  const laTB = function (d) { if (mucTB) return !!d._muc && chuan(d._muc) === mucTB; if (/^(thiet_bi|tb)$/.test(String(g.loai_goi || ''))) return true; return d.loai === 'tb'; };
  const cachTB = mucTB ? 'mục "' + (ds.filter(function (d) { return d._muc && chuan(d._muc) === mucTB; })[0] || {})._muc + '"' : (/^(thiet_bi|tb)$/.test(String(g.loai_goi || '')) ? 'gói thiết bị: cả bảng' : 'bảng không có mục thiết bị riêng: theo cột loai = tb');
  ds.forEach(function (d) { d._tb = laTB(d); });
  ds.forEach(function (d, i) { const o = Object.assign({ _dich: 'kl' }, chung, d, { thu_tu: i + 1, lech: '', ghi_chu_lech: '' }); delete o._muc; delete o._tb; ra.push({ json: o }); });
  // Dòng tổng do hệ thống tính (người dùng yêu cầu 15/12/2026): phần xây dựng, phần thiết bị, tổng; loai = tong_he_thong (WF-B, WF-C bỏ qua)
  if (ds.length) {
    const cong = function (f, tb) { let s = 0, n = 0; ds.forEach(function (d) { if ((d.loai !== 'xl' && d.loai !== 'tb') || (tb !== null && d._tb !== tb)) return; const v = Number(d[f]); if (d[f] !== null && d[f] !== '' && isFinite(v)) { s += v; n++; } }); return { s: Math.round(s), n: n }; };
    const xd = cong('thanh_tien', false), tbS = cong('thanh_tien', true), tc = cong('thanh_tien', null);
    const xdG = cong('thanh_tien_hd_goc', false), tbG = cong('thanh_tien_hd_goc', true), tcG = cong('thanh_tien_hd_goc', null);
    const khac = ds.filter(function (d) { return d.loai === 'khac'; });
    const plCuoi = plSap.filter(function (p) { return Number(p.kl.tong_bang_vnd) > 0; }).pop();
    const giaHD = plCuoi ? Number(plCuoi.kl.tong_bang_vnd) : (goc && Number(goc.kl.tong_bang_vnd) > 0 ? Number(goc.kl.tong_bang_vnd) : null);
    const fmtS = function (v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
    let tt = ds.length;
    const dongTong = function (ten, a, b, ghi) { tt++; ra.push({ json: Object.assign({ _dich: 'kl' }, chung, { stt: 'Σ', ma_hieu: '', ten: ten, don_vi: 'đồng', kl: null, don_gia: null, thanh_tien: a.s, kl_hd_goc: null, don_gia_hd_goc: null, thanh_tien_hd_goc: goc ? b.s : null, nguon: ghi, thay_doi: '', loai: 'tong_he_thong', nhom: '', ref_id: '', thu_tu: tt, lech: '', ghi_chu_lech: '' }) }); };
    dongTong('TỔNG HỆ THỐNG TÍNH: PHẦN XÂY DỰNG', xd, xdG, 'Cộng ' + xd.n + ' dòng xây dựng sau phụ lục (cột thanh_tien); cột thanh_tien_hd_goc là theo hợp đồng gốc');
    dongTong('TỔNG HỆ THỐNG TÍNH: PHẦN THIẾT BỊ', tbS, tbG, 'Cộng ' + tbS.n + ' dòng thiết bị (' + cachTB + ')');
    dongTong('TỔNG HỆ THỐNG TÍNH: CỘNG XÂY DỰNG VÀ THIẾT BỊ', tc, tcG, (giaHD ? 'Giá hợp đồng' + (plCuoi ? ' sau phụ lục ' + (plCuoi.kl.so_phu_luc || '') : '') + ' ghi cuối bảng ' + fmtS(giaHD) + ' đồng, bảng bóc được ' + (tc.s >= giaHD ? 'hơn ' + fmtS(tc.s - giaHD) : 'thiếu ' + fmtS(giaHD - tc.s)) + ' đồng (thiếu dòng hoặc chưa gồm thuế thì kiểm tra lại)' : 'Không đọc được tổng giá cuối bảng hợp đồng') + (khac.length ? '; không cộng ' + khac.length + ' dòng loại khác (bảo lãnh, ghi chú giá trị...)' : ''));
  }
  // Đơn giá cho biên bản nghiệm thu (người dùng chốt 15/12/2026): biên bản nghiệm thu KLHT thường chỉ có cột khối lượng; đơn giá lấy theo dòng cùng tên,
  // cùng đơn vị của bảng giá hợp đồng sau phụ lục (nhiều dòng thì cùng nhóm; còn nhiều đơn giá khác nhau thì để trống), thành tiền tính bằng code.
  const giaTheo = {}, dsGia = [];
  const r3 = function (x) { return Math.round(x * 1000) / 1000; };
  ds.forEach(function (d) { if (!CO_SO(d) || d.loai === 'khac') return; const v = Number(d.don_gia); if (d.don_gia === null || d.don_gia === '' || !isFinite(v)) return; const kk = chuan(d.ten) + '|' + chuan(d.don_vi); const x = { dg: v, nh: chuan(d.nhom), tb: d._tb, tok: tu(d.ten), kl: Number(d.kl) || 0, tn: chuan(d.ten), dv: chuan(d.don_vi) }; (giaTheo[kk] = giaTheo[kk] || []).push(x); dsGia.push(x); });
  // Chỉ mục khối lượng hợp đồng nhân 1.000 (để nhận số thập phân đọc nhầm trong biên bản, không phụ thuộc nhóm hay đơn vị)
  const klNghin = {};
  ds.forEach(function (d) { if (!CO_SO(d) || d.loai === 'khac') return; const q = Number(d.kl); if (!q || !isFinite(q) || Math.round(q * 1000) === Math.round(q)) return; const kk = Math.round(q * 1000); (klNghin[kk] = klNghin[kk] || []).push(tu(d.ten)); });
  const gapNghin = function (o, mau) { if (mau === null || Math.abs(mau) < 1000 || Math.abs(mau - Math.round(mau)) > 1e-9) return false; const c = klNghin[Math.round(Math.abs(mau))]; if (!c) return false; const t = tu(o.ten); return c.some(function (x) { return diceT(t, x) >= 0.5; }); };
  const timGia = function (o) {
    // Ghép theo cùng thứ tự R13 (WF-B Doi_Chieu_KL) để đơn giá điền vào đúng dòng hợp đồng R13 đối chiếu: trước hết dòng cùng đơn vị,
    // cùng khối lượng hợp đồng ghi trong biên bản, tên giống >= 0,6 (cùng tên cộng 0,5, cùng nhóm cộng 0,05)
    const qhd = Number(o.kl), dvO = chuan(o.don_vi), tnO = chuan(o.ten), nhO = chuan(o.nhom), tokO1 = tu(o.ten);
    if (o.kl !== null && o.kl !== '' && isFinite(qhd) && qhd !== 0) {
      let tot = null, diem = 0;
      dsGia.forEach(function (x) { if (x.dv !== dvO || !(r3(x.kl) === r3(qhd) || r3(x.kl) === r3(qhd / 1000))) return; const dd = diceT(tokO1, x.tok) + (x.tn === tnO ? 0.5 : 0) + (nhO && x.nh === nhO ? 0.05 : 0); if (dd > diem) { diem = dd; tot = x; } });
      if (tot && diem >= 0.6) return { dg: tot.dg, tb: tot.tb };
    }
    let c = giaTheo[chuan(o.ten) + '|' + chuan(o.don_vi)] || [];
    if (c.length > 1) { const nh = chuan(o.nhom); const c2 = c.filter(function (x) { return x.nh === nh; }); if (c2.length) c = c2; }
    if (!c.length) { const tokO = tu(o.ten), dv = '|' + chuan(o.don_vi); let tot = null, diem = 0, hai = 0; Object.keys(giaTheo).forEach(function (kk) { if (kk.slice(kk.lastIndexOf('|')) !== dv) return; giaTheo[kk].forEach(function (x) { const dd = diceT(tokO, x.tok); if (dd > diem) { hai = diem; diem = dd; tot = x; } else if (dd > hai) hai = dd; }); }); if (tot && diem >= 0.85 && diem - hai >= 0.05) c = [tot]; }
    const gia = c.map(function (x) { return x.dg; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    return gia.length === 1 ? { dg: gia[0], tb: c[0].tb } : null;
  };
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
  const soN = function (x) { const v = Number(x); return x !== null && x !== undefined && x !== '' && isFinite(v) ? v : null; };
  ntSap.forEach(function (v) {
    let mucN = null, soGia = 0, chuaGia = 0, n = 0, soNghin = 0;
    const tong = { xd: 0, tb: 0, xdH: 0, tbH: 0 };
    v.kl.rows.forEach(function (r, i) {
      const o = obj(r, v.kl.cot);
      if (o.loai === 'nhom' && laMucLon(o.stt, o.ten)) mucN = tenMuc(o);
      let dg = soN(o.don_gia), tt = soN(o.thanh_tien), tl = soN(o.tt_luy_ke), tb = null;
      if (CO_SO(o) && o.loai !== 'khac') {
        // Số thập phân kiểu "29,526" đọc nhầm thành 29.526 (gấp 1.000 lần): khối lượng theo hợp đồng ghi trong biên bản (không có thì lũy kế) đúng bằng
        // 1.000 lần khối lượng một dòng hợp đồng tên gần giống (Dice >= 0,5, mọi nhóm, mọi đơn vị) thì chia lại 1.000 các cột khối lượng >= 1 của dòng đó (cùng cách R13 WF-B nhận ra, 15/12/2026)
        const mau = soN(o.kl) !== null ? soN(o.kl) : soN(o.kl_luy_ke);
        if (gapNghin(o, mau)) {
          ['kl', 'kl_truoc', 'kl_ky_nay', 'kl_luy_ke'].forEach(function (f2) { const x = soN(o[f2]); if (x !== null && Math.abs(x) >= 1) o[f2] = Math.round(x) / 1000; });
          soNghin++;
        }
        const f = timGia(o);
        if (f) tb = f.tb;
        if (dg === null && f) { dg = f.dg; soGia++; if (tt === null && soN(o.kl) !== null) tt = Math.round(soN(o.kl) * dg); if (tl === null && soN(o.kl_luy_ke) !== null) tl = Math.round(soN(o.kl_luy_ke) * dg); }
        else if (dg === null && (soN(o.kl_luy_ke) || soN(o.kl))) chuaGia++;
        if (tb === null) tb = mucTB ? !!mucN && chuan(mucN) === mucTB : laTB(o);
        if (tl !== null) tong[tb ? 'tb' : 'xd'] += tl;
        if (tt !== null) tong[tb ? 'tbH' : 'xdH'] += tt;
      }
      n = i + 1;
      ra.push({ json: Object.assign({ _dich: 'nt' }, chung, { loai_goi: g.loai_goi || v.kl.loai_goi || null, dot: v.kl.dot, ngay: v.kl.ngay, stt: o.stt, ma_hieu: o.ma_hieu, ten: o.ten, don_vi: o.don_vi, kl_hd: o.kl, kl_truoc: o.kl_truoc, kl_ky_nay: o.kl_ky_nay, kl_luy_ke: o.kl_luy_ke, don_gia: dg, thanh_tien: tt, tt_luy_ke: tl, loai: o.loai, nhom: o.nhom, ref_id: v.ref, thu_tu: i + 1, lech: '', ghi_chu_lech: '' }) });
    });
    if (soGia || soNghin) log.push('Bien ban ' + (v.kl.so_bien_ban || v.ref) + ': ' + soGia + ' dong lay don gia theo bang gia hop dong sau phu luc' + (chuaGia ? ', ' + chuaGia + ' dong chua ghep duoc don gia' : '') + (soNghin ? ', ' + soNghin + ' dong khoi luong doc nham gap 1000 lan da chia lai' : ''));
    const dongT = function (ten, a, b, ghi) { n++; ra.push({ json: Object.assign({ _dich: 'nt' }, chung, { loai_goi: g.loai_goi || v.kl.loai_goi || null, dot: v.kl.dot, ngay: v.kl.ngay, stt: 'Σ', ma_hieu: '', ten: ten, don_vi: 'đồng', kl_hd: null, kl_truoc: null, kl_ky_nay: null, kl_luy_ke: null, don_gia: null, thanh_tien: Math.round(b), tt_luy_ke: Math.round(a), loai: 'tong_he_thong', nhom: ghi, ref_id: v.ref, thu_tu: n, lech: '', ghi_chu_lech: '' }) }); };
    const ghiBB = 'Biên bản ' + (v.kl.so_bien_ban || v.ref) + (v.kl.thanh_vien ? ' (' + v.kl.thanh_vien + ')' : '') + ': cột tt_luy_ke = giá trị nghiệm thu lũy kế, cột thanh_tien = theo hợp đồng';
    dongT('TỔNG HỆ THỐNG TÍNH: PHẦN XÂY DỰNG', tong.xd, tong.xdH, ghiBB);
    dongT('TỔNG HỆ THỐNG TÍNH: PHẦN THIẾT BỊ', tong.tb, tong.tbH, ghiBB + '; thiết bị theo ' + cachTB);
    dongT('TỔNG HỆ THỐNG TÍNH: CỘNG XÂY DỰNG VÀ THIẾT BỊ', tong.xd + tong.tb, tong.xdH + tong.tbH, ghiBB + (chuaGia ? '; ' + chuaGia + ' dòng chưa có đơn giá, chưa cộng' : '') + (ntSap.length > 1 ? '; hợp đồng có ' + ntSap.length + ' biên bản (thành viên liên danh), dòng trùng giữa các biên bản xem R13' : ''));
  });
  if ((g.hd.length || g.pl.length) && !g.nt.length && (g.loai_goi === 'xay_dung' || g.loai_goi === 'thiet_bi' || g.loai_goi === 'xd' || g.loai_goi === 'tb')) log.push('Hop dong ' + g.so_hop_dong + ': KHONG TIM THAY bien ban nghiem thu khoi luong hoan thanh');
  if (!g.hd.length && !g.pl.length && g.nt.length) log.push('Hop dong ' + g.so_hop_dong + ': co bien ban nghiem thu nhung chua co bang khoi luong hop dong/phu luc');
}
const soKL = ra.filter(function (i) { return i.json._dich === 'kl'; }).length, soNT = ra.length - soKL;
ra.push({ json: { _dich: 'log', thoi_diem: new Date().toISOString(), workflow: 'WF-0_Chay_Tron_Goi', node: 'Dung_Khoi_Luong', dossier_id: did, trang_thai: 'xong', token_vao: 0, token_ra: 0, ghi_chu: (Object.keys(goi).length + ' hop dong co bang khoi luong; Khoi_Luong ' + soKL + ' dong, Nghiem_Thu ' + soNT + ' dong' + (log.length ? '. ' + log.join('; ') : '')).slice(0, 45000) } });
return ra;
