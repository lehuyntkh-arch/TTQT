// Phân 10 nhóm hồ sơ đầu vào (người dùng chốt 05/12/2026; mục 3 tài liệu thiết kế), chạy sau Tong_Hop_Thong_Tin, sửa danh_muc_vb_json, thêm ho_so_liet_ke_json,
// mau_qtda_co (bộ mẫu biểu TT 73/2026 có trong hồ sơ), vat_tu_ton_dong_vnd/_json (Mẫu 06/QTDA):
// 1 tờ trình, mẫu QTDA; 2 chủ trương/báo cáo NC tiền khả thi; 3 dự án (BCKTKT/BCNCKT); 4 dự toán (không có QĐ riêng thì QĐ dự án); 5 KHLCNT (giai đoạn chuẩn bị đầu tư/thực hiện);
// 6 KQLCNT và văn bản đấu thầu; 7 hợp đồng, phụ lục; 8 nghiệm thu, thanh lý; 9 chứng từ thanh toán (chỉ liệt kê tên file, không đọc); 10 kiểm toán; 0 khác.
// Mỗi nhóm 2–6 gồm cả văn bản của quá trình ban hành (tờ trình, báo cáo thẩm định, văn bản triển khai): loai tham_dinh, thuoc = nhóm quyết định nó phục vụ.
const items = $input.all().map(function (i) { return { json: Object.assign({}, i.json) }; });
const did = String($('Gop_Config').first().json.dossier_id || '');
const has = function (v) { return v !== null && v !== undefined && String(v).trim() !== ''; };
const boDau = function (s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); };
const ngay = function (s) { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[3]) + '/' + (+m[2]) + '/' + m[1] : (has(s) ? String(s) : ''); };
// giống hệt chuanSoVB của Tong_Hop_Thong_Tin (bỏ dấu thanh, chuẩn Đ→D, ký tự lạ thành '?')
const chuanSoVB = function (v) { return String(v || '').normalize('NFC').toUpperCase().replace(/^\s*SỐ\s*:?/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Đ/g, 'D').normalize('NFC').replace(/[\s\-–_.()]/g, '').replace(/(^|\/)0+(\d)/g, '$1$2').replace(/[^0-9A-Z\/&,:+?]/g, '?'); };
const cu = {}; try { $('Doc_TTDA_Cu').all().forEach(function (i) { const r = i.json || {}; if (String(r.dossier_id) === did && r.key) cu[String(r.key)] = String(r.value === null || r.value === undefined ? '' : r.value); }); } catch (e) { }
const ghep = function (k) { let s = cu[k] || ''; for (let m = 2; m <= 8; m++) s += cu[k + '__' + m] || ''; return s; };
const itemKey = function (k) { return items.filter(function (i) { return i.json._dich === 'ttda' && i.json.key === k; })[0]; };
const layJ = function (k) { const it = itemKey(k); try { return JSON.parse(it ? String(it.json.value || '') : ghep(k)) || null; } catch (e) { return null; } };
const datJ = function (k, o, nguon) { const v = JSON.stringify(o); const it = itemKey(k); if (it) it.json.value = v; else items.push({ json: { _dich: 'ttda', dossier_id: did, key: k, value: v, nguon: nguon || 'tu_dong' } }); };
// văn bản đã bóc (Exact_Store) theo ref
const doc = {}, nhomRef = {};
try { $('Doc_Exact_Store').all().forEach(function (i) { const r = i.json || {}; if (String(r.dossier_id) !== did || !r.ref_id) return; (nhomRef[r.ref_id] = nhomRef[r.ref_id] || []).push(r); }); } catch (e) { }
Object.keys(nhomRef).forEach(function (ref) { const a = nhomRef[ref].sort(function (x, y) { return Number(x.chunk_no) - Number(y.chunk_no); }); try { doc[ref] = { src: a[0].source_file, d: JSON.parse(a.map(function (x) { return String(x.payload_json || ''); }).join('')) }; } catch (e) { } });
const docs = Object.keys(doc).map(function (k) { return doc[k]; });
// ---- Dự toán theo QĐ dự án: ghi chú vào phan_bo_json ----
const pb = layJ('phan_bo_json');
if (pb && pb.du_toan && docs.some(function (x) { return x.d._du_toan_theo_qd_du_an; }) && !pb.du_toan.theo_qd_du_an) {
  pb.du_toan.theo_qd_du_an = true; pb.canh_bao = pb.canh_bao || [];
  pb.canh_bao.push('DU TOAN THEO QD DU AN: ho so khong co QD phe duyet du toan rieng, lay QD phe duyet/dieu chinh du an ' + pb.du_toan.nguon + ' lam QD phe duyet du toan');
  datJ('phan_bo_json', pb);
}
// ---- Danh mục văn bản ----
const dm = layJ('danh_muc_vb_json');
if (dm && Array.isArray(dm.ds)) {
  const dsVB = dm.ds;
  const thuocTheoTen = function (t) { t = boDau(t); if (/chủ trương|tiền khả thi/.test(t)) return 'chu_truong'; if (/kế hoạch lựa chọn/.test(t)) return 'ke_hoach_lcnt'; if (/kết quả lựa chọn|chỉ định thầu|hồ sơ (mời thầu|yêu cầu)|dự thầu|đề xu|đánh giá hồ sơ|mở thầu/.test(t)) return 'ket_qua_lcnt'; if (/dự toán|thiết kế/.test(t)) return 'du_toan'; if (/dự án|kinh tế - kỹ thuật|kinh tế kỹ thuật|nghiên cứu khả thi/.test(t)) return 'du_an'; return 'khac'; };
  const laThamDinh = function (t) { t = boDau(t); return /^(tờ trình|báo cáo (kết quả )?(thẩm định|đánh giá)|thông báo kết quả (thẩm định|lựa chọn)|văn bản triển khai)/.test(t) && !/quyết toán/.test(t); };
  const THUOC_LOAI = { chu_truong: 'chu_truong', phe_duyet_du_an: 'du_an', quyet_dinh_du_an: 'du_an', dieu_chinh_du_an: 'du_an', du_toan: 'du_toan', ke_hoach_lcnt: 'ke_hoach_lcnt', ket_qua_lcnt: 'ket_qua_lcnt' };
  // văn bản thẩm định: Gemini ghi tham_dinh.thuoc; bản bóc cũ và dẫn chiếu (khac, to_trinh không phải tờ trình quyết toán) nhận lại theo trích yếu, số hiệu; không rõ thì theo văn bản dẫn chiếu tới nó
  dsVB.forEach(function (v) {
    const x = v.ref ? doc[v.ref] : null, ty = boDau(v.trich_yeu);
    if (x && x.d.loai_ho_so === 'tham_dinh') { v.loai = 'tham_dinh'; v.thuoc = String((x.d.tham_dinh || {}).thuoc || ''); }
    if ((v.loai === 'khac' || (v.loai === 'to_trinh' && !/quyết toán/.test(ty))) && (laThamDinh(v.trich_yeu) || /triển khai|thẩm định|đánh giá hồ sơ|đề nghị phê duyệt|tờ trình/.test(ty) || /\/\s*(TTr|BC)/i.test(String(v.so || '')))) { v.loai = 'tham_dinh'; }
    if (v.loai === 'tham_dinh' && (!v.thuoc || v.thuoc === 'khac')) v.thuoc = thuocTheoTen(v.trich_yeu);
  });
  dsVB.forEach(function (v) {
    if (v.loai !== 'tham_dinh' || v.thuoc !== 'khac') return;
    const m = String(v.nguon || '').match(/^dan chieu trong (.+)$/); const g = m ? dsVB.filter(function (c) { return c !== v && chuanSoVB(c.so) === chuanSoVB(m[1]); })[0] : null;
    if (g && THUOC_LOAI[g.loai]) v.thuoc = THUOC_LOAI[g.loai];
  });
  const ngayDA = (dsVB.filter(function (v) { return /^(phe_duyet_du_an|quyet_dinh_du_an)$/.test(v.loai) && v.ngay; }).sort(function (a, b) { return String(a.ngay).localeCompare(String(b.ngay)); })[0] || {}).ngay || ((pb || {}).qd_du_an || {}).ngay || '';
  const NHOM_THUOC = { chu_truong: 2, du_an: 3, du_toan: 4, ke_hoach_lcnt: 5, ket_qua_lcnt: 6 };
  const nhomVB = function (v) {
    const l = v.loai;
    if (l === 'to_trinh' || /^mau_0\d_qtda$/.test(l)) return 1;
    if (/^KT-/.test(String(v.ref || '')) || /báo cáo kiểm toán|kiểm toán độc lập/.test(boDau(v.trich_yeu))) return 10;
    if (l === 'tham_dinh') return NHOM_THUOC[v.thuoc] || 0;
    if (l === 'chu_truong') return 2;
    if (/^(phe_duyet_du_an|quyet_dinh_du_an|dieu_chinh_du_an)$/.test(l)) return 3;
    if (l === 'du_toan') return 4;
    if (l === 'ke_hoach_lcnt') return 5;
    if (/^(ket_qua_lcnt|bien_ban_thuong_thao|thoa_thuan_lien_danh)$/.test(l)) return 6;
    if (/^(hop_dong|phu_luc_hop_dong)$/.test(l)) return 7;
    if (/^(nghiem_thu|thanh_ly|ban_giao)$/.test(l)) return 8;
    if (l === 'chung_tu_thanh_toan') return 9;
    return 0;
  };
  dsVB.forEach(function (v) { v.nhom = nhomVB(v); if (v.nhom === 5 || v.nhom === 6) v.giai_doan = ngayDA && v.ngay ? (v.ngay <= ngayDA ? 'chuan_bi_dau_tu' : 'thuc_hien') : ''; });
  // Thiếu nhóm bắt buộc: chỉ tính văn bản có bản gốc trong hồ sơ; có dẫn chiếu thì nêu số
  const thieu = [];
  const goc = function (f) { return dsVB.filter(function (v) { return f(v) && has(v.ban_goc); }); };
  const dc = function (f) { return dsVB.filter(function (v) { return f(v) && !has(v.ban_goc) && has(v.so); }).map(function (v) { return v.so + (v.ngay ? ' ngày ' + ngay(v.ngay) : ''); }); };
  const kiem = function (ma, muc, ten, f) { if (goc(f).length) return; const d = dc(f); thieu.push({ ma: ma, muc: muc, noi_dung: 'THIEU HO SO NHOM ' + ten + (d.length ? ' (chi co dan chieu: ' + d.join('; ') + ')' : '') }); };
  const coToTrinh = has((itemKey('to_trinh') || { json: {} }).json.value) || has(cu.to_trinh) || docs.some(function (x) { return x.d.loai_ho_so === 'to_trinh' && /quyết toán/i.test(String(x.d.trich_yeu || '')); });
  if (!coToTrinh) thieu.push({ ma: 'nhom-1', muc: 'Trung bình', noi_dung: 'THIEU HO SO NHOM 1: to trinh de nghi tham tra, phe duyet quyet toan' });
  kiem('nhom-2', 'Trung bình', '2: QD/NQ phe duyet (dieu chinh) chu truong dau tu hoac bao cao nghien cuu tien kha thi', function (v) { return v.loai === 'chu_truong'; });
  kiem('nhom-3', 'Cao', '3: QD phe duyet (dieu chinh) du an (BCKTKT/BCNCKT)', function (v) { return /^(phe_duyet_du_an|quyet_dinh_du_an|dieu_chinh_du_an)$/.test(v.loai); });
  kiem('nhom-5', 'Trung bình', '5: QD phe duyet ke hoach lua chon nha thau', function (v) { return v.loai === 'ke_hoach_lcnt'; });
  // KHLCNT được nhắc tới mà không có file, file KHLCNT chưa bóc được gói (Tong_Hop_Thong_Tin dựng, mỗi văn bản một dòng)
  (Array.isArray(dm.thieu_khlcnt) ? dm.thieu_khlcnt : []).forEach(function (t) { if (t && t.ma) thieu.push(t); });
  kiem('nhom-6', 'Trung bình', '6: QD phe duyet ket qua lua chon nha thau', function (v) { return v.loai === 'ket_qua_lcnt'; });
  kiem('nhom-7', 'Cao', '7: hop dong', function (v) { return v.loai === 'hop_dong'; });
  kiem('nhom-8-ht', 'Trung bình', '8: bien ban nghiem thu hoan thanh cong trinh/hang muc dua vao su dung', function (v) { return v.loai === 'nghiem_thu' && v.loai_con === 'hoan_thanh_dua_vao_su_dung'; });
  kiem('nhom-8-tl', 'Thấp', '8: bien ban thanh ly hop dong', function (v) { return v.loai === 'thanh_ly'; });
  // KHLCNT giai đoạn chuẩn bị đầu tư: có hợp đồng ký trước QĐ phê duyệt dự án mà không có QĐ KHLCNT ban hành trước QĐ đó
  if (ngayDA) {
    const hdTruoc = dsVB.filter(function (v) { return v.loai === 'hop_dong' && v.ngay && v.ngay < ngayDA; });
    if (hdTruoc.length && !dsVB.some(function (v) { return v.loai === 'ke_hoach_lcnt' && v.ngay && v.ngay <= ngayDA; })) thieu.push({ ma: 'nhom-5-cbdt', muc: 'Trung bình', noi_dung: 'THIEU HO SO NHOM 5: QD phe duyet ke hoach lua chon nha thau giai doan chuan bi dau tu (co ' + hdTruoc.length + ' hop dong ky truoc QD phe duyet du an ngay ' + ngay(ngayDA) + ': ' + hdTruoc.map(function (v) { return v.so; }).join('; ') + ')' });
  }
  // tờ trình, báo cáo thẩm định đi kèm: ghi chú kỹ thuật (mức Thấp, WF-B chuyển Run_Log)
  [[2, 'chu truong'], [3, 'du an'], [5, 'ke hoach lua chon nha thau']].forEach(function (p) {
    if (goc(function (v) { return v.nhom === p[0] && v.loai !== 'tham_dinh'; }).length && !dsVB.some(function (v) { return v.nhom === p[0] && v.loai === 'tham_dinh'; })) thieu.push({ ma: 'tham-dinh-' + p[0], muc: 'Thấp', noi_dung: 'CHUA CO TO TRINH/BAO CAO THAM DINH nhom ' + p[0] + ' (' + p[1] + ')' });
  });
  // Chứng từ thanh toán, văn bản đấu thầu nội bộ: Gom_File nhận theo tên file, không gọi Gemini; file chứng từ đã lỡ đọc cũng liệt kê
  const lk = { chung_tu_thanh_toan: [], dau_thau: [] };
  try { ($('Gom_File').first().json._liet_ke || []).forEach(function (f) { if (lk[f.nhom] && lk[f.nhom].indexOf(f.duong) < 0) lk[f.nhom].push(f.duong); }); } catch (e) { }
  docs.forEach(function (x) { if (x.d.loai_ho_so === 'chung_tu_thanh_toan' && lk.chung_tu_thanh_toan.indexOf(x.src) < 0) lk.chung_tu_thanh_toan.push(x.src); });
  let lkStr = JSON.stringify(lk);
  while (lkStr.length > 44000) { const k = lk.chung_tu_thanh_toan.length >= lk.dau_thau.length ? 'chung_tu_thanh_toan' : 'dau_thau'; lk[k].pop(); lk.cat_bot = (lk.cat_bot || 0) + 1; lkStr = JSON.stringify(lk); }
  dm.thieu_nhom = thieu;
  dm.liet_ke = { chung_tu_thanh_toan: lk.chung_tu_thanh_toan.length + (lk.cat_bot || 0), dau_thau: lk.dau_thau.length };
  datJ('danh_muc_vb_json', dm);
  const it = itemKey('ho_so_liet_ke_json');
  if (it) it.json.value = lkStr; else items.push({ json: { _dich: 'ttda', dossier_id: did, key: 'ho_so_liet_ke_json', value: lkStr, nguon: 'Gom_File (ten file, khong doc noi dung)' } });
}
// ---- Bộ mẫu biểu báo cáo quyết toán, Mẫu 06/QTDA (người dùng chốt 14/12/2026) ----
// Khóa ghi khi giá trị khác lần trước; Tong_Hop_Thong_Tin không ghi các khóa này
const tt = {}, nguon = {};
const dat = function (k, v, src) { if (!has(v) || has(tt[k])) return; tt[k] = String(v); nguon[k] = src; };
let m06 = null;
docs.forEach(function (x) {
  const q = x.d.mau_qtda || {};
  // Mẫu 06/QTDA: ưu tiên bản có dòng vật tư, rồi bản ghi "không có", rồi bản chưa đọc được
  if (q.m06 && typeof q.m06 === 'object') { const hang = function (o) { return o ? ((o.dong || []).length ? 3 : (o.khong_co ? 2 : 1)) : 0; }; if (hang(q.m06) > hang(m06)) m06 = Object.assign({ _src: x.src }, q.m06); }
});
// Bộ mẫu biểu báo cáo quyết toán (TT 73/2026/TT-BTC) có trong hồ sơ, gộp mọi file: danh_sach_mau của bộ mẫu (Excel, PDF), loai_ho_so mau_xx_qtda,
// mẫu có số liệu đã bóc; Mẫu 04 tính cả bảng chi phí chung của chủ đầu tư (bảng chi phí Excel, Mẫu 04 trong PDF tờ trình). WF-B R09 đối chiếu với Điều 4 TT 73.
// Luôn ghi (không có mẫu nào thì "khong") để lần chạy sau không giữ giá trị cũ (người dùng chốt 14/12/2026)
(function () {
  const co = {}, nguonM = {};
  const them = function (k, src) { k = String(k || '').replace(/\D/g, ''); if (!k) return; k = ('0' + k).slice(-2); if (!/^(0[1-9]|1[0-2])$/.test(k)) return; co[k] = true; if (!nguonM[k]) nguonM[k] = src; };
  docs.forEach(function (x) {
    const d = x.d, q = d.mau_qtda || {}, ds = Array.isArray(d.danh_sach_mau) ? d.danh_sach_mau.map(String) : [];
    ds.forEach(function (k) { if (/^\d{1,2}$/.test(k)) them(k, x.src); });
    const lh = String(d.loai_ho_so || '').match(/^mau_(\d{2})_qtda$/); if (lh) them(lh[1], x.src);
    if (q.m01 && ds.indexOf('08') < 0 && String(d.loai_ho_so || '') !== 'mau_08_qtda') them('01', x.src);
    ['02', '03', '05', '06', '07'].forEach(function (k) { if (q['m' + k]) them(k, x.src); });
    if (Array.isArray(d.rows) && d.rows.length && (d.bo_mau || (d.doc_group === 'CHI_PHI' && /04\/QTDA|theo Gemini/.test(String(d.ten_mau || ''))))) them('04', x.src);
  });
  const ds = Object.keys(co).sort();
  dat('mau_qtda_co', ds.length ? ds.join(', ') : 'khong', ds.map(function (k) { return k + ': ' + nguonM[k]; }).join('; ').slice(0, 900) || 'tu_dong');
})();
// Mẫu 06/QTDA: giá trị còn lại của vật tư, vật liệu, thiết bị tồn đọng (code cộng từng dòng). Ghi "không có"/để trống thì 0.
// Không có Mẫu 06 thì không ghi (WF-C in [CẦN BỔ SUNG: Mẫu 06/QTDA]); đọc được mẫu nhưng không ra số thì không ghi số, chỉ ghi chú.
if (m06) {
  const d6 = (m06.dong || []).filter(function (r) { return r && has(r.ten); });
  const cong6 = d6.reduce(function (a, r) { return a + (Number(r.gia_tri_con_lai_vnd) || 0); }, 0);
  const canh6 = [];
  if (Number(m06.tong_gia_tri_vnd) && d6.length && cong6 !== Number(m06.tong_gia_tri_vnd)) canh6.push('Mau 06/QTDA: cong cac dong gia tri con lai ' + cong6 + ' khac dong tong ' + m06.tong_gia_tri_vnd);
  const thieuSo = d6.filter(function (r) { return !has(r.gia_tri_con_lai_vnd); });
  if (thieuSo.length) canh6.push('Mau 06/QTDA: ' + thieuSo.length + ' dong chua co gia tri con lai: ' + thieuSo.slice(0, 5).map(function (r) { return r.ten; }).join('; '));
  if (!d6.length && !m06.khong_co) canh6.push(m06.doc_duoc === false ? 'Mau 06/QTDA: khong doc duoc bang' : 'Mau 06/QTDA de trong (khong ghi "khong co"): coi nhu khong phat sinh');
  const docDuoc = m06.doc_duoc !== false || d6.length;
  if (docDuoc && (!d6.length || d6.length > thieuSo.length)) dat('vat_tu_ton_dong_vnd', String(d6.length ? cong6 : 0), 'Mau 06/QTDA (' + m06._src + ')');
  const nhom6 = function (n) { return d6.filter(function (r) { return r.nhom === n; }).reduce(function (a, r) { return a + (Number(r.gia_tri_con_lai_vnd) || 0); }, 0); };
  let n6 = d6.length;
  const j6 = function () { return JSON.stringify({ nguon: m06._src, khong_co: !d6.length, doc_duoc: !!docDuoc, tong_vnd: cong6, giao_tiep_nhan_vnd: nhom6('I'), xu_ly_vnd: nhom6('II'), cat_bot: d6.length - n6, ds: d6.slice(0, n6), canh_bao: canh6 }); };
  let s6 = j6(); while (s6.length > 45000 && n6 > 10) { n6 = Math.floor(n6 * 0.8); s6 = j6(); }
  dat('vat_tu_ton_dong_json', s6, 'Mau 06/QTDA');
}
Object.keys(tt).forEach(function (k) { if (itemKey(k) || String(cu[k] === undefined ? '' : cu[k]) === tt[k]) return; items.push({ json: { _dich: 'ttda', dossier_id: did, key: k, value: tt[k], nguon: nguon[k] } }); });
// Khóa Mẫu 06 cũ khi hồ sơ nay không còn đọc ra số Mẫu 06 (file bị xóa, đọc lại): xóa giá trị
['vat_tu_ton_dong_vnd', 'vat_tu_ton_dong_json'].forEach(function (k) { if (!has(tt[k]) && has(cu[k])) items.push({ json: { _dich: 'ttda', dossier_id: did, key: k, value: '', nguon: 'xoa: khong con so lieu Mau 06/QTDA' } }); });
return items;
