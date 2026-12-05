// ---- Giải nén ZIP thuần JS (inflate theo RFC1951) và đóng gói lại kiểu store ----
function inflateRaw(src) {
  var out = [], pos = 0, bitbuf = 0, bitcnt = 0;
  function bits(n) { while (bitcnt < n) { if (pos >= src.length) throw new Error('inflate: het du lieu'); bitbuf |= src[pos++] << bitcnt; bitcnt += 8; } var v = bitbuf & ((1 << n) - 1); bitbuf >>>= n; bitcnt -= n; return v; }
  function build(lengths, n) {
    var count = new Array(16).fill(0), sym = new Array(n), offs = new Array(16), i;
    for (i = 0; i < n; i++) count[lengths[i]]++;
    count[0] = 0; offs[1] = 0;
    for (i = 1; i < 15; i++) offs[i + 1] = offs[i] + count[i];
    for (i = 0; i < n; i++) if (lengths[i]) sym[offs[lengths[i]]++] = i;
    return { count: count, sym: sym };
  }
  function decode(h) {
    var code = 0, first = 0, index = 0;
    for (var len = 1; len < 16; len++) {
      code |= bits(1); var c = h.count[len];
      if (code - c < first) return h.sym[index + (code - first)];
      index += c; first += c; first <<= 1; code <<= 1;
    }
    throw new Error('inflate: ma sai');
  }
  var LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
  var LE = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  var DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
  var DE = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  var fixL = null, fixD = null;
  function codes(lh, dh) {
    for (;;) {
      var s = decode(lh);
      if (s < 256) out.push(s);
      else if (s === 256) return;
      else {
        s -= 257; var len = LB[s] + bits(LE[s]);
        var ds = decode(dh); var dist = DB[ds] + bits(DE[ds]);
        var st = out.length - dist;
        for (var k = 0; k < len; k++) out.push(out[st + k]);
      }
    }
  }
  var last;
  do {
    last = bits(1); var type = bits(2);
    if (type === 0) {
      bitbuf = 0; bitcnt = 0;
      var len = src[pos] | (src[pos + 1] << 8); pos += 4;
      for (var j = 0; j < len; j++) out.push(src[pos++]);
    } else if (type === 1) {
      if (!fixL) {
        var l = new Array(288), i;
        for (i = 0; i < 144; i++) l[i] = 8; for (; i < 256; i++) l[i] = 9; for (; i < 280; i++) l[i] = 7; for (; i < 288; i++) l[i] = 8;
        fixL = build(l, 288); var d = new Array(30).fill(5); fixD = build(d, 30);
      }
      codes(fixL, fixD);
    } else if (type === 2) {
      var nlen = bits(5) + 257, ndist = bits(5) + 1, ncode = bits(4) + 4;
      var ORD = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
      var cl = new Array(19).fill(0);
      for (var q = 0; q < ncode; q++) cl[ORD[q]] = bits(3);
      var ch = build(cl, 19), lens = [], prev;
      while (lens.length < nlen + ndist) {
        var sy = decode(ch);
        if (sy < 16) lens.push(sy);
        else if (sy === 16) { prev = lens[lens.length - 1]; var r = 3 + bits(2); while (r--) lens.push(prev); }
        else if (sy === 17) { var r2 = 3 + bits(3); while (r2--) lens.push(0); }
        else { var r3 = 11 + bits(7); while (r3--) lens.push(0); }
      }
      codes(build(lens.slice(0, nlen), nlen), build(lens.slice(nlen), ndist));
    } else throw new Error('inflate: block sai');
  } while (!last);
  return Buffer.from(out);
}
function unzip(buf) {
  var eocd = -1;
  for (var i = buf.length - 22; i >= 0; i--) { if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error('Khong phai file zip');
  var n = buf.readUInt16LE(eocd + 10), off = buf.readUInt32LE(eocd + 16), files = [];
  for (var k = 0; k < n; k++) {
    var method = buf.readUInt16LE(off + 10), csize = buf.readUInt32LE(off + 20);
    var nl = buf.readUInt16LE(off + 28), el = buf.readUInt16LE(off + 30), cl = buf.readUInt16LE(off + 32), lho = buf.readUInt32LE(off + 42);
    var name = buf.slice(off + 46, off + 46 + nl).toString('utf8');
    var dataStart = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
    var raw = buf.slice(dataStart, dataStart + csize);
    files.push({ name: name, data: method === 0 ? Buffer.from(raw) : inflateRaw(raw) });
    off += 46 + nl + el + cl;
  }
  return files;
}
var CT = [];
// ---- Đọc toàn bộ workbook .xlsx bằng code (không dùng Extract From File vì node đó chỉ đọc sheet đầu) ----
function xmlDecode(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&'); }
function textOf(x) { var t = '', re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g, m; while ((m = re.exec(x))) t += m[1]; return xmlDecode(t); }
function colIdx(ref) { var m = ref.match(/^([A-Z]+)/), n = 0; for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64); return n - 1; }
function docWorkbook(buf) {
  var files = unzip(buf), F = {};
  files.forEach(function (f) { F[f.name] = f.data.toString('utf8'); });
  var ss = [];
  if (F['xl/sharedStrings.xml']) { var re = /<si>([\s\S]*?)<\/si>/g, m; while ((m = re.exec(F['xl/sharedStrings.xml']))) ss.push(textOf(m[1])); }
  var rels = {}, rr = /<Relationship\s[^>]*?Id="([^"]+)"[^>]*?Target="([^"]+)"/g, mm;
  var relXml = F['xl/_rels/workbook.xml.rels'] || '';
  while ((mm = rr.exec(relXml))) rels[mm[1]] = mm[2];
  relXml.replace(/<Relationship\s[^>]*?Target="([^"]+)"[^>]*?Id="([^"]+)"/g, function (a, t, id) { rels[id] = t; return a; });
  var sheets = [], sr = /<sheet\s[^>]*?name="([^"]+)"[^>]*?r:id="([^"]+)"/g, sm;
  while ((sm = sr.exec(F['xl/workbook.xml'] || ''))) {
    var tg = rels[sm[2]] || ''; var path = tg.charAt(0) === '/' ? tg.slice(1) : 'xl/' + tg.replace(/^\.\//, '');
    var x = F[path]; if (!x) continue;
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
    }
    for (var i = 0; i < mt.length; i++) if (!mt[i]) mt[i] = [];
    sheets.push({ ten: xmlDecode(sm[1]), ma_tran: mt });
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
function boc01(mt) {
  var kq = { nguon_von: [], chi_phi: [], tong_mdt_vnd: null, tong_duoc_giao_vnd: null, tong_giai_ngan_vnd: null, tong_de_nghi_vnd: null, ckt_bat_kha_khang_vnd: null, ckt_khong_tao_ts_vnd: null, gia_tri_tai_san_vnd: null };
  var iI = -1, iII = -1, iIII = -1;
  mt.forEach(function (r, i) { var t = (r || []).map(S_).join(' '); if (iI < 0 && /^I\.\s*Vốn đầu tư/i.test(t.trim())) iI = i; if (iII < 0 && /^II\.\s*Chi phí đầu tư/i.test(t.trim())) iII = i; if (iIII < 0 && /^III\.\s*Chi phí đầu tư được phép/i.test(t.trim())) iIII = i; });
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
      else if (/^IV\.?\s*Giá trị tài sản hình thành/i.test(t.trim())) kq.gia_tri_tai_san_vnd = so();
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
// ---- Node Mau_Bang: chọn sheet bảng chi phí, bóc Mẫu 01/03/QTDA ----
const ctx = $('Gop_Config').first().json;
const NL = String.fromCharCode(10);
let sheets;
try { sheets = docWorkbook(await this.helpers.getBinaryDataBuffer(0, 'data')); }
catch (e) { return [{ json: { ctx: ctx, loi: 'Khong doc duoc file Excel (.xlsx): ' + e.message, ma_tran: [], sample_text: '', so_dong: 0, mau_qtda: null, ban_do_co_dinh: null } }]; }
const mau = {};
sheets.forEach(function (sh) { const so = timMau(sh.ma_tran); if (so && !mau[so]) mau[so] = sh; });
const mq = {};
if (mau['01']) mq.m01 = boc01(mau['01'].ma_tran);
if (mau['02']) mq.m02 = boc02(mau['02'].ma_tran);
if (mau['03']) mq.m03 = boc03(mau['03'].ma_tran);
if (mau['07']) mq.m07 = boc07(mau['07'].ma_tran);
if (mau['05']) mq.m05 = boc05(mau['05'].ma_tran);
let chon = null, bd = null;
if (mau['04']) { bd = banDo04(mau['04'].ma_tran); if (bd) chon = mau['04']; }
if (!chon) {
  let tot = -1;
  sheets.forEach(function (sh) {
    let n = 0; sh.ma_tran.slice(0, 200).forEach(function (r) { (r || []).forEach(function (v) { if (typeof v === 'number' && Math.abs(v) >= 1000) n++; }); });
    if (n > tot) { tot = n; chon = sh; }
  });
}
if (!chon) return [{ json: { ctx: ctx, loi: 'Excel rong hoac khong doc duoc', ma_tran: [], sample_text: '', so_dong: 0, mau_qtda: null, ban_do_co_dinh: null } }];
const maTran = chon.ma_tran.map(function (r) { const o = []; for (let j = 0; j < r.length; j++) o.push(r[j] === undefined ? null : r[j]); return o; });
const cat = function (v) { return String(v === null || v === undefined ? '' : v).slice(0, 60); };
const mauTxt = maTran.slice(0, 25).map(function (r, idx) {
  let last = r.length - 1;
  while (last >= 0 && cat(r[last]) === '') { last = last - 1; }
  return idx + ': ' + r.slice(0, last + 1).map(cat).join(' | ');
});
return [{ json: { ctx: ctx, loi: null, ten_sheet: chon.ten, danh_sach_mau: Object.keys(mau), ma_tran: maTran, sample_text: mauTxt.join(NL), so_dong: maTran.length, mau_qtda: Object.keys(mq).length ? mq : null, ban_do_co_dinh: bd } }];
