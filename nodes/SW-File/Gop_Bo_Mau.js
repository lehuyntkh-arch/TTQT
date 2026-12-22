// Ghép số liệu bộ mẫu biểu QTDA (Gemini_Boc_Mau đọc từ PDF scan: tờ trình kèm Mẫu 01, 02, 03, 04, 05, 06, 07; Mẫu 08 vào m01) vào kết quả bóc tách của file
// Cấu trúc giống đường đọc Excel (Mau_Bang, Ap_Ban_Do_Cot): data.rows -> Raw_Chi_Phi_CDT, data.mau_qtda -> WF-0 Tong_Hop_Thong_Tin (Nguon_Von, Von_Theo_Nam, công nợ, tài sản)
const base = JSON.parse(JSON.stringify($('Can_Boc_Mau').first().json));
const j = $input.first().json || {};
const cfg = (base.ctx && base.ctx.cfg) || {};
const c0 = (j.candidates && j.candidates[0]) ? j.candidates[0] : j;
let text = '';
if (typeof j.text === 'string') { text = j.text; }
else if (c0.content && Array.isArray(c0.content.parts)) { text = c0.content.parts.map(function (p) { return p.text || ''; }).join(''); }
const u = j.usageMetadata || {};
const tokVao = u.promptTokenCount || 0;
const tokRa = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
const fr = c0.finishReason || j.finishReason || null;
function suaJson(s) {
  s = s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1);
  let o = '', trong = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (trong) {
      if (ch === '\\') {
        const nx = s[i + 1] || '';
        if (nx === 'u') { const h = s.slice(i + 2, i + 6); if (/^[0-9a-fA-F]{4}$/.test(h)) { o += s.slice(i, i + 6); i += 5; continue; } i += 1 + h.match(/^[0-9a-fA-F]*/)[0].length; continue; }
        if ('"\\/bfnrt'.indexOf(nx) >= 0 && nx) { o += ch + nx; i++; continue; }
        continue;
      }
      if (ch === '\n' || ch === '\r' || ch === '\t') { o += ' '; continue; }
      if (ch === '"') {
        let k = i + 1; while (k < s.length && /\s/.test(s[k])) { k++; }
        const sau = s[k];
        if (sau === ',' || sau === ':' || sau === '}' || sau === ']' || k >= s.length) { trong = false; o += ch; }
        else { o += '\\"'; }
        continue;
      }
      o += ch;
    } else {
      if (ch === '"') { trong = true; }
      o += ch;
    }
  }
  return o.replace(/,\s*([}\]])/g, '$1');
}
base.flags = Array.isArray(base.flags) ? base.flags : [];
base.token_vao = (base.token_vao || 0) + tokVao;
base.token_ra = (base.token_ra || 0) + tokRa;
// Gemini_Boc_Mau_Free (khóa miễn phí, Kiem_Free_Mau gắn _nhanh) hoặc Gemini_Boc_Mau (khóa trả phí): chỉ đếm token trả phí khi đi nhánh trả phí
const mienPhi = j._nhanh === 'mien_phi';
if (!mienPhi) { base.tp_vao = (base.tp_vao || 0) + tokVao; base.tp_ra = (base.tp_ra || 0) + tokRa; }
let bm = null, loiBM = null;
if (j.error) { loiBM = String(j.error.message || j.error); }
else if (!text) { loiBM = 'khong tra ve noi dung' + (fr ? ' (' + fr + ')' : ''); }
else {
  try { bm = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); }
  catch (e1) { try { bm = JSON.parse(suaJson(text)); base.flags.push({ loai: 'GHI_CHU', mo_ta: 'JSON bo mau bieu tu Gemini bi loi cu phap, da tu sua; doi chieu lai voi file' }); } catch (e2) { loiBM = 'JSON hong' + (fr === 'MAX_TOKENS' ? ' (het maxOutputTokens)' : ''); } }
}
if (!bm) {
  // Không làm hỏng kết quả bóc tách chính (tờ trình): chỉ gắn cờ để chuyên viên biết và chạy lại
  base.flags.push({ loai: 'MANUAL', mo_ta: 'Chua boc duoc bo mau bieu QTDA trong file (' + cfg.MODEL_MANH + '): ' + loiBM + '. Xoa dong Exact_Store cua file nay roi chay lai WF-0 de doc lai.' });
  delete base.can_manh; delete base.ly_do_manh;
  return [{ json: base }];
}
const so = function (v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
  const s = String(v).trim(); if (!s || /^[-–—]+$/.test(s)) return null;
  const am = /^\(.*\)$/.test(s) || /^-/.test(s);
  const d = s.replace(/[^0-9]/g, ''); if (!d) return null;
  const n = Number(d); return am ? -n : n;
};
const str = function (v) { return v === null || v === undefined ? '' : String(v).replace(/\s+/g, ' ').trim(); };
const mq = {};
if (bm.mau_01 && typeof bm.mau_01 === 'object') {
  const m = bm.mau_01;
  mq.m01 = {
    nguon_von: (m.nguon_von || []).filter(function (n) { return n && str(n.ten); }).map(function (n) { return { ten: str(n.ten), loai_von: /^(nstw|nsdp|khac)$/.test(n.loai_von) ? n.loai_von : 'khac', cap: 2, tmdt_vnd: so(n.tmdt_vnd), duoc_giao_vnd: so(n.duoc_giao_vnd), da_giai_ngan_vnd: so(n.da_giai_ngan_vnd) }; }),
    chi_phi: (m.chi_phi || []).filter(function (c) { return c && str(c.ten); }).map(function (c) { return { ma: str(c.ma), ten: str(c.ten), tmdt_vnd: so(c.tmdt_vnd), de_nghi_vnd: so(c.de_nghi_vnd) }; }),
    tong_mdt_vnd: so(m.tong_mdt_vnd), tong_duoc_giao_vnd: so(m.tong_duoc_giao_vnd), tong_giai_ngan_vnd: so(m.tong_giai_ngan_vnd), tong_de_nghi_vnd: so(m.tong_de_nghi_vnd),
    ckt_bat_kha_khang_vnd: so(m.ckt_bat_kha_khang_vnd), ckt_khong_tao_ts_vnd: so(m.ckt_khong_tao_ts_vnd), gia_tri_tai_san_vnd: so(m.gia_tri_tai_san_vnd)
  };
}
const soNam = function (o) { o = o || {}; return { duoc_giao_vnd: so(o.duoc_giao_vnd), da_giai_ngan_vnd: so(o.da_giai_ngan_vnd), tam_ung_vnd: so(o.tam_ung_vnd), duoc_giao_kbnn_vnd: so(o.duoc_giao_kbnn_vnd), da_giai_ngan_kbnn_vnd: so(o.da_giai_ngan_kbnn_vnd), tam_ung_kbnn_vnd: so(o.tam_ung_kbnn_vnd), chenh_lech_vnd: null }; };
if (mq.m01) {
  // dòng nguồn vốn cha (Vốn NSNN) bằng tổng các dòng con (NSĐP/ngân sách tỉnh): bỏ dòng cha để không cộng trùng
  const nv = mq.m01.nguon_von;
  nv.forEach(function (n) { n.ten = n.ten.replace(/^[-+\s]+/, '').replace(/\s*:\s*/g, ': ').trim(); });
  if (nv.length > 1) {
    const bo = nv.filter(function (n) { const khac = nv.filter(function (x) { return x !== n; }); return n.tmdt_vnd !== null && khac.reduce(function (a, x) { return a + (x.tmdt_vnd || 0); }, 0) === n.tmdt_vnd; });
    // hai dòng bằng nhau (Vốn NSNN = Ngân sách tỉnh): bỏ dòng tổng quát ("ngân sách nhà nước"), giữ dòng chi tiết
    const b = bo.filter(function (x) { return /nhà nước|nsnn/i.test(x.ten); })[0] || (bo.length < nv.length ? bo[0] : null);
    if (b) { mq.m01.nguon_von = nv.filter(function (x) { return x !== b; }); base.flags.push({ loai: 'GHI_CHU', mo_ta: 'Mau 01/QTDA (doc tu PDF): bo dong nguon von "' + b.ten + '" vi bang tong cac dong con' }); }
  }
  const last = mq.m01.nguon_von.length === 1 ? mq.m01.nguon_von[0] : null;
  if (last && /ngân sách (tỉnh|huyện|xã|địa phương)/i.test(last.ten)) last.loai_von = 'nsdp';
}
if (bm.mau_03 && typeof bm.mau_03 === 'object') {
  mq.m03 = { luy_ke: bm.mau_03.luy_ke ? soNam(bm.mau_03.luy_ke) : null, theo_nam: (bm.mau_03.theo_nam || []).filter(function (n) { return n && str(n.nam); }).map(function (n) { return Object.assign({ nam: str(n.nam) }, soNam(n)); }) };
}
// Mẫu 03 nhiều nguồn vốn trong một năm: Gemini chép từng dòng nguồn (nguon), code cộng (Gemini không cộng; 22/12/2026). Dòng năm có ghi số thì dùng dòng năm, không cộng dòng con.
if (mq.m03) {
  const TR = ['duoc_giao_vnd', 'da_giai_ngan_vnd', 'tam_ung_vnd', 'duoc_giao_kbnn_vnd', 'da_giai_ngan_kbnn_vnd', 'tam_ung_kbnn_vnd'];
  const goc = (bm.mau_03.theo_nam || []).filter(function (n) { return n && str(n.nam); }), kq3 = [], theo = {};
  mq.m03.theo_nam.forEach(function (n, i) {
    if (!str(goc[i].nguon)) { kq3.push(n); return; }
    const coNam = mq.m03.theo_nam.some(function (x, k) { return x.nam === n.nam && !str(goc[k].nguon) && TR.some(function (t) { return x[t]; }); });
    if (coNam) return;
    const g = theo[n.nam];
    if (!g) { theo[n.nam] = n; kq3.push(n); return; }
    TR.forEach(function (t) { if (n[t] !== null) g[t] = (g[t] || 0) + n[t]; });
  });
  // dòng tiêu đề năm trống (không số) mà đã có dòng nguồn cùng năm thì bỏ
  mq.m03.theo_nam = kq3.filter(function (n) { return !theo[n.nam] || theo[n.nam] === n; });
}
if (mq.m03 && mq.m03.luy_ke && mq.m03.theo_nam.length > 1) {
  const lk = mq.m03.luy_ke;
  const giong = function (n) { return n.da_giai_ngan_vnd === lk.da_giai_ngan_vnd && n.duoc_giao_vnd === lk.duoc_giao_vnd; };
  const nghi = mq.m03.theo_nam.filter(giong);
  nghi.forEach(function (n) {
    const con = mq.m03.theo_nam.filter(function (x) { return x !== n; });
    if (con.reduce(function (a, x) { return a + (x.da_giai_ngan_vnd || 0); }, 0) === lk.da_giai_ngan_vnd) { mq.m03.theo_nam = con; base.flags.push({ loai: 'GHI_CHU', mo_ta: 'Mau 03/QTDA (doc tu PDF): bo dong "Nam ' + n.nam + '" vi trung dong luy ke (cac nam con lai cong dung luy ke); chuyen vien kiem tra nam ' + n.nam }); }
  });
  const tatCa = [lk].concat(mq.m03.theo_nam);
  if (tatCa.every(function (n) { return n.tam_ung_vnd !== null && n.tam_ung_vnd === n.da_giai_ngan_vnd; }) && lk.da_giai_ngan_vnd) {
    tatCa.forEach(function (n) { n.tam_ung_vnd = null; });
    base.flags.push({ loai: 'MISSING_FIELD', mo_ta: 'Mau 03/QTDA (doc tu PDF): cot tam ung doc ra bang cot tong giai ngan o moi dong, nghi doc nham cot; da bo so tam ung, chuyen vien nhap tay neu co' });
  }
}
// Mẫu 02/QTDA bản scan: danh mục văn bản pháp lý, hợp đồng theo gói (cùng dạng Mau_Bang.boc02 của đường Excel)
const ngayISO = function (v) { const s = str(v); let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0]; m = s.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : null; };
if (bm.mau_02 && typeof bm.mau_02 === 'object') {
  const pl = (Array.isArray(bm.mau_02.phap_ly) ? bm.mau_02.phap_ly : []).filter(function (v) { return v && str(v.ten) && (str(v.so) || str(v.ngay)); }).map(function (v) { return { stt: str(v.stt), ten: str(v.ten), so: str(v.so), ngay: ngayISO(v.ngay), co_quan: str(v.co_quan) }; });
  const hd = (Array.isArray(bm.mau_02.hop_dong) ? bm.mau_02.hop_dong : []).filter(function (v) { return v && str(v.so); }).map(function (v) { return { goi: str(v.goi).replace(/^gói thầu\s*:?\s*/i, ''), loai: /phụ lục/i.test(str(v.ten) + ' ' + str(v.loai)) ? 'phu_luc_hop_dong' : 'hop_dong', ten: str(v.ten), so: str(v.so), ngay: ngayISO(v.ngay), cac_ben: str(v.cac_ben) }; });
  if (pl.length || hd.length) mq.m02 = { phap_ly: pl, hop_dong: hd, ket_luan: str(bm.mau_02.ket_luan) || null };
}
if (bm.mau_05 && Array.isArray(bm.mau_05.tai_san)) {
  const ts = bm.mau_05.tai_san.filter(function (a) { return a && str(a.ten); }).map(function (a) { return { stt: str(a.stt), ten: str(a.ten), nhom: str(a.nhom), ngan_han: /ngắn hạn|công cụ|dụng cụ/i.test(str(a.nhom)), dvt: str(a.dvt), so_luong: so(a.so_luong), don_gia_vnd: so(a.don_gia_vnd), nguyen_gia_vnd: so(a.nguyen_gia_vnd), ngay_su_dung: str(a.ngay_su_dung), don_vi_tiep_nhan: str(a.don_vi_tiep_nhan) }; });
  mq.m05 = { tai_san: ts, tong_nguyen_gia_vnd: so(bm.mau_05.tong_nguyen_gia_vnd), don_vi_tiep_nhan: (ts.filter(function (a) { return a.don_vi_tiep_nhan; })[0] || {}).don_vi_tiep_nhan || null };
  if (mq.m05.tong_nguyen_gia_vnd === null) mq.m05.tong_nguyen_gia_vnd = ts.reduce(function (a, t) { return a + (t.nguyen_gia_vnd || 0); }, 0);
}
// Mẫu 06/QTDA: vật tư, vật liệu, thiết bị tồn đọng (giá trị còn lại; nhóm I giao đơn vị tiếp nhận, II xử lý theo quy định). Tổng do code cộng, không lấy số Gemini tự cộng
if (bm.mau_06 && typeof bm.mau_06 === 'object') {
  const d6 = (Array.isArray(bm.mau_06.dong) ? bm.mau_06.dong : []).filter(function (d) { return d && str(d.ten) && !/^(không có|không phát sinh)/i.test(str(d.ten)); }).map(function (d) { return { stt: str(d.stt), nhom: /^II$/i.test(str(d.nhom)) ? 'II' : (/^I$/i.test(str(d.nhom)) ? 'I' : ''), ten: str(d.ten), dvt: str(d.dvt), so_luong: so(d.so_luong), don_gia_vnd: so(d.don_gia_vnd), gia_tri_con_lai_vnd: so(d.gia_tri_con_lai_vnd), don_vi: str(d.don_vi) }; });
  // Gemini trả khung mau_06 rỗng dù file không có Mẫu 06: chỉ nhận khi có dòng, ghi rõ "không có", hoặc danh_sach_mau có Mẫu 06
  const thay06 = (Array.isArray(bm.danh_sach_mau) ? bm.danh_sach_mau : []).some(function (m) { return String((m && m.mau) || '').replace(/\D/g, '').replace(/^0+/, '') === '6'; });
  const kc6 = bm.mau_06.khong_co === true || bm.mau_06.khong_co === 'true';
  if (d6.length || kc6 || thay06) mq.m06 = { dong: d6, tong_gia_tri_vnd: so(bm.mau_06.tong_gia_tri_vnd), khong_co: !d6.length, doc_duoc: true };
}
if (mq.m06) {
  const d6 = mq.m06.dong;
  const s6 = d6.reduce(function (a, d) { return a + (d.gia_tri_con_lai_vnd || 0); }, 0);
  if (mq.m06.tong_gia_tri_vnd !== null && d6.length && s6 !== mq.m06.tong_gia_tri_vnd) base.flags.push({ loai: 'SUM_MISMATCH', mo_ta: 'Mau 06/QTDA (doc tu PDF): cong cac dong gia tri con lai ' + s6 + ' khac dong tong ' + mq.m06.tong_gia_tri_vnd });
}
if (bm.mau_07 && Array.isArray(bm.mau_07.dong)) {
  mq.m07 = { dong: bm.mau_07.dong.filter(function (d) { return d && (so(d.de_nghi_vnd) !== null || so(d.da_giai_ngan_vnd) !== null); }).map(function (d) { return { ma: str(d.ma), don_vi: str(d.don_vi), noi_dung: str(d.noi_dung), nhom: str(d.nhom), so_hop_dong: str(d.so_hop_dong), ngay_hop_dong: str(d.ngay_hop_dong), de_nghi_vnd: so(d.de_nghi_vnd), da_giai_ngan_vnd: so(d.da_giai_ngan_vnd), phai_thu_vnd: so(d.phai_thu_vnd), phai_tra_vnd: so(d.phai_tra_vnd) }; }), tong_de_nghi_vnd: so(bm.mau_07.tong_de_nghi_vnd), tong_giai_ngan_vnd: so(bm.mau_07.tong_giai_ngan_vnd) };
}
if (mq.m07) {
  // bỏ dòng nhóm khoản mục (I, II...) và dòng tách thành viên liên danh (1.1, 1.2 dưới hợp đồng 1) để công nợ không cộng trùng
  const dg = mq.m07.dong, truoc = dg.length;
  let nhomMa = '';
  mq.m07.dong = dg.filter(function (d, i) {
    if (/^[IVXL]+\.?$/i.test(d.ma)) { nhomMa = d.ma; return false; }
    const m = d.ma.match(/^(\d+)\.\d+/);
    if (m) { for (let k = i - 1; k >= 0; k--) { if (/^[IVXL]+\.?$/i.test(dg[k].ma)) break; if (dg[k].ma === m[1]) return false; } }
    return true;
  });
  if (mq.m07.dong.length < truoc) base.flags.push({ loai: 'GHI_CHU', mo_ta: 'Mau 07/QTDA (doc tu PDF): bo ' + (truoc - mq.m07.dong.length) + ' dong nhom khoan muc va dong tach thanh vien lien danh, giu ' + mq.m07.dong.length + ' dong hop dong' });
  const s7 = mq.m07.dong.reduce(function (a, d) { return a + (d.de_nghi_vnd || 0); }, 0);
  if (mq.m07.tong_de_nghi_vnd !== null && s7 !== mq.m07.tong_de_nghi_vnd) base.flags.push({ loai: 'SUM_MISMATCH', mo_ta: 'Mau 07/QTDA (doc tu PDF): cong cac dong hop dong ' + s7 + ' khac dong tong ' + mq.m07.tong_de_nghi_vnd });
}
// Mẫu 04: dòng chi phí cho Raw_Chi_Phi_CDT. Giữ một cấp nhóm (như đường Excel) để WF-B, WF-C không cộng trùng:
// có nhóm La Mã thì nhóm = La Mã, dòng số có con (1 -> 1.1) bị bỏ, dòng lá gắn parent_code = La Mã; không có La Mã thì nhóm = dòng số có con
const dongs = (bm.mau_04 && Array.isArray(bm.mau_04.dong)) ? bm.mau_04.dong.filter(function (d) { return d && (str(d.noi_dung) || str(d.stt)); }) : [];
const laLaMa = function (c) { return /^[IVXL]+$/i.test(c); };
const recs = [], boQua = [];
let tong = null;
if (dongs.length) {
  const ds = dongs.map(function (d) { return { stt: str(d.stt).replace(/\.$/, ''), ten: str(d.noi_dung), tm: so(d.tmdt_vnd), dt: so(d.du_toan_vnd), dn: so(d.de_nghi_vnd), gc: /^[-+()\d.,\s]*$/.test(str(d.ghi_chu)) ? null : str(d.ghi_chu) }; });
  const coLaMa = ds.some(function (d) { return laLaMa(d.stt); });
  const coCon = function (i) { const c = ds[i].stt; if (!c) return false; for (let k = i + 1; k < ds.length; k++) { const s = ds[k].stt; if (laLaMa(s) || /^tong$/i.test(s)) return false; if (s.indexOf(c + '.') === 0) return true; if (!coLaMa && /^\d+$/.test(s)) return false; } return false; };
  let cha = '';
  ds.forEach(function (d, i) {
    const rec = { code: d.stt, name: d.ten || d.stt, tmdt_vnd: d.tm, approved_budget_vnd: d.dt !== null ? d.dt : d.tm, winning_bid_or_contract_vnd: null, cdt_settlement_vnd: d.dn, verified_settlement_vnd: null, paid_amount_vnd: null, variance_reason: d.gc, parent_code: '', is_summary_group: false };
    if (/^tong$/i.test(d.stt) || /^t(ổ|o)ng/i.test(d.ten)) { rec.code = ''; rec.name = /^t(ổ|o)ng/i.test(d.ten) ? d.ten : 'Tổng cộng'; rec.is_summary_group = true; if (!tong) { tong = rec; recs.push(rec); } return; }
    if (coLaMa ? laLaMa(d.stt) : (/^\d+$/.test(d.stt) && coCon(i))) {
      cha = d.stt;
      let conLa = false;
      for (let k = i + 1; k < ds.length; k++) { if (laLaMa(ds[k].stt) || /^tong$/i.test(ds[k].stt)) break; if (!coLaMa && /^\d+$/.test(ds[k].stt)) break; conLa = true; break; }
      rec.is_summary_group = conLa;
      recs.push(rec); return;
    }
    // dòng nhóm trung gian (3.3 có 3.3.1, 3.3.2...; hoặc 1 có 1.1 dưới nhóm La Mã): bỏ, chỉ giữ dòng lá để không cộng trùng
    if (coCon(i)) { boQua.push(d.stt + ' ' + d.ten); return; }
    // không có nhóm La Mã: dòng số cấp 1 không có dòng con là khoản mục độc lập, kết thúc nhóm trước
    if (!coLaMa && /^\d+$/.test(d.stt)) { cha = ''; }
    rec.parent_code = cha;
    recs.push(rec);
  });
}
// danh sách mẫu Gemini thấy trong file (dùng cho R09 đủ bộ mẫu theo Điều 4 TT 73/2026/TT-BTC)
const dsMau = [];
(Array.isArray(bm.danh_sach_mau) ? bm.danh_sach_mau : []).forEach(function (m) { const s = String((m && m.mau) || '').replace(/\D/g, ''); const k = s ? ('0' + s).slice(-2) : ''; if (k && dsMau.indexOf(k) < 0) dsMau.push(k); });
if (base.data && base.data.loai_ho_so === 'mau_08_qtda' && dsMau.indexOf('08') < 0) dsMau.push('08');
const laMau08 = dsMau.indexOf('08') >= 0;
// Mẫu 08 bóc vào mau_01 (cùng bảng vốn, chi phí): không tự thêm "01" khi file là Mẫu 08
['01', '03', '04', '05', '06', '07'].forEach(function (k) { const co = k === '04' ? recs.length > 0 : !!mq['m' + k]; if (k === '01' && laMau08) return; if (co && dsMau.indexOf(k) < 0) dsMau.push(k); });
const cong = function (k) { let s = 0, n = 0; recs.forEach(function (r) { if (!r.is_summary_group && r[k] !== null) { s += r[k]; n++; } }); return n ? s : null; };
const tongChiTiet = { cdt_settlement_vnd: cong('cdt_settlement_vnd'), approved_budget_vnd: cong('approved_budget_vnd'), tmdt_vnd: cong('tmdt_vnd') };
const fl = base.flags;
if (recs.length) {
  if (tong && tong.cdt_settlement_vnd !== null && tongChiTiet.cdt_settlement_vnd !== null && tong.cdt_settlement_vnd !== tongChiTiet.cdt_settlement_vnd) fl.push({ loai: 'SUM_MISMATCH', mo_ta: 'Mau 04/QTDA (doc tu PDF): tong cac dong chi tiet de nghi quyet toan = ' + tongChiTiet.cdt_settlement_vnd + ', dong tong = ' + tong.cdt_settlement_vnd + ', lech ' + (tongChiTiet.cdt_settlement_vnd - tong.cdt_settlement_vnd) + ' (kiem tra so doc tu ban scan)' });
  if (!tong) fl.push({ loai: 'KHONG_CO_DONG_TONG', mo_ta: 'Mau 04/QTDA (doc tu PDF): khong thay dong tong de doi chieu' });
  if (boQua.length) fl.push({ loai: 'GHI_CHU', mo_ta: 'Mau 04/QTDA (doc tu PDF): bo ' + boQua.length + ' dong nhom trung gian de khong cong trung: ' + boQua.slice(0, 6).join('; ') });
} else if (laMau08) {
  // Mẫu 08/QTDA (khoản 2 Điều 4 TT 73/2026/TT-BTC) không có Mẫu 04: không báo thiếu bảng chi tiết; chi phí 7 khoản nằm ở mau_qtda.m01.chi_phi
  fl.push({ loai: 'GHI_CHU', mo_ta: 'Ho so lap theo Mau 08/QTDA (du an quy hoach, chuan bi dau tu, dung thuc hien chua co khoi luong): khong co Mau 04/QTDA, Raw_Chi_Phi_CDT khong co dong tu file nay; chi phi 7 khoan doc vao mau_qtda.m01' });
} else {
  fl.push({ loai: 'MANUAL', mo_ta: 'Bo mau bieu trong file khong co bang chi tiet chi phi (Mau 04/QTDA) doc duoc; Raw_Chi_Phi_CDT chua co dong nao tu file nay' });
}
if (mq.m01) {
  const t04 = tong ? tong.cdt_settlement_vnd : tongChiTiet.cdt_settlement_vnd;
  if (mq.m01.tong_de_nghi_vnd !== null && t04 !== null && mq.m01.tong_de_nghi_vnd !== t04) fl.push({ loai: 'SUM_MISMATCH', mo_ta: 'Mau 01/QTDA de nghi quyet toan ' + mq.m01.tong_de_nghi_vnd + ' khac Mau 04/QTDA ' + t04 + ', lech ' + (t04 - mq.m01.tong_de_nghi_vnd) });
  const tt = base.data && base.data.to_trinh ? so(base.data.to_trinh.gia_tri_de_nghi_vnd) : null;
  if (tt !== null && mq.m01.tong_de_nghi_vnd !== null && tt !== mq.m01.tong_de_nghi_vnd) fl.push({ loai: 'SUM_MISMATCH', mo_ta: 'To trinh de nghi quyet toan ' + tt + ' khac Mau 01/QTDA ' + mq.m01.tong_de_nghi_vnd });
}
if (mq.m03 && mq.m03.luy_ke && mq.m03.luy_ke.da_giai_ngan_vnd !== null && mq.m03.theo_nam.length) {
  const sn = mq.m03.theo_nam.reduce(function (s, n) { return s + (n.da_giai_ngan_vnd || 0); }, 0);
  if (sn !== mq.m03.luy_ke.da_giai_ngan_vnd) fl.push({ loai: 'SUM_MISMATCH', mo_ta: 'Mau 03/QTDA (doc tu PDF): tong giai ngan cac nam ' + sn + ' khac luy ke ' + mq.m03.luy_ke.da_giai_ngan_vnd });
}
if (mq.m01 && mq.m03 && mq.m03.luy_ke && mq.m01.tong_giai_ngan_vnd !== null && mq.m03.luy_ke.da_giai_ngan_vnd !== null && mq.m01.tong_giai_ngan_vnd !== mq.m03.luy_ke.da_giai_ngan_vnd) fl.push({ loai: 'SUM_MISMATCH', mo_ta: 'So da giai ngan Mau 01/QTDA ' + mq.m01.tong_giai_ngan_vnd + ' khac Mau 03/QTDA ' + mq.m03.luy_ke.da_giai_ngan_vnd });
(Array.isArray(bm.uncertain) ? bm.uncertain : []).slice(0, 15).forEach(function (m) { fl.push({ loai: 'MISSING_FIELD', mo_ta: 'Bo mau bieu (PDF scan) chua doc ro: ' + String(m).slice(0, 200) }); });
fl.push({ loai: 'GHI_CHU', mo_ta: 'So lieu mau bieu QTDA doc tu ban scan PDF bang ' + cfg.MODEL_MANH + ' (mau: ' + (dsMau.join(', ') || 'khong') + '): chuyen vien doi chieu voi ban giay truoc khi ky' });
base.data = Object.assign({}, base.data, { bo_mau: true, rows: recs, tong_chi_tiet: tongChiTiet, dong_tong: tong, mau_qtda: Object.keys(mq).length ? mq : null, danh_sach_mau: dsMau, bo_mau_trang: (bm.danh_sach_mau || []).map(function (m) { return (m && m.mau ? 'Mau ' + m.mau : '?') + ' tr.' + ((m && m.trang) || '?'); }).join('; ') });
base.mo_hinh = String(base.mo_hinh || '') + ' + bo mau ' + String(cfg.MODEL_MANH || '').replace('models/', '') + (mienPhi ? ' mien_phi' : ' tra_phi');
delete base.can_manh; delete base.ly_do_manh;
return [{ json: base }];
