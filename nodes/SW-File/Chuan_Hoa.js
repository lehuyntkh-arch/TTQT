const j = $input.first().json;
const ctx = j.ctx;
const d = j.data || null;
// Số hiệu đọc từ bản scan có ký tự lạ ở chỗ một chữ cái (5588ˆ, 12^): tên file mang cùng số với chữ cái đúng chỗ đó thì sửa theo tên file
// (người dùng chốt 16/12/2026); số đọc nguyên văn giữ ở so_van_ban_doc, ghi Run_Log
const suaSo = [];
const suaSoTheoTen = function (so, ten) {
  if (!so || !ten) return so;
  const bo = function (c) { return c.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'); };
  const ky = Array.from(String(so).normalize('NFC'));
  const la = function (c) { return /[^0-9A-Za-z\/\-–._\s()&,:+]/.test(bo(c)); };
  if (!ky.some(la)) return so;
  let pat = '', nhom = [];
  ky.forEach(function (c, i) {
    const b = bo(c);
    if (la(c)) { pat += '([A-Za-z])'; nhom.push(i); }
    else if (/[\/\-–._\s]/.test(b)) pat += '[\\/\\-–._\\s]*';
    else pat += b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  });
  const m = new RegExp('(?:^|[^0-9A-Za-z])' + pat + '(?![0-9A-Za-z])', 'i').exec(bo(String(ten).normalize('NFC')));
  if (!m) return so;
  nhom.forEach(function (i, k) { ky[i] = m[k + 1].toUpperCase(); });
  const moi = ky.join('');
  suaSo.push(so + ' -> ' + moi);
  return moi;
};
if (d && ctx && ctx.ten_file) {
  if (d.so_van_ban) { const s1 = suaSoTheoTen(d.so_van_ban, ctx.ten_file); if (s1 !== d.so_van_ban) { d.so_van_ban_doc = d.so_van_ban; d.so_van_ban = s1; } }
  if (d.hop_dong && d.hop_dong.so_hop_dong) { const s2 = suaSoTheoTen(d.hop_dong.so_hop_dong, ctx.ten_file); if (s2 !== d.hop_dong.so_hop_dong) { d.hop_dong.so_hop_dong_doc = d.hop_dong.so_hop_dong; d.hop_dong.so_hop_dong = s2; } }
}
const loi = j.loi || null;
const f6 = String(ctx.file_id || '').slice(-6);
const now = new Date().toISOString();
// KHOI_LUONG: Excel chỉ có bảng khối lượng HĐ/PL/nghiệm thu (data.kl_ds); CHI_PHI_GOI: Mẫu 04 lập riêng một gói (rows_goi, không ghi Raw_Chi_Phi_CDT)
const pre = { PHAP_LY: 'PL', HOP_DONG: 'HD', CHI_PHI: 'CP', CHI_PHI_GOI: 'CP', KHOI_LUONG: 'KL', KBNN_CONG_NO_TAI_SAN: 'KB', KIEM_TOAN: 'KT', KHAC: 'KH' };
let dg = 'KHONG_DOC_DUOC';
if (d) { dg = pre[d.doc_group] ? d.doc_group : 'KHAC'; }
const ref = (pre[dg] || 'XX') + '-' + f6;
const tier = (dg === 'KHAC' || dg === 'KHONG_DOC_DUOC') ? 3 : 1;
const base = { dossier_id: ctx.dossier_id, package_id: ctx.package_id };
const out = [];
const add = function (dich, obj) { out.push({ json: Object.assign({ _dich: dich }, base, obj) }); };
const hop = (d && d.hop_dong) ? d.hop_dong : {};
const nz = function (v) { return (v === undefined || v === '') ? null : v; };
let tien = d ? nz(d.gia_tri_vnd) : null;
if (tien === null && hop.gia_tri_hop_dong_vnd !== undefined) { tien = hop.gia_tri_hop_dong_vnd; }
add('manifest', {
  ref_id: ref, tier: tier, doc_group: dg,
  doc_no: d ? (nz(d.so_van_ban) || nz(hop.so_hop_dong)) : null,
  doc_date: d ? (nz(d.ngay_van_ban) || nz(hop.ngay_hop_dong)) : null,
  title: d ? (nz(d.trich_yeu) || nz(d.ten_mau) || ctx.ten_file) : ctx.ten_file,
  headline_amount_vnd: tien,
  risk_hint: d ? nz(d.risk_hint) : null,
  source_file: ctx.ten_file, updated_at: now
});
if (d) {
  const payload = JSON.stringify(d);
  const kich = 45000;
  const soManh = Math.ceil(payload.length / kich);
  let h = 0;
  for (let i = 0; i < payload.length; i++) { h = (h * 31 + payload.charCodeAt(i)) % 1000000007; }
  for (let m = 0; m < soManh; m++) {
    add('exact', {
      ref_id: ref, store_type: j.nguon === 'excel' ? 'bang_chi_phi' : 'trich_xuat_json',
      chunk_no: m + 1, chunk_total: soManh, checksum: String(h),
      payload_json: payload.slice(m * kich, (m + 1) * kich), source_file: ctx.ten_file
    });
  }
}
if (d && (dg === 'PHAP_LY' || dg === 'KIEM_TOAN')) {
  add('raw_phap_ly', {
    ref_id: ref, stt: '', doc_content: nz(d.trich_yeu), doc_number: nz(d.so_van_ban), doc_date: nz(d.ngay_van_ban),
    issuing_authority: nz(d.co_quan_ban_hanh), amount_vnd: tien, signer_name: nz(d.nguoi_ky), signer_title: nz(d.chuc_vu_nguoi_ky),
    category_tag: dg === 'KIEM_TOAN' ? 'kiem_toan' : ((d.phap_ly && d.phap_ly.loai_van_ban) || nz(d.loai_ho_so) || null)
  });
}
if (d && dg === 'HOP_DONG') {
  add('raw_hop_dong', {
    ref_id: ref, package_name: nz(hop.ten_goi_thau), contractor_name: nz(hop.nha_thau), selection_method: nz(hop.hinh_thuc_lua_chon),
    contract_number: nz(hop.so_hop_dong) || nz(d.so_van_ban), contract_date: nz(hop.ngay_hop_dong) || nz(d.ngay_van_ban),
    contract_value_vnd: nz(hop.gia_tri_hop_dong_vnd),
    addendums: hop.la_phu_luc ? ('Phu luc cua hop dong ' + (hop.hop_dong_goc_so || '')) : null,
    acceptance_date: null, acceptance_value_vnd: null, liquidation_date: null, liquidation_value_vnd: null
  });
}
// d.bo_mau: bảng chi phí Mẫu 04/QTDA đọc từ PDF scan (tờ trình kèm mẫu biểu, Gop_Bo_Mau) dù file được phân loại là tờ trình
if (d && (dg === 'CHI_PHI' || d.bo_mau) && Array.isArray(d.rows)) {
  d.rows.forEach(function (r) {
    add('raw_chi_phi', {
      ref_id: ref, code: r.code, parent_code: r.parent_code, name: r.name, is_summary_group: r.is_summary_group,
      approved_budget_vnd: r.approved_budget_vnd, winning_bid_or_contract_vnd: r.winning_bid_or_contract_vnd,
      cdt_settlement_vnd: r.cdt_settlement_vnd, verified_settlement_vnd: r.verified_settlement_vnd,
      paid_amount_vnd: r.paid_amount_vnd, variance_reason: r.variance_reason,
      tmdt_vnd: r.tmdt_vnd === undefined ? null : r.tmdt_vnd
    });
  });
}
const flags = [];
if (loi) { flags.push({ loai: 'MANUAL', mo_ta: loi }); }
if (Array.isArray(j.flags)) { j.flags.forEach(function (f) { flags.push(f); }); }
if (d && Array.isArray(d.uncertain_fields) && d.uncertain_fields.length > 0) {
  flags.push({ loai: 'MISSING_FIELD', mo_ta: 'Truong chua doc ro: ' + d.uncertain_fields.join(', ') });
}
if (d && d.risk_hint) { flags.push({ loai: 'RISK_HINT', mo_ta: String(d.risk_hint) }); }
if (dg === 'KHAC') { flags.push({ loai: 'KHONG_PHAN_LOAI', mo_ta: 'Chua phan loai duoc tai lieu (tang 3)' }); }
if (dg === 'KBNN_CONG_NO_TAI_SAN' && !(d && (d.mau_qtda || d.mau_01 || d.mau_03 || d.mau_05))) { flags.push({ loai: 'GHI_CHU', mo_ta: 'Chua co bang Raw cho nhom nay, du lieu nam trong Exact_Store' }); }
flags.forEach(function (f) {
  add('review', { ref_id: ref, loai_co: f.loai, mo_ta: f.mo_ta, nguoi_xu_ly: '', trang_thai: 'mo' });
});
// Khóa miễn phí trước (người dùng chốt 16/12/2026): ghi lý do khóa miễn phí không dùng được (nhánh nào phải chờ hoặc chuyển khóa trả phí)
const lyFree = [];
[['Kiem_Free', 'Cho_Free_Tach', 'boc tach'], ['Kiem_Free_Cot', 'Cho_Free_Cot', 'nhan dien sheet'], ['Kiem_Free_Mau', 'Cho_Free_Mau', 'bo mau'], ['Kiem_Free_KL', 'Cho_Free_KL', 'khoi luong'], ['Kiem_Free_KT', 'Cho_Free_KT', 'kiem toan']].forEach(function (k) {
  try {
    if (!$(k[0]).isExecuted) return;
    const x = $(k[0]).last().json || {};
    const daCho = $(k[1]).isExecuted;
    if (x._free_kq && x._free_kq !== 'ok') lyFree.push(k[2] + (daCho ? ' (da cho)' : '') + ': ' + String(x._free_loi || '').slice(0, 160));
    else if (daCho) lyFree.push(k[2] + ': cho roi dung lai khoa mien phi');
  } catch (e) { }
});
add('runlog', {
  thoi_diem: now, workflow: 'SW-File_Boc_Tach', node: j.nguon === 'excel' ? ('Mau_Bang' + (j.tp_vao ? ' (nhan dien sheet tra_phi)' : (j.token_vao ? ' (nhan dien sheet mien_phi)' : ''))) : ('Gemini_Boc_Tach' + (j.mo_hinh ? ' (' + String(j.mo_hinh).replace('models/', '') + ')' : '')),
  trang_thai: loi ? 'loi' : (flags.length > 0 ? 'can_xem' : 'xong'),
  token_vao: j.token_vao || 0, token_ra: j.token_ra || 0, ghi_chu: ctx.ten_file + ' | ' + dg + (j.tp_vao || j.tp_ra ? ' | tra_phi vao ' + (j.tp_vao || 0) + ', ra ' + (j.tp_ra || 0) : '') + (lyFree.length ? ' | khoa mien phi: ' + lyFree.join('; ') : '') + (suaSo.length ? ' | sua so hieu theo ten file: ' + suaSo.join('; ') : '') + (d && d.ten_sheet ? ' | sheet ' + (dg === 'KHOI_LUONG' ? 'khoi luong ' : 'chi phi ') + d.ten_sheet : '') + (d && Array.isArray(d.phan_loai_sheet) && d.phan_loai_sheet.length ? ' | phan loai ' + d.phan_loai_sheet.length + ' sheet: ' + d.phan_loai_sheet.map(function (x) { return x.ten + '=' + x.loai + (x.dung ? '*' : ''); }).join(', ').slice(0, 1500) : '') + (d && Array.isArray(d.danh_sach_mau) && d.danh_sach_mau.length ? ' | doc mau ' + d.danh_sach_mau.slice().sort().join(', ') + '/QTDA (boc so lieu: ' + ['01', '02', '03', '04', '05', '07'].filter(function (m) { return d.danh_sach_mau.indexOf(m) >= 0; }).join(', ') + '; chua ho tro: ' + (d.danh_sach_mau.filter(function (m) { return ['01', '02', '03', '04', '05', '07'].indexOf(m) < 0; }).join(', ') || 'khong') + ')' : '') + (d && Array.isArray(d.van_ban_dan_chieu) && d.van_ban_dan_chieu.length ? ' | dan chieu ' + d.van_ban_dan_chieu.length + ' van ban' : '')
});
return out;
