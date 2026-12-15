// R13 (người dùng chốt 05/12/2026): đối chiếu Khoi_Luong (khối lượng hợp đồng đã áp phụ lục) với Nghiem_Thu (biên bản nghiệm thu khối lượng hoàn thành) của từng hợp đồng.
// Khối lượng nghiệm thu của một dòng: biên bản cuối có cột lũy kế thì lấy lũy kế của biên bản đó; không thì cộng khối lượng kỳ này các đợt.
// Lệch khi khối lượng nghiệm thu khác khối lượng hợp đồng hoặc đơn giá nghiệm thu khác đơn giá hợp đồng; dòng nghiệm thu không có trong Khoi_Luong cảnh báo riêng.
// Ra: finding R13 (một dòng mỗi hợp đồng mỗi loại, giữ quyết định cũ), cập nhật cột lech/ghi_chu_lech hai tab theo row_number (ô lech có chữ thì định dạng có điều kiện tô đỏ cả dòng; dòng hết lệch thì xóa chữ).
const did = String($('Form_Ma_Ho_So').first().json.dossier_id || '').trim();
const doc = function (n) { try { return $(n).all().map(function (i) { return i.json || {}; }).filter(function (r) { return String(r.dossier_id || '') === did && Number(r.row_number) > 1; }); } catch (e) { return []; } };
const kl = doc('Doc_Khoi_Luong'), nt = doc('Doc_Nghiem_Thu');
const out = [];
const khongDau = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'); };
const chuan = function (s) { return khongDau(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
// Nhóm (hạng mục) so lỏng: "HẠNG MỤC: NHÀ A", "I. Nhà A", "Phần xây dựng nhà A" coi như "nha a"
const chuanNhom = function (s) { return chuan(s).replace(/\b(hang muc|hm|phan|cong trinh|ct|muc)\b/g, ' ').replace(/^\s*([ivxlc]+|\d+|[a-z])\b\s*/, '').replace(/\s+/g, ' ').trim(); };
const cungNhom = function (a, b) { a = chuanNhom(a); b = chuanNhom(b); if (!a || !b) return true; return a === b || a.indexOf(b) >= 0 || b.indexOf(a) >= 0; };
const tu = function (s) { return chuan(s).split(' ').filter(function (w) { return w.length > 1 || /\d/.test(w); }); };
const dice = function (a, b) { const A = tu(a), B = tu(b); if (!A.length || !B.length) return 0; const bb = B.slice(); let n = 0; A.forEach(function (w) { const k = bb.indexOf(w); if (k >= 0) { n++; bb.splice(k, 1); } }); return 2 * n / (A.length + B.length); };
// Số đọc từ Sheets: số, hoặc chuỗi kiểu 1.234,5 / 1,234.5
const so = function (v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  let s = String(v).replace(/\s/g, ''); if (!s) return null;
  const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if (c >= 0 && d >= 0) { s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); }
  else if (c >= 0) { s = /^-?\d{1,3}(,\d{3})+$/.test(s) && s.split(',').length > 2 ? s.replace(/,/g, '') : (/^-?\d{1,3},\d{3}$/.test(s) ? s.replace(',', '') : s.replace(',', '.')); }
  else if (d >= 0 && s.split('.').length > 2) { s = s.replace(/\./g, ''); }
  const n = Number(s.replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n;
};
const tien = function (v) { const n = so(v); return n === null ? null : Math.round(n); };
const r3 = function (x) { return Math.round(x * 1000) / 1000; };
const fmtKL = function (x) { const n = r3(x); const p = String(Math.abs(n)).split('.'); let s = p[0], o = ''; while (s.length > 3) { o = '.' + s.slice(-3) + o; s = s.slice(0, -3); } return (n < 0 ? '-' : '') + s + o + (p[1] ? ',' + p[1] : ''); };
const fmt = function (v) { let s = String(Math.abs(Math.round(v))); let o = ''; while (s.length > 3) { o = '.' + s.slice(-3) + o; s = s.slice(0, -3); } return (v < 0 ? '-' : '') + s + o; };
const CO_SO = function (r) { const l = String(r.loai || ''); return l === 'xl' || l === 'tb' || l === 'khac'; };
const ngayS = function (v) { return /^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : '9999-99-99'; };
const danhDau = { kl: {}, nt: {} }; // row_number -> ghi chú
const ghi = function (t, r, s) { const k = String(r.row_number); danhDau[t][k] = danhDau[t][k] ? danhDau[t][k] + '; ' + s : s; };
const fl = [];
let soNghin = 0;
const add = function (sev, key, msg, amt, refs) { fl.push({ finding_id: did + '|R13|' + key, dossier_id: did, package_id: 'CHUNG', rule_id: 'R13', severity: sev, message: msg, evidence_refs: refs || '', amount_vnd: amt === null || amt === undefined ? '' : amt, status: 'Mới' }); };
const hdKeys = {};
kl.concat(nt).forEach(function (r) { const k = String(r.hop_dong_key || ''); if (k) hdKeys[k] = hdKeys[k] || { so: r.so_hop_dong || k, goi: r.goi_thau || '', loai_goi: '' }; if (!hdKeys[k].loai_goi && r.loai_goi) hdKeys[k].loai_goi = String(r.loai_goi); });
Object.keys(hdKeys).forEach(function (k) {
  const ten = 'Hợp đồng ' + hdKeys[k].so + (hdKeys[k].goi ? ' (gói "' + hdKeys[k].goi + '")' : '');
  const ds = kl.filter(function (r) { return String(r.hop_dong_key) === k && CO_SO(r); });
  const nk = nt.filter(function (r) { return String(r.hop_dong_key) === k && CO_SO(r); });
  if (!nk.length) {
    // Gói thi công xây dựng/lắp đặt thiết bị phải có biên bản nghiệm thu khối lượng hoàn thành cuối (SW-NT không tìm thấy trong bộ hồ sơ): cảnh báo CAO (người dùng chốt 07/12/2026)
    if (ds.length && (/xay_dung|thiet_bi/.test(hdKeys[k].loai_goi) || ds.some(function (r) { return r.loai === 'xl' || r.loai === 'tb'; }))) add('Cao', k + '|chua-co-bbnt', ten + ': KHÔNG TÌM THẤY biên bản nghiệm thu khối lượng hoàn thành trong bộ hồ sơ (đã dò mọi file quyết toán/thanh toán/nghiệm thu, kể cả file scan lớn). Chưa đối chiếu được khối lượng nghiệm thu với hợp đồng (' + ds.length + ' dòng khối lượng). Đề nghị chủ đầu tư bổ sung biên bản nghiệm thu khối lượng hoàn thành cuối cùng của gói thầu.', null, '');
    return;
  }
  // Biên bản = một file (ref_id), xếp theo ngày rồi đợt
  const bb = {};
  nk.forEach(function (r) { const b = bb[r.ref_id] = bb[r.ref_id] || { ref: r.ref_id, ngay: r.ngay, dot: r.dot, rows: [] }; b.rows.push(r); });
  const ds_bb = Object.keys(bb).map(function (x) { return bb[x]; }).sort(function (a, b) { const x = ngayS(a.ngay), y = ngayS(b.ngay); return x < y ? -1 : (x > y ? 1 : String(a.dot || '').localeCompare(String(b.dot || ''), 'vi', { numeric: true })); });
  const cuoi = ds_bb[ds_bb.length - 1];
  // WF-0 chỉ giữ biên bản cuối của từng thành viên liên danh (07/12/2026): có cột lũy kế thì cộng lũy kế các biên bản (mỗi thành viên một phần), không thì cộng khối lượng kỳ này các đợt
  const coLuyKe = nk.filter(function (r) { return so(r.kl_luy_ke) !== null; }).length >= Math.max(1, Math.ceil(nk.length / 2));
  const dung = ds_bb;
  const refs = dung.map(function (b) { return b.ref; }).join(', ');
  if (!ds.length) {
    add('Trung bình', k + '|chua-co-hd', ten + ': có ' + ds_bb.length + ' biên bản nghiệm thu khối lượng (' + nk.length + ' dòng) nhưng chưa có bảng khối lượng hợp đồng/phụ lục để đối chiếu lệch khối lượng nghiệm thu. Đề nghị bổ sung bảng khối lượng kèm hợp đồng.', null, refs);
    return;
  }
  // Gộp khối lượng, thành tiền nghiệm thu theo dòng hợp đồng
  const gom = {}; let ngoai = [];
  // Liên danh: biên bản của các thành viên chép trùng một số dòng (TEST-DS08 phần PCCC, người dùng xác nhận 07/12/2026).
  // Dòng giống hệt (tên, đơn vị, KL hợp đồng, khối lượng nghiệm thu) đã có ở biên bản trước thì chỉ tính một lần.
  const daCo = {}; let soTrung = 0;
  dung.forEach(function (b, bi) {
    const daDung = {};
    const cuaBB = {};
    b.rows.forEach(function (o) {
      let q = coLuyKe ? so(o.kl_luy_ke) : (so(o.kl_ky_nay) !== null ? so(o.kl_ky_nay) : null);
      const kTrung = q !== null ? chuan(o.ten) + '|' + chuan(o.don_vi) + '|' + (so(o.kl_hd) === null ? '' : r3(so(o.kl_hd))) + '|' + r3(q) : null;
      if (kTrung) {
        if (bi > 0 && daCo[kTrung] && daCo[kTrung].n > 0) { daCo[kTrung].n--; soTrung++; ghi('nt', o, 'trùng dòng biên bản ' + daCo[kTrung].ref + ' (thành viên liên danh khác), chỉ tính một lần'); return; }
        cuaBB[kTrung] = (cuaBB[kTrung] || 0) + 1;
      }
      const t = coLuyKe ? tien(o.tt_luy_ke) : tien(o.thanh_tien);
      const ma = chuan(o.ma_hieu), tn = chuan(o.ten);
      const ung = function (f) { const a = []; ds.forEach(function (d, i) { if (!daDung[i] && f(d)) a.push(i); }); return a; };
      // Khối lượng theo hợp đồng ghi trong biên bản (kl_hd) trùng khối lượng dòng hợp đồng: phân biệt các dòng cùng tên ở nhiều hạng mục (TEST-DS08, 07/12/2026)
      const qhd = so(o.kl_hd), dv = chuan(o.don_vi);
      const cungKL = function (d) { const x = so(d.kl); return qhd !== null && qhd !== 0 && x !== null && (r3(x) === r3(qhd) || r3(x) === r3(qhd / 1000)); };
      const hep = function (a) { if (a.length <= 1) return a; const b = a.filter(function (i) { return cungKL(ds[i]); }); return b.length ? [b[0]] : a; };
      // 1. cùng đơn vị, cùng khối lượng hợp đồng, tên giống >= 0,6 (cùng tên, cùng nhóm cộng điểm); 2. theo tên như cũ
      let c = [];
      if (qhd) { let tot = -1, diem = 0; ds.forEach(function (d, i) { if (daDung[i] || chuan(d.don_vi) !== dv || !cungKL(d)) return; const dd = dice(o.ten, d.ten) + (chuan(d.ten) === tn ? 0.5 : 0) + (cungNhom(d.nhom, o.nhom) ? 0.05 : 0); if (dd > diem) { diem = dd; tot = i; } }); if (tot >= 0 && diem >= 0.6) c = [tot]; }
      if (c.length !== 1) c = hep(ung(function (d) { return ma && chuan(d.ma_hieu) === ma && chuan(d.ten) === tn && cungNhom(d.nhom, o.nhom); }));
      if (c.length !== 1) c = hep(ung(function (d) { return chuan(d.ten) === tn && cungNhom(d.nhom, o.nhom) && (!ma || !d.ma_hieu || chuan(d.ma_hieu) === ma); }));
      if (c.length !== 1) c = hep(ung(function (d) { return chuan(d.ten) === tn && (!ma || !d.ma_hieu || chuan(d.ma_hieu) === ma); }));
      if (c.length !== 1) { let tot = -1, diem = 0, hai = 0; ds.forEach(function (d, i) { if (daDung[i] || chuan(d.don_vi) !== dv) return; const dd = dice(o.ten, d.ten) + (o.nhom && cungNhom(d.nhom, o.nhom) ? 0.05 : 0); if (dd > diem) { hai = diem; diem = dd; tot = i; } else if (dd > hai) hai = dd; }); c = (tot >= 0 && diem >= 0.85 && diem - hai >= 0.05) ? [tot] : []; }
      if (c.length !== 1) { if ((q !== null && q !== 0) || (t !== null && t !== 0)) ngoai.push({ o: o, q: q, t: t }); return; }
      daDung[c[0]] = 1;
      // Số thập phân đọc nhầm thành hàng nghìn ("33.630" là 33,63): khối lượng nghiệm thu gấp đúng 1000 lần khối lượng hợp đồng thì chia lại
      const qhC = so(ds[c[0]].kl);
      if (q !== null && qhC && Math.abs(q) >= 1000 && r3(q / 1000) === r3(qhC)) { q = q / 1000; soNghin++; }
      const g = gom[c[0]] = gom[c[0]] || { q: 0, coQ: false, t: 0, gia: {}, rows: [] };
      if (q !== null) { g.q += q; g.coQ = true; }
      g.t += t !== null ? t : (q !== null && tien(o.don_gia) !== null ? Math.round(q * tien(o.don_gia)) : 0);
      if (tien(o.don_gia) !== null) g.gia[tien(o.don_gia)] = 1;
      g.rows.push(o);
    });
    Object.keys(cuaBB).forEach(function (x) { daCo[x] = daCo[x] || { n: 0, ref: b.ref }; daCo[x].n += cuaBB[x]; });
  });
  // Nguyên nhân thiếu (người dùng chốt 15/12/2026): dòng hợp đồng không có dòng biên bản nào ghép được (NT 0) mà biên bản có dòng chưa ghép,
  // cùng đơn vị, tên giống >= 0,6 thì coi là một cặp "không ghép được, chuyên viên xem" (thường do hợp đồng có nhiều dòng cùng tên ở nhiều hạng mục
  // và khối lượng hợp đồng ghi trong biên bản không trùng dòng nào): ghi chéo hai bên, không tính vào thiếu hay ngoài hợp đồng. Ghép cặp điểm cao trước.
  const capKL = {}, capNT = {};
  (function () {
    const ung = [];
    ds.forEach(function (d, i) {
      if (gom[i] || !(so(d.kl) > 0)) return;
      ngoai.forEach(function (x, j) { if (chuan(x.o.don_vi) !== chuan(d.don_vi)) return; const dd = dice(x.o.ten, d.ten); if (dd < 0.6) return; ung.push({ i: i, j: j, d: dd + (chuan(x.o.ten) === chuan(d.ten) ? 0.5 : 0) + (cungNhom(d.nhom, x.o.nhom) ? 0.05 : 0) }); });
    });
    ung.sort(function (a, b) { return b.d - a.d || a.i - b.i || a.j - b.j; }).forEach(function (u) { if (capKL[u.i] !== undefined || capNT[u.j] !== undefined) return; capKL[u.i] = u.j; capNT[u.j] = u.i; });
  })();
  const coGiong = function (a, o) { return a.some(function (r) { return r !== o && chuan(r.don_vi) === chuan(o.don_vi) && dice(r.ten, o.ten) >= 0.6; }); };
  const vuot = [], thieu = [], khongCo = [], canXem = [], gia = []; let soGop = 0;
  let chenh = 0;
  ds.forEach(function (d, i) {
    const qh = so(d.kl), gh = tien(d.don_gia), th = tien(d.thanh_tien);
    const g = gom[i];
    if (capKL[i] !== undefined) {
      const x = ngoai[capKL[i]];
      ghi('kl', d, 'không ghép được với biên bản, có thể là Nghiem_Thu dòng ' + x.o.row_number + ' (tên giống; biên bản ' + (x.q !== null ? fmtKL(x.q) : '?') + ', hợp đồng ' + fmtKL(qh) + ' ' + (d.don_vi || '') + (so(x.o.kl_hd) !== null ? ', KL hợp đồng ghi trong biên bản ' + fmtKL(so(x.o.kl_hd)) : '') + '): chuyên viên xem');
      ghi('nt', x.o, 'không ghép được với hợp đồng, có thể là Khoi_Luong dòng ' + d.row_number + ' (tên giống; hợp đồng ' + fmtKL(qh) + ' ' + (d.don_vi || '') + ', biên bản ' + (x.q !== null ? fmtKL(x.q) : '?') + '): chuyên viên xem');
      canXem.push('"' + String(d.ten || '').slice(0, 80) + '" Khoi_Luong dòng ' + d.row_number + ' HĐ ' + fmtKL(qh) + ' ↔ Nghiem_Thu dòng ' + x.o.row_number + ' NT ' + (x.q !== null ? fmtKL(x.q) : '?') + ' ' + (d.don_vi || ''));
      return;
    }
    const qn = g && g.coQ ? g.q : 0;
    const tn = g ? g.t : 0;
    const ghiChu = [];
    if (qh !== null && r3(qn) !== r3(qh) && (g || qh > 0)) {
      const kc = qn < qh && !g;
      ghiChu.push((qn > qh ? 'nghiệm thu vượt ' : 'nghiệm thu thiếu ') + fmtKL(Math.abs(qn - qh)) + ' ' + (d.don_vi || '') + ' (HĐ ' + fmtKL(qh) + ', NT ' + fmtKL(qn) + ')'
        + (qn > qh ? '' : (kc ? (coGiong(nk, d) && ++soGop ? ': dòng biên bản tên giống đã ghép với dòng hợp đồng khác cùng tên (biên bản có thể gộp các hạng mục; đối chiếu bản giấy)' : ': biên bản không có dòng nào tên giống (chưa thi công, cắt giảm chưa có phụ lục, hoặc trang biên bản bị bóc sót; đối chiếu bản giấy)') : ': nghiệm thu một phần')));
      (qn > qh ? vuot : (kc ? khongCo : thieu)).push('"' + String(d.ten || '').slice(0, 80) + '" HĐ ' + fmtKL(qh) + ', NT ' + fmtKL(qn) + ' ' + (d.don_vi || ''));
    }
    // Đơn giá nghiệm thu bằng đơn giá của một dòng hợp đồng cùng đơn vị, tên giống >= 0,6 thì không coi là lệch: chỉ là ghép khác dòng giữa các dòng
    // tên giống nhau (đơn giá Nghiem_Thu thường do WF-0 lấy từ bảng giá hợp đồng vì biên bản KLHT chỉ có khối lượng; người dùng chốt 15/12/2026)
    const giaCung = function (x) { return g.rows.some(function (o) { return ds.some(function (d2) { return tien(d2.don_gia) === x && chuan(d2.don_vi) === chuan(o.don_vi) && dice(o.ten, d2.ten) >= 0.6; }); }); };
    const giaNT = g ? Object.keys(g.gia).map(Number).filter(function (x) { return gh !== null && x !== gh && !giaCung(x); }) : [];
    if (giaNT.length) { ghiChu.push('đơn giá NT ' + giaNT.map(fmt).join('/') + ' khác HĐ ' + fmt(gh)); gia.push('"' + String(d.ten || '').slice(0, 80) + '" HĐ ' + fmt(gh) + ', NT ' + giaNT.map(fmt).join('/')); }
    if (ghiChu.length) {
      ghi('kl', d, ghiChu.join('; '));
      if (g) g.rows.forEach(function (o) { ghi('nt', o, 'lệch so với Khoi_Luong dòng ' + d.row_number + ': ' + ghiChu.join('; ')); });
      chenh += tn - (th !== null ? th : (qh !== null && gh !== null ? Math.round(qh * gh) : 0));
    }
  });
  const ds20 = function (a) { return a.slice(0, 20).join('; ') + (a.length > 20 ? '; … và ' + (a.length - 20) + ' dòng khác (xem các dòng tô đỏ)' : ''); };
  if (vuot.length || thieu.length || khongCo.length || gia.length) {
    add(vuot.length || gia.length ? 'Cao' : 'Trung bình', k + '|lech', 'Lệch khối lượng nghiệm thu. ' + ten + ': đối chiếu khối lượng hợp đồng (đã áp phụ lục, tab Khoi_Luong) với ' + (coLuyKe ? 'khối lượng lũy kế của ' + (ds_bb.length > 1 ? ds_bb.length + ' biên bản nghiệm thu cuối (từng thành viên liên danh)' : 'biên bản nghiệm thu cuối' + (cuoi.dot ? ' (đợt ' + cuoi.dot + (cuoi.ngay ? ', ' + cuoi.ngay : '') + ')' : '')) : 'tổng khối lượng ' + ds_bb.length + ' biên bản nghiệm thu') + ' (tab Nghiem_Thu)'
      + (vuot.length ? '. Nghiệm thu VƯỢT khối lượng hợp đồng ' + vuot.length + ' dòng: ' + ds20(vuot) : '')
      + (thieu.length ? '. Nghiệm thu THIẾU MỘT PHẦN so với hợp đồng ' + thieu.length + ' dòng: ' + ds20(thieu) : '')
      + (khongCo.length ? '. Biên bản KHÔNG CÓ công việc của hợp đồng ' + khongCo.length + ' dòng (chưa thi công, cắt giảm chưa có phụ lục, hoặc trang biên bản bị bóc sót; đối chiếu bản giấy' + (soGop ? '; trong đó ' + soGop + ' dòng có dòng biên bản tên giống đã ghép với dòng hợp đồng khác cùng tên, biên bản có thể gộp các hạng mục' : '') + '): ' + ds20(khongCo) : '')
      + (gia.length ? '. Đơn giá nghiệm thu khác đơn giá hợp đồng ' + gia.length + ' dòng: ' + ds20(gia) : '')
      + (soTrung ? '. Bỏ ' + soTrung + ' dòng nghiệm thu chép trùng giữa biên bản các thành viên liên danh (chỉ tính một lần)' : '')
      + '. Giá trị nghiệm thu các dòng lệch ' + (chenh >= 0 ? 'cao hơn' : 'thấp hơn') + ' giá trị hợp đồng ' + fmt(Math.abs(chenh)) + ' đồng. Các dòng lệch đã tô đỏ trong Khoi_Luong và Nghiem_Thu.', chenh, refs);
  }
  if (canXem.length) {
    add('Trung bình', k + '|can-xem', 'Nghiệm thu chưa ghép được với hợp đồng. ' + ten + ': ' + canXem.length + ' cặp dòng tên giống nhau mà hệ thống không tự ghép (hợp đồng có nhiều dòng cùng tên ở nhiều hạng mục, khối lượng hợp đồng ghi trong biên bản không trùng dòng nào), không tính vào thiếu hay ngoài hợp đồng; chuyên viên xem từng cặp: ' + ds20(canXem) + '.', null, refs);
  }
  ngoai = ngoai.filter(function (x, j) { return capNT[j] === undefined; });
  if (ngoai.length) {
    ngoai.forEach(function (x) { ghi('nt', x.o, 'Nghiem_Thu có nhưng Khoi_Luong không có: ' + (coGiong(ds, x.o) ? 'dòng hợp đồng tên giống đã ghép với dòng biên bản khác (biên bản ghi nhiều dòng hơn hợp đồng?)' : 'không có dòng hợp đồng nào tên giống (phát sinh ngoài hợp đồng?)')); });
    const tg = ngoai.reduce(function (a, x) { return a + (x.t !== null ? x.t : (x.q !== null && tien(x.o.don_gia) !== null ? Math.round(x.q * tien(x.o.don_gia)) : 0)); }, 0);
    add('Cao', k + '|ngoai-hd', 'Lệch khối lượng nghiệm thu: Nghiem_Thu có nhưng Khoi_Luong không có. ' + ten + ': ' + ngoai.length + ' dòng nghiệm thu không tìm thấy trong bảng khối lượng hợp đồng/phụ lục: ' + ds20(ngoai.map(function (x) { return '"' + String(x.o.ten || '').slice(0, 80) + '" ' + (x.q !== null ? fmtKL(x.q) + ' ' + (x.o.don_vi || '') : ''); })) + '. Giá trị ' + fmt(tg) + ' đồng. Kiểm tra phát sinh ngoài hợp đồng có phụ lục bổ sung chưa.', tg, refs);
  }
});
// Giữ quyết định đã đặt khi chạy lại (như Chay_Quy_Tac)
const cuFl = {};
try { $('Doc_Findings_Cu').all().forEach(function (i) { const r = i.json || {}; if (r.finding_id && String(r.dossier_id) === did) cuFl[String(r.finding_id)] = r; }); } catch (e) { }
const COT_AI = ['y_kien_cv', 'ai_ra_soat', 'ai_noi_dung_bc', 'ai_luc', 'ai_da_ra'];
const QUYET = { 'Chấp nhận': 1, 'Bỏ qua': 1, 'Ý kiến riêng': 1 };
fl.forEach(function (f) {
  f.can_quyet = /\|can-xem$/.test(f.finding_id) ? '▼ Chấp nhận: nêu trong báo cáo các dòng chưa ghép được, đề nghị chủ đầu tư giải trình. Bỏ qua: chuyên viên đã đối chiếu, đúng là cùng công việc. Ý kiến khác: ghi vào y_kien_cv.' : /\|chua-co-hd$/.test(f.finding_id) ? '▼ Chấp nhận: kiến nghị chủ đầu tư bổ sung bảng khối lượng hợp đồng. Bỏ qua: không nêu.' : /\|chua-co-bbnt$/.test(f.finding_id) ? '▼ Chấp nhận: đề nghị chủ đầu tư bổ sung biên bản nghiệm thu khối lượng hoàn thành (nêu trong báo cáo/công văn). Bỏ qua: đã kiểm tra hồ sơ giấy có biên bản. Ý kiến khác: ghi vào y_kien_cv.' : '▼ Chấp nhận: nêu lệch khối lượng nghiệm thu trong báo cáo, đề nghị chủ đầu tư giải trình. Bỏ qua: không nêu (ví dụ đã có phụ lục điều chỉnh). Số/ý kiến khác: ghi vào y_kien_cv.';
  const o = cuFl[f.finding_id];
  if (o && QUYET[o.status]) f.status = o.status;
  COT_AI.forEach(function (c) { f[c] = o && o[c] !== undefined && o[c] !== null ? o[c] : ''; });
  if (String(f.y_kien_cv || '').trim()) f.status = 'Ý kiến riêng'; else if (f.status === 'Ý kiến riêng') f.status = 'Mới';
  out.push({ json: Object.assign({ _dich: 'finding' }, f) });
});
// Cột lech: ghi dòng lệch, xóa chữ ở dòng cũ đã hết lệch
[['kl', kl], ['nt', nt]].forEach(function (p) {
  p[1].forEach(function (r) {
    const k = String(r.row_number), moi = danhDau[p[0]][k] || '';
    const cu = String(r.lech || '');
    const lech = moi ? 'R13' : '';
    if (lech !== cu || String(r.ghi_chu_lech || '') !== moi.slice(0, 45000)) out.push({ json: { _dich: p[0], row_number: r.row_number, lech: lech, ghi_chu_lech: moi.slice(0, 45000) } });
  });
});
out.push({ json: { _dich: 'tong', dossier_id: did, r13: fl.length, kl_lech: Object.keys(danhDau.kl).length, nt_lech: Object.keys(danhDau.nt).length, sua_nghin: soNghin } });
return out;
