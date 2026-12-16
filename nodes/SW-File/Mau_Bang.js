// ---- Giải nén bằng pizzip (image ttqt-n8n); chỉ giải nén phần cần đọc, không bung ảnh và file khác ----
const PizZip = require('pizzip');
var MAX_SHEET_BYTE = 30000000, MAX_DONG = 5000;
function moZip(buf) {
  var z;
  try { z = new PizZip(buf); } catch (e) { throw new Error('Khong phai file zip: ' + e.message); }
  return function (ten) {
    var f = z.file(ten); if (!f) return null;
    // sheet khối lượng rất lớn (không phải mẫu biểu): bỏ qua trước khi giải nén để không tràn bộ nhớ
    if (f._data && f._data.uncompressedSize > MAX_SHEET_BYTE) return false;
    return f.asText();
  };
}
var CT = [], soAnHan = 0;
// Nhả CPU cho runner trả lời heartbeat: máy ảo 1 GB, CPU yếu; đọc liền 36 MB XML (file 7,7 MB) làm runner bị coi là treo sau 30 giây (05/12/2026)
var nghi = typeof setImmediate === 'function' ? function () { return new Promise(function (r) { setImmediate(r); }); } : (typeof setTimeout === 'function' ? function () { return new Promise(function (r) { setTimeout(r, 0); }); } : function () { return Promise.resolve(); });
// ---- Đọc toàn bộ workbook .xlsx bằng code (không dùng Extract From File vì node đó chỉ đọc sheet đầu) ----
function xmlDecode(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&'); }
function textOf(x) { var t = '', re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g, m; while ((m = re.exec(x))) t += m[1]; return xmlDecode(t); }
function colIdx(ref) { var m = ref.match(/^([A-Z]+)/), n = 0; for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64); return n - 1; }
async function docWorkbook(buf) {
  var doc = moZip(buf), F = {};
  ['xl/sharedStrings.xml', 'xl/_rels/workbook.xml.rels', 'xl/workbook.xml'].forEach(function (k) { var t = doc(k); if (t !== null) F[k] = t; });
  var ss = [];
  if (F['xl/sharedStrings.xml']) { var re = /<si>([\s\S]*?)<\/si>/g, m; while ((m = re.exec(F['xl/sharedStrings.xml']))) ss.push(textOf(m[1])); }
  var rels = {}, rr = /<Relationship\s[^>]*?Id="([^"]+)"[^>]*?Target="([^"]+)"/g, mm;
  var relXml = F['xl/_rels/workbook.xml.rels'] || '';
  while ((mm = rr.exec(relXml))) rels[mm[1]] = mm[2];
  relXml.replace(/<Relationship\s[^>]*?Target="([^"]+)"[^>]*?Id="([^"]+)"/g, function (a, t, id) { rels[id] = t; return a; });
  var sheets = [], sr = /<sheet\s([^>]*?)\/?>/g, sm;
  while ((sm = sr.exec(F['xl/workbook.xml'] || ''))) {
    var tenS = xmlDecode((sm[1].match(/\bname="([^"]*)"/) || [])[1] || ''), rid = (sm[1].match(/\br:id="([^"]+)"/) || [])[1] || '', state = (sm[1].match(/\bstate="([^"]+)"/) || [])[1] || '';
    // sheet veryHidden: CĐT giấu hẳn (thường là bản cũ, rác từ file khác), không đọc
    if (state === 'veryHidden') { soAnHan++; continue; }
    var tg = rels[rid] || ''; var path = tg.charAt(0) === '/' ? tg.slice(1) : 'xl/' + tg.replace(/^\.\//, '');
    await nghi();
    var x = doc(path);
    await nghi();
    if (x === false) { sheets.push({ ten: tenS, an: state === 'hidden', ma_tran: [], bo_qua: 'sheet qua lon' }); continue; }
    if (!x) continue;
    var mt = [], rowRe = /<row\s[^>]*?r="(\d+)"[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g, rm;
    while ((rm = rowRe.exec(x))) {
      var ri = +rm[1] - 1, row = [];
      var cRe = /<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, cm;
      while ((cm = cRe.exec(rm[2] || ''))) {
        var at = cm[1], inner = cm[2] || '';
        var ref = (at.match(/r="([A-Z]+\d+)"/) || [])[1]; if (!ref) continue;
        var t = (at.match(/t="([^"]+)"/) || [])[1];
        var v = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        var val = null;
        if (t === 's') val = v !== undefined ? ss[+v] : null;
        else if (t === 'inlineStr') val = textOf(inner);
        else if (t === 'str' || t === 'e') val = v !== undefined ? xmlDecode(v) : null;
        else if (t === 'b') val = v === '1';
        else if (v !== undefined) val = Number(v);
        row[colIdx(ref)] = val;
      }
      mt[ri] = row;
      if (ri >= MAX_DONG) break;
      if (ri % 300 === 0) await nghi();
    }
    // Ô bị che dưới vùng gộp (không phải ô trên-trái) Excel không hiển thị nhưng vẫn có thể còn chữ cũ (CĐT chép từ mẫu khác):
    // bỏ đi, đọc đúng như người xem thấy (người dùng chốt 16/12/2026)
    var mgRe = /<mergeCell\s[^>]*?ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"/g, mg;
    while ((mg = mgRe.exec(x))) {
      var c1 = colIdx(mg[1]), r1 = +mg[2] - 1, c2 = colIdx(mg[3]), r2 = +mg[4] - 1;
      for (var rr2 = r1; rr2 <= r2 && rr2 <= MAX_DONG; rr2++) {
        if (!mt[rr2]) continue;
        for (var cc2 = c1, cMax = Math.min(c2, mt[rr2].length - 1); cc2 <= cMax; cc2++) if ((rr2 !== r1 || cc2 !== c1) && mt[rr2][cc2] !== undefined) mt[rr2][cc2] = null;
      }
    }
    x = null;
    for (var i = 0; i < mt.length; i++) if (!mt[i]) mt[i] = [];
    sheets.push({ ten: tenS, an: state === 'hidden', ma_tran: mt });
  }
  return sheets;
}
// ---- Nhận diện và bóc mẫu biểu Thông tư 73/2026/TT-BTC bằng code ----
var S_ = function (v) { return v === null || v === undefined ? '' : String(v).replace(/\s+/g, ' ').trim(); };
var vnd = function (v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
  var s = String(v).trim(); if (!/\d/.test(s)) return null;
  var am = /^\(.*\)$/.test(s) || /^-/.test(s);
  s = s.replace(/,[0-9]{1,2}$/, ''); var so = s.replace(/[^0-9]/g, ''); if (!so) return null;
  return am ? -parseInt(so, 10) : parseInt(so, 10);
};
function timMau(mt) {
  for (var i = 0; i < Math.min(mt.length, 8); i++) for (var j = 0; j < (mt[i] || []).length; j++) {
    var m = S_(mt[i][j]).match(/Mẫu\s*số\s*:?\s*(\d{2})(?:\.([a-z]))?\s*\/\s*QTDA/i); if (m) return m[1];
  }
  return null;
}
function dongSoCot(mt, dau) {
  // dòng đánh số cột của mẫu biểu: "1 | 2 | 3 | 4=5+6 ..."
  for (var i = 0; i < mt.length; i++) {
    var r = mt[i] || [], nh = [];
    for (var j = 0; j < r.length; j++) { var t = S_(r[j]); if (t) nh.push([j, t.replace(/\s+/g, '')]); }
    if (nh.length >= 4 && nh[0][1] === '1' && nh[1][1] === '2' && /^3/.test(nh[2][1]) && (dau === undefined || i > dau)) {
      var cot = {}; nh.forEach(function (p) { cot[p[1]] = p[0]; }); return { dong: i, cot: cot };
    }
  }
  return null;
}
function boc01(mt, m08) {
  // m08: Mẫu 08/QTDA (TT 73/2026/TT-BTC, dự án quy hoạch, chuẩn bị đầu tư, dừng thực hiện chưa có khối lượng): bảng vốn, chi phí giống Mẫu 01
  // nhưng đánh mục "II. Thực hiện đầu tư: 1. Vốn đầu tư, 2. Chi phí đầu tư, 3. Chi phí ... không tính vào giá trị tài sản, 4. Giá trị tài sản hình thành"
  var kq = { nguon_von: [], chi_phi: [], tong_mdt_vnd: null, tong_duoc_giao_vnd: null, tong_giai_ngan_vnd: null, tong_de_nghi_vnd: null, ckt_bat_kha_khang_vnd: null, ckt_khong_tao_ts_vnd: null, gia_tri_tai_san_vnd: null };
  var iI = -1, iII = -1, iIII = -1;
  var reI = m08 ? /^1\.\s*Vốn đầu tư/i : /^I\.\s*Vốn đầu tư/i, reII = m08 ? /^2\.\s*Chi phí đầu tư/i : /^II\.\s*Chi phí đầu tư/i, reIII = m08 ? /^3\.\s*Chi phí đầu tư.*không tính/i : /^III\.\s*Chi phí đầu tư được phép/i;
  mt.forEach(function (r, i) { var t = (r || []).map(S_).join(' '); if (iI < 0 && reI.test(t.trim())) iI = i; if (iII < 0 && reII.test(t.trim())) iII = i; if (iIII < 0 && reIII.test(t.trim())) iIII = i; });
  if (iI >= 0) {
    var h = -1, cT = -1, cG = -1, cD = -1, cN = 1;
    for (var i = iI; i < (iII > 0 ? iII : mt.length) && h < 0; i++) (mt[i] || []).forEach(function (v, j) { var t = S_(v).toLowerCase(); if (/tổng mức đầu tư/.test(t)) { h = i; cT = j; } if (/được giao/.test(t)) cG = j; if (/giải ngân/.test(t)) cD = j; if (/nội dung/.test(t)) cN = j; });
    var nhom = '';
    for (var i = h + 1; i < (iII > 0 ? iII : mt.length); i++) {
      var r = mt[i] || []; var ma = S_(r[0]), ten = S_(r[cN]) || S_(r[0]);
      var o = { tmdt_vnd: vnd(r[cT]), duoc_giao_vnd: vnd(r[cG]), da_giai_ngan_vnd: vnd(r[cD]) };
      if (/^Tổng cộng/i.test(ten) || /^Tổng cộng/i.test(ma)) { kq.tong_mdt_vnd = o.tmdt_vnd; kq.tong_duoc_giao_vnd = o.duoc_giao_vnd; kq.tong_giai_ngan_vnd = o.da_giai_ngan_vnd; continue; }
      if (/^1$|^1\.1$/.test(ma)) { if (ma === '1') nhom = 'dtc'; continue; }
      if (/^1\.2$/.test(ma)) { nhom = 'khac'; if (o.tmdt_vnd || o.duoc_giao_vnd) kq.nguon_von.push(Object.assign({ ten: 'Vốn từ nguồn thu hợp pháp khác', loai_von: 'khac', cap: 1 }, o)); continue; }
      if (/^[234]$/.test(ma)) { nhom = 'khac'; if (o.tmdt_vnd || o.duoc_giao_vnd) kq.nguon_von.push(Object.assign({ ten: ten.replace(/[:\s]+$/, ''), loai_von: 'khac', cap: 1 }, o)); continue; }
      if (/^-\s*Vốn ngân sách trung ương/i.test(ten)) { nhom = 'nstw'; if (o.tmdt_vnd || o.duoc_giao_vnd) kq.nguon_von.push(Object.assign({ ten: 'Vốn ngân sách trung ương', loai_von: 'nstw', cap: 1 }, o)); continue; }
      if (/^-\s*Vốn ngân sách địa phương/i.test(ten)) { nhom = 'nsdp'; if (o.tmdt_vnd || o.duoc_giao_vnd) kq.nguon_von.push(Object.assign({ ten: 'Vốn ngân sách địa phương', loai_von: 'nsdp', cap: 1 }, o)); continue; }
      if (/^\+\s*/.test(ten) && !/^\+\s*Vốn\s*…|^\+\s*Vốn\.+$/i.test(ten) && (o.tmdt_vnd || o.duoc_giao_vnd)) kq.nguon_von.push(Object.assign({ ten: ten.replace(/^\+\s*/, ''), loai_von: nhom === 'nstw' || nhom === 'nsdp' ? nhom : 'khac', cap: 2 }, o));
    }
    // nguồn chi tiết (+) thay cho dòng nhóm (-) cùng loại
    var co2 = {}; kq.nguon_von.forEach(function (n) { if (n.cap === 2) co2[n.loai_von] = true; });
    kq.nguon_von = kq.nguon_von.filter(function (n) { return n.cap === 2 || !co2[n.loai_von]; });
  }
  if (iII >= 0) {
    var sc = dongSoCot(mt, iII);
    if (sc) {
      var cT2 = sc.cot['3'], cQ = sc.cot['4'], cN2 = sc.cot['2'];
      for (var i = sc.dong + 1; i < (iIII > 0 ? iIII : mt.length); i++) {
        var r = mt[i] || []; var ten = S_(r[cN2]);
        if (/^Tổng/i.test(ten)) { kq.tong_de_nghi_vnd = vnd(r[cQ]); continue; }
        if (!ten) continue;
        kq.chi_phi.push({ ma: S_(r[0]), ten: ten, tmdt_vnd: vnd(r[cT2]), de_nghi_vnd: vnd(r[cQ]) });
      }
    }
  }
  if (iIII >= 0) {
    for (var i = iIII; i < Math.min(mt.length, iIII + 8); i++) {
      var t = (mt[i] || []).map(S_).join(' ');
      var so = function () { var m = t.match(/(\d{1,3}(?:[.,]\d{3})+|\d{4,})/); return m ? vnd(m[1]) : (/không có|không/i.test(t) ? 0 : null); };
      if (/bất khả kháng/i.test(t)) kq.ckt_bat_kha_khang_vnd = so();
      else if (/không tạo nên tài sản/i.test(t)) kq.ckt_khong_tao_ts_vnd = so();
      else if (/^(IV|4)\.?\s*Giá trị tài sản hình thành/i.test(t.trim())) kq.gia_tri_tai_san_vnd = so();
    }
  }
  return kq;
}

function ngayISO(v) {
  // ô ngày của Excel: số seri hoặc chuỗi dd/mm/yyyy, yyyy-mm-dd
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
  var s = S_(v), m = s.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  m = s.match(/(\d{4})-(\d{2})-(\d{2})/); return m ? m[0] : null;
}
function boc02(mt) {
  // Mẫu 02/QTDA: danh mục văn bản pháp lý, hợp đồng và phụ lục, kết luận thanh tra/kiểm toán (do CĐT kê khai)
  var hd = -1, c = {};
  for (var i = 0; i < Math.min(mt.length, 20) && hd < 0; i++) {
    var r = mt[i] || [];
    for (var j = 0; j < r.length; j++) { if (/tên văn bản/i.test(S_(r[j]))) { hd = i; break; } }
  }
  if (hd < 0) return null;
  (mt[hd] || []).forEach(function (v, j) { var t = S_(v).toLowerCase(); if (/^stt|^số tt/.test(t)) c.stt = j; else if (/tên văn bản/.test(t)) c.ten = j; else if (/^số/.test(t)) c.so = j; else if (/cơ quan/.test(t)) c.cq = j; else if (/ghi chú/.test(t)) c.gc = j; });
  if (c.ten === undefined || c.so === undefined) return null;
  var kq = { phap_ly: [], hop_dong: [], ket_luan: null }, muc = '', goi = '';
  for (var k = hd + 1; k < mt.length; k++) {
    var r2 = mt[k] || [], stt = S_(r2[c.stt !== undefined ? c.stt : 0]), ten = S_(r2[c.ten]);
    if (/người lập|chủ đầu tư/i.test(ten) || /người lập/i.test(stt)) break;
    if (/^(I|II|III|IV)\.?$/.test(stt)) { muc = stt.replace('.', ''); if (muc === 'III') kq.ket_luan = S_(r2[c.gc !== undefined ? c.gc : -1]) || S_(r2[c.so]) || ten; continue; }
    if (!ten) continue;
    var so = S_(r2[c.so]), ngay = null;
    for (var q = c.so; q < (c.cq !== undefined ? c.cq : c.so + 3); q++) { var nv = ngayISO(r2[q]); if (nv && q !== c.so) { ngay = nv; break; } }
    if (!ngay) { var mm = so.match(/ngày\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4})/i); if (mm) { ngay = ngayISO(mm[1]); so = so.replace(mm[0], '').replace(/[,;\s]+$/, ''); } }
    var cq = c.cq !== undefined ? S_(r2[c.cq]) : '';
    if (muc === 'II') {
      if (/^gói thầu/i.test(ten)) { goi = ten.replace(/^gói thầu\s*:?\s*/i, ''); continue; }
      if (!so) continue;
      kq.hop_dong.push({ goi: goi, loai: /phụ lục/i.test(ten) ? 'phu_luc_hop_dong' : 'hop_dong', ten: ten, so: so, ngay: ngay, cac_ben: cq });
    } else if (muc === 'I') {
      if (!so && !ngay) continue;
      kq.phap_ly.push({ ten: ten, so: so, ngay: ngay, co_quan: cq });
    }
  }
  return kq;
}
function boc03(mt) {
  var sc = dongSoCot(mt); if (!sc) return null;
  var c = sc.cot; var g = function (k) { return c[k]; };
  var cGiao = g('3'), cGN = g('4=5+6'), cTU = g('6'), cGiaoKB = g('7'), cGNKB = g('8=9+10'), cTUKB = g('10'), cCL = g('11=8-4');
  var kq = { luy_ke: null, theo_nam: [] }, cur = null;
  for (var i = sc.dong + 1; i < mt.length; i++) {
    var r = mt[i] || []; var t = (r.slice(0, 2).map(S_).join(' ')).trim();
    if (/^II\.|Nhận xét/i.test(t)) break;
    var o = { duoc_giao_vnd: vnd(r[cGiao]), da_giai_ngan_vnd: vnd(r[cGN]), tam_ung_vnd: vnd(r[cTU]), duoc_giao_kbnn_vnd: vnd(r[cGiaoKB]), da_giai_ngan_kbnn_vnd: vnd(r[cGNKB]), tam_ung_kbnn_vnd: vnd(r[cTUKB]), chenh_lech_vnd: vnd(r[cCL]) };
    if (/L[uũ][ỹy]?\s*kế\s*từ\s*khởi\s*công/i.test(t)) { kq.luy_ke = o; continue; }
    var m = t.match(/(?:^|\s)Năm\s+(\d{4})\b(.*)$/i);
    if (m) { cur = Object.assign({ nam: m[1] + (m[2] && /kéo dài/i.test(m[2]) ? ' kéo dài' : '') }, o); kq.theo_nam.push(cur); }
  }
  return kq;
}
function banDo04(mt) {
  var sc = dongSoCot(mt); if (!sc) return null;
  var c = sc.cot;
  return { dong_du_lieu_dau: sc.dong + 1, cot: { code: c['1'], name: c['2'], tmdt_vnd: c['3'], approved_budget_vnd: c['4'] !== undefined ? c['4'] : c['3'], cdt_settlement_vnd: c['5'], variance_reason: c['6'], winning_bid_or_contract_vnd: null, verified_settlement_vnd: null, paid_amount_vnd: null } };
}
function boc07(mt) {
  // Mẫu 07/QTDA: tình hình công nợ theo từng cá nhân, đơn vị, hợp đồng
  var sc = dongSoCot(mt); if (!sc) return null;
  var c = sc.cot;
  var cMa = c['1'], cDv = c['2'], cNd = c['3'], cDN = c['4'], cGN = c['5'];
  var cThu = null, cTra = null;
  Object.keys(c).forEach(function (k) { if (/^6/.test(k)) cThu = c[k]; if (/^7/.test(k)) cTra = c[k]; });
  var kq = { dong: [], tong_de_nghi_vnd: null, tong_giai_ngan_vnd: null }, nhom = '';
  for (var i = sc.dong + 1; i < mt.length; i++) {
    var r = mt[i] || [];
    var ma = S_(r[cMa]), nd = S_(r[cNd]), dv = S_(r[cDv]);
    if (/^Tổng cộng/i.test(ma) || /^Tổng cộng/i.test(dv) || /^Tổng cộng/i.test(nd)) { kq.tong_de_nghi_vnd = vnd(r[cDN]); kq.tong_giai_ngan_vnd = vnd(r[cGN]); break; }
    var dn = vnd(r[cDN]), gn = vnd(r[cGN]);
    if (dn === null && gn === null) { if (nd) nhom = nd.replace(/[:\s]+$/, ''); continue; }
    var soHD = '', ngayHD = '';
    for (var j = cNd + 1; j < cDN; j++) { var v = r[j]; if (v === null || v === undefined || v === '') continue; if (typeof v === 'number' && v > 20000 && v < 80000) { ngayHD = new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10); } else if (!soHD) soHD = S_(v); else if (!ngayHD) ngayHD = S_(v); }
    kq.dong.push({ ma: ma, don_vi: dv, noi_dung: nd, nhom: nhom, so_hop_dong: soHD, ngay_hop_dong: ngayHD, de_nghi_vnd: dn, da_giai_ngan_vnd: gn, phai_thu_vnd: cThu !== null ? vnd(r[cThu]) : null, phai_tra_vnd: cTra !== null ? vnd(r[cTra]) : null });
  }
  return kq;
}
function boc06(mt) {
  // Mẫu 06/QTDA (TT 73/2026/TT-BTC): chi tiết giá trị vật tư, vật liệu, thiết bị tồn đọng; cột Số TT | Danh mục | Đơn vị tính | Số lượng | Giá đơn vị | Giá trị còn lại | Đơn vị tiếp nhận hoặc xử lý
  // nhóm I giao cho đơn vị tiếp nhận, II xử lý theo quy định; không phát sinh thì chủ đầu tư ghi "không có" (ghi chú của mẫu cũng có chữ "không có": bỏ dòng ghi chú)
  var hd = -1, c = {};
  for (var i = 0; i < Math.min(mt.length, 30) && hd < 0; i++) {
    var r = mt[i] || [], t = r.map(S_).join(' ').toLowerCase();
    if (/danh mục/.test(t) && /còn lại/.test(t)) hd = i;
  }
  var kq = { dong: [], tong_gia_tri_vnd: null, khong_co: false, doc_duoc: hd >= 0 };
  if (hd < 0) return kq;
  (mt[hd] || []).forEach(function (v, j) { var t = S_(v).toLowerCase(); if (/^(số tt|stt|tt)$/.test(t)) c.stt = j; else if (/danh mục/.test(t)) c.ten = j; else if (/đơn vị tính|^đvt/.test(t)) c.dvt = j; else if (/số lượng/.test(t)) c.sl = j; else if (/giá đơn vị|đơn giá/.test(t)) c.dg = j; else if (/còn lại/.test(t)) c.gt = j; else if (/tiếp nhận|xử lý/.test(t)) c.dv = j; });
  if (c.stt === undefined) c.stt = 0;
  var nhom = '';
  for (var k = hd + 1; k < mt.length; k++) {
    var r2 = mt[k] || [], dong = r2.map(S_).join(' ').trim(), stt = S_(r2[c.stt]), ten = c.ten !== undefined ? S_(r2[c.ten]) : '';
    if (/người lập|^ghi chú|trường hợp không có nội dung/i.test(dong)) break;
    if (/^(1|2|3|4|5|6|7)$/.test(stt) && /^2$/.test(ten)) continue;
    var conLai = r2.filter(function (v, j) { return j !== c.stt; }).map(S_).join(' ').trim();
    if (/^(không có|không phát sinh)/i.test(conLai) || /^(không có|không phát sinh)/i.test(dong)) { kq.khong_co = true; continue; }
    if (/^tổng/i.test(stt) || /^tổng/i.test(ten)) { kq.tong_gia_tri_vnd = c.gt !== undefined ? vnd(r2[c.gt]) : null; continue; }
    if (/^I$/i.test(stt) || /giao cho đơn vị tiếp nhận/i.test(ten)) { nhom = 'I'; continue; }
    if (/^II$/i.test(stt) || (/xử lý theo quy định/i.test(ten) && !(c.gt !== undefined && vnd(r2[c.gt])))) { nhom = 'II'; continue; }
    if (!ten || /^\.+$|^…+$/.test(ten)) continue;
    var gt = c.gt !== undefined ? vnd(r2[c.gt]) : null, sl = c.sl !== undefined ? vnd(r2[c.sl]) : null;
    kq.dong.push({ stt: stt, nhom: nhom, ten: ten, dvt: c.dvt !== undefined ? S_(r2[c.dvt]) : '', so_luong: sl, don_gia_vnd: c.dg !== undefined ? vnd(r2[c.dg]) : null, gia_tri_con_lai_vnd: gt, don_vi: c.dv !== undefined ? S_(r2[c.dv]) : '' });
  }
  return kq;
}
function boc05(mt) {
  // Mẫu 05/QTDA (TT 73/2026/TT-BTC): chi tiết giá trị tài sản hình thành; cột 1 STT, 2 tên, 3 ĐVT, 4 số lượng, 5 giá đơn vị, 6 tổng nguyên giá, 7 ngày đưa vào sử dụng, 8 đơn vị tiếp nhận
  var sc = dongSoCot(mt); if (!sc) return null;
  var c = sc.cot, gk = function (p) { var k = Object.keys(c).filter(function (x) { return x.indexOf(p) === 0; })[0]; return k === undefined ? null : c[k]; };
  var cStt = gk('1'), cTen = gk('2'), cDvt = gk('3'), cSl = gk('4'), cDg = gk('5'), cNg = gk('6'), cNgay = gk('7'), cDv = gk('8');
  var kq = { tai_san: [], tong_nguyen_gia_vnd: null, don_vi_tiep_nhan: null }, nhom = '';
  for (var i = sc.dong + 1; i < mt.length; i++) {
    var r = mt[i] || [];
    var stt = S_(r[cStt]), ten = S_(r[cTen]);
    if (/người lập|chủ đầu tư/i.test(stt + ' ' + ten)) break;
    if (/^tổng/i.test(stt) || /^tổng/i.test(ten)) { kq.tong_nguyen_gia_vnd = vnd(r[cNg]); continue; }
    if (!ten) continue;
    var ng = cNg !== null ? vnd(r[cNg]) : null, sl = cSl !== null ? vnd(r[cSl]) : null;
    if (ng === null && sl === null) { nhom = ten.replace(/[:\s]+$/, ''); continue; }
    var dv = cDv !== null ? S_(r[cDv]) : '';
    var ngay = cNgay !== null ? (ngayISO(r[cNgay]) || S_(r[cNgay])) : '';
    kq.tai_san.push({ stt: stt, ten: ten, nhom: nhom, ngan_han: /ngắn hạn|công cụ|dụng cụ/i.test(nhom), dvt: cDvt !== null ? S_(r[cDvt]) : '', so_luong: sl, don_gia_vnd: cDg !== null ? vnd(r[cDg]) : null, nguyen_gia_vnd: ng, ngay_su_dung: ngay, don_vi_tiep_nhan: dv });
    if (dv && !kq.don_vi_tiep_nhan) kq.don_vi_tiep_nhan = dv;
  }
  if (kq.tong_nguyen_gia_vnd === null) kq.tong_nguyen_gia_vnd = kq.tai_san.reduce(function (a, t) { return a + (t.nguyen_gia_vnd || 0); }, 0);
  return kq;
}
// ---- Node Mau_Bang: đọc mọi sheet, bóc Mẫu 01/02/03/05/06/07/08/QTDA bằng code, tóm tắt từng sheet để Gemini_Nhan_Dien_Cot phân loại theo nội dung (Chon_Sheet chọn bảng) ----
const ctx = $('Gop_Config').first().json;
const NL = String.fromCharCode(10);
const traLoi = function (loi) { return [{ json: { ctx: ctx, loi: loi, sheets: [], ds_sheet: [], sample_text: '', mau_qtda: null, danh_sach_mau: [], mau_trong: [] } }]; };
let sheets;
try { sheets = await docWorkbook(await this.helpers.getBinaryDataBuffer(0, 'data')); }
catch (e) { return traLoi('Khong doc duoc file Excel (.xlsx): ' + e.message + ($input.first().json._loi_lon ? ' | ' + $input.first().json._loi_lon : '')); }
const coGiaTri = function (v) { return v !== null && v !== undefined && v !== ''; };
// bỏ sheet rỗng; sheet hiện trước, sheet ẩn (hidden) sau
const day = sheets.filter(function (sh) { return sh.bo_qua || sh.ma_tran.some(function (r) { return r && r.some(coGiaTri); }); });
const thuTu = day.filter(function (sh) { return !sh.an; }).concat(day.filter(function (sh) { return sh.an; }));
for (const sh of thuTu) {
  await nghi();
  sh.ma_tran = sh.ma_tran.map(function (r) { const o = []; for (let j = 0; j < (r || []).length; j++) o.push(r[j] === undefined ? null : r[j]); return o; });
  sh.mau = sh.bo_qua ? null : timMau(sh.ma_tran);
  sh.so_cot_dong = sh.bo_qua ? null : dongSoCot(sh.ma_tran);
}
// Mẫu QTDA: mẫu trống (không có số liệu, ví dụ phiếu kiểm tra hồ sơ) không lấy
const coSo = function (o) { if (o === null || o === undefined) return false; if (typeof o === 'number') return o !== 0; if (Array.isArray(o)) return o.some(coSo); if (typeof o === 'object') return Object.keys(o).some(function (k) { return coSo(o[k]); }); return false; };
// sheet có số tiền (ô số >= 1000) sau dòng đánh số cột: không phải mẫu trống
const coSoTien = function (sh) { const bat = sh.so_cot_dong ? sh.so_cot_dong.dong + 1 : 0; return sh.ma_tran.slice(bat).some(function (r) { return r.some(function (v) { return typeof v === 'number' && Math.abs(v) >= 1000; }); }); };
// Mẫu 08/QTDA đọc như Mẫu 01 (cùng bảng vốn, chi phí), ghi vào m01; danh_sach_mau ghi "08" (WF-B cảnh báo hồ sơ khoản 2 Điều 7 NĐ 193/2026)
const BOC = { '01': ['m01', boc01], '02': ['m02', boc02], '03': ['m03', boc03], '05': ['m05', boc05], '06': ['m06', boc06], '07': ['m07', boc07], '08': ['m01', function (mt) { return boc01(mt, true); }] };
const mq = {}, mau = {}, mauTrong = [];
thuTu.forEach(function (sh) {
  if (!sh.mau) return;
  if (sh.mau === '04') { if (!mau['04']) mau['04'] = sh; return; }
  const b = BOC[sh.mau];
  if (!b) { if (!mau[sh.mau]) mau[sh.mau] = sh; return; }
  if (mq[b[0]]) return;
  const kq = b[1](sh.ma_tran);
  // Mẫu 06 luôn tính là có (kể cả ghi "không có" hoặc để trống: chủ đầu tư kê khai không phát sinh)
  const day2 = sh.mau === '06' ? true : sh.mau === '02' ? !!(kq && ((kq.phap_ly || []).length || (kq.hop_dong || []).length)) : (coSo(kq) || coSoTien(sh));
  if (day2) { mq[b[0]] = kq; mau[sh.mau] = sh; } else mauTrong.push(sh.mau + ' (' + sh.ten + ')');
});
// Tóm tắt cho Gemini: đầu sheet, vùng tiêu đề cột, cuối bảng; ô cắt 40 ký tự, tối đa 30 cột
const cat = function (v) { return String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 40); };
const dongTxt = function (r, i) { const a = (r || []).slice(0, 30).map(cat); let last = a.length - 1; while (last >= 0 && a[last] === '') last--; return last < 0 ? null : i + ': ' + a.slice(0, last + 1).join(' | '); };
const TIEU_DE = /^(stt|tt|số tt|nội dung|tên công việc|hạng mục|mã hiệu|đơn vị|khối lượng|đơn giá|thành tiền|giá trị)/i;
const tomTat = function (sh, an) {
  const mt = sh.ma_tran, chon = {};
  const them = function (a, b) { for (let i = Math.max(0, a); i < Math.min(mt.length, b); i++) chon[i] = 1; };
  const nDau = an ? 8 : 18;
  let dem = 0; for (let i = 0; i < mt.length && dem < nDau; i++) { if (mt[i].some(coGiaTri)) { chon[i] = 1; dem++; } }
  if (!an) {
    let td = sh.so_cot_dong ? sh.so_cot_dong.dong : -1;
    if (td < 0) for (let i = 0; i < Math.min(mt.length, 150) && td < 0; i++) { if (mt[i].filter(function (v) { return TIEU_DE.test(cat(v)); }).length >= 3) td = i + 1; }
    if (td >= 0) them(td - 5, td + 5);
    let cuoi = 0; for (let i = mt.length - 1; i >= 0 && cuoi < 5; i--) { if (mt[i].some(coGiaTri)) { chon[i] = 1; cuoi++; } }
  }
  const ds = Object.keys(chon).map(Number).sort(function (a, b) { return a - b; });
  const out = []; let truoc = -1;
  ds.forEach(function (i) { const t = dongTxt(mt[i], i); if (!t) return; if (truoc >= 0 && i > truoc + 1) out.push('...'); out.push(t); truoc = i; });
  return out;
};
const ds_sheet = [], phan = [];
let tongKyTu = 0;
thuTu.forEach(function (sh, k) {
  const soCot = sh.ma_tran.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
  ds_sheet.push({ stt: k, ten: sh.ten, an: !!sh.an, so_dong: sh.ma_tran.length, so_cot: soCot, mau: sh.mau, bo_qua: sh.bo_qua || null });
  let dau = '=== SHEET ' + sh.ten + ' ===' + (sh.an ? ' [AN]' : '') + ' ' + sh.ma_tran.length + ' dong, ' + soCot + ' cot' + (sh.mau ? ', tieu de co "Mau so ' + sh.mau + '/QTDA"' : '');
  if (sh.bo_qua) { phan.push(dau + NL + '(sheet qua lon, khong doc)'); return; }
  const tt = tomTat(sh, sh.an || tongKyTu > 150000);
  const khoi = dau + NL + tt.join(NL);
  tongKyTu += khoi.length;
  phan.push(khoi);
});
if (!thuTu.length) return traLoi('Excel rong hoac khong doc duoc');
if (thuTu.every(function (sh) { return sh.bo_qua; })) return traLoi('Sheet qua lon (tren 30 MB chua nen): bo qua, can xem tay');
const sample = 'TEN FILE: ' + ctx.ten_file + NL + 'SO SHEET: ' + thuTu.length + ' (bo qua ' + soAnHan + ' sheet an han veryHidden)' + NL + NL + phan.join(NL + NL);
return [{ json: { ctx: ctx, loi: null, sheets: thuTu.map(function (sh) { return { ten: sh.ten, an: !!sh.an, mau: sh.mau, so_cot_dong: sh.so_cot_dong, bo_qua: sh.bo_qua || null, ma_tran: sh.ma_tran }; }), ds_sheet: ds_sheet, so_an_han: soAnHan, danh_sach_mau: Object.keys(mau), mau_trong: mauTrong, mau_qtda: Object.keys(mq).length ? mq : null, sample_text: sample } }];
