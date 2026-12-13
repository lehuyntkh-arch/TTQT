// Hàng đợi việc của SW-NT (một item trạng thái đi vòng): lấy việc kế tiếp; hết việc tìm trang thì chọn biên bản cuối từng hợp đồng và lập việc bóc; hết việc thì sang Ket_Thuc.
const S = JSON.parse(JSON.stringify($input.first().json || {}));
delete S._job; delete S._kq; delete S._trang; delete S._tiep; delete S._prompt; delete S._model; delete S._bac;
const khongDau = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'); };
const chuan = function (s) { return khongDau(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
const khoaHD = function (s) { const t = khongDau(s).toUpperCase().replace(/^\s*(HOP DONG|HD)?\s*(SO)?\s*[:.]?\s*/, '').replace(/[^A-Z0-9/]/g, ''); return t.length >= 3 ? t : null; };
const cungHD = function (a, b) { if (!a || !b) return false; if (a === b) return true; const ng = a.length < b.length ? a : b, dai = a.length < b.length ? b : a; return ng.length >= 5 && dai.indexOf(ng) === 0; };
const tu = function (s) { return chuan(s).split(' ').filter(function (w) { return w.length > 1 || /\d/.test(w); }); };
const dice = function (a, b) { const A = tu(a), B = tu(b); if (!A.length || !B.length) return 0; const bb = B.slice(); let n = 0; A.forEach(function (w) { const k = bb.indexOf(w); if (k >= 0) { n++; bb.splice(k, 1); } }); return 2 * n / (A.length + B.length); };
const CUA = 4; // số trang mỗi lần bóc bảng
const thuTu = function (a, b) { return (a.o !== undefined && b.o !== undefined) ? a.o - b.o : (Number(a.p) || 0) - (Number(b.p) || 0); };
if (!S.viec.length && S.pha === 'tim') {
  S.pha = 'boc';
  // 1. Ghép trang thành biên bản: trang "d" (tiêu đề BBNT KLHT) mở biên bản; trang "t" (tiếp), "p" (bảng kèm theo biên bản) nối vào; trang "k" (văn bản khác) đóng
  const bb = [];
  Object.keys(S.tim).forEach(function (fid) {
    const f = S.tim[fid];
    const ds = (f.trang || []).slice().sort(thuTu);
    let mo = null;
    ds.forEach(function (pg, i) {
      const l = pg.l;
      if (l === 'd') { mo = { file_id: fid, ten: f.ten, nguyen: !!f.nguyen, trang: [pg], so: pg.so || null, ngay: pg.ngay || null, dot: pg.dot || null, hd: pg.hd || null, goi: pg.goi || null, lk: !!pg.lk, tv: pg.tv || null, qt: !!pg.qt, tu_trang: i + 1 }; bb.push(mo); }
      else if (mo && (l === 't' || l === 'p') && mo.trang.length < 80) mo.trang.push(pg);
      else if (l === 'p') { mo = { file_id: fid, ten: f.ten, nguyen: !!f.nguyen, trang: [pg], so: null, ngay: null, dot: null, hd: null, goi: null, lk: !!pg.lk, tu_trang: i + 1, chi_bang: true }; bb.push(mo); }
      else mo = null;
    });
  });
  // so_bang: số trang bảng khối lượng ("p") của biên bản; dùng để ưu tiên biên bản có bảng khi chọn (mục 2)
  S.bb = bb.map(function (b) { return { file_id: b.file_id, ten: b.ten, nguyen: b.nguyen, so: b.so, ngay: b.ngay, dot: b.dot, hd: b.hd, goi: b.goi, lk: b.lk, tv: b.tv || null, qt: !!b.qt, tu_trang: b.tu_trang, so_trang: b.trang.length, so_bang: b.trang.filter(function (x) { return x.l === 'p'; }).length, trang: b.trang, key: b.file_id + ':' + b.tu_trang }; });
  // 2. Nhóm theo hợp đồng (số hợp đồng, rồi tên gói thầu), chọn biên bản ngày gần nhất; cùng ngày thì biên bản nhiều trang hơn
  const nhom = [];
  S.bb.forEach(function (b) {
    const k = khoaHD(b.hd);
    let g = null;
    if (k) g = nhom.filter(function (x) { return x.k && cungHD(x.k, k); })[0];
    if (!g && b.goi) { let tot = null, d0 = 0; nhom.forEach(function (x) { const d = dice(b.goi, x.goi || ''); if (d > d0) { d0 = d; tot = x; } }); if (tot && d0 >= 0.6 && (!k || !tot.k)) g = tot; }
    if (!g && !k && !b.goi && nhom.length === 1) g = nhom[0];
    if (!g) { g = { k: k, goi: b.goi, ds: [] }; nhom.push(g); }
    if (!g.k && k) g.k = k; if (!g.goi && b.goi) g.goi = b.goi;
    g.ds.push(b);
  });
  // biên bản không đọc được số hợp đồng và tên gói: gộp vào nhóm duy nhất nếu chỉ có một
  const ngayS = function (v) { return /^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : '0000-00-00'; };
  // Liên danh (TEST-DS08, 07/12/2026): mỗi thành viên có biên bản nghiệm thu KLHT riêng ("Phần công việc do ... thực hiện", số biên bản đuôi /CAT-DBKH, /CAT-VST).
  // Trong mỗi hợp đồng tách theo thành viên (đuôi số biên bản sau dấu / cuối, không có thì tên thành viên), mỗi thành viên chọn một biên bản cuối:
  // biên bản quyết toán/cuối cùng trước, rồi ngày gần nhất, rồi đợt lớn nhất, rồi nhiều trang hơn; cùng số biên bản ở nhiều file chỉ tính một.
  // Biên bản cuối phải có bảng khối lượng (người dùng chốt 13/12/2026, thay quy tắc ngày 07/12/2026 "chỉ bỏ biên bản 1 trang"): cùng hợp đồng, cùng thành viên,
  // có biên bản kèm trang bảng thì chỉ chọn trong các biên bản có bảng; biên bản chỉ có trang chữ (bản ký, bản chụp phần biên bản) chỉ chọn khi không có biên bản nào kèm bảng.
  const tvKey = function (b) { const so = String(b.so || ''); const i = so.lastIndexOf('/'); const d = i >= 0 ? chuan(so.slice(i + 1)) : ''; return d && /[a-z]/.test(d) ? d : chuan(b.tv); };
  const laQT = function (b) { const t = ' ' + chuan(String(b.so || '') + ' ' + String(b.dot || '')) + ' '; return !!b.qt || /\bqt\b|\d+qt\b|\bqt[ -]|quyet toan|cuoi cung/.test(t); };
  const soDot = function (b) { const m = String(b.dot || '').match(/\d+/); return m ? Number(m[0]) : 0; };
  S.chon = [];
  nhom.forEach(function (g) {
    const tv = {};
    g.ds.forEach(function (b) { const k = tvKey(b); (tv[k] = tv[k] || []).push(b); });
    let keys = Object.keys(tv);
    if (keys.length > 1 && tv['']) keys = keys.filter(function (k) { return k !== ''; }); // biên bản không rõ thành viên khi đã có biên bản rõ thành viên: bỏ
    keys.forEach(function (k) {
      let ds = tv[k];
      if (ds.some(function (b) { return b.so_bang > 0; })) ds = ds.filter(function (b) { return b.so_bang > 0; }); // có biên bản kèm bảng: bỏ biên bản chỉ có trang chữ
      else if (ds.some(function (b) { return b.so_trang > 1; })) ds = ds.filter(function (b) { return b.so_trang > 1; }); // trang bìa/mục lục một trang
      const c = ds.slice().sort(function (a, b) { return (laQT(b) ? 1 : 0) - (laQT(a) ? 1 : 0) || (ngayS(b.ngay) < ngayS(a.ngay) ? -1 : (ngayS(b.ngay) > ngayS(a.ngay) ? 1 : 0)) || soDot(b) - soDot(a) || b.so_trang - a.so_trang; })[0];
      S.chon.push(c.key);
      if (keys.length > 1) S.log.push('Hop dong ' + (g.k || g.goi || '?') + ', thanh vien ' + (k || '?') + ': chon bien ban ' + (c.so || '') + ' (' + c.ten + ' trang ' + c.tu_trang + ', ' + c.so_bang + ' trang bang)');
    });
  });
  S.log.push('Tim thay ' + S.bb.length + ' bien ban nghiem thu khoi luong hoan thanh' + (S.bb.length ? ': ' + S.bb.map(function (b) { return b.ten + ' trang ' + b.tu_trang + '-' + (b.tu_trang + b.so_trang - 1) + (b.ngay ? ' ngay ' + b.ngay : '') + (b.hd ? ' HD ' + b.hd : '') + (S.chon.indexOf(b.key) >= 0 ? ' [CHON]' : ''); }).join('; ') : ''));
  // 3. Việc bóc: mỗi biên bản được chọn chia cửa sổ CUA trang (bỏ biên bản đã bóc ở lần chạy trước)
  S.bb.filter(function (b) { return S.chon.indexOf(b.key) >= 0; }).forEach(function (b) {
    if (S.daBoc[b.key]) { S.log.push(b.ten + ' trang ' + b.tu_trang + ': da boc o lan chay truoc (' + S.daBoc[b.key] + ')'); return; }
    S.kq[b.key] = { rows: [], loi: [], cat: false, cua: Math.ceil(b.trang.length / CUA) };
    for (let i = 0; i < b.trang.length; i += CUA) {
      const tr = b.trang.slice(i, i + CUA);
      const j = { loai: 'boc', key: b.key, file_id: b.file_id, ten: b.ten, cua: i / CUA + 1, tong_cua: Math.ceil(b.trang.length / CUA), nguyen: b.nguyen };
      if (b.nguyen) { j.p_tu = tr[0].p; j.p_den = tr[tr.length - 1].p; j.b0 = 0; j.b1 = Number(S.tim[b.file_id].size) - 1; }
      else { j.trang = tr; j.b0 = tr.reduce(function (m, x) { return Math.min(m, x.o); }, Infinity); j.b1 = tr.reduce(function (m, x) { return Math.max(m, x.e); }, 0) - 1; }
      S.viec.push(j);
    }
  });
  // 4. Việc đọc lại bảng hợp đồng/phụ lục bị cắt
  Object.keys(S.hd).forEach(function (ref) {
    const h = S.hd[ref];
    if (h.nguyen) { S.viec.push({ loai: 'hd', ref: ref, file_id: h.file_id, ten: h.ten, nguyen: true, p_tu: 1, p_den: CUA, cua: 1, b0: 0, b1: h.size - 1 }); return; }
    const tr = h.trang.slice().sort(thuTu);
    if (!tr.length) { h.loi.push('khong tach duoc trang anh scan'); return; }
    for (let i = 0; i < tr.length; i += CUA) {
      const w = tr.slice(i, i + CUA);
      S.viec.push({ loai: 'hd', ref: ref, file_id: h.file_id, ten: h.ten, cua: i / CUA + 1, tong_cua: Math.ceil(tr.length / CUA), trang: w, b0: w.reduce(function (m, x) { return Math.min(m, x.o); }, Infinity), b1: w.reduce(function (m, x) { return Math.max(m, x.e); }, 0) - 1 });
    }
  });
}
if (!S.viec.length) return [{ json: Object.assign(S, { _xong: true }) }];
const job = S.viec.shift();
job.bac = { lan: 0, cho: 0, bo: {} };
return [{ json: Object.assign(S, { _job: job, _xong: false }) }];