// Tổng hợp thông tin dự án từ hồ sơ CĐT đã bóc (Exact_Store) -> Thong_Tin_Du_An, Nguon_Von, Von_Theo_Nam
// Nguyên tắc (người dùng chốt 28/11/2026): mỗi lần chạy tính lại toàn bộ từ hồ sơ và ghi đè khóa có giá trị mới (chuyên viên rà soát, sửa tay trên file xuất, không sửa trong hệ thống);
// khóa lần này không tính được thì giữ giá trị cũ. Nguon_Von, Von_Theo_Nam: có Mẫu 01, 03 thì thay toàn bộ dòng cũ (xóa ở nhánh Xoa_*_Cu).
const did = $('Gop_Config').first().json.dossier_id;
const docRows = function (ten) { try { return $(ten).all().map(function (i) { return i.json; }).filter(function (r) { return r && String(r.dossier_id || '') === did; }); } catch (e) { return []; } };
const has = function (v) { return v !== null && v !== undefined && String(v).trim() !== ''; };
const ex = docRows('Doc_Exact_Store');
const nhomRef = {};
ex.forEach(function (r) { if (r.ref_id) { (nhomRef[r.ref_id] = nhomRef[r.ref_id] || []).push(r); } });
const docs = [];
Object.keys(nhomRef).forEach(function (ref) {
  const a = nhomRef[ref].sort(function (x, y) { return Number(x.chunk_no) - Number(y.chunk_no); });
  try { docs.push({ ref: ref, src: a[0].source_file, d: JSON.parse(a.map(function (x) { return String(x.payload_json || ''); }).join('')) }); } catch (e) { }
});
// Văn bản ghi địa danh (xã/phường) khác với dự án (CĐT nộp nhầm văn bản của dự án khác): không dùng để tổng hợp, cảnh báo chuyên viên
const xaCua = function (s) { const o = []; String(s || '').replace(/(?:[xX]ã|[pP]hường|[tT]hị trấn)\s+((?:\p{Lu}\p{Ll}*\s*){1,3})/gu, function (m, t) { o.push(t.trim().toLowerCase()); return m; }); return o; };
const ttCuSom = {}; docRows('Doc_TTDA_Cu').forEach(function (r) { if (r.key) ttCuSom[String(r.key)] = r; });
let xaDA = xaCua((ttCuSom.ten_du_an || {}).value);
docs.forEach(function (x) { if (/^(quyet_dinh_du_an|chu_truong|to_trinh)$/.test(String(x.d.loai_ho_so || ''))) xaDA = xaDA.concat(xaCua(x.d.trich_yeu), xaCua((x.d.thong_tin_du_an || {}).ten_du_an)); });
const khacDA = [];
if (xaDA.length) {
  for (let i = docs.length - 1; i >= 0; i--) {
    const x = docs[i];
    const xs = xaCua([x.d.trich_yeu, x.d.nghiem_thu && x.d.nghiem_thu.hang_muc, x.d.thong_tin_du_an && x.d.thong_tin_du_an.ten_du_an].join(' ; '));
    if (xs.length && !xs.some(function (v) { return xaDA.indexOf(v) >= 0; })) { khacDA.push({ ref: x.ref, src: x.src, xa: xs.filter(function (v, j, a) { return a.indexOf(v) === j; }).join(', ') }); docs.splice(i, 1); }
  }
}
const refKhacDA = {}; khacDA.forEach(function (v) { refKhacDA[v.ref] = 1; });
// Văn bản lựa chọn nhà thầu ghi giá theo đơn vị nghìn đồng (thường gặp ở kế hoạch lựa chọn nhà thầu) mà Gemini chép nguyên số: quy đổi ra đồng, cảnh báo
const canhDV = [];
(function () {
  let tm = 0;
  docs.forEach(function (x) { const t0 = x.d.thong_tin_du_an || {}; tm = Math.max(tm, Number(t0.tong_muc_dau_tu_vnd) || 0); });
  docRows('Doc_Raw_Chi_Phi_CDT').forEach(function (r) { tm = Math.max(tm, Number(r.tmdt_vnd) || 0, Number(r.approved_budget_vnd) || 0); });
  if (!(tm > 0)) return;
  docs.forEach(function (x) {
    const ds = (x.d.lcnt && Array.isArray(x.d.lcnt.goi_thau)) ? x.d.lcnt.goi_thau : [];
    const v = []; ds.forEach(function (g) { ['gia_goi_thau_vnd', 'gia_trung_thau_vnd'].forEach(function (f) { if (Number(g[f]) > 0) v.push(Number(g[f])); }); });
    if (!v.length) return;
    const mx = Math.max.apply(null, v), le = v.some(function (n) { return n % 1000 !== 0; });
    const tong = ds.reduce(function (a, g) { return a + (Number(g.gia_goi_thau_vnd) || Number(g.gia_trung_thau_vnd) || 0); }, 0);
    // nghìn đồng: có số lẻ dưới nghìn, số lớn nhất < 1% TMĐT nhưng nhân 1.000 vẫn không vượt quá 1,5 lần TMĐT
    if (!(le && mx < tm / 100 && tong * 1000 <= tm * 1.5)) return;
    ds.forEach(function (g) { ['gia_goi_thau_vnd', 'gia_trung_thau_vnd'].forEach(function (f) { if (Number(g[f]) > 0) g[f] = Number(g[f]) * 1000; }); });
    if (Number(x.d.gia_tri_vnd) > 0 && Number(x.d.gia_tri_vnd) < tm / 100) x.d.gia_tri_vnd = Number(x.d.gia_tri_vnd) * 1000;
    canhDV.push('DON VI NGHIN DONG: ' + (x.d.so_van_ban || x.src) + ' ghi gia goi thau theo nghin dong (vi du ' + mx + '); da nhan 1.000 de doi ra dong, chuyen vien kiem tra lai');
  });
})();
const ngay = function (s) { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[3]) + '/' + (+m[2]) + '/' + m[1] : (has(s) ? String(s) : ''); };
const theoNgay = function (a, b) { return String(a.d.ngay_van_ban || '').localeCompare(String(b.d.ngay_van_ban || '')); };
const loaiVB = function (x) { return String((x.d.phap_ly && x.d.phap_ly.loai_van_ban) || ''); };
// QĐ chỉ định thầu, kết quả/kế hoạch lựa chọn nhà thầu không phải QĐ phê duyệt dự án
const laLCNT = function (x) { return (x.d.lcnt && Array.isArray(x.d.lcnt.goi_thau) && x.d.lcnt.goi_thau.length > 0) || /ket_qua_lua_chon|ke_hoach/.test(loaiVB(x)) || /^(ket_qua_lcnt|ke_hoach_lcnt)$/.test(String(x.d.loai_ho_so || '')) || /lựa chọn nhà thầu|chỉ định thầu/i.test(String(x.d.trich_yeu || '')); };
const laDC = function (x) { return loaiVB(x) === 'dieu_chinh' || /điều chỉnh/i.test(String(x.d.trich_yeu || '')); };
// QĐ phê duyệt/điều chỉnh dự án: phải là quyết định (số có QĐ), không tính báo cáo NCKT, báo cáo thẩm định, QĐ duyệt nhiệm vụ khảo sát/chuẩn bị đầu tư
const laQD = function (x) { return /QĐ|QD/.test(String(x.d.so_van_ban || '')); };
const qdDA = docs.filter(function (x) { return x.d.thong_tin_du_an && (x.d.loai_ho_so === 'quyet_dinh_du_an' || /phe_duyet_du_an|dieu_chinh/.test(loaiVB(x))) && !laLCNT(x) && laQD(x) && !/nhiệm vụ|khảo sát|đề cương|chuẩn bị đầu tư|báo cáo (kết quả|thẩm định)/i.test(String(x.d.trich_yeu || '')); }).sort(theoNgay);
const chuTruong = docs.filter(function (x) { return x.d.loai_ho_so === 'chu_truong' || loaiVB(x) === 'chu_truong'; }).sort(theoNgay);
const toTrinh = docs.filter(function (x) { return x.d.loai_ho_so === 'to_trinh' || loaiVB(x) === 'to_trinh'; }).sort(theoNgay);
// Báo cáo kết quả kiểm tra công tác nghiệm thu không phải kiểm toán (điểm e khoản 1 Điều 20)
const kiemToan = docs.filter(function (x) { return x.d.doc_group === 'KIEM_TOAN' && !x.d.nghiem_thu && x.d.loai_ho_so !== 'nghiem_thu' && !/nghiệm thu/i.test(String(x.d.trich_yeu || '')); });
let m01 = null, m02 = null, m03 = null, m07raw = null, m05 = null;
docs.forEach(function (x) {
  const q = x.d.mau_qtda || {};
  if (!m01 && (q.m01 || x.d.mau_01)) m01 = Object.assign({ _src: x.src }, q.m01 || x.d.mau_01);
  if (!m02 && (q.m02 || x.d.mau_02)) m02 = Object.assign({ _src: x.src }, q.m02 || x.d.mau_02);
  if (!m03 && (q.m03 || x.d.mau_03)) m03 = Object.assign({ _src: x.src }, q.m03 || x.d.mau_03);
  if (!m07raw && (q.m07 || x.d.mau_07)) m07raw = Object.assign({ _src: x.src }, q.m07 || x.d.mau_07);
  if (!m05 && (q.m05 || x.d.mau_05)) m05 = Object.assign({ _src: x.src }, q.m05 || x.d.mau_05);
});
const vb = function (x) { return (x.d.so_van_ban || '[số?]') + ' ngày ' + (ngay(x.d.ngay_van_ban) || '[ngày?]') + ' của ' + (x.d.co_quan_ban_hanh || '[cơ quan?]'); };
const tt = {};
const nguon = {};
// Giá trị còn chỗ trống ([số?], [ngày?]...) là giá trị yếu: chỉ dùng khi cuối cùng không có giá trị đầy đủ nào (kể cả giá trị cũ, dẫn chiếu)
const yeu = {};
const dat = function (k, v, src) { if (!has(v) || has(tt[k])) return; if (/\[(số|ngày|cơ quan|đơn vị)\?\]/.test(String(v))) { if (!yeu[k]) yeu[k] = { v: String(v), src: src }; return; } tt[k] = String(v); nguon[k] = src; };
// Thông tin chung: ưu tiên quyết định điều chỉnh mới nhất, thiếu thì lấy quyết định gốc, rồi chủ trương
const ttTheoThuTu = qdDA.slice().reverse().concat(chuTruong.slice().reverse()).filter(function (x) { return x.d.thong_tin_du_an; });
['ten_du_an', 'chu_dau_tu', 'dia_diem', 'hinh_thuc_dau_tu', 'noi_dung_quy_mo', 'thoi_gian_thuc_hien'].forEach(function (k) {
  // Gemini đôi khi trả khóa "diem" thay cho "dia_diem"
  ttTheoThuTu.forEach(function (x) { const t0 = x.d.thong_tin_du_an; dat(k, t0[k] || (k === 'dia_diem' ? (t0.diem || t0.diadiem || t0.dia_diem_xay_dung) : null), x.ref); });
});
// Hình thức đầu tư không ghi riêng trong quyết định: lấy theo đầu tên dự án (Xây dựng mới, Cải tạo, Nâng cấp, Mở rộng, Sửa chữa), chuyên viên kiểm tra
if (!has(tt.hinh_thuc_dau_tu) && has(tt.ten_du_an)) { const mh = String(tt.ten_du_an).match(/^\s*(xây dựng mới|đầu tư xây dựng mới|cải tạo(?:,?\s*(?:và\s*)?(?:nâng cấp|mở rộng|sửa chữa))*|nâng cấp(?:,?\s*(?:và\s*)?(?:mở rộng|cải tạo|sửa chữa))*|mở rộng|sửa chữa(?:,?\s*(?:và\s*)?(?:nâng cấp|cải tạo))*|mua sắm|đầu tư mua sắm)/i); if (mh) { tt.hinh_thuc_dau_tu = mh[1].charAt(0).toUpperCase() + mh[1].slice(1).toLowerCase() + ' [CẦN KIỂM TRA]'; nguon.hinh_thuc_dau_tu = 'suy tu ten du an'; } }
ttTheoThuTu.forEach(function (x) {
  const n = String(x.d.thong_tin_du_an.nhom_du_an || '').toUpperCase().replace(/NHÓM|NHOM/g, '').trim();
  if (/^[ABC]$/.test(n)) dat('nhom_du_an', 'Nhóm ' + n, x.ref);
});
if (qdDA.length) {
  const goc = qdDA.filter(function (x) { return !laDC(x); })[0] || qdDA[0];
  dat('qd_phe_duyet_du_an', vb(goc), goc.ref);
  const dcs = qdDA.filter(function (x) { return x !== goc && laDC(x); });
  if (dcs.length) dat('qd_dieu_chinh_du_an', dcs.map(vb).join('; Quyết định số '), dcs[dcs.length - 1].ref);
  const cq = String(goc.d.co_quan_ban_hanh || '').toLowerCase();
  // Cấp quản lý suy từ cơ quan phê duyệt dự án (QĐ 2475/QĐ-UBND ủy quyền cho dự án nhóm C cấp tỉnh)
  if (/tỉnh|sở |ban quản lý dự án.*tỉnh/.test(cq)) dat('cap_quan_ly', 'tinh', goc.ref);
  else if (/xã|phường|đặc khu/.test(cq)) dat('cap_quan_ly', 'xa', goc.ref);
}
// Chủ trương đầu tư: văn bản gốc là Nghị quyết/Quyết định (số có NQ hoặc QĐ); hồ sơ chỉ có công văn (triển khai, ý kiến) thì lấy NQ/QĐ chủ trương được các văn bản khác dẫn chiếu nhiều nhất
(function () {
  const laCT = function (so, ty) { return /NQ|QĐ|QD/.test(String(so || '')) && !/kế hoạch đầu tư|trung hạn|hội đồng|triển khai|thành lập/i.test(String(ty || '')); };
  const goc = chuTruong.filter(function (x) { return laCT(x.d.so_van_ban, x.d.trich_yeu); });
  if (goc.length) { const c = goc[goc.length - 1]; dat('qd_chu_truong', (/NQ/i.test(String(c.d.so_van_ban)) ? 'Nghị quyết số ' : 'Quyết định số ') + vb(c) + ' phê duyệt chủ trương đầu tư dự án', c.ref); return; }
  const dem = {};
  docs.forEach(function (x) { (Array.isArray(x.d.van_ban_dan_chieu) ? x.d.van_ban_dan_chieu : []).forEach(function (v) {
    if (!v || !v.so_ky_hieu || !/chủ trương/i.test(String(v.trich_yeu || '')) || !laCT(v.so_ky_hieu, v.trich_yeu)) return;
    const k = String(v.so_ky_hieu).toUpperCase().replace(/\s+/g, '');
    const o = dem[k] = dem[k] || { v: v, n: 0, tu: [] }; o.n++; if (o.tu.length < 3) o.tu.push(x.d.so_van_ban || x.src);
    if (!o.v.ngay && v.ngay) o.v = v;
  }); });
  const ds = Object.keys(dem).map(function (k) { return dem[k]; }).sort(function (a, b) { return b.n - a.n; });
  if (ds.length) {
    const v = ds[0].v, so = String(v.so_ky_hieu).trim();
    const cq = v.co_quan_ban_hanh || (/NQ-HĐND/i.test(so) ? 'HĐND tỉnh' : (/UBND/i.test(so) ? 'UBND tỉnh' : ''));
    dat('qd_chu_truong', (/NQ/i.test(so) ? 'Nghị quyết số ' : 'Quyết định số ') + so + (v.ngay ? ' ngày ' + ngay(v.ngay) : '') + (cq ? ' của ' + cq : '') + ' phê duyệt chủ trương đầu tư dự án', 'dan_chieu: ' + ds[0].n + ' van ban (' + ds[0].tu.join('; ') + ')');
    return;
  }
  if (chuTruong.length) { const c = chuTruong[chuTruong.length - 1]; dat('qd_chu_truong', vb(c) + ' [CẦN KIỂM TRA: chưa thấy nghị quyết/quyết định chủ trương đầu tư]', c.ref); }
})();
if (toTrinh.length) {
  const t = toTrinh[toTrinh.length - 1];
  const tr = t.d.to_trinh || {};
  dat('to_trinh', (tr.so || t.d.so_van_ban || '[số?]') + ' ngày ' + ngay(tr.ngay || t.d.ngay_van_ban) + ' của ' + (tr.don_vi_trinh || t.d.co_quan_ban_hanh || '[đơn vị?]'), t.ref);
  dat('ngay_nop_ho_so', String(tr.ngay || t.d.ngay_van_ban || ''), t.ref);
}
// Hoàn thành: biên bản nghiệm thu hoàn thành đưa vào sử dụng; không có thì nghiệm thu hoàn thành kỹ thuật/hạng mục (cần kiểm tra)
const ngayDu = function (v) { return /^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : ''; };
const ntLoai = function (x) { return String((x.d.nghiem_thu && x.d.nghiem_thu.loai_nghiem_thu) || ''); };
const ntDs = function (loais) { return docs.filter(function (x) { return x.d.nghiem_thu && loais.indexOf(ntLoai(x)) >= 0; }).map(function (x) { return { ref: x.ref, src: x.src, n: ngayDu(x.d.nghiem_thu.ngay_nghiem_thu || x.d.ngay_van_ban), u: (x.d.uncertain_fields || []).indexOf('ngay_nghiem_thu') >= 0 }; }).filter(function (o) { return o.n; }).sort(function (a, b) { return a.n.localeCompare(b.n); }); };
// Khởi công: biên bản/thông báo khởi công; không có thì ngày hợp đồng thi công xây dựng sớm nhất (không tính hợp đồng tư vấn)
const kc = docs.filter(function (x) { return x.d.khoi_cong && ngayDu(x.d.khoi_cong.ngay_khoi_cong); }).map(function (x) { return { ref: x.ref, n: ngayDu(x.d.khoi_cong.ngay_khoi_cong) }; }).sort(function (a, b) { return a.n.localeCompare(b.n); });
let kcN = kc.length ? kc[0].n : '';
if (kc.length) dat('khoi_cong', ngay(kc[0].n), kc[0].ref);
else {
  const hdTC = docs.filter(function (x) { const t = String(x.d.hop_dong && x.d.hop_dong.ten_goi_thau || '') + ' ' + String(x.d.trich_yeu || ''); return x.d.hop_dong && !x.d.hop_dong.la_phu_luc && /thi công|xây lắp|lắp đặt thiết bị|cung cấp.*thiết bị/i.test(t) && !/tư vấn|giám sát|thiết kế|khảo sát|bảo hiểm|quản lý dự án|thẩm tra|thẩm định/i.test(t); })
    .map(function (x) { return { ref: x.ref, n: ngayDu(x.d.hop_dong.ngay_hop_dong || x.d.ngay_van_ban) }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return a.n.localeCompare(b.n); });
  // Dự án không có cấu phần xây dựng (chi phí xây dựng theo Mẫu 01 bằng 0, không có biên bản khởi công): lấy ngày QĐ phê duyệt dự án như cách Sở đã làm (dự án Đài PTTH)
  const coXD = m01 && Array.isArray(m01.chi_phi) ? m01.chi_phi.some(function (c) { return /xây dựng|xây lắp/i.test(String(c.ten || '')) && !/tư vấn/i.test(String(c.ten || '')) && (Number(c.tmdt_vnd) > 0 || Number(c.de_nghi_vnd) > 0); }) : true;
  const qdGoc = qdDA.filter(function (x) { return !laDC(x); })[0] || qdDA[0];
  if (!coXD && qdGoc && ngayDu(qdGoc.d.ngay_van_ban)) { kcN = ngayDu(qdGoc.d.ngay_van_ban); dat('khoi_cong', ngay(kcN) + ' [CẦN KIỂM TRA: dự án không có cấu phần xây dựng, không có biên bản khởi công; lấy theo ngày quyết định phê duyệt dự án ' + (qdGoc.d.so_van_ban || '') + ']', qdGoc.ref); }
  else if (hdTC.length) { kcN = hdTC[0].n; dat('khoi_cong', ngay(hdTC[0].n) + ' [CẦN KIỂM TRA: chưa thấy biên bản khởi công, lấy theo ngày hợp đồng thi công]', hdTC[0].ref); }
}
// Hoàn thành: biên bản nghiệm thu hoàn thành đưa vào sử dụng; không có thì nghiệm thu hoàn thành kỹ thuật/hạng mục (cần kiểm tra).
// Bỏ ngày sớm hơn khởi công hoặc ngày Gemini đánh dấu không chắc (văn bản không ghi ngày, mô hình tự điền) và cảnh báo
const canhHT = [], refBoHT = {};
const htHopLe = function (o) {
  if (o.u || (kcN && o.n < kcN)) { refBoHT[o.ref] = 1; canhHT.push('NGAY HOAN THANH KHONG DUNG DUOC: ' + (o.src || o.ref) + ' ghi ngay nghiem thu ' + o.n + (o.u ? ' (mo hinh khong chac, van ban co the khong ghi ngay)' : '') + (kcN && o.n < kcN ? ' som hon ngay khoi cong ' + kcN : '') + '; chuyen vien kiem tra va nhap ngay_hoan_thanh'); return false; }
  return true;
};
// Ưu tiên ngày đưa vào sử dụng do chủ đầu tư kê khai ở Mẫu 05/QTDA (ngày muộn nhất trong danh mục tài sản)
const ngM05 = (m05 && Array.isArray(m05.tai_san) ? m05.tai_san : []).map(function (a) { return ngayDu(a && a.ngay_su_dung); }).filter(Boolean).sort();
if (ngM05.length) { const n5 = ngM05[ngM05.length - 1]; if (!(kcN && n5 < kcN)) { dat('hoan_thanh', ngay(n5), 'Mau 05/QTDA'); dat('ngay_hoan_thanh', n5, 'Mau 05/QTDA'); } }
let ht = ntDs(['hoan_thanh_dua_vao_su_dung']).filter(htHopLe), htGhi = '';
if (!ht.length) { ht = ntDs(['hoan_thanh_ky_thuat', 'hang_muc_thiet_bi']).filter(htHopLe); if (ht.length) htGhi = ' [CẦN KIỂM TRA: chưa thấy biên bản nghiệm thu hoàn thành đưa vào sử dụng, lấy theo nghiệm thu hoàn thành kỹ thuật/hạng mục]'; }
if (ht.length) { const h = ht[ht.length - 1]; dat('hoan_thanh', ngay(h.n) + htGhi, h.ref); dat('ngay_hoan_thanh', h.n, h.ref); }
// Đơn vị tiếp nhận, quản lý sử dụng tài sản: Mẫu 05/QTDA (TT 73/2026/TT-BTC); không có thì biên bản nghiệm thu/bàn giao đưa vào sử dụng, rồi QĐ phê duyệt dự án/chủ trương
if (m05 && Array.isArray(m05.tai_san)) {
  const ts = m05.tai_san.filter(function (a) { return a && has(a.ten); });
  const dvs = ts.map(function (a) { return String(a.don_vi_tiep_nhan || '').trim(); }).filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; });
  const tong = Number(m05.tong_nguyen_gia_vnd) || ts.reduce(function (a, b) { return a + (Number(b.nguyen_gia_vnd) || 0); }, 0);
  const canhTS = [];
  const sCong = ts.reduce(function (a, b) { return a + (Number(b.nguyen_gia_vnd) || 0); }, 0);
  if (Number(m05.tong_nguyen_gia_vnd) && sCong !== Number(m05.tong_nguyen_gia_vnd)) canhTS.push('Mau 05/QTDA: cong cac dong tai san ' + sCong + ' khac dong tong ' + m05.tong_nguyen_gia_vnd);
  if (m01 && Number(m01.gia_tri_tai_san_vnd) && tong !== Number(m01.gia_tri_tai_san_vnd)) canhTS.push('Mau 05/QTDA: tong nguyen gia ' + tong + ' khac gia tri tai san hinh thanh tai muc IV Mau 01/QTDA ' + m01.gia_tri_tai_san_vnd);
  if (dvs.length > 1) canhTS.push('Mau 05/QTDA ghi ' + dvs.length + ' don vi tiep nhan: ' + dvs.join('; '));
  if (dvs.length) dat('don_vi_tiep_nhan', dvs.join('; '), 'Mau 05/QTDA');
  // ô Google Sheets tối đa 50.000 ký tự: danh sách dài thì cắt bớt, cảnh báo
  let nTS = ts.length;
  const tsJson = function () { return JSON.stringify({ nguon: m05._src, tong_nguyen_gia_vnd: tong, don_vi: dvs, cat_bot: nTS < ts.length ? ts.length - nTS : 0, ds: ts.slice(0, nTS).map(function (a) { return { ten: a.ten, nhom: a.nhom || '', ngan_han: !!a.ngan_han, dvt: a.dvt || '', so_luong: a.so_luong, don_gia_vnd: a.don_gia_vnd || null, nguyen_gia_vnd: a.nguyen_gia_vnd, ngay_su_dung: a.ngay_su_dung || '', don_vi_tiep_nhan: a.don_vi_tiep_nhan || '' }; }), canh_bao: canhTS }); };
  let sTS = tsJson(); while (sTS.length > 45000 && nTS > 10) { nTS = Math.floor(nTS * 0.8); sTS = tsJson(); }
  if (nTS < ts.length) canhTS.push('Mau 05/QTDA co ' + ts.length + ' tai san, chi luu ' + nTS + ' dong dau (gioi han o Google Sheets); phu luc tai san lap tu file Mau 05');
  dat('tai_san_json', tsJson(), 'Mau 05/QTDA');
}
(function () {
  const nt = docs.filter(function (x) { return x.d.nghiem_thu && has(x.d.nghiem_thu.don_vi_tiep_nhan); }).sort(function (a, b) { return (ntLoai(a) === 'hoan_thanh_dua_vao_su_dung' ? 0 : 1) - (ntLoai(b) === 'hoan_thanh_dua_vao_su_dung' ? 0 : 1) || theoNgay(b, a); });
  if (nt.length) { dat('don_vi_tiep_nhan', nt[0].d.nghiem_thu.don_vi_tiep_nhan, nt[0].ref); return; }
  const qd = ttTheoThuTu.filter(function (x) { return has(x.d.thong_tin_du_an.don_vi_quan_ly_su_dung); })[0];
  if (qd) dat('don_vi_tiep_nhan', qd.d.thong_tin_du_an.don_vi_quan_ly_su_dung, qd.ref);
})();
dat('co_kiem_toan', kiemToan.length ? 'co' : 'khong', kiemToan.length ? kiemToan[0].ref : 'tu_dong');
// Kết luận thanh tra, Kiểm toán nhà nước (không tính kiểm toán độc lập): căn cứ trong báo cáo, quyết định
(function () {
  const tt0 = kiemToan.filter(function (x) { return /thanh tra|kiểm toán nhà nước|KTNN/i.test(String(x.d.trich_yeu || '') + ' ' + String(x.d.co_quan_ban_hanh || '') + ' ' + String((x.d.kiem_toan || {}).don_vi_kiem_toan || '')); }).sort(theoNgay);
  if (tt0.length) { const x = tt0[tt0.length - 1]; dat('ket_luan_thanh_tra', (/thanh tra/i.test(String(x.d.trich_yeu || '') + String(x.d.co_quan_ban_hanh || '')) ? 'Kết luận thanh tra số ' : 'Báo cáo kiểm toán số ') + vb(x), x.ref); }
})();
if (m01) {
  dat('ckt_bat_kha_khang_vnd', m01.ckt_bat_kha_khang_vnd, 'Mau 01/QTDA');
  dat('ckt_khong_tao_ts_vnd', m01.ckt_khong_tao_ts_vnd, 'Mau 01/QTDA');
}
if (m03 && m03.luy_ke) { dat('da_giai_ngan_vnd', m03.luy_ke.da_giai_ngan_vnd, 'Mau 03/QTDA'); dat('tam_ung_vnd', m03.luy_ke.tam_ung_vnd, 'Mau 03/QTDA'); }
else if (m01) dat('da_giai_ngan_vnd', m01.tong_giai_ngan_vnd, 'Mau 01/QTDA');
// ---- Giá trúng thầu và số đã thanh toán theo từng dòng chi phí (Phụ lục 02 cột 4 và cột 9) ----
// Giá trúng thầu (cột 4, quy tắc ngày 12/12/2026 thay quy tắc ngày 02/12/2026): giá theo QĐ KQLCNT/chỉ định thầu (không có QĐ thì giá hợp đồng đầu tiên của gói); giá hợp đồng sau phụ lục cuối cùng ghi riêng (hdc) để WF-B đối chiếu giá trị đề nghị quyết toán.
// Đã thanh toán: theo Mẫu 07/QTDA (số vốn đã giải ngân từng hợp đồng). Công nợ từng dòng = giá trị thẩm tra - đã thanh toán (WF-B, WF-C tính).
const boDau = function (s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); };
const VIET_TAT = [[/\bktkt\b/g, 'kinh tế kỹ thuật'], [/\bhsmt\b/g, 'hồ sơ mời thầu'], [/\bhsdt\b/g, 'hồ sơ dự thầu'], [/\bđg\b/g, 'đánh giá'], [/\bkqlcnt\b/g, 'kết quả lựa chọn nhà thầu'], [/\bkq\b/g, 'kết quả'], [/\blcnt\b/g, 'lựa chọn nhà thầu'], [/\btkbvtc\b/g, 'thiết kế bản vẽ thi công'], [/\bbvtc\b/g, 'bản vẽ thi công'], [/\btvgs\b/g, 'tư vấn giám sát'], [/\bđtxd\b/g, 'đầu tư xây dựng'], [/\bxd\b/g, 'xây dựng'], [/\btb\b/g, 'thiết bị']];
const CUM = ['thiết kế', 'thiết bị', 'xây dựng', 'thi công', 'dự toán', 'khả thi', 'chủ trương'];
const DUNG = { chi: 1, 'phí': 1, 'gói': 1, 'thầu': 1, 'số': 1, 'các': 1, 'và': 1, cho: 1, 'của': 1, theo: 1, 'hạng': 1, 'mục': 1, 'tư': 1, 'vấn': 1, 'đơn': 1, 'vị': 1, 'công': 1, 'trình': 1, 'dự': 1, 'án': 1, giai: 1, 'đoạn': 1, 'trong': 1, 'thời': 1, gian: 1, 'phục': 1, 'vụ': 1 };
const tuGoc = function (s) {
  let t = boDau(s).replace(/gói(?:\s*thầu)?\s*(?:số)?\s*0*\d+/g, ' ');
  VIET_TAT.forEach(function (p) { t = t.replace(p[0], p[1]); });
  // cụm từ ghép tính là một từ: chữ "thiết" của "thiết kế" không trùng "thiết" của "thiết bị" (người dùng chốt 08/12/2026); "xây lắp" là "xây dựng"
  t = t.split('xây lắp').join('xây dựng');
  CUM.forEach(function (c) { t = t.split(c).join(c.replace(/ /g, '')); });
  const o = {}; t.split(/[^0-9a-zà-ỹđ]+/i).forEach(function (w) { if (w.length >= 2 && !DUNG[w] && !/^\d+$/.test(w)) o[w] = 1; });
  return Object.keys(o);
};
// Tên gói, hợp đồng thường lặp nguyên tên dự án ("... thuộc dự án Đầu tư, mua sắm hệ thống thiết bị..."): bỏ các từ của tên dự án khi so (còn lại rỗng thì giữ nguyên)
const TU_DA = {}; tuGoc(tt.ten_du_an || '').forEach(function (w) { TU_DA[w] = 1; });
// Chỉ bỏ khi tên lặp lại tên dự án (từ 4 từ trùng trở lên): "Thi công xây dựng" (Mẫu 07) giữ chữ "xây dựng" để ghép với "Xây dựng và thiết bị" (TEST-DS05, 30/11/2026)
const tu = function (s) { const t = tuGoc(s); const r = t.filter(function (w) { return !TU_DA[w]; }); return r.length ? r : t; };
const lapTenDA = function (s) { const t = tuGoc(s); return t.filter(function (w) { return TU_DA[w]; }).length >= 4; };
// So hai tên: chỉ bỏ từ của tên dự án ở CẢ HAI bên khi một bên lặp lại tên dự án; không thì giữ nguyên cả hai
const tu2 = function (a, b) { return lapTenDA(a) || lapTenDA(b) ? [tu(a), tu(b)] : [tuGoc(a), tuGoc(b)]; };
// Việc chính của gói/khoản mục (lập, thẩm tra, thẩm định, giám sát...): hai bên cùng có thì phải trùng, tránh ghép "lập BCKTKT" với "thẩm định BCKTKT"
const VIEC = ['lập', 'thẩm tra', 'thẩm định', 'giám sát', 'khảo sát', 'kiểm định', 'kiểm toán', 'kiểm tra', 'bảo hiểm', 'thi công', 'cung cấp', 'quản lý'];
const viec = function (s) { const t = boDau(s).replace(/hsmt|hsdt/g, ' '); return VIEC.filter(function (v) { return t.indexOf(v) >= 0; }); };
// Tính chất công việc (người dùng chốt 08/12/2026): xác định gói thầu/khoản mục là TƯ VẤN hay thi công TRƯỚC, rồi mới xét đối tượng và giai đoạn.
// Việc tư vấn và đối tượng: thẩm định giá (thẩm định giá thiết bị); thẩm tra, lập (chủ trương đầu tư, báo cáo nghiên cứu tiền khả thi, nghiên cứu khả thi,
// kinh tế - kỹ thuật, thiết kế bản vẽ thi công và dự toán hoặc chỉ dự toán); thiết kế (= lập thiết kế bản vẽ thi công và dự toán); giám sát (thi công xây dựng,
// lắp đặt thiết bị, theo từng gói); khảo sát (địa chất, địa hình; phục vụ chủ trương/tiền khả thi, phục vụ KTKT/khả thi, phục vụ thiết kế bản vẽ thi công);
// đấu thầu (lập HSMT/HSYC, đánh giá HSDT/HSĐX, thẩm định HSMT/HSYC, kết quả lựa chọn nhà thầu: đối tượng là gói thầu được lựa chọn nhà thầu).
// Gói tư vấn chỉ ghép với dòng chi phí cùng việc, cùng đối tượng, cùng giai đoạn; chữ "thiết bị", "xây dựng" trong tên gói tư vấn không làm gói thành thiết bị, xây dựng.
let timTenGoiNhac = null; // gán sau khi có danh sách gói thầu: tên gói được nhắc "gói thầu XL01"
const RE_DT = /đấu thầu|lựa chọn nhà thầu|hồ sơ (mời thầu|yêu cầu|dự thầu|đề xuất)|(^|[^a-zà-ỹđ])hs(mt|yc|dt|đx|dx)/;
const VIEC_TV = [['tham_tra', /thẩm tra/], ['giam_sat', /giám sát/], ['khao_sat', /khảo sát/], ['kiem_dinh', /kiểm định/], ['lap', /(^|[^a-zà-ỹđ])lập(?![a-zà-ỹđ])|thiết kế/]];
const giaiDoan = function (t) {
  if (/tiền khả thi/.test(t)) return 'tien_kha_thi';
  // thiết kế cơ sở lập trong báo cáo nghiên cứu khả thi: cùng giai đoạn khả thi, không phải thiết kế bản vẽ thi công (người dùng chốt 14/12/2026)
  if (/khả thi|bcnckt|thiết kế cơ sở|tkcs/.test(t)) return 'kha_thi';
  if (/kinh tế[\s\-–]*kỹ thuật|ktkt/.test(t)) return 'ktkt';
  if (/thiết kế|bản vẽ thi công|bvtc/.test(t)) return 'tkbvtc';
  if (/dự toán/.test(t)) return 'du_toan';
  if (/chủ trương/.test(t)) return 'chu_truong';
  return null;
};
const doiTuong = function (t) { const u = t.replace(/bản vẽ thi công|bvtc/g, ' '); const o = []; if (/khảo sát/.test(u)) o.push('ks'); if (/thiết bị/.test(u)) o.push('tb'); if (/xây dựng|xây lắp|thi công/.test(u)) o.push('xd'); if (/quản lý dự án|qlda/.test(u)) o.push('qlda'); return o; };
const tinhChat = function (s, sau) {
  const n = boDau(s).replace(/\btkbvtc\b/g, 'thiết kế bản vẽ thi công').replace(/\bbcktkt\b|\bbc ktkt\b/g, 'báo cáo kinh tế kỹ thuật').replace(/\bqlda\b/g, 'quản lý dự án').replace(/\btvgs\b/g, 'tư vấn giám sát').replace(/độc lập|thành lập|xác lập/g, ' ');
  let v = null, t = n;
  if (RE_DT.test(n)) { v = 'dau_thau'; t = n.replace(new RegExp(RE_DT.source, 'g'), ' ').replace(/tư vấn|(^|[^a-zà-ỹđ])lập(?![a-zà-ỹđ])|đánh giá|thẩm định|kết quả|phê duyệt/g, ' '); }
  else if (/thẩm định giá/.test(n)) v = 'tham_dinh_gia';
  else { let vt = 1e9; VIEC_TV.forEach(function (p) { const m = n.match(p[1]); if (m && m.index < vt) { vt = m.index; v = p[0]; } }); }
  // gói gồm nhiều việc ("khảo sát địa chất, lập thiết kế bản vẽ thi công và dự toán"): ghi đủ các việc
  const vs = v && v !== 'dau_thau' && v !== 'tham_dinh_gia' ? VIEC_TV.filter(function (p) { return p[1].test(n); }).map(function (p) { return p[0]; }).sort() : (v ? [v] : []);
  const o = { viec: v, vs: vs, tv: !!v || (/tư vấn/.test(n) && !/quản lý dự án/.test(n)), gd: giaiDoan(t), dt: doiTuong(t), ks: /địa chất/.test(t) ? 'dia_chat' : (/địa hình/.test(t) ? 'dia_hinh' : null) };
  if (v === 'dau_thau') {
    // đối tượng của việc đấu thầu: gói thầu được lựa chọn nhà thầu (theo phần tên còn lại, hoặc tên của gói được nhắc "gói thầu XL01")
    const con = t.replace(/gói(\s*thầu)?\s*(số)?\s*:?\s*[a-zđ]{0,4}\s*-?\s*\d{1,3}/g, ' ');
    let ob = tinhChat(con, true);
    if (!ob.viec && !ob.dt.length && !sau && timTenGoiNhac) { const tg = timTenGoiNhac(n); if (tg) ob = tinhChat(tg, true); }
    o.ob = ob.viec || ob.dt.length ? ob : null; o.gd = null; o.dt = []; o.ks = null;
  }
  return o;
};
// hai giai đoạn được coi là một: thiết kế bản vẽ thi công và dự toán; khảo sát phục vụ chủ trương hoặc tiền khả thi; khảo sát phục vụ KTKT hoặc khả thi
const cungGD = function (a, b, v) { if (a === b) return true; const n = [a, b].sort().join(','); if (n === 'du_toan,tkbvtc') return true; if (v === 'khao_sat' && (n === 'chu_truong,tien_kha_thi' || n === 'kha_thi,ktkt')) return true; return false; };
const hopTC = function (P, R, boOb) {
  if (!P.viec) return true;
  // cùng việc chính, hoặc cùng một bộ nhiều việc
  if (R.viec !== P.viec && !(P.vs.length > 1 && P.vs.join() === R.vs.join())) return false;
  if (P.viec === 'dau_thau') { if (boOb) return true; const a = P.ob, b = R.ob; if (!a) return true; if (!b) return false; if (a.viec || b.viec) return a.viec === b.viec && (!a.gd || !b.gd || cungGD(a.gd, b.gd, a.viec)); if (a.dt.indexOf('qlda') >= 0 || b.dt.indexOf('qlda') >= 0) return a.dt.indexOf('qlda') >= 0 && b.dt.indexOf('qlda') >= 0; return a.dt.some(function (x) { return b.dt.indexOf(x) >= 0; }); }
  if (P.gd && R.gd && !cungGD(P.gd, R.gd, P.viec)) return false;
  if (P.ks && R.ks && P.ks !== R.ks) return false;
  // giám sát, lập... công tác khảo sát là đối tượng riêng (giám sát khảo sát khác giám sát thi công)
  if ((P.dt.indexOf('ks') >= 0) !== (R.dt.indexOf('ks') >= 0)) return false;
  if (P.dt.length && R.dt.length && !P.dt.some(function (x) { return R.dt.indexOf(x) >= 0; })) return false;
  return true;
};
const giong = function (a, b) {
  const va = viec(a), vb = viec(b);
  if (va.length && vb.length && !va.some(function (v) { return vb.indexOf(v) >= 0; })) return 0;
  // không đếm từ chỉ việc chính (đã xét ở trên): "Thẩm định giá thiết bị" không giống "Lệ phí thẩm định BCNCKT"
  const TU_VIEC = { 'lập': 1, 'thẩm': 1, 'tra': 1, 'định': 1, 'giám': 1, 'sát': 1, 'khảo': 1, 'kiểm': 1, 'toán': 1, 'bảo': 1, 'hiểm': 1, 'thi': 1, 'cung': 1, 'cấp': 1, 'quản': 1, 'lý': 1 };
  const bo = function (x) { const r = x.filter(function (w) { return !TU_VIEC[w]; }); return r.length ? r : x; };
  // tên chỉ gồm từ chỉ việc ("Bảo hiểm", "Giám sát"): giữ từ chỉ việc ở CẢ HAI bên, không thì tên ngắn không bao giờ khớp tên gói dài (người dùng chốt 14/12/2026)
  const T2 = tu2(a, b), chiViec = function (x) { return x.length && !x.some(function (w) { return !TU_VIEC[w]; }); };
  const giu = chiViec(T2[0]) || chiViec(T2[1]), A = giu ? T2[0] : bo(T2[0]), B = giu ? T2[1] : bo(T2[1]); if (!A.length || !B.length) return 0; let n = 0; A.forEach(function (w) { if (B.indexOf(w) >= 0) n++; }); return n / Math.min(A.length, B.length);
};
// Giống theo hai chiều (Dice): dùng để chọn dòng/gói giống nhất
const giongDX = function (a, b) { const va = viec(a), vb = viec(b); if (va.length && vb.length && !va.some(function (v) { return vb.indexOf(v) >= 0; })) return 0; const T2 = tu2(a, b), A = T2[0], B = T2[1]; if (!A.length || !B.length) return 0; let n = 0; A.forEach(function (w) { if (B.indexOf(w) >= 0) n++; }); return 2 * n / (A.length + B.length); };
// Số gói chỉ tính khi tên BẮT ĐẦU bằng "Gói (thầu) số N" (tránh "... đánh giá HSDT gói thầu số 01")
const soGoi = function (s) { const m = boDau(s).match(/^\W*gói(?:\s*thầu)?\s*(?:số)?\s*0*(\d+)/); return m ? +m[1] : null; };
const catOf = function (name) {
  const n = boDau(name); if (!n) return null;
  if (/dự phòng/.test(n)) return 'DP';
  // tính chất tư vấn xét trước (người dùng chốt 08/12/2026); lệ phí thẩm định, chi phí thẩm tra phê duyệt quyết toán là chi phí khác
  if (!/^(lệ\s+)?phí(\s|$)|quyết toán|kiểm toán|bảo hiểm/.test(n) && tinhChat(n).viec) return 'TV';
  if (/quản lý dự án|qlda/.test(n)) return 'QLDA'; if (/tư vấn/.test(n)) return 'TV';
  if (/bồi thường|tái định cư|giải phóng mặt bằng|gpmb/.test(n)) return 'BT'; if (/xây dựng và thiết bị|xây lắp/.test(n)) return 'XD'; if (/thiết bị/.test(n)) return 'TB'; if (/xây dựng|xây lắp/.test(n)) return 'XD'; if (/khác/.test(n)) return 'KHAC';
  return null;
};
const khoaDong = function (r) { return String(r.parent_code || '') + '|' + String(r.code || '') + '|' + String(r.name || '').slice(0, 40); };
const pb = { rows: {}, goi: [], canh_bao: [], cc: [] };
// Bảng chi phí: file nhóm CHI_PHI hoặc bộ mẫu biểu QTDA nằm trong tờ trình (bo_mau), ưu tiên bộ mẫu biểu
const cpDoc = docs.filter(function (x) { return (x.d.doc_group === 'CHI_PHI' || x.d.bo_mau) && Array.isArray(x.d.rows) && x.d.rows.length; }).sort(function (a, b) { return (b.d.bo_mau ? 1 : 0) - (a.d.bo_mau ? 1 : 0); }).sort(function (a, b) { return b.d.rows.length - a.d.rows.length; })[0];
if (cpDoc) {
  const all = cpDoc.d.rows;
  const laTong = function (r) { return /^t(ổ|o)ng/i.test(String(r.name || '').trim()); };
  const nhomTen = {}; all.forEach(function (r) { if (r.is_summary_group && !laTong(r)) nhomTen[String(r.code)] = r.name; });
  const det = all.filter(function (r) { return !r.is_summary_group && !laTong(r); }).map(function (r) {
    return { r: r, k: khoaDong(r), cat: catOf(nhomTen[String(r.parent_code)]) || catOf(r.name) || 'KHAC', goi: soGoi(r.name), cdt: Number(r.cdt_settlement_vnd) || 0, dt: Number(r.approved_budget_vnd) || 0 };
  });
  const chia = function (rows, tong, truong) {
    // chia số tiền cho các dòng theo tỷ lệ giá trị CĐT đề nghị (không có thì theo dự toán); dòng cuối nhận phần dư
    let w = rows.map(function (d) { return d.cdt; }); let s = w.reduce(function (a, b) { return a + b; }, 0);
    if (s === 0) { w = rows.map(function (d) { return d.dt; }); s = w.reduce(function (a, b) { return a + b; }, 0); }
    if (s === 0) { w = rows.map(function () { return 1; }); s = rows.length; }
    let con = tong;
    rows.forEach(function (d, i) { const v = i === rows.length - 1 ? con : Math.round(tong * w[i] / s); con -= v; const o = pb.rows[d.k] = pb.rows[d.k] || { ten: d.r.name }; o[truong] = (o[truong] || 0) + v; });
  };
  // Gói thi công gộp xây dựng và thiết bị (hai khoản mục riêng của TMĐT): chia theo cơ cấu giá hợp đồng nếu hợp đồng/phụ lục ghi tách (hop_dong.co_cau_gia)
  const chiaGoi = function (rows, tong, truong, cc) {
    const tbR = rows.filter(function (d) { return d.cat === 'TB'; }), xdR = rows.filter(function (d) { return d.cat !== 'TB'; });
    if (!cc || !tbR.length || !xdR.length) { chia(rows, tong, truong); return; }
    const phanTB = Math.round(tong * cc.tb / (cc.xd + cc.tb));
    chia(xdR, tong - phanTB, truong); chia(tbR, phanTB, truong);
  };
  // Số gói được nhắc trong tên ("... gói thầu số 5, ... gói thầu số 9", "gói thầu số 8")
  const soNhac = function (s) { const o = []; boDau(s).replace(/gói(?:\s*thầu)?\s*(?:số)?\s*0*(\d{1,2})\b/g, function (m, n) { if (o.indexOf(+n) < 0) o.push(+n); return m; }); return o; };
  const timDong = function (soG, ten, cats, tenGoc, tien) {
    if (soG !== null && soG !== undefined) { const theoSo = det.filter(function (d) { return d.goi === soG; }); if (theoSo.length) return theoSo; }
    // Gói thuê tư vấn quản lý dự án: tính vào chi phí quản lý dự án (dòng có giá trị đề nghị, không phải giám sát, đánh giá đầu tư)
    if (/tư vấn quản lý dự án|tư vấn qlda/i.test(String(ten || '')) && !/lập|thẩm định|thẩm tra|đánh giá|hsmt|hồ sơ mời/i.test(String(ten || ''))) { const ql = det.filter(function (d) { return d.cat === 'QLDA' && d.cdt > 0 && !/giám sát|đánh giá đầu tư/i.test(String(d.r.name || '')); }); if (ql.length === 1) return ql; }
    const nhac = soNhac(ten);
    if (nhac.length) { const cung = det.filter(function (d) { const n = soNhac(d.r.name); return n.length && n.every(function (x) { return nhac.indexOf(x) >= 0; }) && giong(d.r.name.replace(/gói(\s*thầu)?\s*(số)?\s*\d+/gi, ''), String(ten).replace(/gói(\s*thầu)?\s*(số)?\s*\d+/gi, '')) >= 0.5; }); if (cung.length) return cung; }
    let ung = det.filter(function (d) { return !cats || !cats.length || cats.indexOf(d.cat) >= 0; });
    // xét tính chất công việc trước (người dùng chốt 08/12/2026): gói tư vấn chỉ ghép với dòng cùng việc, đối tượng, giai đoạn
    const P = tinhChat(tenGoc || ten);
    const chuaGia = function (a) { return a.filter(function (d) { return !(pb.rows[d.k] && pb.rows[d.k].gt); }); };
    let hopL = null;
    if (P.viec) {
      hopL = ung.filter(function (d) { return d.goi === null && hopTC(P, tinhChat(d.r.name)); });
      // gói đấu thầu nhắc số gói nhưng số gói trùng giữa các kế hoạch lựa chọn nhà thầu: trong các dòng cùng việc, dòng có giá trị đề nghị đúng bằng số tiền thì lấy dòng đó.
      // tien là một số hoặc danh sách số xét lần lượt (người dùng chốt 13/12/2026): giá sau phụ lục cuối, giá hợp đồng đầu, giá theo QĐ KQLCNT
      const yeu = ung.filter(function (d) { return d.goi === null && hopTC(P, tinhChat(d.r.name), true); });
      const dsTien = [].concat(tien || []).filter(function (v, i, a) { return Number(v) > 0 && a.indexOf(v) === i; });
      for (let i = 0; i < dsTien.length; i++) { const kh = yeu.filter(function (d) { return d.cdt === dsTien[i]; }); if (kh.length === 1) return kh; }
      if (hopL.length === 1) return hopL;
      if (!hopL.length) hopL = yeu;
      if (hopL.length) ung = hopL; else ung = ung.filter(function (d) { return !tinhChat(d.r.name).viec; });
    } else if (!P.tv && P.dt.length) {
      // gói thi công, cung cấp thiết bị: không ghép với dòng chi phí tư vấn
      const khongTV = ung.filter(function (d) { return !tinhChat(d.r.name).viec; }); if (khongTV.length) ung = khongTV;
    }
    let tot = 0, totDX = 0; const kq = [];
    ung.filter(function (d) { return d.goi === null; }).forEach(function (d) { const g = giong(d.r.name, ten); if (g >= 0.5) { const dx = giongDX(d.r.name, ten); kq.push({ d: d, g: g, dx: dx }); if (g > tot) tot = g; } });
    // trong các dòng đạt ngưỡng, giữ dòng giống nhất theo hai chiều (tên ngắn không nuốt tên dài hơn)
    let dat1 = kq.filter(function (x) { return x.g >= tot - 0.25; });
    // tên gói không nhắc "gói thầu số N" thì ưu tiên dòng cũng không nhắc số gói (gói phục vụ tư vấn QLDA khác gói số 5, 8, 9)
    if (!nhac.length) { const khongSo = dat1.filter(function (x) { return !soNhac(x.d.r.name).length; }); if (khongSo.length) dat1 = khongSo; } dat1.forEach(function (x) { if (x.dx > totDX) totDX = x.dx; });
    let kqD = dat1.filter(function (x) { return x.dx >= totDX - 0.15; }).map(function (x) { return x.d; });
    // nhiều dòng cùng tính chất (hoặc không dòng nào giống tên): bỏ dòng đã nhận giá từ gói khác, còn đúng một dòng thì lấy dòng đó
    if (hopL && hopL.length > 1) { const c0 = chuaGia(kqD.length ? kqD : hopL); if (c0.length === 1) kqD = c0; else if (!kqD.length) kqD = c0.length ? c0 : hopL; }
    // gói thi công gộp xây dựng và thiết bị: gắn cả dòng chi phí xây dựng và dòng chi phí thiết bị (mỗi khoản mục đúng một dòng chưa có giá)
    if (!P.tv && P.dt.indexOf('xd') >= 0 && P.dt.indexOf('tb') >= 0 && kqD.length) {
      ['TB', 'XD'].forEach(function (c) { if (kqD.some(function (d) { return d.cat === c; })) return; const m = chuaGia(ung.filter(function (d) { return d.cat === c && d.goi === null && !tinhChat(d.r.name).viec; })); if (m.length === 1) kqD.push(m[0]); });
    }
    return kqD;
  };
  // 1. Gói thầu: kết quả lựa chọn nhà thầu, hợp đồng, phụ lục hợp đồng
  const goi = [];
  // Mã gói giữ cả chữ và số (XL01, TV05, PTV1) để không gộp nhầm các gói cùng số; gói chỉ có số thì mã N<số>
  const maGoi = function (so, ten) {
    let s = String(so === null || so === undefined ? '' : so).toUpperCase().replace(/^\s*GÓI\s*(THẦU)?\s*(SỐ)?\s*:?/, '').replace(/[\s\-_.]/g, '');
    if (!s) { const m = String(ten || '').match(/^\W*gói(?:\s*thầu)?\s*(?:số)?\s*:?\s*([A-Za-zĐđ]{0,4}\s*-?\s*\d{1,3})\b/i); if (m) s = m[1].toUpperCase().replace(/[\s\-]/g, ''); }
    if (!s) return null;
    if (/^\d+$/.test(s)) return 'N' + parseInt(s, 10);
    const m2 = s.match(/^([A-ZĐ]{1,4})0*(\d{1,3})$/); return m2 ? m2[1] + parseInt(m2[2], 10) : s;
  };
  const soCuaMa = function (ma) { return ma && /^N\d+$/.test(ma) ? parseInt(ma.slice(1), 10) : null; };
  // Tên gói bỏ tiền tố "Gói thầu XX:", phần trong ngoặc kép và phần nhắc gói khác ("Giám sát gói thầu XL01 ...")
  const tenSach = function (t) { return String(t || '').replace(/^\W*gói(\s*thầu)?\s*(số)?\s*:?\s*[A-Za-zĐđ]{0,4}\s*-?\s*\d{1,3}\s*[:.\-–]?\s*/i, '').replace(/\s+gói\s+thầu\s+[A-Za-zĐđ]{1,4}\s*\d{1,3}.*$/i, '').replace(/[“”"«»]/g, ' ').replace(/\s+/g, ' ').trim(); };
  const khoanPhuHop = function (t) { const n = boDau(tenSach(t)); if (tinhChat(n).tv) return ['TV', 'QLDA', 'KHAC']; if (/tư vấn|giám sát|lập|thẩm tra|thẩm định|khảo sát|kiểm định|kiểm tra|kiểm toán|quản lý dự án|bảo hiểm/.test(n)) return ['TV', 'QLDA', 'KHAC']; if (/thi công|xây lắp|xây dựng|cung cấp|lắp đặt|thiết bị/.test(n)) return ['XD', 'TB']; return null; };
  // Cùng mã gói nhưng tên khác hẳn thì là gói khác (KHLCNT có thể đánh số gói dịch vụ trùng số gói chính); gói chưa có tên thì nhận tên mới
  // hai gói khác việc chính (giám sát khảo sát với khảo sát) là hai gói khác nhau dù tên gần giống (người dùng chốt 08/12/2026)
  const khacViec = function (a, b) { const va = tinhChat(a).viec, vb = tinhChat(b).viec; return !!(va && vb && va !== vb); };
  const timGoi = function (ma, ten) {
    const g0 = goi.filter(function (g) { if (has(g.ten) && has(ten) && khacViec(g.ten, ten)) return false; return (ma !== null && g.ma === ma && (!has(g.ten) || !has(ten) || giongDX(tenSach(g.ten), tenSach(ten)) >= 0.5)) || (ma === null && g.ma === null && giongDX(tenSach(g.ten), tenSach(ten)) >= 0.8 && String(soNhacG(g.ten)) === String(soNhacG(ten))); })[0];
    if (g0 && !has(g0.ten) && has(ten)) g0.ten = ten;
    return g0;
  };
  timTenGoiNhac = function (s) { const m = String(s || '').match(/gói(?:\s*thầu)?\s*(?:số)?\s*:?\s*([A-Za-zĐđ]{0,4}\s*-?\s*\d{1,3})\b/i); if (!m) return null; const ma = maGoi(m[1], ''); const g = goi.filter(function (x) { return x.ma === ma && has(x.ten) && !RE_DT.test(boDau(x.ten)); })[0]; return g ? tenSach(g.ten) : null; };
  const soNhacG = function (s) { const o = []; boDau(s).replace(/gói(?:\s*thầu)?\s*(?:số)?\s*0*(\d{1,2})\b/g, function (m, n) { if (o.indexOf(+n) < 0) o.push(+n); return m; }); return o.sort(); };
  docs.forEach(function (x) {
    const ds = (x.d.lcnt && Array.isArray(x.d.lcnt.goi_thau)) ? x.d.lcnt.goi_thau : [];
    // Kế hoạch lựa chọn nhà thầu, QĐ phê duyệt hồ sơ mời thầu/hồ sơ yêu cầu, QĐ phê duyệt (điều chỉnh) giá/dự toán gói thầu (người dùng chốt 21/12/2026)
    // chỉ có GIÁ GÓI THẦU, không phải giá trúng thầu
    const tyX = String(x.d.trich_yeu || '') + ' ' + String(x.src || '');
    const chiGiaGoi = x.d.loai_ho_so === 'ke_hoach_lcnt' || /kế hoạch lựa chọn|hồ sơ (yêu cầu|mời thầu)|\bHSYC\b|\bHSMT\b|(gi[áa]|d[ựu] to[áa]n)\s+(d[ựu] to[áa]n\s+)?(c[áa]c\s+)?g[óo]i\s+th[ầa]u/i.test(tyX) && !/kết quả lựa chọn|chỉ định thầu/i.test(tyX);
    const qdX = (x.d.so_van_ban || '') + (x.d.ngay_van_ban ? ' ngày ' + ngay(x.d.ngay_van_ban) : '');
    ds.forEach(function (g) {
      const ma = maGoi(g.so_goi, g.ten_goi);
      let o = timGoi(ma, g.ten_goi); if (!o) { o = { ma: ma, so: soCuaMa(ma), ten: g.ten_goi || '', hd: [] }; goi.push(o); }
      const gv = Number(g.gia_trung_thau_vnd) || Number(g.gia_goi_thau_vnd) || 0;
      if (chiGiaGoi) { if (gv > 0) { o.ggt = gv; o.ggt_qd = qdX; } }
      else if (Number(g.gia_trung_thau_vnd) > 0) { o.gtt = Number(g.gia_trung_thau_vnd); o.qd = qdX; }
      if (g.nha_thau) o.nha_thau = g.nha_thau;
    });
  });
  const hdGoc = docs.filter(function (x) { return x.d.hop_dong && !x.d.hop_dong.la_phu_luc; });
  const phuLuc = docs.filter(function (x) { return x.d.hop_dong && x.d.hop_dong.la_phu_luc; });
  const coCau = function (h) { const c = h && h.co_cau_gia; if (!c || typeof c !== 'object') return null; const tb = Number(c.thiet_bi_vnd) || 0, xd = (Number(c.xay_dung_vnd) || 0) + (Number(c.khac_vnd) || 0); return tb > 0 ? { xd: xd, tb: tb } : null; };
  const chuanSo = function (s) { return String(s || '').toUpperCase().replace(/\s+/g, '').replace(/\/+/g, '/'); };
  // Gói thi công gộp mà hợp đồng không ghi tách cơ cấu giá (người dùng chốt 08/12/2026): phần thiết bị = tổng các dòng thuộc MỤC LỚN (số La Mã) có tên
  // chứa "thiết bị" ở cuối bảng giá hợp đồng (ví dụ "Cung cấp, lắp đặt thiết bị"); các dòng ghi thiết bị nằm trong các hạng mục thi công vẫn là chi phí xây dựng.
  // Bảng giá bóc đủ (tổng các dòng từ giá hợp đồng/1,12 đến giá hợp đồng) thì quy theo tỷ lệ về giá hợp đồng (thuế, làm tròn); chưa đủ thì giữ tổng các dòng và cảnh báo.
  const khoaSo = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'D').toUpperCase().replace(/[^A-Z0-9/]/g, ''); };
  const cungSo = function (a, b) { a = khoaSo(a); b = khoaSo(b); if (!a || !b) return false; if (a === b) return true; const ng = a.length < b.length ? a : b, dai = a.length < b.length ? b : a; return ng.length >= 5 && dai.indexOf(ng) === 0; };
  const boDauKD = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(); };
  const khoaTen = function (s) { return boDauKD(s).replace(/[^a-z0-9]+/g, ' ').trim(); };
  const laMucLon = function (stt, ten) { const st = String(stt === null || stt === undefined ? '' : stt).trim().toUpperCase(); if (st) return /^[IVXL]+$/.test(st); return /^[IVXL]+\s+\S/.test(String(ten || '').trim()); };
  const ccBang = function (soHD, gia, giaCuoi) {
    if (!soHD || !(gia > 0)) return null;
    giaCuoi = giaCuoi > 0 ? giaCuoi : gia;
    const bang = [];
    docs.forEach(function (x) { [x.d.kl].concat(Array.isArray(x.d.kl_ds) ? x.d.kl_ds : []).forEach(function (k) { if (k && k.loai === 'hop_dong' && Array.isArray(k.rows) && k.rows.length && Array.isArray(k.cot) && cungSo(k.so_hop_dong || (x.d.hop_dong || {}).so_hop_dong || x.d.so_van_ban, soHD)) bang.push({ x: x, k: k }); }); });
    // bảng bị cắt đã được đọc lại theo cửa sổ trang (thay_ref): dùng bản đọc lại
    const thay = {}; bang.forEach(function (b) { if (b.x.d.thay_ref) thay[b.x.d.thay_ref] = 1; });
    const ds = bang.filter(function (b) { return !thay[b.x.ref]; }).sort(function (a, b) { return b.k.rows.length - a.k.rows.length; });
    if (!ds.length) return null;
    const k = ds[0].k, iS = k.cot.indexOf('stt'), iT = k.cot.indexOf('ten'), iV = k.cot.indexOf('thanh_tien'), iL = k.cot.indexOf('loai');
    // Chia bảng theo mục lớn (số La Mã); mỗi dòng có số tiền ghi lại mục chứa nó
    const theoMuc = function (kk) {
      const jS = kk.cot.indexOf('stt'), jT = kk.cot.indexOf('ten'), jV = kk.cot.indexOf('thanh_tien'), jL = kk.cot.indexOf('loai'), jD = kk.cot.indexOf('don_vi'), jN = kk.cot.indexOf('nhom'), jX = kk.cot.indexOf('thay_doi');
      let muc = null, tong = 0; const mucs = [], dong = [];
      kk.rows.forEach(function (row) {
        if (!Array.isArray(row)) return;
        const loai = String(row[jL] || ''), v = row[jV];
        if (loai === 'nhom' && laMucLon(row[jS], row[jT])) { muc = { ten: ((has(row[jS]) ? String(row[jS]).trim() + ' ' : '') + String(row[jT] || '').trim()).trim(), s: 0 }; mucs.push(muc); return; }
        if (loai === 'nhom' || loai === 'tong') return;
        const so = typeof v === 'number' && isFinite(v) ? v : null;
        dong.push({ muc: muc, tn: khoaTen(row[jT]), dv: khoaTen(jD >= 0 ? row[jD] : ''), nh: khoaTen(jN >= 0 ? row[jN] : ''), v: so, bo: jX >= 0 && row[jX] === 'bo', moi: jX >= 0 && row[jX] === 'moi' });
        if (so === null) return;
        tong += so; if (muc) muc.s += so;
      });
      return { mucs: mucs, dong: dong, tong: tong, mTB: mucs.filter(function (m) { return /thiết bị/i.test(m.ten) && m.s > 0; }).pop() || null };
    };
    const B = theoMuc(k);
    const mTB = B.mTB, tong = B.tong;
    if (!mTB) return null;
    // Bảng giá SAU phụ lục cuối cùng (người dùng chốt 15/12/2026, thay cách lấy theo bảng hợp đồng gốc ngày 08/12/2026): các dòng của mục thiết bị
    // nhận số của dòng cùng tên, cùng đơn vị ở các phụ lục theo thứ tự ngày (phụ lục có mục thiết bị thì chỉ xét dòng trong mục đó; dòng "bo" = 0;
    // dòng mới thuộc mục thiết bị của phụ lục thì cộng thêm); bảng phát sinh tăng/giảm là phần chênh nên bỏ qua.
    const dongTB = B.dong.filter(function (d) { return d.muc === mTB && d.v !== null; }).map(function (d) { return { tn: d.tn, dv: d.dv, v: d.v }; });
    const plBang = [];
    docs.forEach(function (x) { [x.d.kl].concat(Array.isArray(x.d.kl_ds) ? x.d.kl_ds : []).forEach(function (kk) { if (kk && kk.loai === 'phu_luc_hop_dong' && Array.isArray(kk.rows) && kk.rows.length && Array.isArray(kk.cot) && cungSo(kk.so_hop_dong || (x.d.hop_dong || {}).hop_dong_goc_so || (x.d.hop_dong || {}).so_hop_dong, soHD)) plBang.push({ x: x, k: kk }); }); });
    const thayPL = {}; plBang.forEach(function (b) { if (b.x.d.thay_ref) thayPL[b.x.d.thay_ref] = 1; });
    const plDung = plBang.filter(function (b) { return !thayPL[b.x.ref]; }).sort(function (a, b) { return String(a.k.ngay || '9999').localeCompare(String(b.k.ngay || '9999')); });
    let soDoi = 0, soMoi = 0;
    plDung.forEach(function (b) {
      const P = theoMuc(b.k);
      const daDung = {};
      P.dong.forEach(function (d) {
        if (P.mTB && d.muc !== P.mTB) return;
        if (/\bphat sinh (giam|tang)\b|\bkhoi luong (giam|tang)\b/.test(boDauKD(d.nh))) return;
        if (d.v === null && !d.bo) return;
        const i = dongTB.findIndex(function (t, j) { return !daDung[j] && t.tn === d.tn && t.dv === d.dv; });
        if (i >= 0) { daDung[i] = 1; const v = d.bo ? 0 : d.v; if (v !== dongTB[i].v) { dongTB[i].v = v; soDoi++; } }
        else if (P.mTB && d.moi && !d.bo) { dongTB.push({ tn: d.tn, dv: d.dv, v: d.v }); soMoi++; }
      });
    });
    const sTB = dongTB.reduce(function (a, d) { return a + d.v; }, 0);
    const coPL = plDung.length > 0 && (soDoi > 0 || soMoi > 0);
    const du = tong >= gia / 1.12 && tong <= gia * 1.02;
    const vTB = du ? Math.round(sTB * gia / tong) : Math.round(sTB);
    if (!(vTB > 0 && vTB < giaCuoi)) return null;
    return { xd: giaCuoi - vTB, tb: vTB, du: du, nguon: 'tổng các dòng thuộc mục "' + mTB.ten + '" của bảng giá hợp đồng ' + soHD + (coPL ? ' sau phụ lục (' + soDoi + ' dòng đổi, ' + soMoi + ' dòng mới; theo bảng gốc ' + Math.round(mTB.s) + ' đồng)' : '') + (du ? ' (' + Math.round(sTB) + ' đồng, quy theo tỷ lệ giá hợp đồng ' + gia + ' / tổng bảng giá ' + Math.round(tong) + ')' : ''), tong: Math.round(tong), muc: mTB.ten, s: Math.round(sTB) };
  };
  const ccGoi = function (g) { let xd = 0, tb = 0, co = false, nguon = '', luuY = '', canh = []; g.hd.forEach(function (c) { const gc = c.pl || c.gia || 0; if (!c.cc && c.cc_bang === undefined) c.cc_bang = ccBang(c.so, c.gia, c.pl || c.gia); const cc = c.cc || c.cc_bang; if (cc) { co = true; tb += cc.tb; xd += cc.xd > 0 ? cc.xd : Math.max(gc - cc.tb, 0); if (!c.cc) { nguon = nguon || cc.nguon; if (!cc.du) luuY = 'bảng giá bóc được ' + cc.tong + ' đồng, chưa đủ so với giá hợp đồng ' + c.gia + ' đồng (thiếu dòng hoặc chưa gồm thuế), chuyên viên kiểm tra lại phần thiết bị theo hợp đồng'; if (!cc.du) canh.push('Goi ' + (g.ma || '') + ' ' + tenSach(g.ten) + ': phan thiet bi tam lay ' + cc.tb + ' = tong cac dong muc "' + cc.muc + '" cua bang gia hop dong ' + c.so + '; bang gia boc duoc ' + cc.tong + ' chua du so voi gia hop dong ' + c.gia + ' (thieu dong hoac chua gom thue): chuyen vien kiem tra phan thiet bi theo hop dong'); } } else { xd += gc; } }); if (!(co && xd + tb > 0)) return null; return { xd: xd, tb: tb, nguon: nguon, luu_y: luuY, canh: canh }; };
  // Cùng một hợp đồng có thể nằm ở nhiều file (bản hợp đồng, thông báo tiến độ, bản sao): gộp theo số hợp đồng, không cộng giá hai lần.
  // Văn bản có giá nhưng không có số (biên bản thương thảo, dự thảo, HSĐXTC) chỉ dùng khi gói chưa có hợp đồng có số. Xét file hợp đồng chính trước.
  const laFileHD = function (x) { return x.d.loai_ho_so === 'hop_dong' && /hợp đồng/i.test(String(x.src || '')) && !/dự thảo|thương thảo|thông báo|hsđx|hsdt/i.test(String(x.src || '')) ? 0 : 1; };
  hdGoc.sort(function (a, b) { return laFileHD(a) - laFileHD(b) || (has(b.d.hop_dong.so_hop_dong || b.d.so_van_ban) ? 1 : 0) - (has(a.d.hop_dong.so_hop_dong || a.d.so_van_ban) ? 1 : 0); }).forEach(function (x) {
    const h = x.d.hop_dong;
    const soH = String(h.so_hop_dong || x.d.so_van_ban || '').trim();
    if (soH) {
      let da = null; goi.forEach(function (g) { g.hd.forEach(function (c) { if (c.so && chuanSo(c.so) === chuanSo(soH)) da = c; }); });
      if (da) { if (!da.gia && Number(h.gia_tri_hop_dong_vnd)) da.gia = Number(h.gia_tri_hop_dong_vnd); if (!da.cc) da.cc = coCau(h); return; }
    }
    const ma = maGoi(h.so_goi_thau, h.ten_goi_thau);
    const VIEC_RE = /lập|thẩm định|thẩm tra|đánh giá|giám sát|kiểm toán|khảo sát/i;
    const tenHD = (VIEC_RE.test(String(x.d.trich_yeu || '')) && !VIEC_RE.test(String(h.ten_goi_thau || ''))) ? String(x.d.trich_yeu).replace(/^\s*hợp đồng\s*/i, '') : (h.ten_goi_thau || x.d.trich_yeu || '');
    const giaHD = Number(h.gia_tri_hop_dong_vnd) || 0;
    const theoGia = giaHD ? goi.filter(function (g) { return g.gtt === giaHD && (!viec(g.ten).length || !viec(tenHD).length || viec(g.ten).some(function (v) { return viec(tenHD).indexOf(v) >= 0; })); }) : [];
    let o = theoGia.length === 1 ? theoGia[0] : timGoi(ma, tenHD); if (!o) { o = { ma: ma, so: soCuaMa(ma), ten: tenHD, hd: [] }; goi.push(o); }
    if (!soH && o.hd.some(function (c) { return c.so; })) return;
    if (!soH && o.hd.length) { if (!o.hd[0].gia && Number(h.gia_tri_hop_dong_vnd)) o.hd[0].gia = Number(h.gia_tri_hop_dong_vnd); if (!o.hd[0].cc) o.hd[0].cc = coCau(h); return; }
    o.hd.push({ so: soH, gia: Number(h.gia_tri_hop_dong_vnd) || null, pl: null, ngay: h.ngay_hop_dong || x.d.ngay_van_ban || '', cc: coCau(h) });
    if (h.nha_thau && !o.nha_thau) o.nha_thau = h.nha_thau;
  });
  goi.forEach(function (g) { if (g.hd.some(function (c) { return c.so; })) g.hd = g.hd.filter(function (c) { return c.so; }); });
  docs.forEach(function (x) { (Array.isArray(x.d.van_ban_dan_chieu) ? x.d.van_ban_dan_chieu : []).forEach(function (v) {
    if (v && v.loai === 'phu_luc_hop_dong' && Number(v.gia_tri_vnd) > 0 && !docs.some(function (y) { return y.d.hop_dong && y.d.hop_dong.la_phu_luc && chuanSo(y.d.so_van_ban) === chuanSo(v.so_ky_hieu); })) phuLuc.push({ src: 'dan chieu trong ' + (x.d.so_van_ban || x.src), d: { so_van_ban: v.so_ky_hieu, ngay_van_ban: v.ngay, hop_dong: { la_phu_luc: true, hop_dong_goc_so: null, so_goi_thau: null, ten_goi_thau: v.goi_thau || '', gia_tri_sau_phu_luc_vnd: Number(v.gia_tri_vnd) } } });
  }); });
  phuLuc.sort(function (a, b) { return String(a.d.ngay_van_ban || '').localeCompare(String(b.d.ngay_van_ban || '')); }).forEach(function (x) {
    const h = x.d.hop_dong; const goc = chuanSo(h.hop_dong_goc_so);
    let hd = null;
    goi.forEach(function (g) { g.hd.forEach(function (c) { if (goc && chuanSo(c.so) === goc) hd = c; }); });
    if (!hd) { const g = timGoi(maGoi(h.so_goi_thau, h.ten_goi_thau), h.ten_goi_thau || ''); if (g && g.hd.length) hd = g.hd[g.hd.length - 1]; }
    const sau = Number(h.gia_tri_sau_phu_luc_vnd) || null;
    if (!hd) { pb.canh_bao.push('Phu luc hop dong ' + (x.d.so_van_ban || x.src) + ' chua gan duoc voi hop dong goc'); return; }
    // phụ lục không ghi giá (không sửa giá): giữ giá hợp đồng/phụ lục trước đó
    if (coCau(h)) hd.cc = coCau(h);
    if (sau) { if (sau !== (hd.pl || hd.gia)) (hd.pl_ds = hd.pl_ds || []).push(String(x.d.so_van_ban || '').trim()); hd.pl = sau; hd.pl_nguon = (x.d.so_van_ban || '') + (x.src && /^dan chieu/.test(x.src) ? ' (' + x.src + ')' : ''); }
  });
  // Gói có hợp đồng (có giá) xét trước; một dòng chi phí đã nhận giá từ gói khác thì không cộng thêm (cùng gói được kê ở nhiều văn bản với tên/mã khác nhau)
  goi.slice().sort(function (a, b) { return (b.hd.some(function (c) { return c.gia; }) ? 1 : 0) - (a.hd.some(function (c) { return c.gia; }) ? 1 : 0); }).forEach(function (g) {
    // Giá áp dụng: giá hợp đồng theo phụ lục cuối cùng có ghi giá (phụ lục sau không sửa giá thì giữ giá phụ lục trước) > giá hợp đồng > giá trúng thầu theo QĐ KQLCNT (chỉ khi không có file hợp đồng)
    const cong = function (f) { return g.hd.map(f).reduce(function (a, b) { return a + b; }, 0) || null; };
    const base = cong(function (c) { return c.gia || 0; });
    const thieuGia = g.hd.length > 0 && g.hd.some(function (c) { return !c.gia && !c.pl; });
    const plCuoi = g.hd.some(function (c) { return c.pl; }) ? cong(function (c) { return c.pl || c.gia || 0; }) : null;
    let gia = null, nguon = '';
    // Quy tắc (người dùng chốt 12/12/2026, thay quy tắc ngày 02/12/2026): cột giá trúng thầu luôn lấy giá theo QĐ phê duyệt kết quả lựa chọn
    // nhà thầu hoặc chỉ định thầu; không có QĐ thì giá hợp đồng ĐẦU TIÊN (chưa tính phụ lục). Phụ lục tăng/giảm giá chỉ nêu trong nhận xét:
    // giá hợp đồng sau phụ lục cuối cùng (giaCuoi) và danh sách phụ lục điều chỉnh giá ghi riêng để WF-B, WF-C đối chiếu, thuyết minh
    if (g.gtt) { gia = g.gtt; nguon = 'QĐ KQLCNT ' + (g.qd || '') + (!g.hd.length ? ' (chưa thấy file hợp đồng)' : ''); if (thieuGia && !base) pb.canh_bao.push('Goi ' + (g.ma || '') + ' ' + tenSach(g.ten) + ': co hop dong nhung khong doc duoc gia, dung gia trung thau ' + g.gtt); }
    else if (base && !thieuGia) { gia = base; nguon = 'giá hợp đồng ' + g.hd.map(function (c) { return c.so; }).filter(Boolean).join(', '); }
    else if (base || plCuoi) { gia = base || plCuoi; nguon = 'giá hợp đồng (thiếu giá một số hợp đồng của gói)'; pb.canh_bao.push('Goi ' + (g.ma || '') + ' ' + tenSach(g.ten) + ': co hop dong khong doc duoc gia, gia ap dung ' + gia + ' co the thieu'); }
    if (g.gtt && base && !thieuGia && base !== g.gtt) pb.canh_bao.push('Goi ' + (g.ma || '') + ' ' + tenSach(g.ten) + ': gia hop dong ' + base + ' khac gia trung thau ' + g.gtt + ' theo QD ' + (g.qd || '') + ' (cot gia trung thau dung gia theo QD; gia hop dong' + (plCuoi ? ', gia sau phu luc ' + plCuoi : '') + ' neu trong nhan xet)');
    const giaCuoi = plCuoi && !thieuGia ? plCuoi : gia;
    const plDs = []; g.hd.forEach(function (c) { (c.pl_ds || []).forEach(function (p) { if (p && plDs.indexOf(p) < 0) plDs.push(p); }); });
    g.gia = gia; g.nguon = nguon;
    if (!gia && g.ggt) {
      const dg = timDong(g.so, tenSach(g.ten), khoanPhuHop(g.ten), g.ten, g.ggt);
      pb.canh_bao.push(dg.length ? 'Goi ' + (g.ma || '') + ' ' + tenSach(g.ten) + ': chi co gia goi thau ' + g.ggt + ' theo ' + g.ggt_qd + ', chua co QD ket qua lua chon nha thau/hop dong; gia trung thau de trong' : 'Goi ' + (g.ma || '') + ' ' + tenSach(g.ten) + ' co trong ' + g.ggt_qd + ' (gia goi thau ' + g.ggt + ') nhung khong co dong chi phi tuong ung trong bao cao quyet toan');
      return;
    }
    if (!gia) return;
    // ghép dòng theo giá CĐT đề nghị: giá sau phụ lục cuối trước (thường bằng số quyết toán), rồi giá hợp đồng đầu, rồi giá theo QĐ (cột giá trúng thầu vẫn là gia)
    const dong = timDong(g.so, tenSach(g.ten), khoanPhuHop(g.ten), g.ten, [giaCuoi, base && !thieuGia ? base : null, gia]);
    if (!dong.length) { pb.canh_bao.push('Goi thau ' + (g.so !== null ? 'so ' + g.so + ' ' : '') + g.ten + ' (' + gia + ') chua gan duoc voi dong chi phi nao'); return; }
    if (dong.every(function (d) { return pb.rows[d.k] && pb.rows[d.k].gt; })) { pb.canh_bao.push('Goi ' + (g.ma || '') + ' ' + tenSach(g.ten) + ' (' + gia + ', ' + nguon + '): cac dong chi phi tuong ung da co gia tu goi khac, khong cong them'); return; }
    let dongMoi = dong.filter(function (d) { return !(pb.rows[d.k] && pb.rows[d.k].gt); });
    const cc = ccGoi(g);
    // Gói gộp xây dựng và thiết bị chưa đọc được cơ cấu giá mà hồ sơ có gói thiết bị riêng (có giá): giá gói gộp vào hết dòng xây dựng,
    // dòng thiết bị lấy giá gói thiết bị riêng (người dùng chốt 21/12/2026; phần lắp đặt thiết bị trong gói thi công là chi phí xây dựng)
    const goiTB = !cc && dongMoi.some(function (d) { return d.cat === 'TB'; }) && dongMoi.some(function (d) { return d.cat !== 'TB'; })
      ? goi.filter(function (g2) { const n = boDau(tenSach(g2.ten)); return g2 !== g && /thiết bị/.test(n) && !/thi công|xây lắp|xây dựng/.test(n) && (g2.gtt || g2.hd.some(function (c) { return c.gia || c.pl; })); })[0] : null;
    if (goiTB) {
      dongMoi = dongMoi.filter(function (d) { return d.cat !== 'TB'; });
      pb.canh_bao.push('Goi ' + (g.ma || '') + ' ' + tenSach(g.ten) + ': goi gom xay dung va thiet bi, chua doc duoc co cau gia hop dong; ho so co goi thiet bi rieng ' + (goiTB.ma || '') + ' ' + tenSach(goiTB.ten) + ': gia ' + gia + ' vao dong xay dung, dong thiet bi lay gia goi thiet bi rieng');
    }
    chiaGoi(dongMoi, gia, 'gt', cc);
    if (giaCuoi && giaCuoi !== gia) dongMoi.forEach(function (d) { pb.rows[d.k].pl_ds = plDs; });
    // giá hợp đồng cuối cùng (sau phụ lục, kể cả phụ lục giảm giá): dùng để đối chiếu số đã thanh toán từng dòng
    const hdCuoi = g.hd.length && !thieuGia ? (plCuoi || base) : (!g.hd.length && g.gtt ? g.gtt : null);
    if (hdCuoi) chiaGoi(dongMoi, hdCuoi, 'hdc', cc);
    const coTB = dongMoi.some(function (d) { return d.cat === 'TB'; }), coXD = dongMoi.some(function (d) { return d.cat !== 'TB'; });
    if (coTB && coXD) {
      if (cc) { (cc.canh || []).forEach(function (c) { pb.canh_bao.push(c); }); pb.cc.push({ nguon: cc.nguon || '', luu_y: cc.luu_y || '', goi: g.ma || '', ten: tenSach(g.ten), hop_dong: g.hd.map(function (c) { return c.so; }).filter(Boolean).join(', '), xd: cc.xd, tb: cc.tb, dong_xd: dongMoi.filter(function (d) { return d.cat !== 'TB'; }).map(function (d) { return d.k; }), dong_tb: dongMoi.filter(function (d) { return d.cat === 'TB'; }).map(function (d) { return d.k; }) }); }
      else pb.canh_bao.push('Goi ' + (g.ma || '') + ' ' + tenSach(g.ten) + ': goi gom ca xay dung va thiet bi (hai khoan muc rieng cua TMDT) nhung chua doc duoc co cau gia hop dong (phan xay dung, phan thiet bi); gia ' + gia + ' tam chia theo gia tri de nghi; chuyen vien doi chieu bang gia hop dong de phan bo gia tri quyet toan');
    }
    if (!(cc && coTB && coXD) && (goiTB ? dongMoi : dong).filter(function (d) { return d.cdt > 0; }).length > 1) pb.canh_bao.push('Goi thau ' + (g.so !== null ? 'so ' + g.so + ' ' : '') + g.ten + ': gia ' + gia + ' da chia tam cho ' + dong.length + ' dong theo ty le gia tri de nghi (' + dong.map(function (d) { return d.r.name; }).join('; ') + '), can tach lai theo quyet dinh/hop dong');
    // Dữ kiện để nêu nguyên nhân chênh lệch (WF-C): ngày ký hợp đồng, phụ lục, thanh lý, nghiệm thu hoàn thành có giá trị
    const soHD = g.hd.map(function (c) { return chuanSo(c.so); }).filter(Boolean);
    const ketThuc = [];
    docs.forEach(function (x) {
      const tl = x.d.thanh_ly, nt = x.d.nghiem_thu;
      if (tl && soHD.indexOf(chuanSo(tl.hop_dong_so)) >= 0 && Number(tl.gia_tri_thanh_ly_vnd) > 0) ketThuc.push({ loai: 'thanh_ly', so: x.d.so_van_ban || '', ngay: tl.ngay_thanh_ly || x.d.ngay_van_ban || '', gia: Number(tl.gia_tri_thanh_ly_vnd) });
      if (nt && soHD.indexOf(chuanSo(nt.hop_dong_so)) >= 0 && Number(nt.gia_tri_nghiem_thu_vnd) > 0 && /^(hoan_thanh|a_b)/.test(String(nt.loai_nghiem_thu || ''))) ketThuc.push({ loai: 'nghiem_thu', so: x.d.so_van_ban || '', ngay: nt.ngay_nghiem_thu || x.d.ngay_van_ban || '', gia: Number(nt.gia_tri_nghiem_thu_vnd) });
    });
    const hdNgay = g.hd.map(function (c) { return ngayDu(c.ngay); }).filter(Boolean).sort()[0] || '';
    const plDC = g.hd.filter(function (c) { return c.pl && c.gia && c.pl !== c.gia; }).map(function (c) { return { hop_dong: c.so, gia_truoc: c.gia, gia_sau: c.pl, nguon: c.pl_nguon || '' }; });
    pb.goi.push({ ma: g.ma, so: g.so, ten: g.ten, nha_thau: g.nha_thau || '', gia_ap_dung_vnd: gia, gia_cuoi_vnd: giaCuoi, phu_luc_ds: plDs, nguon: nguon, hop_dong: g.hd.map(function (c) { return c.so; }).join(', '), dong: dong.map(function (d) { return d.k; }), hd_ngay: hdNgay, ket_thuc: ketThuc, phu_luc: plDC });
  });
  // 2. Đã thanh toán theo Mẫu 07/QTDA
  if (m07raw && Array.isArray(m07raw.dong)) {
    const choDonVi = [];
    // Một hợp đồng thuộc nhiều dòng chi phí (gói thi công gộp xây dựng và thiết bị...) mà Mẫu 07 ghi số đã thanh toán của cả hợp đồng
    // ở một dòng (người dùng chốt 15/12/2026): số đó chia cho mọi dòng của gói theo tỷ lệ giá trị CĐT đề nghị, đánh dấu tt_goi để
    // WF-B so thanh toán thừa (R05) và WF-C tính công nợ trên cả hợp đồng. Mẫu 07 đã ghi riêng từng dòng của gói thì giữ nguyên.
    const moRong = [];
    const goiNhieuDong = function (c, dong) {
      const ds = pb.goi.filter(function (g) { return g.dong.length > dong.length && dong.every(function (d) { return g.dong.indexOf(d.k) >= 0; }); });
      if (has(c.so_hop_dong)) { const theoSo = ds.filter(function (g) { return String(g.hop_dong || '').split(',').some(function (s) { return cungSo(s.trim(), c.so_hop_dong); }); }); if (theoSo.length === 1) return theoSo[0]; }
      return ds.length === 1 && !has(c.so_hop_dong) ? ds[0] : null;
    };
    m07raw.dong.forEach(function (c) {
      if (c.da_giai_ngan_vnd === null || c.da_giai_ngan_vnd === undefined) return;
      if (boDau(c.noi_dung) && boDau(c.noi_dung) === boDau(c.don_vi)) {
        // CĐT ghi tên đơn vị vào cột nội dung: ghép theo nhà thầu của gói thầu; không được thì xét lại sau khi ghép xong các dòng khác
        const dv = boDau(c.don_vi);
        const gNT = pb.goi.filter(function (g) { const nt = boDau(g.nha_thau); return nt && (nt.indexOf(dv) >= 0 || dv.indexOf(nt) >= 0); });
        const dongNT = gNT.length === 1 ? det.filter(function (d) { return gNT[0].dong.indexOf(d.k) >= 0; }) : [];
        if (dongNT.length) { chia(dongNT, c.da_giai_ngan_vnd, 'tt'); dongNT.forEach(function (d) { const o = pb.rows[d.k]; o.don_vi = c.don_vi; o.hop_dong = c.so_hop_dong; }); pb.canh_bao.push('Mau 07: dong ' + c.ma + ' ghi ten don vi (' + c.don_vi + ') vao cot noi dung cong viec; tam ghep theo nha thau goi ' + (gNT[0].ma || gNT[0].ten) + ' (da giai ngan ' + c.da_giai_ngan_vnd + '); CDT can ghi lai noi dung'); }
        else { choDonVi.push(c); }
        return;
      }
      const cat = catOf(c.nhom) || catOf(c.noi_dung);
      const dong = timDong(soGoi(c.noi_dung), c.noi_dung, cat ? [cat] : null, null, Number(c.da_giai_ngan_vnd) || 0);
      if (!dong.length) { pb.canh_bao.push('Mau 07: dong ' + c.ma + ' ' + c.noi_dung + ' (da giai ngan ' + c.da_giai_ngan_vnd + ') chua gan duoc voi dong chi phi'); return; }
      const truoc = dong.map(function (d) { return (pb.rows[d.k] && pb.rows[d.k].tt) || 0; });
      chia(dong, c.da_giai_ngan_vnd, 'tt');
      dong.forEach(function (d) { const o = pb.rows[d.k]; o.don_vi = c.don_vi; o.hop_dong = c.so_hop_dong; });
      const gHD = goiNhieuDong(c, dong);
      if (gHD) moRong.push({ c: c, g: gHD, dong: dong, them: dong.map(function (d, i) { return pb.rows[d.k].tt - truoc[i]; }) });
    });
    const daCoTT = {}; det.forEach(function (d) { if (pb.rows[d.k] && pb.rows[d.k].tt !== undefined) daCoTT[d.k] = true; });
    moRong.forEach(function (m) {
      const tatCa = det.filter(function (d) { return m.g.dong.indexOf(d.k) >= 0; });
      const conLai = tatCa.filter(function (d) { return m.dong.indexOf(d) < 0; });
      if (!conLai.some(function (d) { return d.cdt > 0; }) || conLai.some(function (d) { return daCoTT[d.k]; })) return;
      m.dong.forEach(function (d, i) { pb.rows[d.k].tt -= m.them[i]; });
      chia(tatCa, m.c.da_giai_ngan_vnd, 'tt');
      const nhan = m.g.ma || tenSach(m.g.ten);
      tatCa.forEach(function (d) { const o = pb.rows[d.k]; o.don_vi = m.c.don_vi; o.hop_dong = m.c.so_hop_dong; o.tt_goi = nhan; });
      pb.canh_bao.push('Mau 07: dong ' + m.c.ma + ' ' + m.c.noi_dung + ' ghi so da thanh toan ' + m.c.da_giai_ngan_vnd + ' cua ca hop dong ' + (m.c.so_hop_dong || m.g.hop_dong || '') + ' (goi ' + nhan + '), goi thuoc ' + tatCa.length + ' dong chi phi (' + tatCa.map(function (d) { return d.r.name; }).join('; ') + '): da chia theo ty le gia tri de nghi; thanh toan thua, cong no xet tren ca hop dong');
    });
    // Dòng Mẫu 07 chỉ ghi tên đơn vị: nếu chỉ còn đúng một dòng chi phí chưa có số thanh toán và số giải ngân không vượt giá trị đề nghị thì tạm ghép, kèm cảnh báo
    const conTrong = det.filter(function (d) { return d.cdt > 0 && (!pb.rows[d.k] || pb.rows[d.k].tt === undefined); });
    choDonVi.forEach(function (c) {
      if (choDonVi.length === 1 && conTrong.length === 1 && c.da_giai_ngan_vnd <= conTrong[0].cdt) { const d = conTrong[0]; chia([d], c.da_giai_ngan_vnd, 'tt'); pb.rows[d.k].don_vi = c.don_vi; pb.rows[d.k].hop_dong = c.so_hop_dong; pb.canh_bao.push('Mau 07: dong ' + c.ma + ' ghi ten don vi (' + c.don_vi + ') vao cot noi dung cong viec; tam ghep voi dong chi phi con lai duy nhat chua co so thanh toan: ' + d.r.name + ' (da giai ngan ' + c.da_giai_ngan_vnd + '); CDT can ghi lai noi dung'); }
      else pb.canh_bao.push('Mau 07: dong ' + c.ma + ' ghi ten don vi (' + c.don_vi + ') vao cot noi dung cong viec, chua ghep duoc voi dong chi phi (da giai ngan ' + c.da_giai_ngan_vnd + '); CDT can ghi lai noi dung');
    });
    det.forEach(function (d) { if (d.cdt > 0 && (!pb.rows[d.k] || pb.rows[d.k].tt === undefined)) pb.canh_bao.push('Chua xac dinh so da thanh toan cua dong ' + d.r.name + ' (khong co trong Mau 07/QTDA)'); });
    const sTT = det.reduce(function (a, d) { return a + ((pb.rows[d.k] && pb.rows[d.k].tt) || 0); }, 0);
    pb.tong_tt_m07 = sTT;
    if (m03 && m03.luy_ke && m03.luy_ke.da_giai_ngan_vnd !== null && m03.luy_ke.da_giai_ngan_vnd !== undefined && sTT !== m03.luy_ke.da_giai_ngan_vnd) pb.canh_bao.push('Tong da thanh toan theo Mau 07/QTDA ' + sTT + ' khac so giai ngan luy ke Mau 03/QTDA ' + m03.luy_ke.da_giai_ngan_vnd + ' (Mau 07 co the chua cap nhat)');
  } else { pb.canh_bao.push('Khong co Mau 07/QTDA: chua tach duoc so da thanh toan theo tung dong, cong no tinh theo tong giai ngan Mau 03'); }
  // 2b. Tổng giá hợp đồng cuối cùng (đã nghiệm thu, thanh lý) khớp đúng số giải ngân lũy kế Mẫu 03: lấy giá hợp đồng cuối cùng làm số đã thanh toán từng dòng
  // (Mẫu 07 do chủ đầu tư lập thường ghi số sau kiểm toán ở cột đã giải ngân; cách Sở làm với dự án Đài PTTH)
  (function () {
    const gn = m03 && m03.luy_ke ? Number(m03.luy_ke.da_giai_ngan_vnd) : NaN;
    const sH = det.reduce(function (a, d) { return a + ((pb.rows[d.k] && pb.rows[d.k].hdc) || 0); }, 0);
    if (!(gn > 0) || !(sH > 0)) return;
    if (Math.abs(sH - gn) <= 1000) {
      det.forEach(function (d) { const o = pb.rows[d.k] = pb.rows[d.k] || { ten: d.r.name }; o.tt = o.hdc || 0; });
      pb.tt_nguon = 'hop_dong_cuoi';
      pb.canh_bao.push('So da thanh toan tung dong lay theo gia hop dong cuoi cung (sau phu luc): tong ' + sH + ' khop so giai ngan luy ke Mau 03/QTDA ' + gn + '; dong khong co hop dong (vd chi phi tham tra, phe duyet quyet toan) coi nhu chua thanh toan');
    } else pb.canh_bao.push('Tong gia hop dong cuoi cung ' + sH + ' khac so giai ngan luy ke Mau 03/QTDA ' + gn + ': so thanh toan tung dong theo Mau 07/QTDA');
  })();
  // 3. Kết quả kiểm toán/thanh tra (Phụ lục 02 cột 8; người dùng chốt 16/12/2026, thay quy tắc ngày 02/12/2026 chỉ ghép theo khoản mục):
  // báo cáo kiểm toán là một nguồn riêng: số kết quả kiểm toán chép nguyên văn từ báo cáo (bảng chi tiết từng dòng do SW-File Gop_KT bóc, không có thì bảng theo khoản mục);
  // dòng nhóm lấy số dòng nhóm của báo cáo, không tự cộng; dòng báo cáo không có thì để trống, KHÔNG lấy số chủ đầu tư bù vào.
  // Báo cáo kiểm toán có tự khớp không (cộng dòng con, tổng, bảng trong thân báo cáo, bảng chi tiết khác, công nợ) ghi pb.kt.mau_thuan cho WF-B R16, WF-C mục II.
  pb.kiem_toan = [];
  const ngKT = function (x) { return ngayDu(((x.d.kiem_toan_ct || {}).ngay_bao_cao) || (x.d.kiem_toan || {}).ngay_bao_cao || x.d.ngay_van_ban); };
  const ktDs = kiemToan.slice().sort(function (a, b) { return ngKT(a).localeCompare(ngKT(b)); });
  ktDs.forEach(function (x) {
    const k = x.d.kiem_toan || {}, c = x.d.kiem_toan_ct || {};
    pb.kiem_toan.push({ so: c.so_bao_cao || k.so_bao_cao || x.d.so_van_ban || '', ngay: ngKT(x), don_vi: c.don_vi_kiem_toan || k.don_vi_kiem_toan || x.d.co_quan_ban_hanh || '', de_nghi_vnd: Number(k.gia_tri_de_nghi_vnd) || null, kiem_toan_vnd: Number(k.gia_tri_kiem_toan_vnd) || null, ket_luan: k.ket_luan_tom_tat || '', ref: x.ref });
  });
  // Báo cáo dùng để ghép: báo cáo mới nhất (bản cũ do WF-U chuyển sang _Ban_Cu nên không còn trong hồ sơ)
  const ktX = ktDs.length ? ktDs[ktDs.length - 1] : null;
  if (ktX) (function () {
    const k = ktX.d.kiem_toan || {}, c = ktX.d.kiem_toan_ct || {};
    const so = function (v) { return v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Math.round(Number(v)); };
    const nhan = (c.so_bao_cao || k.so_bao_cao || ktX.src);
    const fm = function (v) { let s = String(Math.abs(Math.round(v))); let o = ''; while (s.length > 3) { o = '.' + s.slice(-3) + o; s = s.slice(0, -3); } return (v < 0 ? '-' : '') + s + o; };
    const lech = function (a, b) { return a !== null && b !== null && Math.abs(a - b) > 1000; };
    const nn = function (s) { return boDau(s).replace(/^\s*(chi phí|lệ phí|phí)\s+/, '').replace(/[^0-9a-zà-ỹđ ]/g, ' ').replace(/\s+/g, ' ').trim(); };
    const laTongKT = function (a) { return a.ma === 'TONG' || /^(t(ổ|o)ng|cộng)/i.test(String(a.ten || '').trim()); };
    // Dòng báo cáo: bảng chi tiết; không có thì bảng theo khoản mục (mọi dòng là dòng nhóm)
    let ds = (Array.isArray(c.chi_tiet) ? c.chi_tiet : []).map(function (a) { return { ma: String(a.ma || ''), ten: String(a.ten || ''), cha: a.cha ? String(a.cha) : null, dn: so(a.de_nghi_vnd), kt: so(a.kiem_toan_vnd), dt: so(a.du_toan_vnd) }; });
    const coCT = ds.length > 0;
    if (!coCT) ds = (Array.isArray(k.chi_tiet) ? k.chi_tiet : []).filter(function (a) { return a && has(a.khoan_muc); }).map(function (a, i) { return { ma: String(i + 1), ten: String(a.khoan_muc), cha: null, dn: so(a.gia_tri_de_nghi_vnd), kt: so(a.gia_tri_kiem_toan_vnd), dt: null }; });
    // cây dòng: cha của một dòng là dòng gần nhất phía trên có ma bằng ô cha
    ds.forEach(function (a, i) { a.tong = laTongKT(a); a.p = null; if (a.cha && !a.tong) { for (let j = i - 1; j >= 0; j--) { if (ds[j].ma === a.cha && !ds[j].tong) { a.p = ds[j]; break; } } } a.con = []; });
    ds.forEach(function (a) { if (a.p) a.p.con.push(a); });
    const goc = ds.filter(function (a) { return !a.p && !a.tong; });
    const kt = pb.kt = {
      so: nhan, ngay: ngKT(ktX), ref: ktX.ref, don_vi: c.don_vi_kiem_toan || k.don_vi_kiem_toan || ktX.d.co_quan_ban_hanh || '', loai: c.loai || null,
      y_kien: c.y_kien || null, y_kien_nguyen_van: c.y_kien_nguyen_van || k.ket_luan_tom_tat || null, nguyen_nhan_chenh: c.nguyen_nhan_chenh || null,
      kien_nghi: c.kien_nghi || [], can_cu: c.can_cu || [], hop_dong_kiem_toan: c.hop_dong_kiem_toan || null, ho_so_cdt_dinh_kem: c.ho_so_cdt_dinh_kem || null,
      co_chi_tiet: coCT, tong_dn: so(k.gia_tri_de_nghi_vnd), tong_kt: so(k.gia_tri_kiem_toan_vnd),
      tong_hop: c.tong_hop || [], nguon_von: c.nguon_von || [], tai_san: c.tai_san || [], cong_no: c.cong_no || [],
      cong_no_hop_dong: (c.cong_no_hop_dong || []).slice(0, 80), dieu_chinh: (c.dieu_chinh || []).slice(0, 40),
      dong: ds.map(function (a) { return { ma: a.ma, ten: a.ten, cha: a.p ? a.p.ma : null, dn: a.dn, kt: a.kt }; }),
      chua_ghep: [], rieng: [], mau_thuan: []
    };
    const tongCT = ds.filter(function (a) { return a.tong; })[0];
    if (tongCT) { if (tongCT.kt !== null) kt.tong_kt = tongCT.kt; if (tongCT.dn !== null) kt.tong_dn = tongCT.dn; }
    // ---- ghép từng dòng báo cáo vào dòng chi phí (Raw) ----
    const nhomRaw = all.filter(function (r) { return r.is_summary_group && !laTong(r); }).map(function (r) { return { r: r, k: khoaDong(r), cat: catOf(r.name), nhom: true }; });
    const dinh = det.filter(function (d) { return !has(d.r.parent_code) || !nhomTen[String(d.r.parent_code)]; });
    const ganKT = function (dRaw, a, cach) { const o = pb.rows[dRaw.k] = pb.rows[dRaw.k] || { ten: dRaw.r.name }; o.kt = a.kt; o.kt_ten = a.ten; if (cach) o.kt_cach = cach; a.raw = dRaw; };
    const coSo = function (a) { return a.kt !== null || a.dn !== null; };
    const daDung = {};
    // dòng nhóm của báo cáo -> dòng nhóm hoặc dòng khoản mục lớn của bảng chi phí cùng khoản mục
    goc.forEach(function (a) {
      const cat = catOf(a.ten);
      let ung = nhomRaw.concat(dinh).filter(function (d) { return cat && (d.nhom ? d.cat : catOf(d.r.name) || d.cat) === cat && !daDung[d.k]; });
      if (ung.length > 1) { let tot = -1, kq = []; ung.forEach(function (d) { const g = giongDX(d.r.name, a.ten); if (g > tot + 1e-9) { tot = g; kq = [d]; } else if (Math.abs(g - tot) <= 1e-9) kq.push(d); }); ung = kq; }
      if (ung.length === 1) { daDung[ung[0].k] = true; ganKT(ung[0], a); }
    });
    // dòng con: trong các dòng con của dòng chi phí đã ghép (không ghép được dòng nhóm thì trong mọi dòng cùng khoản mục)
    goc.forEach(function (a) {
      const con = a.con.filter(coSo); if (!con.length) return;
      let ung;
      if (a.raw && a.raw.nhom) ung = det.filter(function (d) { return String(d.r.parent_code) === String(a.raw.r.code); });
      else if (a.raw) { if (!(con.length === 1 && con[0].kt === a.kt)) con.forEach(function (x) { kt.rieng.push({ ma: x.ma, ten: x.ten, cha: a.ma, dn: x.dn, kt: x.kt, dong_cdt: a.raw.r.name }); }); return; }
      else { const cat = catOf(a.ten); ung = det.filter(function (d) { return cat && d.cat === cat; }); }
      ung = ung.filter(function (d) { return !daDung[d.k]; });
      const chua = function () { return con.filter(function (x) { return !x.raw; }); };
      const lay = function (x, d, cach) { daDung[d.k] = true; ung = ung.filter(function (u) { return u !== d; }); ganKT(d, x, cach); };
      chua().forEach(function (x) { const m = ung.filter(function (d) { return nn(d.r.name) === nn(x.ten); }); if (m.length === 1) lay(x, m[0]); });
      // CĐT lập hồ sơ nộp Sở theo số kiểm toán: số đề nghị của dòng bằng số kiểm toán (hoặc số đề nghị trong báo cáo) của đúng một dòng
      chua().forEach(function (x) { [x.kt, x.dn].some(function (v) { if (!(v > 0)) return false; const m = ung.filter(function (d) { return d.cdt === v; }); if (m.length === 1 && chua().filter(function (y) { return y.kt === v || y.dn === v; }).length === 1) { lay(x, m[0]); return true; } return false; }); });
      chua().forEach(function (x) { let tot = 0, kq = []; ung.forEach(function (d) { if (giong(d.r.name, x.ten) < 0.5) return; const g = giongDX(d.r.name, x.ten); if (g > tot + 1e-9) { tot = g; kq = [d]; } else if (Math.abs(g - tot) <= 1e-9) kq.push(d); }); if (kq.length === 1) lay(x, kq[0]); });
      const con1 = chua(), du1 = ung.filter(function (d) { return d.cdt > 0; });
      if (con1.length === 1 && du1.length === 1) lay(con1[0], du1[0], 'con lai duy nhat trong nhom');
    });
    if (tongCT) { const rt = all.filter(laTong)[0]; if (rt) ganKT({ r: rt, k: khoaDong(rt) }, tongCT); }
    ds.filter(function (a) { return !a.raw && !a.tong && coSo(a) && !(a.p && a.p.raw && !a.p.raw.nhom); }).forEach(function (a) {
      kt.chua_ghep.push({ ma: a.ma, ten: a.ten, cha: a.p ? a.p.ma : null, dn: a.dn, kt: a.kt });
      pb.canh_bao.push('Kiem toan ' + nhan + ': dong ' + a.ma + ' ' + a.ten + ' (kiem toan ' + (a.kt === null ? 'trong' : a.kt) + ') chua ghep duoc voi dong chi phi nao cua bang chu dau tu: chuyen vien nhap tay cot ket qua kiem toan (Phu luc 02 cot 8)');
    });
    Object.keys(pb.rows).forEach(function (kk) { const o = pb.rows[kk]; if (o.kt_cach) pb.canh_bao.push('Kiem toan ' + nhan + ': dong ' + o.kt_ten + ' ghep voi dong chi phi ' + o.ten + ' (' + o.kt_cach + '), chuyen vien kiem tra'); });
    // ---- báo cáo kiểm toán có tự khớp không (chỉ báo, không sửa số) ----
    const mt = function (s) { kt.mau_thuan.push(s); };
    ds.forEach(function (a) {
      if (!a.con.length) return;
      [['kt', 'kiểm toán'], ['dn', 'đề nghị']].forEach(function (p) { if (a[p[0]] === null || !a.con.some(function (x) { return x[p[0]] !== null; })) return; const s = a.con.reduce(function (t, x) { return t + (x[p[0]] || 0); }, 0); if (lech(s, a[p[0]])) mt('Bảng chi tiết chi phí: dòng ' + a.ma + ' "' + a.ten + '" ghi giá trị ' + p[1] + ' ' + fm(a[p[0]]) + ', cộng các dòng con ' + fm(s) + ', lệch ' + fm(a[p[0]] - s) + '.'); });
    });
    if (tongCT) [['kt', 'kiểm toán'], ['dn', 'đề nghị']].forEach(function (p) { if (tongCT[p[0]] === null) return; const s = goc.reduce(function (t, x) { return t + (x[p[0]] || 0); }, 0); if (lech(s, tongCT[p[0]])) mt('Bảng chi tiết chi phí: dòng tổng cộng ghi giá trị ' + p[1] + ' ' + fm(tongCT[p[0]]) + ', cộng các khoản mục ' + fm(s) + ', lệch ' + fm(tongCT[p[0]] - s) + '.'); });
    if (tongCT && tongCT.kt !== null && lech(so(k.gia_tri_kiem_toan_vnd), tongCT.kt)) mt('Giá trị kiểm toán tổng ở phần kết quả ' + fm(so(k.gia_tri_kiem_toan_vnd)) + ' khác dòng tổng bảng chi tiết ' + fm(tongCT.kt) + '.');
    (c.tong_hop || []).forEach(function (h) {
      const hk = so(h.kiem_toan_vnd); if (hk === null) return;
      const laT = /^(t(ổ|o)ng|cộng)/i.test(String(h.ten || '').trim());
      const a = laT ? tongCT : goc.filter(function (x) { return catOf(x.ten) && catOf(x.ten) === catOf(h.ten); })[0];
      if (coCT && a && a.kt !== null && lech(hk, a.kt)) mt('Bảng chi phí đầu tư trong thân báo cáo ghi "' + h.ten + '" kiểm toán ' + fm(hk) + ', bảng chi tiết ghi ' + fm(a.kt) + '.');
    });
    (c.bang_phu || []).forEach(function (b) {
      const dd = (b.dong || []).map(function (a) { return { ma: String(a.ma || ''), ten: String(a.ten || ''), cha: a.cha ? String(a.cha) : null, kt: so(a.kiem_toan_vnd) }; });
      dd.forEach(function (a, i) { a.tong = laTongKT(a); a.p = null; if (a.cha && !a.tong) { for (let j = i - 1; j >= 0; j--) { if (dd[j].ma === a.cha && !dd[j].tong) { a.p = dd[j]; break; } } } a.con = []; });
      dd.forEach(function (a) { if (a.p) a.p.con.push(a); });
      const tb = '"' + (b.ten_bang || 'bảng chi tiết khác') + '"';
      dd.forEach(function (a) { if (a.kt === null || !a.con.some(function (x) { return x.kt !== null; })) return; const s = a.con.reduce(function (t, x) { return t + (x.kt || 0); }, 0); if (lech(s, a.kt)) mt('Bảng ' + tb + ': dòng ' + a.ma + ' "' + a.ten + '" ghi số kiểm toán ' + fm(a.kt) + ', cộng các dòng con ' + fm(s) + ', lệch ' + fm(a.kt - s) + '.'); });
      const tb0 = dd.filter(function (a) { return a.tong; })[0];
      if (tb0 && tb0.kt !== null) { const s = dd.filter(function (a) { return !a.p && !a.tong; }).reduce(function (t, x) { return t + (x.kt || 0); }, 0); if (lech(s, tb0.kt)) mt('Bảng ' + tb + ': dòng tổng cộng ghi ' + fm(tb0.kt) + ', cộng các khoản mục ' + fm(s) + '.'); }
      // cùng một dòng chi phí mà bảng này ghi số kiểm toán khác bảng chi tiết chi phí
      if (coCT) dd.forEach(function (a) {
        if (a.kt === null || a.tong) return;
        let m = ds.filter(function (x) { return !x.tong && nn(x.ten) === nn(a.ten); });
        if (!m.length && !a.p) m = goc.filter(function (x) { return catOf(x.ten) && catOf(x.ten) === catOf(a.ten); });
        if (m.length === 1 && m[0].kt !== null && lech(a.kt, m[0].kt)) mt('Bảng ' + tb + ' ghi "' + a.ten + '" kiểm toán ' + fm(a.kt) + ', bảng chi tiết chi phí ghi ' + fm(m[0].kt) + '.');
      });
    });
    const cn = (c.cong_no_hop_dong || []).map(function (r) { return { stt: r.stt, ten: r.don_vi || r.khoan_muc, kt: so(r.kiem_toan_vnd), dgn: so(r.da_giai_ngan_vnd), thu: so(r.phai_thu_kt_vnd), tra: so(r.phai_tra_kt_vnd) }; });
    if (cn.length) {
      const t0 = cn.filter(function (r) { return r.stt === 'TONG'; })[0], cr = cn.filter(function (r) { return r.stt !== 'TONG'; });
      if (t0) [['kt', 'số kiểm toán'], ['dgn', 'vốn đã giải ngân'], ['thu', 'phải thu'], ['tra', 'phải trả']].forEach(function (p) { if (t0[p[0]] === null) return; const s = cr.reduce(function (t, x) { return t + (x[p[0]] || 0); }, 0); if (lech(s, t0[p[0]])) mt('Bảng công nợ theo hợp đồng: dòng tổng cột ' + p[1] + ' ' + fm(t0[p[0]]) + ', cộng các dòng ' + fm(s) + '.'); });
      if (t0 && t0.kt !== null && kt.tong_kt !== null && lech(t0.kt, kt.tong_kt)) mt('Bảng công nợ theo hợp đồng: tổng số kiểm toán ' + fm(t0.kt) + ' khác tổng giá trị kiểm toán ' + fm(kt.tong_kt) + '.');
      cr.forEach(function (r) { if (r.kt === null || r.dgn === null) return; const thu = Math.max(0, r.dgn - r.kt), tra = Math.max(0, r.kt - r.dgn); if (lech(r.thu === null ? 0 : r.thu, thu) || lech(r.tra === null ? 0 : r.tra, tra)) mt('Bảng công nợ theo hợp đồng: dòng ' + r.stt + ' ' + r.ten + ' số kiểm toán ' + fm(r.kt) + ', đã giải ngân ' + fm(r.dgn) + ' nhưng ghi phải thu ' + fm(r.thu || 0) + ', phải trả ' + fm(r.tra || 0) + '.'); });
      ['phai_thu', 'phai_tra'].forEach(function (l) { const t1 = (c.cong_no || []).filter(function (r) { return r.loai === l && /^t(ổ|o)ng$|^TONG$/i.test(String(r.don_vi)); })[0]; const s = cr.reduce(function (t, x) { return t + ((l === 'phai_thu' ? x.thu : x.tra) || 0); }, 0); if (t1 && so(t1.kiem_toan_vnd) !== null && lech(so(t1.kiem_toan_vnd), s)) mt('Công nợ ' + (l === 'phai_thu' ? 'phải thu' : 'phải trả') + ' trong thân báo cáo ' + fm(so(t1.kiem_toan_vnd)) + ' khác bảng công nợ theo hợp đồng ' + fm(s) + '.'); });
    }
    kt.mau_thuan.forEach(function (s) { pb.canh_bao.push('BAO CAO KIEM TOAN ' + nhan + ' KHONG TU KHOP: ' + s); });
  })();
  khacDA.forEach(function (v) { pb.canh_bao.push('VAN BAN KHAC DU AN: ' + v.src + ' ghi dia danh ' + v.xa + ' (khong khop dia danh cua du an), khong dung de tong hop; de nghi CDT kiem tra, nop dung van ban'); });
  canhHT.concat(canhDV).forEach(function (c) { pb.canh_bao.push(c); });
  if (qdDA.length) { const g0 = qdDA.filter(function (x) { return !laDC(x); })[0] || qdDA[0]; pb.qd_du_an = { so: g0.d.so_van_ban || '', ngay: ngayDu(g0.d.ngay_van_ban) }; }
  // 4. Cột 3 Phụ lục 02 (Tổng dự toán được duyệt) theo hồ sơ dự toán (người dùng chốt 02/12/2026): khoản mục lớn lấy ở bảng tổng hợp,
  // dòng chi phí chi tiết (tư vấn, chi phí khác...) lấy các dòng con của bảng tính chi tiết, ghép theo tên trong cùng khoản mục; nhiều dòng dự toán
  // cùng một dòng chi phí thì cộng (ghi dạng công thức); dòng dự toán không có dòng chi phí tương ứng thì thêm dòng chỉ có cột 3.
  (function () {
    const dtDocs = docs.filter(function (x) { return x.d.du_toan && Array.isArray(x.d.du_toan.hang_muc) && x.d.du_toan.hang_muc.length; })
      .sort(function (a, b) { return String(b.d.ngay_van_ban || '').localeCompare(String(a.d.ngay_van_ban || '')) || b.d.du_toan.hang_muc.length - a.d.du_toan.hang_muc.length; });
    if (!dtDocs.length) return;
    const so = function (n) { n = Number(n); return n > 0 ? Math.round(n) : 0; };
    const ma = function (h, i) { return String(has(h.ma) ? h.ma : 'r' + i).trim().replace(/\.$/, ''); };
    const dsCua = function (doc) {
      if (doc._ds) return doc._ds;
      const hm = doc.d.du_toan.hang_muc.filter(function (h) { return h && has(h.ten); });
      const ds = hm.map(function (h, i) { return { ma: ma(h, i), ten: String(h.ten).trim(), cha: has(h.cha) ? String(h.cha).trim().replace(/\.$/, '') : null, v: so(h.gia_tri_vnd) }; });
      // Mã dòng lặp lại giữa các nhóm (mỗi nhóm đánh lại 1, 2, 3...): cha của một dòng là dòng GẦN NHẤT phía trên có mã bằng mã cha
      ds.forEach(function (d, i) {
        let cha = d.cha && d.cha !== d.ma ? d.cha : null;
        if (!cha) { const m = d.ma.match(/^(.+)\.[^.]+$/); if (m) cha = m[1]; }
        d.p = null; if (cha) for (let j = i - 1; j >= 0; j--) { if (ds[j].ma === cha) { d.p = ds[j]; break; } }
      });
      ds.forEach(function (d) { d.con = ds.filter(function (c) { return c.p === d; }); });
      doc._ds = ds; return ds;
    };
    // viết tắt hay gặp trong bảng dự toán; bỏ phần ghi căn cứ trong ngoặc ("(Bảng 2.2 Thông tư 12/2021/TT-BXD)") khi so tên (người dùng chốt 14/12/2026)
    const chuanDT = function (t) { return String(t || '').replace(/\([^()]*\)/g, ' ').replace(/\bBC\s*KTKT\b|\bBCKTKT\b/gi, 'báo cáo kinh tế kỹ thuật').replace(/\bBCNCKT\b/gi, 'báo cáo nghiên cứu khả thi').replace(/\bQLDA\b/gi, 'quản lý dự án').replace(/\bTVGS\b/gi, 'tư vấn giám sát').replace(/\s+/g, ' ').trim(); };
    const viecDau = function (t) { const b = boDau(t).replace(/hsmt|hsdt/g, ' '); let tot = null, vt = 1e9; VIEC.forEach(function (v) { const i = b.indexOf(v); if (i >= 0 && i < vt) { vt = i; tot = v; } }); return tot; };
    // chỉ đi xuống khi các dòng con là khoản chi phí ("Chi phí thẩm tra thiết kế", "Chi phí thẩm tra dự toán"); dòng con chia theo hạng mục công trình ("Các hạng mục giống nhau") thì dừng ở dòng cha
    const laCP = function (t) { return /chi phí|phí|thuế|dự phòng/i.test(String(t || '')); };
    const laCua = function (g) { const la = []; const duyet = function (d) { if (d.con.length && d.con.some(function (c) { return laCP(c.ten); })) d.con.forEach(duyet); else if (d !== g) la.push(d); }; duyet(g); return la; };
    const tong = function (a) { return a.reduce(function (s, d) { return s + d.v; }, 0); };
    const laTongDT = function (t) { return /^t(ổ|o)ng/i.test(t); };
    const tenVB = function (doc) { return (doc.d.so_van_ban || doc.src) + (doc.d.ngay_van_ban ? ' ngay ' + doc.d.ngay_van_ban : ''); };
    // 0. Chọn văn bản dự toán (người dùng chốt 21/12/2026, thay quy tắc "văn bản dự toán mới nhất" ngày 08/12/2026): chỉ văn bản có ĐỦ các khoản mục mà bảng chi phí
    //    của CĐT có số đề nghị (trừ bồi thường, hỗ trợ, tái định cư: không thuộc dự toán xây dựng; thiết bị coi là có khi văn bản gộp vào xây dựng) mới làm dự toán
    //    dòng tổng và khoản mục; văn bản chỉ có một phần khoản mục (dự toán chi phí chuẩn bị đầu tư, đề cương, quy hoạch...) chỉ cho số dòng chi tiết (bước 2).
    //    Thứ tự: QĐ dự toán riêng đủ khoản mục mới nhất; không có thì QĐ phê duyệt/điều chỉnh dự án (Doc_Exact_Store đánh dấu _du_toan_du_phong); không có thì không có dự toán.
    const canCo = []; det.forEach(function (d) { if (d.cdt > 0 && d.cat !== 'BT' && canCo.indexOf(d.cat) < 0) canCo.push(d.cat); });
    const thieuKM = function (doc) { const c = {}; dsCua(doc).forEach(function (d) { if (!d.p && !laTongDT(d.ten)) { const k = catOf(d.ten); if (k) c[k] = 1; } }); return canCo.filter(function (k) { return !c[k] && !(k === 'TB' && c.XD); }); };
    const duKM = function (doc) { return !thieuKM(doc).length; };
    const x = dtDocs.filter(function (d) { return !d.d._du_toan_du_phong && duKM(d); })[0] || dtDocs.filter(function (d) { return d.d._du_toan_du_phong && duKM(d); })[0] || null;
    const mpDocs = dtDocs.filter(function (d) { return !d.d._du_toan_du_phong && !duKM(d); });
    const nhom = {}, them = [], canh = [], dtRow = {}, chiTiet = {};
    if (mpDocs.length) {
      const thieu = []; mpDocs.forEach(function (d) { thieuKM(d).forEach(function (k) { if (thieu.indexOf(k) < 0) thieu.push(k); }); });
      const dsTen = []; mpDocs.forEach(function (d) { if (dsTen.indexOf(tenVB(d)) < 0) dsTen.push(tenVB(d)); });
      const ten = dsTen.slice(0, 5).join('; ') + (dsTen.length > 5 ? ' va ' + (dsTen.length - 5) + ' van ban khac' : '');
      canh.push('DU TOAN: ' + ten + ' chi co mot phan khoan muc (thieu ' + thieu.join(', ') + ' so voi bang chi phi cua CDT): khong dung lam du toan dong tong, khoan muc' +
        (x ? '; du toan lay theo ' + tenVB(x) + (x.d._du_toan_du_phong ? ' (QD phe duyet/dieu chinh du an)' : '') : '; ho so khong co van ban du toan du khoan muc, giu so Mau 04') + '; chi lay dong chi tiet trung ten');
    }
    // 1. Tổng từng khoản mục theo văn bản dự toán đã chọn ở bước 0
    if (x) dsCua(x).filter(function (d) { return !d.p; }).forEach(function (g) {
      const cat = catOf(g.ten); if (!cat || laTongDT(g.ten)) return;
      nhom[cat] = (nhom[cat] || 0) + g.v;
      const la = laCua(g); if (!la.length) return;
      const sLa = tong(la);
      if (g.v && sLa !== g.v) canh.push('DU TOAN: ' + g.ten + ' theo bang tong hop ' + g.v + ' khac tong cac dong chi tiet ' + sLa + ' (chenh ' + (g.v - sLa) + '); kiem tra bang tinh chi tiet');
      const o = chiTiet[cat] = chiTiet[cat] || { doc: x, la: [] }; o.la = o.la.concat(la);
    });
    // 2. Văn bản mới nhất không ghi dòng chi tiết của khoản mục: lấy dòng chi tiết ở bảng dự toán chi tiết gần nhất có tổng các dòng chi tiết
    //    bằng tổng khoản mục của văn bản mới nhất (lệch ≤ 1.000 đồng do làm tròn); lệch thì không lấy, cảnh báo (người dùng chốt 14/12/2026)
    //    Khoản mục vẫn chưa có dòng chi tiết: lấy dòng chi tiết trùng tên ở văn bản dự toán chỉ có một phần khoản mục (mới nhất trước; người dùng chốt 21/12/2026);
    //    dòng loại này không ghép được dòng chi phí thì bỏ (không thêm dòng chỉ có cột 3).
    (x ? Object.keys(nhom) : canCo).forEach(function (cat) {
      if (chiTiet[cat]) return;
      let lech = null;
      for (let i = 0; x && i < dtDocs.length; i++) {
        const y = dtDocs[i]; if (y === x) continue;
        let la = []; dsCua(y).filter(function (d) { return !d.p && !laTongDT(d.ten) && catOf(d.ten) === cat; }).forEach(function (g) { la = la.concat(laCua(g)); });
        if (!la.length) continue;
        const sLa = tong(la);
        if (Math.abs(sLa - nhom[cat]) <= 1000) { chiTiet[cat] = { doc: y, la: la }; break; }
        if (!lech) lech = { y: y, s: sLa };
      }
      if (!chiTiet[cat]) {
        const daCo = {}, la = [];
        mpDocs.forEach(function (y) { dsCua(y).filter(function (d) { return !d.p && !laTongDT(d.ten) && catOf(d.ten) === cat; }).forEach(function (g) { laCua(g).forEach(function (d) { const k = chuanDT(d.ten).toLowerCase(); if (daCo[k]) return; daCo[k] = 1; d.doc = y; d._mp = 1; la.push(d); }); }); });
        if (la.length) chiTiet[cat] = { doc: null, la: la, mp: true };
      }
      if (!chiTiet[cat] && lech) canh.push('DU TOAN: khoan muc ' + cat + ': ' + tenVB(x) + ' khong ghi dong chi tiet; bang du toan chi tiet ' + tenVB(lech.y) + ' co tong cac dong chi tiet ' + lech.s + ' khac ' + nhom[cat] + ' (chenh ' + (lech.s - nhom[cat]) + '): khong lay dong chi tiet, chuyen vien kiem tra');
    });
    // 3. Ghép dòng dự toán với dòng chi phí: mỗi dòng dự toán vào một dòng chi phí; một dòng chi phí chỉ cộng nhiều dòng dự toán cùng việc, cùng đối tượng
    //    (giám sát thi công không gộp với giám sát khảo sát; thẩm định giá thiết bị không gộp với thẩm định hồ sơ mời thầu) (người dùng chốt 14/12/2026)
    const tcN = {}; const tc = function (t) { return tcN[t] = tcN[t] || tinhChat(t); };
    const hop = function (a, b) { const A = tc(a), B = tc(b); return hopTC(A, B) && hopTC(B, A); };
    const cap = [];
    Object.keys(chiTiet).forEach(function (cat) {
      const la = chiTiet[cat].la, ung = det.filter(function (d) { return d.cat === cat; });
      la.forEach(function (d) {
        // dòng con không ghi giai đoạn thì lấy giai đoạn ghi ở dòng cha ("Chi phí khảo sát giai đoạn thiết kế cơ sở" → "Khảo sát địa hình - địa chất")
        let gdCha = ''; if (!/giai đoạn/i.test(d.ten)) for (let q = d.p; q && !gdCha; q = q.p) { const m = String(q.ten).match(/giai đoạn[^,;()]*/i); if (m) gdCha = ' ' + m[0]; }
        const ten = chuanDT(d.ten + gdCha); d.tenC = ten; d.doc = d.doc || chiTiet[cat].doc;
        // cùng điểm thì ưu tiên dòng có giá trị đề nghị gần giá trị dự toán
        const gan = function (r, s) { const c = r.cdt || r.dt || 0; cap.push({ d: d, r: r, s: s + (c && d.v ? 0.05 * Math.min(c, d.v) / Math.max(c, d.v) : 0) }); };
        // chi phí tư vấn: phải cùng tính chất công việc (việc, đối tượng, giai đoạn)
        const ok = function (r) { return cat !== 'TV' || !tc(ten).viec || !tc(r.r.name).viec || hop(r.r.name, ten); };
        ung.forEach(function (r) { const s2 = Math.max(giong(r.r.name, ten), giongDX(r.r.name, ten)); if (s2 > 0.5 && ok(r)) gan(r, s2); });
        if (cat === 'TV') {
          // việc chính của dòng dự toán là việc nêu ĐẦU TIÊN trong tên ("giám sát khảo sát địa chất" là giám sát): trong khoản mục có đúng một dòng chi phí cùng việc thì ghép vào dòng đó
          const pv = viecDau(ten); const c0 = pv ? ung.filter(function (r) { return viec(r.r.name).indexOf(pv) >= 0 && ok(r); }) : []; if (c0.length === 1) gan(c0[0], 0.5);
          // một hợp đồng tư vấn thường gồm nhiều dòng dự toán cùng việc (thẩm tra thiết kế và thẩm tra dự toán): trong khoản mục chỉ có đúng một dòng chi phí cùng tính chất thì ghép vào dòng đó
          const v0 = viec(ten); const c1 = v0.length ? ung.filter(function (r) { return viec(r.r.name).some(function (v) { return v0.indexOf(v) >= 0; }) && ok(r); }) : []; if (c1.length === 1) gan(c1[0], 0.5);
          const c2 = tc(ten).viec ? ung.filter(function (r) { return tc(r.r.name).viec && hop(r.r.name, ten); }) : []; if (c2.length === 1) gan(c2[0], 0.5);
        }
        // khoản mục chỉ có một dòng dự toán và một dòng chi phí (chi phí quản lý dự án, dự phòng): ghép thẳng
        if (la.length === 1 && ung.length === 1) gan(ung[0], 0.5);
      });
    });
    cap.sort(function (a, b) { return b.s - a.s; });
    const rowLa = {};
    cap.forEach(function (p) {
      if (p.d._gan) return;
      const ds0 = rowLa[p.r.k] || [];
      if (ds0.length && !ds0.every(function (o) { return hop(o.tenC, p.d.tenC); })) return;
      p.d._gan = 1; rowLa[p.r.k] = ds0.concat([p.d]);
    });
    Object.keys(chiTiet).forEach(function (cat) { chiTiet[cat].la.forEach(function (d) { if (!d._gan && !d._mp) them.push({ cat: cat, ma: d.ma, ten: d.ten, gia: d.v }); }); });
    det.forEach(function (r) {
      const a = rowLa[r.k]; if (!a) return;
      const mp = a.some(function (d) { return d._mp; }), vb = []; a.forEach(function (d) { if (d.doc !== x && vb.indexOf(tenVB(d.doc)) < 0) vb.push(tenVB(d.doc)); });
      dtRow[r.k] = { ct: a.map(function (d) { return d.v; }), ten: a.map(function (d) { return d.ten; }), nguon: mp ? vb.join('; ') : (a[0].doc !== x ? tenVB(a[0].doc) : ''), mp: mp };
    });
    Object.keys(dtRow).forEach(function (k) {
      const o = pb.rows[k] = pb.rows[k] || { ten: (det.filter(function (d) { return d.k === k; })[0] || { r: {} }).r.name };
      o.dt = dtRow[k].ct.reduce(function (a, b) { return a + b; }, 0); o.dt_ct = dtRow[k].ct; o.dt_ten = dtRow[k].ten;
      if (dtRow[k].nguon) o.dt_nguon = dtRow[k].nguon;
      if (dtRow[k].mp) o.dt_mot_phan = 1;
      const r0 = det.filter(function (d) { return d.k === k; })[0];
      if (r0 && r0.dt && r0.dt !== o.dt) canh.push('DU TOAN: dong ' + o.ten + ' ghi du toan ' + r0.dt + ' o bang chi phi cua CDT, ho so du toan ' + o.dt + '; Phu luc 02 lay theo ho so du toan');
    });
    // hai dòng chi phí cùng giá trị dự toán (dễ là nhập nhầm)
    // chỉ xét các dòng đã ghép với dòng chi phí, trong cùng khoản mục (dòng thêm như thẩm định HSMT và thẩm định KQLCNT thường bằng nhau theo định mức)
    const catK = {}; det.forEach(function (d) { catK[d.k] = d.cat; });
    const theoGT = {}; Object.keys(dtRow).forEach(function (k) { const v = pb.rows[k].dt; if (v >= 1000000) { const kk = catK[k] + '|' + v; (theoGT[kk] = theoGT[kk] || []).push(pb.rows[k].ten); } });
    Object.keys(theoGT).forEach(function (v) { if (theoGT[v].length > 1) canh.push('DU TOAN: cac dong ' + theoGT[v].join('; ') + ' cung gia tri du toan ' + v.split('|')[1] + '; kiem tra lai'); });
    const tongNhom = Object.keys(nhom).reduce(function (a, c) { return a + nhom[c]; }, 0), tongDT = x ? so(x.d.du_toan.tong_du_toan_vnd) : 0;
    if (x && tongDT && Math.abs(tongNhom - tongDT) > 1000) canh.push('DU TOAN: tong cac khoan muc ' + tongNhom + ' khac tong du toan ' + tongDT);
    if (them.length) canh.push('DU TOAN: ' + them.length + ' dong du toan khong co dong chi phi tuong ung trong bao cao quyet toan cua CDT (' + them.map(function (t) { return t.ten + ' ' + t.gia; }).join('; ') + '); Phu luc 02 them dong chi ghi cot 3');
    const ctKhac = {}; Object.keys(chiTiet).forEach(function (c) {
      if (chiTiet[c].mp) { const vb = []; chiTiet[c].la.forEach(function (d) { if (d._gan && vb.indexOf(tenVB(d.doc)) < 0) vb.push(tenVB(d.doc)); }); if (vb.length) ctKhac[c] = vb.join('; '); return; }
      if (chiTiet[c].doc !== x) ctKhac[c] = tenVB(chiTiet[c].doc);
    });
    if (x) {
      pb.du_toan = { nguon: tenVB(x), tong: tongDT || tongNhom, nhom: nhom, them: them, chi_tiet: ctKhac };
      if (x.d._du_toan_du_phong) { pb.du_toan.theo_qd_du_an = true; canh.push('DU TOAN THEO QD DU AN: cac QD du toan rieng chi co mot phan khoan muc, lay QD phe duyet/dieu chinh du an ' + tenVB(x) + ' lam QD phe duyet du toan'); }
    } else {
      pb.du_toan = { nguon: '', mot_phan: mpDocs.map(tenVB).filter(function (t, i, m) { return m.indexOf(t) === i; }), chi_tiet: ctKhac };
    }
    canh.forEach(function (c) { pb.canh_bao.push(c); });
  })();
  dat('phan_bo_json', JSON.stringify(pb), cpDoc.ref);
}
// ---- Danh mục văn bản của dự án (cho Phụ lục 01 và kiểm tra thiếu hồ sơ) ----
// Nguồn theo thứ tự ưu tiên: file gốc trong hồ sơ > văn bản được dẫn chiếu trong văn bản khác > Mẫu 02/QTDA do CĐT kê khai.
// Người ký, chức vụ chỉ lấy từ file gốc; văn bản chỉ có dẫn chiếu thì để trống, không suy đoán.
// Chuẩn số hiệu để so: bỏ dấu thanh (ỦBND = UBND), chuẩn Đ→D (HĐ = HD, QĐ = QD), ký tự lạ do đọc scan (ˆ ^ ~ ¨…) thành '?' (người dùng chốt 16/12/2026, bổ sung 23/12/2026)
const chuanSoVB = function (v) { return String(v || '').normalize('NFC').toUpperCase().replace(/^\s*SỐ\s*:?/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Đ/g, 'D').normalize('NFC').replace(/[\s\-–_.()]/g, '').replace(/(^|\/)0+(\d)/g, '$1$2').replace(/[^0-9A-Z\/&,:+?]/g, '?'); };
// Hai số là một khi giống hệt, hoặc cùng độ dài và chỉ khác ở chỗ một bên có ký tự lạ ('?') đứng thay một chữ cái (5138ˆ/QĐ-CAT-PH10 = 5138A/QĐ-CAT-PH10)
const khopSo = function (a, b) {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length || (a.indexOf('?') < 0 && b.indexOf('?') < 0)) return false;
  for (let i = 0; i < a.length; i++) { const x = a[i], y = b[i]; if (x === y) continue; if ((x === '?' && /[A-Z]/.test(y)) || (y === '?' && /[A-Z]/.test(x))) continue; return false; }
  return true;
};
const coKyLa = function (so) { return chuanSoVB(so).indexOf('?') >= 0; };
// Biến thể số hiệu (lệch dấu '/' ↔ '.' ↔ khoảng trắng, thiếu năm, chỉ có số đầu, gõ lệch 1–2 chữ ký hiệu) khi cùng ngày và cùng nhóm loại (23/12/2026)
const khongGachVB = function (s) { return chuanSoVB(s).replace(/\//g, ''); };
const khongNamVB = function (s) { return chuanSoVB(s).replace(/(?:^|\/)(?:19|20)\d{2}(?=\/|$)/g, '/').replace(/\/+/g, '/').replace(/^\/|\/$/g, ''); };
const soDauVB = function (s) { const m = chuanSoVB(s).match(/^(\d+[A-Z]?)(?:\/|$)/); return m ? m[1] : ''; };
const duoiChuVB = function (s) { return chuanSoVB(s).replace(/^\d+[A-Z]?\/?/, '').replace(/(?:^|\/)(?:19|20)\d{2}(?=\/|$)/g, '').replace(/[^A-Z0-9]/g, ''); };
const levVB = function (a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  let prev = []; for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j - 1], prev[j], cur[j - 1]);
    prev = cur;
  }
  return prev[n];
};
const khopBienTheVB = function (v, o) {
  const la = NHOM_LOAI_VB[v.loai] || v.loai, lb = NHOM_LOAI_VB[o.loai] || o.loai;
  if (la !== lb) return false;
  const cungNgay = !!(v.ngay && o.ngay && v.ngay === o.ngay);
  const a = chuanSoVB(v.so), b = chuanSoVB(o.so);
  if (!a || !b) return false;
  if (khongGachVB(a) === khongGachVB(b) && (cungNgay || !v.ngay || !o.ngay)) return true;
  if (!cungNgay) return false;
  const da = soDauVB(a), db = soDauVB(b);
  if (!da || da !== db) return false;
  // Một bên chỉ có số đầu (vd "82" và "82/QĐ-BQL") cùng ngày, cùng loại
  if ((a.indexOf('/') < 0 && b.indexOf(da + '/') === 0) || (b.indexOf('/') < 0 && a.indexOf(db + '/') === 0)) return true;
  // Thiếu/thừa phần năm (/2025/) cùng ngày, cùng loại
  if (khongNamVB(a).replace(/\//g, '') === khongNamVB(b).replace(/\//g, '')) return true;
  // Sai 1-2 ký tự ở phần đuôi ký hiệu (HĐTTr/HĐTr, HĐND/ĐHND) cùng ngày, cùng loại, cùng số đầu
  const ua = duoiChuVB(a), ub = duoiChuVB(b);
  if (ua && ub && ((ua.length >= 5 && ub.length >= 5 && levVB(ua, ub) <= 2) || (ua.length === ub.length && ua.length >= 4 && ua.split('').sort().join('') === ub.split('').sort().join('')))) return true;
  return false;
};
// Chuẩn hóa tên loại văn bản về mã chuẩn khi AI sinh lệch hoặc xếp nhầm nhóm (23/12/2026)
const chuanLoaiVB = function (loai, so, ty) {
  let l = String(loai || 'khac').trim();
  const t = boDau(ty || ''), s = String(so || '').trim();
  if (/^(ket_qua_lua_chon_nha_thau|chi_dinh_thau|phe_duyet_ket_qua_lcnt)$/.test(l)) l = 'ket_qua_lcnt';
  else if (/^(thiet_ke_du_toan|phe_duyet_du_toan|dieu_chinh_du_toan)$/.test(l)) l = 'du_toan';
  else if (/^(phe_duyet_chu_truong|dieu_chinh_chu_truong)$/.test(l)) l = 'chu_truong';
  else if (l === 'dieu_chinh') {
    if (/dự toán|thiết kế/.test(t)) l = 'du_toan';
    else if (/kế hoạch lựa chọn/.test(t)) l = 'ke_hoach_lcnt';
    else if (/chủ trương/.test(t)) l = 'chu_truong';
    else if (/dự án|nghiên cứu khả thi|kinh tế/.test(t)) l = 'dieu_chinh_du_an';
    else if (/hợp đồng/.test(t)) l = 'phu_luc_hop_dong';
    else l = 'khac';
  }
  if (l === 'ket_qua_lcnt') {
    if (/(báo cáo đánh giá|danh sách nhà thầu đáp ứng|xếp hạng nhà thầu|phê duyệt\s*(e-)?(hồ sơ mời thầu|hsmt|hsyc))/.test(t)) l = 'tham_dinh';
    else if (/phê duyệt.*dự toán/.test(t) && !/(kết quả|chỉ định thầu|lựa chọn nhà thầu)/.test(t)) l = 'du_toan';
  }
  if (l === 'tham_dinh' && /đính chính quyết định/.test(t)) {
    if (/kế hoạch lựa chọn/.test(t)) l = 'ke_hoach_lcnt';
    else if (/dự án|nghiên cứu khả thi|kinh tế/.test(t)) l = 'dieu_chinh_du_an';
    else if (/dự toán|thiết kế/.test(t)) l = 'du_toan';
  }
  if ((l === 'khac' || l === 'ket_qua_lcnt') && /(giao|điều chỉnh|bổ sung)\s*(chỉ tiêu\s*)?kế hoạch\s*(vốn|đầu tư công|và dự toán ngân sách)/.test(t)) l = 'ke_hoach_von';
  if (/^E\d{10,}_\d+/.test(s) && /hồ sơ mời thầu/i.test(t)) l = 'tham_dinh';
  return l;
};
// Số hợp đồng nháp chưa điền số (……/2023/HĐ-…, /2022/HĐTr-…) hoặc dẫn chiếu ghi nhầm tên gói ("Gói thầu số 05")
const laSoNhapHD = function (so) {
  const s = String(so || '').trim();
  if (!s) return true;
  if (/^[\s.…_–-]*\//.test(s)) return true;
  if (/^gói\s*(thầu)?\s*(số)?\s*\d+/i.test(s) && s.indexOf('/') < 0) return true;
  return false;
};
// Ô số hiệu ghi kèm ngày ("5138A/QĐ-CAT-PH10 ngày 18/7/2024"): tách ngày ra để so cả số lẫn ngày (ngày ghi trong ô số hiệu là ngày người lập ghi cho văn bản đó)
const tachNgaySo = function (o) {
  const m = String(o.so || '').match(/[\s,;]*(?:ngày|ngay)\s*(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})\b.*$/i);
  if (!m) return;
  const nd = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  o.so = String(o.so).slice(0, m.index).trim();
  if (o.ngay && o.ngay !== nd) o.ghi_chu_so = (o.ghi_chu_so ? o.ghi_chu_so + '; ' : '') + 'Ô số hiệu ghi ngày ' + ngay(nd) + ', cột ngày ghi ' + ngay(o.ngay);
  o.ngay = nd;
};
// Cùng số mà lệch ngày: là MỘT văn bản khi trích yếu tương đồng trên 80% (cùng loại văn bản cụ thể: cùng phê duyệt KHLCNT, KQLCNT, dự án, dự toán, hợp đồng… coi như đạt);
// từ 80% trở xuống là hai văn bản khác nhau trùng số (người dùng chốt 16/12/2026)
const NHOM_LOAI_VB = { chu_truong: 'ct', phe_duyet_du_an: 'da', quyet_dinh_du_an: 'da', dieu_chinh_du_an: 'da', du_toan: 'dt', ke_hoach_lcnt: 'kh', ket_qua_lcnt: 'kq', hop_dong: 'hd', phu_luc_hop_dong: 'pl', thanh_ly: 'tl', bien_ban_thuong_thao: 'tt', thoa_thuan_lien_danh: 'ld' };
const TU_CHUNG_VB = { 'quyết': 1, 'định': 1, 'về': 1, 'việc': 1, vv: 1, 'phê': 1, 'duyệt': 1, ban: 1, 'hành': 1, 'ngày': 1, 'năm': 1, 'tỉnh': 1, 'thuộc': 1 };
const tuongDongTY = function (a, b, chiChu) {
  const la = NHOM_LOAI_VB[a.loai], lb = NHOM_LOAI_VB[b.loai];
  if (!chiChu && la && la === lb) return 1;
  const w = function (t) { return tu(String(t || '').replace(/v\/v/gi, ' ')).filter(function (x) { return !TU_CHUNG_VB[x]; }); };
  const A = w(a.trich_yeu), B = w(b.trich_yeu);
  if (!A.length || !B.length) return 1;
  const chung = A.filter(function (x) { return B.indexOf(x) >= 0; }).length;
  return chung / Math.min(A.length, B.length);
};
// Hai FILE GỐC khác nhau cùng số: cùng loại mà trích yếu không tương đồng trên 80% (so theo chữ) là hai văn bản (vd hai QĐ chỉ định thầu hai gói ghi cùng số);
// riêng hợp đồng/phụ lục cùng số chuẩn hóa + cùng ngày (vd bản Word và bản PDF scan) không khác hợp đồng gốc: gộp thành một văn bản (người dùng chốt 23/12/2026)
const cungVB = function (c, o) {
  if (c.ban_goc && o.ban_goc && c.ref !== o.ref) {
    if (c.loai !== o.loai) return true;
    if (/^(hop_dong|phu_luc_hop_dong)$/.test(c.loai) && c.ngay && o.ngay && c.ngay === o.ngay) return true;
    return tuongDongTY(c, o, true) > 0.8;
  }
  return !c.ngay || !o.ngay || c.ngay === o.ngay || tuongDongTY(c, o) > 0.8;
};
// Văn bản quy phạm (luật, nghị định, thông tư, QĐ quy phạm, QĐ quy định chức năng nhiệm vụ cơ quan nhà nước) không đưa vào danh mục văn bản của dự án
const laVBQP = function (so, ty) {
  const s = String(so || ''), t = boDau(ty || '');
  if (/NĐ-?CP|\/TT-|\/QH\d*|\/\d{4}\/QĐ-(UBND|TTG)|LUẬT/i.test(s) && /\/\d{4}\//.test(s)) return true;
  if (/\/Q[ĐD]-(BTC|TTG|BXD|BKHĐT|BNV|CP)\b/i.test(s) && /(chức năng|nhiệm vụ|quyền hạn|cơ cấu tổ chức|sửa đổi.*bổ sung.*quyết định số \d+\/q[đd]-btc)/i.test(t)) return true;
  return false;
};
const loaiTheoTen = function (t) { t = boDau(t); if (/chủ trương|tiền khả thi/.test(t)) return 'chu_truong'; if (/kế hoạch lựa chọn/.test(t)) return 'ke_hoach_lcnt'; if (/kết quả lựa chọn|chỉ định thầu/.test(t)) return 'ket_qua_lcnt'; if (/điều chỉnh/.test(t) && /dự án|báo cáo/.test(t)) return 'dieu_chinh_du_an'; if (/phê duyệt (dự án|báo cáo kinh tế|báo cáo nghiên cứu)/.test(t)) return 'phe_duyet_du_an'; if (/dự toán|thiết kế/.test(t)) return 'du_toan'; return 'khac'; };
// Chỉ lấy ID từ danh sách Drive của lần quét hồ sơ, không nhận đường dẫn do AI cung cấp.
const tepPL = new Map();
try {
  for (const f of $('Tra_Danh_Sach').first().json.files || []) {
    if (!f.name || !/^[A-Za-z0-9_-]{10,100}$/.test(f.id || '') || f.trashed) continue;
    const k = f.name + '|' + f.id.slice(-6);
    if (!tepPL.has(k)) tepPL.set(k, new Set());
    tepPL.get(k).add(f.id);
  }
} catch (_) { /* Lần tổng hợp không quét Drive thì bỏ liên kết. */ }
const nguonPL = x => {
  const ids = tepPL.get(x.src + '|' + x.ref.slice(-6));
  return ids && ids.size === 1 ? Array.from(ids) : undefined;
};
const dmVB = {}, dmThuTu = [], dmCanh = [];
// Hồ sơ năng lực, chứng chỉ, quyết định phân công/bổ nhiệm nhân sự, giấy ĐKKD, ủy quyền, thông báo đổi địa chỉ không thuộc danh mục văn bản pháp lý, hợp đồng (Phụ lục 01)
const khongVaoDM = function (x) { return String(x.d.loai_ho_so || '') === 'nang_luc' || /chứng chỉ|năng lực|phân công (ban chỉ huy|nhân sự|cán bộ)|bổ nhiệm|huấn luyện an toàn|đăng ký kinh doanh|thay đổi địa chỉ trụ sở/i.test(String(x.d.trich_yeu || '') + ' ' + String(x.src || '')); };
const khongVaoDMDanChieu = function (v) {
  const l = String(v.loai || ''), s = String(v.so_ky_hieu || ''), t = String(v.trich_yeu || '');
  return l === 'nang_luc' || /đăng ký kinh doanh|giấy ủy quyền|văn bản ủy quyền|thay đổi địa chỉ|chứng chỉ|năng lực|phân công (ban chỉ huy|nhân sự|cán bộ)|bổ nhiệm|huấn luyện an toàn/i.test(s + ' ' + t);
};
const khacHDGoc = (a, b) => a.loai === 'phu_luc_hop_dong' && b.loai === a.loai &&
  chuanSoVB(a.hop_dong_so) && chuanSoVB(b.hop_dong_so) &&
  khongGachVB(a.hop_dong_so) !== khongGachVB(b.hop_dong_so);
const themVB = function (o) {
  tachNgaySo(o);
  o.loai = chuanLoaiVB(o.loai, o.so, o.trich_yeu);
  if (o.loai === 'hop_dong' && !o.ban_goc && laSoNhapHD(o.so)) return;
  let k = chuanSoVB(o.so); if (!k || k.length < 2 || laVBQP(o.so, o.trich_yeu)) return;
  // văn bản đã có cùng số (kể cả khác ở ký tự đọc lỗi; các dòng tách riêng có khóa k#…)
  let ung = dmThuTu.filter(function (kk) { return khopSo(kk.split('#')[0], k); });
  if (!ung.length) ung = dmThuTu.filter(function (kk) { return dmVB[kk] && khopBienTheVB(dmVB[kk], o); });
  if (ung.length) {
    // Số phụ lục chỉ phân biệt trong phạm vi hợp đồng gốc.
    ung = ung.filter(kk => !khacHDGoc(dmVB[kk], o));
    if (!ung.length) {
      let i = 1;
      while (dmVB[k + '#pl' + i]) i++;
      k += '#pl' + i;
      dmVB[k] = o; dmThuTu.push(k); return;
    }
    const hop = ung.filter(function (kk) { return cungVB(dmVB[kk], o); });
    if (hop.length) { k = hop.filter(function (kk) { return dmVB[kk].ngay === o.ngay; })[0] || (hop.indexOf(k) >= 0 ? k : hop[0]); }
    else {
      // trùng số, lệch ngày, trích yếu khác: hai văn bản khác nhau
      const v0 = dmVB[ung[0]];
      const cungNgay = v0.ngay && v0.ngay === o.ngay;
      o.ghi_chu_so = (o.ghi_chu_so ? o.ghi_chu_so + '; ' : '') + 'Trùng số với văn bản ' + (v0.ngay ? 'ngày ' + ngay(v0.ngay) + ' ' : '') + '(' + String(v0.trich_yeu || '').slice(0, 60) + ')' + (cungNgay ? ', khác nội dung' : ', khác ngày và nội dung');
      dmCanh.push('TRUNG SO KHAC VAN BAN: ' + o.so + (o.ngay ? ' ngay ' + o.ngay : '') + ' (' + o.nguon + ') va ' + v0.so + (v0.ngay ? ' ngay ' + v0.ngay : '') + ' (' + v0.nguon + '): trich yeu khac nhau, giu hai van ban; kiem tra so hieu');
      let k3 = k + '#' + (o.ngay || o.ref || 'x'), n = 2; while (dmVB[k3]) k3 = k + '#' + (o.ngay || o.ref || 'x') + '-' + (n++);
      dmVB[k3] = o; dmThuTu.push(k3); return;
    }
  }
  const c = dmVB[k];
  // Cùng hợp đồng/phụ lục nhưng các văn bản ghi lệch chữ thường trong ký hiệu (06B/2025/HĐ-KTNT và 06B/2025/HĐ-KTrNT): gộp một dòng, ghi chú, cảnh báo
  if (!c && /^(hop_dong|phu_luc_hop_dong)$/.test(o.loai)) {
    const kh = chuanSoVB(String(o.so).replace(/\p{Ll}/gu, ''));
    const k2 = dmThuTu.filter(function (kk) { const v = dmVB[kk]; return v && !khacHDGoc(v, o) && v.loai === o.loai && chuanSoVB(String(v.so).replace(/\p{Ll}/gu, '')) === kh; })[0];
    if (k2) {
      const c2 = dmVB[k2];
      dmCanh.push('SO VAN BAN GHI KHAC NHAU: ' + c2.so + ' (' + c2.nguon + (c2.ngay ? ', ngay ' + c2.ngay : '') + ') va ' + o.so + ' (' + o.nguon + (o.ngay ? ', ngay ' + o.ngay : '') + ') co the la mot ' + (o.loai === 'hop_dong' ? 'hop dong' : 'phu luc') + '; da gop mot dong');
      if (o.ban_goc && !c2.ban_goc) { o.ghi_chu_so = (/Mau 02/.test(c2.nguon) ? 'Mẫu số 02/QTDA' : 'Văn bản khác') + ' ghi ' + c2.so + (c2.ngay && c2.ngay !== o.ngay ? ' ngày ' + ngay(c2.ngay) : ''); ['ngay', 'co_quan', 'trich_yeu', 'goi', 'hop_dong_so'].forEach(function (f) { if (!o[f]) o[f] = c2[f]; }); o.nguon_khac = [c2.nguon, c2.nguon_khac].filter(Boolean).join('; '); dmVB[k2] = o; return; }
      if (/Mau 02/.test(o.nguon) && !c2.ban_goc) { c2.ghi_chu_so = 'Số, ngày theo Mẫu số 02/QTDA; văn bản khác ghi ' + c2.so + (c2.ngay ? ' ngày ' + ngay(c2.ngay) : ''); c2.so = o.so; c2.ngay = o.ngay || c2.ngay; c2.co_quan = c2.co_quan || o.co_quan; c2.trich_yeu = o.trich_yeu || c2.trich_yeu; c2.goi = o.goi || c2.goi; c2.hop_dong_so = c2.hop_dong_so || o.hop_dong_so; c2.nguon_khac = c2.nguon; c2.nguon = o.nguon; }
      else c2.ghi_chu_so = (c2.ghi_chu_so ? c2.ghi_chu_so + '; ' : '') + 'Văn bản khác ghi ' + o.so + (o.ngay ? ' ngày ' + ngay(o.ngay) : '');
      return;
    }
  }
  if (!c) { dmVB[k] = o; dmThuTu.push(k); return; }
  // Hai file gốc khác nhau trùng số (ví dụ biên bản bàn giao mặt bằng ghi số hợp đồng 52/2024/HĐXD): giữ riêng hai dòng; hợp đồng giữ số, văn bản kia ghi chú số đó là số hợp đồng
  if (c.ban_goc && o.ban_goc && c.ref !== o.ref && c.loai !== o.loai) {
    const laHD = function (v) { return v.loai === 'hop_dong' || v.loai === 'phu_luc_hop_dong'; };
    let chu = c, khach = o;
    if (laHD(o) && !laHD(c)) { chu = o; khach = c; }
    if (laHD(chu)) { khach.ghi_chu_so = 'Số ' + khach.so + ' là số hợp đồng ghi trong văn bản, văn bản không có số riêng'; khach.so = ''; }
    const k2 = k + '#' + khach.ref;
    dmVB[k] = chu; dmVB[k2] = khach;
    if (khach === c) { dmThuTu[dmThuTu.indexOf(k)] = k2; dmThuTu.push(k); } else { dmThuTu.push(k2); }
    return;
  }
  const goc = c.ban_goc ? c : (o.ban_goc ? o : null), phu = goc === c ? o : c;
  if (goc && phu && !phu.ban_goc) {
    if (phu.ngay && goc.ngay && phu.ngay !== goc.ngay && /Mau 02/.test(phu.nguon)) goc.ghi_chu_so = (goc.ghi_chu_so ? goc.ghi_chu_so + '; ' : '') + 'Mẫu số 02/QTDA ghi ngày ' + ngay(phu.ngay);
    if (phu.ngay && goc.ngay && phu.ngay !== goc.ngay) dmCanh.push('Van ban ' + goc.so + ': ngay theo ban goc ' + goc.ngay + ' khac ngay ghi o ' + phu.nguon + ' (' + phu.ngay + ')');
    if (phu.gia_tri_vnd && goc.gia_tri_vnd && Number(phu.gia_tri_vnd) !== Number(goc.gia_tri_vnd) && goc.loai !== 'khac') dmCanh.push('Van ban ' + goc.so + ': gia tri theo ban goc ' + goc.gia_tri_vnd + ' khac gia tri ghi o ' + phu.nguon + ' (' + phu.gia_tri_vnd + ')');
  }
  const kq = Object.assign({}, goc || c);
  const khac = goc === c ? o : c;
  ['ngay', 'co_quan', 'trich_yeu', 'goi', 'loai', 'hop_dong_so', 'gia_tri_vnd'].forEach(function (f) { if (!kq[f] || kq[f] === 'khac') kq[f] = khac[f] || kq[f]; });
  // ưu tiên số hiệu đầy đủ hơn (có ký hiệu sau '/', có dấu 'Đ' đúng tiếng Việt, có năm) khi gộp biến thể cùng văn bản
  if (coKyLa(kq.so) && !coKyLa(khac.so)) { kq.ghi_chu_so = (kq.ghi_chu_so ? kq.ghi_chu_so + '; ' : '') + 'Số đọc từ bản scan: ' + kq.so; kq.so = khac.so; }
  else if (coKyLa(khac.so) && khac.so !== kq.so) kq.ghi_chu_so = (kq.ghi_chu_so ? kq.ghi_chu_so + '; ' : '') + khac.nguon + ' ghi ' + khac.so + ' (lỗi đọc ký tự)';
  else if (String(kq.so || '').indexOf('/') < 0 && String(khac.so || '').indexOf('/') >= 0) kq.so = khac.so;
  else if (!/\/\d{4}\//.test(String(kq.so || '')) && /\/\d{4}\//.test(String(khac.so || '')) && khongNamVB(kq.so).replace(/\//g, '') === khongNamVB(khac.so).replace(/\//g, '')) kq.so = khac.so;
  else if (!/[Đđ]/.test(String(kq.so || '')) && /[Đđ]/.test(String(khac.so || '')) && chuanSoVB(kq.so) === chuanSoVB(khac.so)) kq.so = khac.so;
  // giữ đủ các nguồn đã gộp (Mẫu 02 nạp trước nên phải giữ qua nhiều lần gộp)
  kq.nguon_khac = [c.nguon, o.nguon].concat(String(c.nguon_khac || '').split('; '), String(o.nguon_khac || '').split('; ')).filter(function (v) { return v && v !== kq.nguon; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join('; ');
  if (c.tep_pl || o.tep_pl) kq.tep_pl = [...new Set([...(c.tep_pl || []), ...(o.tep_pl || [])])];
  dmVB[k] = kq;
};
// Mẫu 02/QTDA nạp trước làm khung danh mục (người dùng chốt 01/12/2026); file gốc nạp sau, số, ngày theo file gốc, lệch thì ghi chú
if (m02) {
  (m02.phap_ly || []).forEach(function (v) { if (v.so) themVB({ loai: loaiTheoTen(v.ten), so: v.so, ngay: v.ngay || '', co_quan: v.co_quan || '', trich_yeu: v.ten || '', gia_tri_vnd: null, nguoi_ky: '', chuc_vu: '', goi: '', ban_goc: '', ref: '', nguon: 'Mau 02/QTDA' }); });
  (m02.hop_dong || []).forEach(function (v) { if (v.so && v.so.length > 2) themVB({ loai: v.loai, so: v.so, ngay: v.ngay || '', co_quan: v.cac_ben || '', trich_yeu: (v.loai === 'hop_dong' ? 'Hợp đồng' : 'Phụ lục hợp đồng') + ' gói thầu ' + v.goi, gia_tri_vnd: null, nguoi_ky: '', chuc_vu: '', goi: v.goi || '', ban_goc: '', ref: '', nguon: 'Mau 02/QTDA' }); });
}
const trichHDSo = function (ty) {
  const m = String(ty || '').match(/hợp\s+đồng(?:\s+(?:kinh\s+tế|tư\s+vấn|xây\s+dựng|thi\s+công))?\s+số\s*:?\s*([0-9A-Za-zĐđ\/.\-_]+(?:\/[0-9A-Za-zĐđ\/.\-_]+)*)/i);
  return m ? m[1].replace(/[.,;)]+$/, '') : '';
};
docs.forEach(function (x) {
  const h = x.d.hop_dong || {};
  const so = x.d.so_van_ban || h.so_hop_dong;
  const lh = chuanLoaiVB(h.la_phu_luc ? 'phu_luc_hop_dong' : String(x.d.loai_ho_so || ''), so, x.d.trich_yeu);
  if (khongVaoDM(x) || x.d.doc_group === 'CHI_PHI') return;
  let hdSo = String((h.la_phu_luc ? (h.hop_dong_goc_so || h.so_hop_dong_goc || '') : '') || (x.d.nghiem_thu || {}).hop_dong_so || (x.d.thanh_ly || {}).hop_dong_so || (x.d.bien_ban || {}).hop_dong_so || '').trim();
  if (!hdSo && lh === 'phu_luc_hop_dong') {
    hdSo = trichHDSo(x.d.trich_yeu);
    if (!hdSo && Array.isArray(x.d.van_ban_dan_chieu)) {
      const hdDC = x.d.van_ban_dan_chieu.filter(function (v) { return v && v.loai === 'hop_dong' && has(v.so_ky_hieu) && !laSoNhapHD(v.so_ky_hieu); });
      if (hdDC.length === 1) hdSo = String(hdDC[0].so_ky_hieu).trim();
    }
  }
  const loaiCon = lh === 'nghiem_thu' ? String((x.d.nghiem_thu || {}).loai_nghiem_thu || '') : '';
  if (!so) {
    // Biên bản (nghiệm thu, thanh lý, thương thảo, thỏa thuận liên danh) thường không có số riêng: vẫn đưa vào danh mục, gắn theo số hợp đồng; gộp trùng khi cùng loại, cùng ngày, cùng nội dung
    if (!/^(nghiem_thu|thanh_ly|bien_ban_thuong_thao|thoa_thuan_lien_danh)$/.test(lh)) return;
    const ngBB = ngayDu(x.d.ngay_van_ban || (x.d.nghiem_thu || {}).ngay_nghiem_thu || (x.d.thanh_ly || {}).ngay_thanh_ly || (x.d.bien_ban || {}).ngay);
    const tyBB = x.d.trich_yeu || '';
    const goiBB = (x.d.bien_ban || {}).goi_thau || (x.d.nghiem_thu || {}).goi_thau || (x.d.thanh_ly || {}).goi_thau || '';
    const giaBB = Number(x.d.gia_tri_vnd) || null;
    const trungBB = dmThuTu.filter(function (kk) {
      const v = dmVB[kk];
      if (!v || v.so || v.loai !== lh || !ngBB || v.ngay !== ngBB) return false;
      if (hdSo && v.hop_dong_so && chuanSoVB(hdSo) !== chuanSoVB(v.hop_dong_so)) return false;
      if (goiBB && v.goi && boDau(goiBB) !== boDau(v.goi)) return false;
      if (giaBB && v.gia_tri_vnd && v.gia_tri_vnd !== giaBB) return false;
      return boDau(v.trich_yeu) === boDau(tyBB);
    })[0];
    if (trungBB) { const v = dmVB[trungBB]; if (nguonPL(x)) v.tep_pl = [...new Set([...(v.tep_pl || []), ...nguonPL(x)])]; if (!v.hop_dong_so && hdSo) v.hop_dong_so = hdSo; if (!v.gia_tri_vnd && giaBB) v.gia_tri_vnd = giaBB; return; }
    const kb = 'BB#' + x.ref; if (dmVB[kb]) return;
    dmVB[kb] = { loai: lh, loai_con: loaiCon, so: '', hop_dong_so: hdSo, ngay: ngBB, co_quan: x.d.co_quan_ban_hanh || '', trich_yeu: tyBB, gia_tri_vnd: giaBB, nguoi_ky: '', chuc_vu: '', goi: goiBB, ban_goc: x.src, ref: x.ref, tep_pl: nguonPL(x), nguon: 'file ' + x.src, ghi_chu_so: 'Biên bản không ghi số' };
    dmThuTu.push(kb); return;
  }
  themVB({ loai_con: loaiCon, hop_dong_so: hdSo, loai: h.la_phu_luc ? 'phu_luc_hop_dong' : (lh || loaiVB(x) || 'khac'), so: String(so).trim(), ngay: ngayDu(x.d.ngay_van_ban || h.ngay_hop_dong), co_quan: x.d.co_quan_ban_hanh || '', trich_yeu: x.d.trich_yeu || '', gia_tri_vnd: Number(h.gia_tri_hop_dong_vnd || x.d.gia_tri_vnd) || null, nguoi_ky: x.d.nguoi_ky || '', chuc_vu: x.d.chuc_vu_nguoi_ky || '', goi: [h.so_goi_thau && !new RegExp(String(h.so_goi_thau).replace(/[^0-9A-Za-z]/g, ''), 'i').test(String(h.ten_goi_thau || '').replace(/[^0-9A-Za-z]/g, '')) ? 'Gói thầu ' + h.so_goi_thau + ':' : '', h.ten_goi_thau || (x.d.bien_ban || {}).goi_thau || (x.d.nghiem_thu || {}).goi_thau || (x.d.thanh_ly || {}).goi_thau || ''].filter(Boolean).join(' '), ban_goc: x.src, ref: x.ref, tep_pl: nguonPL(x), nguon: 'file ' + x.src });
});
docs.forEach(function (x) {
  if (khongVaoDM(x)) return;
  (Array.isArray(x.d.van_ban_dan_chieu) ? x.d.van_ban_dan_chieu : []).forEach(function (v) {
    if (!v || !v.so_ky_hieu || khongVaoDMDanChieu(v)) return;
    themVB({ loai: v.loai || 'khac', so: String(v.so_ky_hieu).trim(), ngay: ngayDu(v.ngay), co_quan: v.co_quan_ban_hanh || '', trich_yeu: v.trich_yeu || '', gia_tri_vnd: Number(v.gia_tri_vnd) || null, nguoi_ky: '', chuc_vu: '', goi: v.goi_thau || '', hop_dong_so: v.loai === 'phu_luc_hop_dong' ? trichHDSo(v.trich_yeu) : '', ban_goc: '', ref: '', nguon: 'dan chieu trong ' + (x.d.so_van_ban || x.src) });
  });
});
docs.forEach(function (x) {
  const h = x.d.hop_dong || {};
  if (x.d.so_van_ban || h.so_hop_dong || !x.d.hop_dong) return;
  const lo = h.la_phu_luc ? 'phu_luc_hop_dong' : 'hop_dong', ng = ngayDu(h.ngay_hop_dong || x.d.ngay_van_ban);
  if (!ng) return;
  const k = dmThuTu.filter(function (kk) { const v = dmVB[kk]; return !v.ban_goc && v.loai === lo && v.ngay === ng; });
  if (k.length === 1) { const v = dmVB[k[0]]; v.ban_goc = x.src; v.ref = x.ref; v.tep_pl = nguonPL(x); v.gia_tri_vnd = v.gia_tri_vnd || Number(h.gia_tri_hop_dong_vnd) || null; v.nguoi_ky = x.d.nguoi_ky || ''; v.chuc_vu = x.d.chuc_vu_nguoi_ky || ''; v.ghi_chu_so = 'File gốc không đọc được số hợp đồng; số lấy theo ' + v.nguon + ', ghép theo ngày ký'; v.nguon_khac = v.nguon; v.nguon = 'file ' + x.src; }
});
const TEN_LOAI = { bien_ban_thuong_thao: 'Biên bản thương thảo hợp đồng', thoa_thuan_lien_danh: 'Thỏa thuận liên danh', hop_dong: 'Hợp đồng', phu_luc_hop_dong: 'Phụ lục hợp đồng', nghiem_thu: 'Biên bản nghiệm thu', thanh_ly: 'Biên bản thanh lý hợp đồng', khoi_cong: 'Biên bản khởi công', ban_giao: 'Biên bản bàn giao' };
const dsVB = dmThuTu.map(function (k) { const v = dmVB[k]; if (!String(v.trich_yeu || '').trim() && TEN_LOAI[v.loai]) v.trich_yeu = TEN_LOAI[v.loai]; if (!v.ban_goc) v.ghi_chu = 'Không có bản gốc trong hồ sơ – dẫn chiếu từ ' + v.nguon + (v.nguon_khac ? '; ' + v.nguon_khac : ''); return v; });
// Văn bản cùng loại, cùng ngày, cùng ký hiệu nhưng khác số (ví dụ 51/NQ-HĐND và 56/NQ-HĐND cùng ngày phê duyệt chủ trương): một trong hai bị ghi sai số
(function () {
  const nhom = {};
  dsVB.forEach(function (v) { if (!/^(chu_truong|phe_duyet_du_an|quyet_dinh_du_an|dieu_chinh_du_an|ke_hoach_lcnt)$/.test(v.loai) || !v.ngay) return; const m = String(v.so || '').match(/^\s*\d+[A-Za-z]?\s*(\/.*)$/); if (!m) return; const k = v.loai + '|' + v.ngay + '|' + m[1].toUpperCase().replace(/\s+/g, ''); (nhom[k] = nhom[k] || []).push(v); });
  Object.keys(nhom).forEach(function (k) { const a = nhom[k]; if (a.length > 1) dmCanh.push('DAN CHIEU MAU THUAN: ' + a.map(function (v) { return v.so + ' (' + (v.ban_goc ? 'file ' + v.ban_goc : v.nguon) + ')'; }).join(' va ') + ' cung loai, cung ngay ' + ngay(a[0].ngay) + ' nhung khac so; kiem tra so dung va sua van ban ghi sai'); });
})();
// ---- Hồ sơ cha (gói thầu) cho mục II Phụ lục 01 (người dùng chốt 01/12/2026) ----
// Tên gói lấy chính xác theo phụ lục QĐ phê duyệt kế hoạch lựa chọn nhà thầu (KHLCNT; QĐ điều chỉnh, bổ sung ban hành sau thay tên, hủy gói).
// Hồ sơ không có file QĐ KHLCNT: theo dòng gói thầu ở mục II Mẫu 02/QTDA, rồi QĐ kết quả lựa chọn nhà thầu, rồi hợp đồng; ghi chú chưa đối chiếu KHLCNT.
// Hồ sơ con (hợp đồng, phụ lục, BB thương thảo, thỏa thuận liên danh, BB nghiệm thu, thanh lý) gắn vào gói theo thứ tự: dòng Mẫu 02 (văn bản nằm dưới dòng gói nào),
// số hợp đồng ghi trong biên bản, số gốc của phụ lục, ký hiệu gói (XL01, TV05...), độ giống tên gói.
const goiDM = [], canhGoi = [];
const MA_RE = /(?:^|[^A-Za-z0-9])(XL|TV|PTV|TB|KS|MS|HH|DV|PTX|BH|TK|GS)\s*-?\s*0*(\d{1,3})(?![0-9])/gi;
const maTrong = function (t) {
  // bỏ ký hiệu gói xây lắp, thiết bị được nhắc trong tên gói tư vấn, bảo hiểm ("Giám sát gói thầu XL01 ...")
  const s = String(t || ''), o = []; let m; MA_RE.lastIndex = 0;
  while ((m = MA_RE.exec(s))) {
    const loai = m[1].toUpperCase(), ma = loai + parseInt(m[2], 10), truoc = s.slice(Math.max(0, m.index - 70), m.index + 1);
    if (/^(XL|TB|MS|HH)$/.test(loai) && /(giám sát|kiểm tra|bảo hiểm|thẩm tra|kiểm định|quản lý)[^.;]*gói(\s*thầu)?\s*(số)?\s*:?\s*\W?$/i.test(truoc)) continue;
    if (o.indexOf(ma) < 0) o.push(ma);
  }
  return o;
};
const maGoiDM = function (so, ten) {
  const s = String(so === null || so === undefined ? '' : so).toUpperCase().replace(/^\s*GÓI\s*(THẦU)?\s*(SỐ)?\s*:?/, '').replace(/[\s\-_.]/g, '');
  let m = s.match(/^([A-ZĐ]{1,4})0*(\d{1,3})$/); if (m) return m[1] + parseInt(m[2], 10);
  if (/^\d{1,3}$/.test(s)) return 'N' + parseInt(s, 10);
  const a = maTrong(ten); if (a.length) return a[0];
  m = boDau(ten).match(/^\W*gói(?:\s*thầu)?\s*(?:số)?\s*:?\s*0*(\d{1,3})\b/); return m ? 'N' + parseInt(m[1], 10) : null;
};
// bỏ tiền tố "Gói thầu XX:", dấu ngoặc kép và phần nhắc gói khác ("Giám sát gói thầu XL01 'Thi công ...'" -> "Giám sát")
const tenSachG = function (t) { return String(t || '').replace(/^\W*gói(\s*thầu)?\s*(số)?\s*:?\s*([A-Za-zĐđ]{0,4}\s*-?\s*\d{1,3})?\s*[:.\-–]?\s*/i, '').replace(/\s+(của\s+|cho\s+)?gói\s+thầu\s+(số\s*)?[A-Za-zĐđ]{0,4}\s*-?\s*\d{1,3}\b.*$/i, '').replace(/[“”"«»]/g, ' ').replace(/\s+/g, ' ').trim(); };
const soGiong = function (a, b) { a = tenSachG(a); b = tenSachG(b); if (!a || !b) return 0; if (boDau(a) === boDau(b)) return 1; return Math.max(giong(a, b) * 0.9, giongDX(a, b)); };
const timGoiDM = function (ma, ten) {
  const ds = goiDM.filter(function (g) { return !g.huy; });
  if (ma) {
    const c = ds.filter(function (g) { return g.ma === ma && (!/^N/.test(ma) || !ten || !g.ten || soGiong(g.ten, ten) >= 0.5); });
    if (c.length) return c[0];
  }
  if (!has(ten)) return null;
  let tot = null, d = 0.6;
  ds.forEach(function (g) { if (ma && g.ma && g.ma !== ma) return; [g.ten].concat(g.ten_khac).forEach(function (t2) { const s = soGiong(t2, ten); if (s > d) { d = s; tot = g; } }); });
  return tot;
};
const themGoi = function (o) {
  // o: { ma, so_hien, ten, nguon, uu (1 KHLCNT, 2 Mẫu 02, 3 QĐ KQLCNT, 4 hợp đồng), stt }
  let g = timGoiDM(o.ma, o.ten);
  if (!g) { g = { key: 'G' + (goiDM.length + 1), ma: o.ma || null, so_hien: o.so_hien || '', ten: o.ten, nguon: o.nguon, uu: o.uu, stt: o.stt || null, ten_khac: [], hd_ngay: '', huy: false }; goiDM.push(g); return g; }
  if (!g.ma && o.ma) g.ma = o.ma;
  if (!g.so_hien && o.so_hien) g.so_hien = o.so_hien;
  if (o.uu < g.uu || (o.uu === 1 && g.uu === 1)) { if (g.ten !== o.ten && g.ten_khac.indexOf(g.ten) < 0) g.ten_khac.push(g.ten); g.ten = o.ten; g.nguon = o.nguon; g.uu = o.uu; if (o.stt) g.stt = o.stt; if (o.so_hien) g.so_hien = o.so_hien; }
  else if (g.ten !== o.ten && g.ten_khac.indexOf(o.ten) < 0) g.ten_khac.push(o.ten);
  return g;
};
const ngayVB = function (x) { return String(x.d.ngay_van_ban || ''); };
// 1. QĐ phê duyệt KHLCNT (file gốc), theo ngày ban hành; QĐ điều chỉnh, bổ sung sau thay tên, hủy gói
const khlcnt = docs.filter(function (x) { return x.d.loai_ho_so === 'ke_hoach_lcnt' && x.d.lcnt && Array.isArray(x.d.lcnt.goi_thau) && x.d.lcnt.goi_thau.length; }).sort(function (a, b) { return ngayVB(a).localeCompare(ngayVB(b)); });
// Mọi file gốc QĐ KHLCNT (kể cả file chưa bóc được danh sách gói): dùng để xét "thiếu file KHLCNT" (người dùng chốt 16/12/2026)
const khlcntGoc = docs.filter(function (x) { return x.d.loai_ho_so === 'ke_hoach_lcnt' && has(x.d.so_van_ban) && !khongVaoDM(x); });
const khlcntChuaGoi = khlcntGoc.filter(function (x) { return khlcnt.indexOf(x) < 0; });
const tenKH = function (x) { return (x.d.so_van_ban || x.src) + (x.d.ngay_van_ban ? ' ngày ' + ngay(x.d.ngay_van_ban) : ''); };
khlcnt.forEach(function (x) {
  const qd = 'QĐ KHLCNT ' + (x.d.so_van_ban || x.src) + (x.d.ngay_van_ban ? ' ngày ' + ngay(x.d.ngay_van_ban) : '');
  x.d.lcnt.goi_thau.forEach(function (gt) {
    if (!gt || !has(gt.ten_goi)) return;
    const ma = maGoiDM(gt.so_goi, gt.ten_goi);
    if (/huy|hủy/i.test(String(gt.trang_thai || ''))) { const g = timGoiDM(ma, gt.ten_goi); if (g) { g.huy = true; g.ghi_chu = 'Hủy theo ' + qd; } return; }
    themGoi({ ma: ma, so_hien: has(gt.so_goi) ? String(gt.so_goi).trim() : '', ten: String(gt.ten_goi).trim(), nguon: qd, uu: 1, stt: gt.stt });
  });
});
// 2. Dòng gói thầu ở mục II Mẫu 02/QTDA
const goiM02 = {};
((m02 && m02.hop_dong) || []).forEach(function (v) { if (!has(v.goi) || goiM02[v.goi]) return; const g = themGoi({ ma: maGoiDM(null, v.goi), ten: String(v.goi).trim(), nguon: 'Mẫu số 02/QTDA', uu: 2 }); goiM02[v.goi] = g; });
// 3. QĐ phê duyệt kết quả lựa chọn nhà thầu, chỉ định thầu
docs.filter(function (x) { return x.d.loai_ho_so !== 'ke_hoach_lcnt' && x.d.lcnt && Array.isArray(x.d.lcnt.goi_thau) && !x.d.lcnt.khlcnt; }).sort(function (a, b) { return ngayVB(a).localeCompare(ngayVB(b)); }).forEach(function (x) {
  x.d.lcnt.goi_thau.forEach(function (gt) { if (gt && has(gt.ten_goi)) themGoi({ ma: maGoiDM(gt.so_goi, gt.ten_goi), so_hien: has(gt.so_goi) ? String(gt.so_goi).trim() : '', ten: String(gt.ten_goi).trim(), nguon: 'QĐ ' + (x.d.so_van_ban || x.src), uu: 3 }); });
});
// 4. Gắn hồ sơ con vào gói
const LOAI_CON = /^(hop_dong|phu_luc_hop_dong|bien_ban_thuong_thao|thoa_thuan_lien_danh|nghiem_thu|thanh_ly)$/;
const laCon = function (v) { return LOAI_CON.test(v.loai) && !(v.loai === 'nghiem_thu' && /^hoan_thanh_(dua_vao_su_dung|ky_thuat)$/.test(v.loai_con || '')); };
const m02Goi = {}; ((m02 && m02.hop_dong) || []).forEach(function (v) { if (has(v.so) && goiM02[v.goi]) m02Goi[chuanSoVB(v.so)] = goiM02[v.goi]; });
const so0 = function (so) { const m = String(so || '').match(/^\s*0*([\d.]+)[A-Za-z]{0,2}\s*\/\s*(\d{4})?/); return m ? m[1] + '/' + (m[2] || '') : ''; };
const soDau0 = function (so) { const m = String(so || '').match(/^\s*0*([\d.]+)[A-Za-z]{0,2}\s*\//); return m ? m[1] : ''; };
const duoi = function (so) { const s = chuanSoVB(so).replace(/^\d+[A-Z]?\/?/, '').replace(/(?:^|\/)(?:19|20)\d{2}(?=\/|$)/g, ''); const p = s.split('/').filter(Boolean), t = p[p.length - 1] || ''; return t.replace(/^PL/, '').replace(/^HD/, ''); };
const gan = function (v, g) { v.goi_key = g.key; };
const hds = dsVB.filter(function (v) { return v.loai === 'hop_dong'; });
const theoTen = function (v) { const ma = maTrong(v.goi + ' ' + v.trich_yeu); const c = ma.length === 1 ? goiDM.filter(function (g) { return g.ma === ma[0] && !g.huy; }) : []; if (c.length === 1) return [c[0], 'ky hieu goi']; const g = timGoiDM(null, v.goi) || timGoiDM(null, String(v.trich_yeu || '').replace(/^\s*(hợp đồng|phụ lục hợp đồng|biên bản[^:]*?)(\s+gói thầu)?\s*/i, '')); return g ? [g, 'ten goi'] : null; };
hds.forEach(function (v) {
  const g = m02Goi[chuanSoVB(v.so)]; if (g) { gan(v, g, 'Mau 02'); }
  else { const r = theoTen(v); if (r) gan(v, r[0], r[1]); }
  if (!v.goi_key) { const g2 = themGoi({ ma: maTrong(v.goi + ' ' + v.trich_yeu)[0] || null, ten: tenSachG(v.goi) || String(v.trich_yeu || '').replace(/^\s*hợp đồng\s*/i, ''), nguon: 'hợp đồng ' + v.so, uu: 4 }); gan(v, g2, 'tao tu hop dong'); }
  const gg = goiDM.filter(function (x) { return x.key === v.goi_key; })[0];
  const ma = maTrong(v.goi + ' ' + v.trich_yeu); if (gg && !gg.ma && ma.length === 1 && !goiDM.some(function (x) { return x !== gg && x.ma === ma[0]; })) gg.ma = ma[0];
  if (gg && v.ngay && (!gg.hd_ngay || v.ngay < gg.hd_ngay)) gg.hd_ngay = v.ngay;
});
dsVB.filter(function (v) { return laCon(v) && v.loai !== 'hop_dong'; }).forEach(function (v) {
  if (v.loai === 'phu_luc_hop_dong' && chuanSoVB(v.hop_dong_so)) {
    const cha = hds.filter(h => khongGachVB(h.so) === khongGachVB(v.hop_dong_so));
    if (cha.length === 1 && cha[0].goi_key) { v.goi_key = cha[0].goi_key; return; }
  }
  let g = m02Goi[chuanSoVB(v.so)]; if (g) { gan(v, g, 'Mau 02'); return; }
  const hs = chuanSoVB(v.hop_dong_so);
  if (hs) {
    const h = hds.filter(function (c) { const cs = chuanSoVB(c.so); return cs && (cs === hs || khongGachVB(cs) === khongGachVB(hs) || hs.indexOf(cs) >= 0 || cs.indexOf(hs) >= 0); })[0];
    if (h && h.goi_key) { v.goi_key = h.goi_key; return; }
  }
  if (v.loai === 'phu_luc_hop_dong' && soDau0(v.so)) {
    let c = hds.filter(function (h) { return so0(v.so) && so0(h.so) === so0(v.so); });
    if (!c.length) c = hds.filter(function (h) { return soDau0(h.so) === soDau0(v.so) && (!v.ngay || !h.ngay || v.ngay >= h.ngay); });
    if (c.length > 1) {
      const dv = duoi(v.so);
      const c2 = dv ? c.filter(function (h) { return duoi(h.so) === dv || (duoi(h.so) && (duoi(h.so).indexOf(dv) >= 0 || dv.indexOf(duoi(h.so)) >= 0)); }) : [];
      if (c2.length) c = c2;
    }
    if (c.length > 1) {
      let best = null, bd = 0.45, tied = false;
      c.forEach(function (h) { const d = soGiong(v.goi || v.trich_yeu, h.goi || h.trich_yeu); if (d > bd) { bd = d; best = h; tied = false; } else if (d === bd && best) tied = true; });
      if (best && !tied) c = [best];
    }
    if (c.length === 1 && c[0].goi_key) { v.goi_key = c[0].goi_key; return; }
  }
  const r = theoTen(v); if (r) gan(v, r[0], r[1]);
});
// KHLCNT được nhắc tới (Mẫu 02, dẫn chiếu) mà hồ sơ không có file gốc: so với MỌI file gốc KHLCNT (cùng số, kể cả khác ký tự đọc lỗi, hoặc cùng phần số trước dấu /);
// mỗi văn bản một dòng R09 riêng (dm.thieu_khlcnt → Phan_Nhom_Ho_So → thieu_nhom), ghi rõ được dẫn chiếu ở đâu (người dùng chốt 16/12/2026)
const thieuKHLCNT = [];
if (khlcntGoc.length) {
  const soKH = khlcntGoc.map(function (x) { return chuanSoVB(x.d.so_van_ban); });
  const da = {};
  dsVB.forEach(function (v) {
    if (v.loai !== 'ke_hoach_lcnt' || !has(v.so) || v.ban_goc) return;
    const s0 = chuanSoVB(v.so);
    if (soKH.some(function (s) { return khopSo(s, s0) || s.split('/')[0] === s0.split('/')[0]; }) || da[s0]) return;
    da[s0] = 1;
    const nguon = [v.nguon].concat(String(v.nguon_khac || '').split('; ')).filter(Boolean).map(function (t) { return t.replace(/^dan chieu trong /, 'dẫn chiếu trong '); }).join('; ');
    thieuKHLCNT.push({ ma: 'khlcnt-' + s0.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40), muc: 'Trung bình', noi_dung: 'THIEU FILE KHLCNT: ' + v.so + (v.ngay ? ' ngày ' + ngay(v.ngay) : '') + ' (' + (v.trich_yeu || 'phê duyệt kế hoạch lựa chọn nhà thầu') + ') chỉ có ' + nguon + ', hồ sơ không có file; đề nghị kiểm tra, bổ sung file (nếu là văn bản của dự án) hoặc xác nhận số hiệu' });
  });
}
// File KHLCNT có trong hồ sơ nhưng chưa bóc được danh sách gói thầu: báo riêng (gói "không có trong KHLCNT" có thể nằm trong các file này)
khlcntChuaGoi.forEach(function (x) { thieuKHLCNT.push({ ma: 'khlcnt-chua-boc-goi-' + x.ref, muc: 'Trung bình', noi_dung: 'KHLCNT CHUA BOC DUOC DANH SACH GOI: file ' + x.src + ' (' + tenKH(x) + ') chưa đọc được danh sách gói thầu; đề nghị kiểm tra, đối chiếu gói thầu với file này' }); });
const ghiChuChuaGoi = khlcntChuaGoi.length ? '; chưa đối chiếu được với KHLCNT ' + khlcntChuaGoi.map(tenKH).join(', ') + ' (chưa bóc được danh sách gói)' : '';
const canhChuaGoi = khlcntChuaGoi.length ? '; chua doi chieu duoc voi KHLCNT ' + khlcntChuaGoi.map(tenKH).join(', ') + ' (chua boc duoc danh sach goi)' : '';
if (!khlcnt.length && goiDM.length) {
  const dc = dsVB.filter(function (v) { return v.loai === 'ke_hoach_lcnt' && has(v.so) && !v.ban_goc; }).map(function (v) { return v.so + (v.ngay ? ' ngày ' + ngay(v.ngay) : ''); });
  goiDM.forEach(function (g) { g.ghi_chu = 'Tên gói theo ' + g.nguon + ', chưa đối chiếu KHLCNT' + ghiChuChuaGoi; });
  if (khlcntChuaGoi.length) canhGoi.push('CHUA DOI CHIEU KHLCNT: ho so co file QD phe duyet ke hoach lua chon nha thau ' + khlcntChuaGoi.map(tenKH).join(', ') + ' nhung chua boc duoc danh sach goi thau; ten goi thau o Phu luc 01 tam lay theo Mau 02/QTDA, QD ket qua lua chon nha thau, hop dong');
  else canhGoi.push('CHUA DOI CHIEU KHLCNT: ho so khong co file QD phe duyet ke hoach lua chon nha thau' + (dc.length ? ' (' + dc.join('; ') + ' chi co dan chieu)' : '') + '; ten goi thau o Phu luc 01 tam lay theo Mau 02/QTDA, QD ket qua lua chon nha thau, hop dong; de nghi CDT bo sung QD KHLCNT');
} else if (khlcnt.length) {
  goiDM.filter(function (g) { return g.uu > 1 && !g.huy; }).forEach(function (g) { g.ghi_chu = 'Gói không có trong KHLCNT ' + khlcnt.map(function (x) { return x.d.so_van_ban; }).join(', ') + ' (tên theo ' + g.nguon + ')' + ghiChuChuaGoi; canhGoi.push('GOI KHONG CO TRONG KHLCNT: ' + g.ten + ' (theo ' + g.nguon + ')' + canhChuaGoi); });
}
// ---- Cột Số tiền của Phụ lục 01 (người dùng chốt 01/12/2026) ----
// QĐ/NQ phê duyệt chủ trương (báo cáo đề xuất chủ trương, báo cáo NCTKT), QĐ phê duyệt/điều chỉnh dự án (BCKTKT, BCNCKT): tổng mức đầu tư được duyệt;
// QĐ KHLCNT: tổng giá các gói thầu được duyệt (bỏ gói hủy); QĐ KQLCNT: giá trúng thầu (= giá hợp đồng đầu tiên của gói);
// hợp đồng: giá hợp đồng; phụ lục: giá hợp đồng sau phụ lục, phụ lục không điều chỉnh giá thì giữ giá của phụ lục/hợp đồng liền trước;
// BB nghiệm thu hoàn thành cuối cùng của gói: giá trị nghiệm thu (các BB trước để trống); BB thanh lý: giá trị thanh lý. Dòng khác giữ giá trị đã bóc.
(function () {
  const refDoc = {}; docs.forEach(function (x) { refDoc[x.ref] = x; });
  const so = function (n) { n = Number(n); return n > 0 ? Math.round(n) : null; };
  const ghi = function (v, s) { v.ghi_chu_so = (v.ghi_chu_so ? v.ghi_chu_so + '; ' : '') + s; };
  const laQDNQ = function (v) { return /QĐ|QD|NQ/i.test(String(v.so || '')); };
  const loaiGia = function (v, x) {
    if (/^(hop_dong|phu_luc_hop_dong|nghiem_thu|thanh_ly)$/.test(v.loai)) return v.loai;
    const t = boDau(String(v.trich_yeu || '') + ' ' + String(x ? x.d.trich_yeu || '' : ''));
    // chỉ quyết định, nghị quyết; tờ trình, báo cáo thẩm định, văn bản ủy quyền giữ giá trị đã bóc
    if (!laQDNQ(v) || /tờ trình|đề nghị phê duyệt|báo cáo thẩm định|ủy quyền/.test(t)) return '';
    if ((v.loai === 'ke_hoach_lcnt' || (x && x.d.lcnt && x.d.lcnt.khlcnt)) && /kế hoạch lựa chọn nhà thầu/.test(t) || /phê duyệt (điều chỉnh,? )?(bổ sung )?kế hoạch lựa chọn nhà thầu/.test(t)) return 'khlcnt';
    if (/kết quả lựa chọn nhà thầu|chỉ định thầu/.test(t)) return 'kqlcnt';
    if ( /nhiệm vụ|khảo sát|đề cương|bản vẽ thi công|dự toán xây dựng|kế hoạch đầu tư|trung hạn|báo cáo (kết quả|thẩm định)/.test(t)) return '';
    if (v.loai === 'chu_truong' || /chủ trương đầu tư|đề xuất chủ trương|tiền khả thi/.test(t)) return 'tmdt';
    if (/^(phe_duyet_du_an|quyet_dinh_du_an|dieu_chinh_du_an)$/.test(v.loai) || /kinh tế[\s\-–]*kỹ thuật|nghiên cứu khả thi|phê duyệt dự án|điều chỉnh dự án/.test(t)) return 'tmdt';
    return '';
  };
  const tmdtCua = function (x) { const a = x.d.thong_tin_du_an || {}, b = x.d.phap_ly || {}; return so(a.tong_muc_dau_tu_vnd) || so(b.tong_muc_dau_tu_vnd); };
  // giá hợp đồng đầu tiên của từng gói (để đối chiếu với giá trúng thầu)
  const hdDau = {};
  dsVB.filter(function (v) { return v.loai === 'hop_dong' && v.goi_key; }).sort(function (a, b) { return String(a.ngay || '9').localeCompare(String(b.ngay || '9')); }).forEach(function (v) { if (!hdDau[v.goi_key]) hdDau[v.goi_key] = v; });
  const giaHD = function (v) { const x = refDoc[v.ref]; return x && x.d.hop_dong ? so(x.d.hop_dong.gia_tri_hop_dong_vnd) : so(v.gia_tri_vnd); };
  const gtt = {}; // goi_key -> giá trúng thầu
  // giá trúng thầu tính trước để hợp đồng không đọc được giá lấy theo
  const thuTu = dsVB.filter(function (v) { return loaiGia(v, v.ref ? refDoc[v.ref] : null) === 'kqlcnt'; }).concat(dsVB.filter(function (v) { return loaiGia(v, v.ref ? refDoc[v.ref] : null) !== 'kqlcnt'; }));
  thuTu.forEach(function (v) {
    const x = v.ref ? refDoc[v.ref] : null, lg = loaiGia(v, x);
    if (lg === 'tmdt') { const t = x ? tmdtCua(x) : null; if (t) v.gia_tri_vnd = t; else if (x) ghi(v, 'Chưa đọc được tổng mức đầu tư [CẦN KIỂM TRA]'); }
    else if (lg === 'khlcnt') {
      const ds = x && x.d.lcnt && Array.isArray(x.d.lcnt.goi_thau) ? x.d.lcnt.goi_thau : [];
      const con = ds.filter(function (g) { return g && !/huy|hủy/i.test(String(g.trang_thai || '')); });
      const thieu = con.filter(function (g) { return !so(g.gia_goi_thau_vnd); }).length;
      if (con.length) { v.gia_tri_vnd = con.reduce(function (a, g) { return a + (so(g.gia_goi_thau_vnd) || 0); }, 0) || null; if (thieu) ghi(v, 'Tổng giá ' + (con.length - thieu) + '/' + con.length + ' gói (' + thieu + ' gói không đọc được giá) [CẦN KIỂM TRA]'); if (ds.length > con.length) ghi(v, 'Không tính ' + (ds.length - con.length) + ' gói hủy'); }
    } else if (lg === 'kqlcnt') {
      const ds = x && x.d.lcnt && Array.isArray(x.d.lcnt.goi_thau) ? x.d.lcnt.goi_thau.filter(Boolean) : [];
      let tong = 0, du = true; const ghiG = [];
      (ds.length ? ds : [{ so_goi: null, ten_goi: v.goi || '', gia_trung_thau_vnd: v.gia_tri_vnd }]).forEach(function (gt) {
        const g = has(gt.ten_goi) ? timGoiDM(maGoiDM(gt.so_goi, gt.ten_goi), gt.ten_goi) : null;
        const h = g ? hdDau[g.key] : null, gh = h ? giaHD(h) : null, gv = so(gt.gia_trung_thau_vnd);
        if (g && gv) gtt[g.key] = gv;
        if (gv) { tong += gv; if (gh && gh !== gv) dmCanh.push('GIA TRUNG THAU KHAC GIA HOP DONG DAU TIEN: ' + (v.so || v.ban_goc) + ' ghi gia trung thau ' + gv + ' (' + (g ? g.ten : gt.ten_goi) + ') khac gia hop dong ' + h.so + ' ' + gh + '; kiem tra lai'); }
        else if (gh) { tong += gh; ghiG.push(h.so); }
        else du = false;
      });
      if (tong > 0) { v.gia_tri_vnd = tong; if (ghiG.length) ghi(v, 'Giá trúng thầu lấy theo giá hợp đồng đầu tiên ' + ghiG.join(', ')); if (!du) ghi(v, 'Chưa đủ giá trúng thầu của mọi gói [CẦN KIỂM TRA]'); }
    } else if (lg === 'hop_dong') {
      const gh = giaHD(v);
      if (gh) v.gia_tri_vnd = gh;
      else if (v.goi_key && gtt[v.goi_key] && hdDau[v.goi_key] === v) { v.gia_tri_vnd = gtt[v.goi_key]; ghi(v, 'Giá theo giá trúng thầu tại QĐ KQLCNT (không đọc được giá trong hợp đồng)'); }
    } else if (lg === 'nghiem_thu') {
      const nt = x ? x.d.nghiem_thu || {} : {};
      v.gia_tri_vnd = /^(hoan_thanh|a_b|hang_muc_thiet_bi)/.test(String(nt.loai_nghiem_thu || v.loai_con || '')) ? (so(nt.gia_tri_nghiem_thu_vnd) || (x ? null : so(v.gia_tri_vnd))) : null;
    } else if (lg === 'thanh_ly') {
      const tl = x ? x.d.thanh_ly || {} : {};
      v.gia_tri_vnd = so(tl.gia_tri_thanh_ly_vnd) || (x ? null : so(v.gia_tri_vnd));
    }
  });
  // Nghiệm thu: chỉ ghi số ở biên bản nghiệm thu hoàn thành cuối cùng của mỗi gói (hợp đồng); các biên bản trước vẫn liệt kê, để trống số tiền
  const nhomNT = {};
  dsVB.filter(function (v) { return v.loai === 'nghiem_thu' && v.gia_tri_vnd; }).forEach(function (v) { const k = v.goi_key || chuanSoVB(v.hop_dong_so) || 'DU_AN'; (nhomNT[k] = nhomNT[k] || []).push(v); });
  Object.keys(nhomNT).forEach(function (k) { const a = nhomNT[k].sort(function (p, q) { return String(p.ngay || '').localeCompare(String(q.ngay || '')); }); a.slice(0, -1).forEach(function (v) { v.gia_tri_vnd = null; }); });
  // Phụ lục hợp đồng: theo thứ tự thời gian trong từng hợp đồng, phụ lục không ghi giá sau điều chỉnh thì giữ giá liền trước
  const hdCua = function (pl) {
    const x = pl.ref ? refDoc[pl.ref] : null, goc = chuanSoVB(x && x.d.hop_dong ? x.d.hop_dong.hop_dong_goc_so : pl.hop_dong_so);
    const cung = hds.filter(function (h) { return pl.goi_key && h.goi_key === pl.goi_key; });
    if (goc) { const h = hds.filter(function (h) { const c = chuanSoVB(h.so); return c && (c === goc || goc.indexOf(c) >= 0 || c.indexOf(goc) >= 0); })[0]; if (h) return h; }
    if (so0(pl.so)) { let c = hds.filter(function (h) { return so0(h.so) === so0(pl.so); }); if (c.length > 1) c = c.filter(function (h) { return duoi(h.so) === duoi(pl.so); }); if (c.length === 1) return c[0]; }
    if (cung.length === 1) return cung[0];
    return cung.filter(function (h) { return !h.ngay || !pl.ngay || h.ngay <= pl.ngay; }).sort(function (a, b) { return String(b.ngay).localeCompare(String(a.ngay)); })[0] || null;
  };
  const nhomPL = {}, ngoai = [];
  dsVB.filter(function (v) { return v.loai === 'phu_luc_hop_dong'; }).forEach(function (pl) { const h = hdCua(pl); if (h) { const k = h.so || h.ref; (nhomPL[k] = nhomPL[k] || { h: h, ds: [] }).ds.push(pl); } else ngoai.push(pl); });
  Object.keys(nhomPL).forEach(function (k) {
    const n = nhomPL[k]; let cur = n.h.gia_tri_vnd || null, tu = 'hợp đồng ' + (n.h.so || '');
    n.ds.sort(function (a, b) { return String(a.ngay || '9').localeCompare(String(b.ngay || '9')) || String(a.so).localeCompare(String(b.so), undefined, { numeric: true }); }).forEach(function (pl) {
      const x = pl.ref ? refDoc[pl.ref] : null;
      const sau = x && x.d.hop_dong ? so(x.d.hop_dong.gia_tri_sau_phu_luc_vnd) : so(pl.gia_tri_vnd);
      if (sau) { pl.gia_tri_vnd = sau; cur = sau; tu = 'phụ lục ' + (pl.so || ''); }
      // không có bản gốc (chỉ Mẫu 02, dẫn chiếu): không biết phụ lục có điều chỉnh giá hay không, để trống; các phụ lục sau không ghi giá cũng để trống (người dùng chốt 02/12/2026)
      else if (!x) { pl.gia_tri_vnd = null; cur = null; tu = ''; ghi(pl, 'Chưa có bản gốc phụ lục trong hồ sơ, chưa xác định giá hợp đồng sau phụ lục [CẦN KIỂM TRA]'); }
      else { pl.gia_tri_vnd = cur; if (cur) ghi(pl, 'Phụ lục không điều chỉnh giá; giữ giá theo ' + tu); else ghi(pl, 'Phụ lục không ghi giá, chưa xác định được giá hợp đồng liền trước [CẦN KIỂM TRA]'); }
    });
  });
  ngoai.forEach(function (pl) { const x = pl.ref ? refDoc[pl.ref] : null; pl.gia_tri_vnd = x && x.d.hop_dong ? so(x.d.hop_dong.gia_tri_sau_phu_luc_vnd) : so(pl.gia_tri_vnd); });
})();
const QUAN_TRONG = ['chu_truong', 'phe_duyet_du_an', 'dieu_chinh_du_an', 'quyet_dinh_du_an', 'ke_hoach_lcnt', 'ket_qua_lcnt', 'du_toan', 'hop_dong', 'phu_luc_hop_dong', 'thanh_ly'];
const thieuGoc = dsVB.filter(function (v) { return !v.ban_goc && QUAN_TRONG.indexOf(v.loai) >= 0; });
// ô Google Sheets tối đa 50.000 ký tự: quá 45.000 thì rút gọn nguồn dẫn chiếu (giữ dấu Mẫu 02), ghi chú dẫn chiếu
const dmObj = { thieu_khlcnt: thieuKHLCNT, ds: dsVB, goi: goiDM.map(function (g) { return { key: g.key, ma: g.ma, so_hien: g.so_hien, ten: g.ten, nguon: g.nguon, khlcnt: g.uu === 1, stt: g.stt, hd_ngay: g.hd_ngay, huy: g.huy, ghi_chu: g.ghi_chu || '' }; }), canh_bao: dmCanh.concat(canhGoi) };
let dmStr = JSON.stringify(dmObj);
// Loc_Thong_Tin chia ô thành tối đa 8 khóa x 45.000 ký tự (người dùng chốt 16/12/2026: không bỏ dòng nào khỏi danh mục chỉ vì dài).
// Chừa chỗ cho Phan_Nhom_Ho_So thêm trường; quá dài thì rút gọn trường mô tả trước; vẫn quá thì bỏ dòng dẫn chiếu (không có bản gốc, không phải Mẫu 02) từ cuối; dòng có bản gốc không bao giờ bỏ
const DM_TOI_DA = 320000;
// Không để liên kết xem nháp làm rút ngắn nội dung nghiệp vụ.
if (dmStr.length > DM_TOI_DA) { dsVB.forEach(v => { delete v.tep_pl; }); dmStr = JSON.stringify(dmObj); }
if (dmStr.length > DM_TOI_DA) { dsVB.forEach(function (v) { v.nguon_khac = /Mau 02/.test(String(v.nguon_khac || '')) ? 'Mau 02/QTDA' : ''; if (!v.ban_goc) v.ghi_chu = 'Không có bản gốc trong hồ sơ – dẫn chiếu từ ' + String(v.nguon).slice(0, 60); v.trich_yeu = String(v.trich_yeu || '').slice(0, 200); }); dmStr = JSON.stringify(dmObj); }
if (dmStr.length > DM_TOI_DA) {
  let bo = 0;
  for (let i = dsVB.length - 1; i >= 0 && dmStr.length > DM_TOI_DA; i--) { const v = dsVB[i]; if (v.ban_goc || /Mau 02/.test(String(v.nguon || ''))) continue; dsVB.splice(i, 1); bo++; if (bo % 10 === 0) dmStr = JSON.stringify(dmObj); }
  dmStr = JSON.stringify(dmObj);
  if (bo) dmObj.canh_bao.push('DANH MUC VAN BAN QUA DAI: da bo ' + bo + ' van ban chi co dan chieu (giu moi van ban co ban goc va dong Mau 02); chuyen vien bo sung tay Phu luc 01 neu can'), dmStr = JSON.stringify(dmObj);
}
dat('danh_muc_vb_json', dmStr, 'tu_dong');
// Chủ trương, QĐ phê duyệt dự án khi hồ sơ không có file gốc: lấy theo dẫn chiếu (ghi rõ nguồn)
const fmtVB = function (v) { return v.so + (v.ngay ? ' ngày ' + ngay(v.ngay) : '') + (v.co_quan ? ' của ' + v.co_quan : ''); };
const vbLoai = function (l) { return dsVB.filter(function (v) { return v.loai === l; }).sort(function (a, b) { return String(a.ngay).localeCompare(String(b.ngay)); }); };
if (!has(tt.qd_chu_truong)) { const c = vbLoai('chu_truong'); if (c.length) { const v = c[c.length - 1]; dat('qd_chu_truong', (/NQ/i.test(v.so) ? 'Nghị quyết số ' : 'Quyết định số ') + fmtVB(v) + ' phê duyệt chủ trương đầu tư dự án', v.ban_goc ? v.ref : 'dan_chieu: ' + v.nguon); } }
if (!has(tt.qd_phe_duyet_du_an)) { const c = vbLoai('phe_duyet_du_an'); if (c.length) dat('qd_phe_duyet_du_an', fmtVB(c[0]), c[0].ban_goc ? c[0].ref : 'dan_chieu: ' + c[0].nguon); }
// Ghi: chỉ khóa còn trống của hồ sơ này (phan_bo_json luôn tính lại vì là số suy ra)
const cu = {};
docRows('Doc_TTDA_Cu').forEach(function (r) { if (r.key) cu[String(r.key)] = r.value; });
Object.keys(yeu).forEach(function (k) { if (!has(tt[k]) && !has(cu[k])) { tt[k] = yeu[k].v; nguon[k] = yeu[k].src; } });
const out = [];
const daGhi = [], giuNguyen = [];
// Khóa cũ ghi từ văn bản khác dự án, hoặc ngày hoàn thành từ biên bản nay bị loại: ghi đè/xóa
const nguonBo = function (k) { const n = String((ttCuSom[k] || {}).nguon || ''); if (refKhacDA[n]) return 'van ban khac du an'; if (refBoHT[n] && /^(ngay_)?hoan_thanh$/.test(k)) return 'ngay hoan thanh khong hop le'; return ''; };
Object.keys(tt).forEach(function (k) {
  // giá trị không đổi so với lần ghi trước: không ghi lại; khác thì ghi đè (kể cả giá trị cũ là mặc định từ đợt chạy trước khi chưa đọc đủ hồ sơ)
  if (has(cu[k]) && String(cu[k]) === String(tt[k]) && !nguonBo(k)) { giuNguyen.push(k); return; }
  daGhi.push(k);
  out.push({ json: { _dich: 'ttda', dossier_id: did, key: k, value: tt[k], nguon: nguon[k] } });
});
// Khóa đã ghi trước đây từ văn bản khác dự án: xóa giá trị
Object.keys(ttCuSom).forEach(function (k) { if (nguonBo(k) && !has(tt[k])) { daGhi.push(k + ' (xoa)'); out.push({ json: { _dich: 'ttda', dossier_id: did, key: k, value: '', nguon: 'xoa: ' + nguonBo(k) + ' ' + ttCuSom[k].nguon } }); } });
// Nguồn vốn (Mẫu 01/QTDA); tên nguồn chung "Vốn ngân sách địa phương" thay bằng tên trong QĐ dự án nếu chỉ có một nguồn
// Luôn tính lại từ Mẫu 01; dòng cũ của hồ sơ bị xóa ở nhánh Xoa_NV_Cu trước khi ghi
const daCoNV = false;
let soNV = 0;
if (!daCoNV && m01 && Array.isArray(m01.nguon_von) && m01.nguon_von.length) {
  const tenQD = ttTheoThuTu.map(function (x) { return x.d.thong_tin_du_an.nguon_von; }).filter(has)[0];
  m01.nguon_von.forEach(function (n) {
    let ten = n.ten;
    if (m01.nguon_von.length === 1 && tenQD && /^Vốn ngân sách (địa phương|trung ương)$/i.test(ten)) ten = tenQD;
    out.push({ json: { _dich: 'nv', dossier_id: did, nguon_von: ten, amount_vnd: n.tmdt_vnd, ghi_chu: 'Mẫu 01/QTDA (' + m01._src + ')', loai_von: n.loai_von, duoc_giao_vnd: n.duoc_giao_vnd, da_giai_ngan_vnd: n.da_giai_ngan_vnd } });
    soNV++;
  });
}
const daCoVN = false;
let soVN = 0;
if (!daCoVN && m03 && Array.isArray(m03.theo_nam) && m03.theo_nam.length) {
  m03.theo_nam.forEach(function (n) {
    out.push({ json: { _dich: 'vtn', dossier_id: did, nam: n.nam, von_bo_tri_vnd: n.duoc_giao_vnd, von_thanh_toan_vnd: n.da_giai_ngan_vnd, ghi_chu: 'Mẫu 03/QTDA (' + m03._src + ')', tam_ung_vnd: n.tam_ung_vnd, da_giai_ngan_kbnn_vnd: n.da_giai_ngan_kbnn_vnd } });
    soVN++;
  });
}
let pbCanh = []; try { pbCanh = JSON.parse(tt.phan_bo_json || '{}').canh_bao || []; } catch (e) { }
// File đưa đi bóc tách nhưng chưa có trong Exact_Store (Gemini lỗi, quá tải...): chạy lại WF-0 cùng mã hồ sơ để bóc lại
const daCoEx = {}; docs.forEach(function (x) { daCoEx[String(x.src)] = true; }); khacDA.forEach(function (v) { daCoEx[String(v.src)] = true; });
let guiDi = []; try { guiDi = $('Gom_File').all().map(function (i) { return i.json; }); } catch (e) { }
try { guiDi = guiDi.concat($('Loc_Doc_Them').all().map(function (i) { return i.json; })); } catch (e) { }
const chuaBoc = guiDi.filter(function (f) { return f && f.ten_file && !daCoEx[String(f.ten_file)]; }).map(function (f) { return f.duong_dan || f.ten_file; });
const thieu = ['ten_du_an', 'nhom_du_an', 'cap_quan_ly', 'chu_dau_tu', 'qd_phe_duyet_du_an', 'to_trinh', 'hoan_thanh'].filter(function (k) { return !has(tt[k]) && !has(cu[k]); });
if (!m01) thieu.push('Mau 01/QTDA (nguon von)');
if (!m03) thieu.push('Mau 03/QTDA (von theo nam)');
out.push({ json: { _dich: 'log', thoi_diem: new Date().toISOString(), workflow: 'WF-0_Chay_Tron_Goi', node: 'Tong_Hop_Thong_Tin', dossier_id: did, trang_thai: (thieu.length || chuaBoc.length) ? 'can_xem' : 'xong', token_vao: 0, token_ra: 0,
  ghi_chu: (khacDA.length ? 'VAN BAN KHAC DU AN (khong dung de tong hop): ' + khacDA.map(function (v) { return v.src + ' [' + v.xa + ']'; }).join('; ') + '. ' : '') + (chuaBoc.length ? 'CHUA BOC TACH DUOC ' + chuaBoc.length + ' file (loi doc, thuong do Gemini qua tai) - chay lai WF-0 cung ma ho so de boc lai cac file nay: ' + chuaBoc.join('; ') + '. ' : '') + (pbCanh.length ? 'Canh bao phan bo: ' + pbCanh.slice(0, 8).join(' | ') + '. ' : '') + 'Thong_Tin_Du_An: ghi ' + daGhi.length + ' khoa (' + daGhi.join(', ') + '), khong doi ' + giuNguyen.length + ' khoa da co. Nguon_Von: ' + (daCoNV ? 'da co, khong ghi' : soNV + ' dong') + '. Von_Theo_Nam: ' + (daCoVN ? 'da co, khong ghi' : soVN + ' dong') + '.' + (thieu.length ? ' Chua tim thay trong ho so: ' + thieu.join(', ') + '.' : '') + ' Danh muc van ban: ' + dsVB.length + ' (khong co ban goc ' + thieuGoc.length + (thieuGoc.length ? ': ' + thieuGoc.slice(0, 15).map(function (v) { return v.so; }).join(', ') + (thieuGoc.length > 15 ? '...' : '') : '') + ')' + (dmCanh.length ? '; lech giua ban goc va dan chieu: ' + dmCanh.slice(0, 5).join(' | ') : '') + '.' } });
return out;
