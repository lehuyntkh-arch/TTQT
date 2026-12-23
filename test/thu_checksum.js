// Thử kiểm chuẩn schema và kiểm tra chéo cộng tổng số liệu (Checksum) của SW-File Phan_Tich_Json.js (người dùng chốt 23/12/2026)
const fs = require('fs'), path = require('path');
const code = fs.readFileSync(path.join(__dirname, '..', 'nodes', 'SW-File', 'Phan_Tich_Json.js'), 'utf8');
let loi = 0;
const kiem = function (dk, ten) { console.log((dk ? 'OK   ' : 'LỖI  ') + ten); if (!dk) loi++; };

function chay(obj, opts) {
  opts = opts || {};
  const lan2 = !!opts.lan2;
  const cfg = Object.assign({ MODEL_RE: 'models/gemini-re', MODEL_MANH: 'models/gemini-manh' }, opts.cfg || {});
  const data = {
    Gop_Config: [{ cfg: cfg, dossier_id: 'TEST-THU', ten_file: 'thu.pdf', file_id: '123456' }],
    Can_Doc_Manh: [{ data: null, loi: null, flags: [], token_vao: 100, token_ra: 50, tp_vao: 0, tp_ra: 0, mo_hinh: 'models/gemini-re mien_phi' }],
    Ghep_PDF_Trang_Dau: [{ _bin: true }],
    Tai_File: [{ _bin: true }]
  };
  const $ = function (n) {
    return {
      isExecuted: n === 'Can_Doc_Manh' ? lan2 : (n === 'Tai_File'),
      first: function () { return { json: (data[n] || [{}])[0] || {}, binary: { data: {} } }; }
    };
  };
  const inp = { first: function () { return { json: { _nhanh: 'mien_phi', text: JSON.stringify(obj), usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 } } }; } };
  return new Function('$', '$input', code)($, inp)[0].json;
}

// 1. Chuẩn hóa schema: mã loại sai, ngày DD/MM/YYYY, số tiền dạng chuỗi, phụ lục ghi loai_ho_so hop_dong
const r1 = chay({
  doc_group: 'PHAP_LY', loai_ho_so: 'ket_qua_lua_chon_nha_thau', so_van_ban: '161/QĐ-BQL', ngay_van_ban: '23/05/2024',
  gia_tri_vnd: '1.250.000.000', trich_yeu: 'Phê duyệt kết quả chỉ định thầu',
  van_ban_dan_chieu: [{ loai: 'dieu_chinh', so_ky_hieu: '120/QĐ-BQL', ngay: '23/04/2025', trich_yeu: 'Phê duyệt điều chỉnh giá dự toán gói thầu' }]
});
kiem(r1.data.loai_ho_so === 'ket_qua_lcnt' && r1.data.ngay_van_ban === '2024-05-23' && r1.data.gia_tri_vnd === 1250000000, 'Schema: chuẩn hóa ket_qua_lua_chon_nha_thau → ket_qua_lcnt, ngày DD/MM/YYYY → ISO, tiền chuỗi → số nguyên');
kiem(r1.data.van_ban_dan_chieu[0].loai === 'du_toan' && r1.data.van_ban_dan_chieu[0].ngay === '2025-04-23', 'Schema: chuẩn hóa van_ban_dan_chieu dieu_chinh (dự toán) → du_toan và ngày ISO');

// 2. Checksum lệch ở lần 1 trên văn bản không thuộc QT (vd kiem_toan): tự kích hoạt can_manh với ly_do_manh = lech_tong_so_lieu
const r2 = chay({
  doc_group: 'KIEM_TOAN', loai_ho_so: 'khac', so_van_ban: '01/BCKT', ngay_van_ban: '2026-05-01',
  kiem_toan: {
    gia_tri_de_nghi_vnd: 1000000000, gia_tri_kiem_toan_vnd: 950000000, chenh_lech_vnd: 10000000,
    chi_tiet: [{ khoan_muc: 'Xây dựng', gia_tri_kiem_toan_vnd: 700000000 }, { khoan_muc: 'Thiết bị', gia_tri_kiem_toan_vnd: 200000000 }]
  }
}, { lan2: false });
kiem(r2.can_manh === true && r2.ly_do_manh === 'lech_tong_so_lieu' && r2.flags.length === 0, 'Checksum lần 1: lệch tổng kiểm toán tự kích hoạt đọc lại MODEL_MANH (ly_do_manh = lech_tong_so_lieu)');

// 3. Checksum vẫn lệch ở lần 2: gắn cờ SUM_MISMATCH vào flags
const r3 = chay({
  doc_group: 'PHAP_LY', loai_ho_so: 'du_toan', so_van_ban: '10/QĐ-DT', ngay_van_ban: '2024-05-01',
  du_toan: { tong_du_toan_vnd: 1000000000, hang_muc: [{ ma: 'I', ten: 'Xây dựng', cha: null, gia_tri_vnd: 700000000 }, { ma: 'II', ten: 'Thiết bị', cha: null, gia_tri_vnd: 250000000 }] }
}, { lan2: true });
kiem(r3.can_manh === false && r3.flags.some(function (f) { return f.loai === 'SUM_MISMATCH' && /950\.000\.000/.test(f.mo_ta); }), 'Checksum lần 2: dự toán còn lệch 50.000.000 thì gắn cờ SUM_MISMATCH vào Review_Flags');

// 4. Checksum khớp (hoặc lệch làm tròn ≤ 1.000 đ): không gắn cờ, không kích hoạt đọc lại vì lệch tổng
const r4 = chay({
  doc_group: 'KIEM_TOAN', loai_ho_so: 'khac', so_van_ban: '02/BCKT', ngay_van_ban: '2026-05-01',
  kiem_toan: {
    gia_tri_de_nghi_vnd: 1000000000, gia_tri_kiem_toan_vnd: 950000000, chenh_lech_vnd: 50000000,
    chi_tiet: [{ khoan_muc: 'Xây dựng', gia_tri_kiem_toan_vnd: 750000000 }, { khoan_muc: 'Thiết bị', gia_tri_kiem_toan_vnd: 200000500 }]
  }
}, { lan2: false });
kiem(r4.can_manh === false && r4.flags.length === 0, 'Checksum khớp (sai số làm tròn 500 đ ≤ 1.000 đ): không kích hoạt đọc lại, không gắn cờ');

// 5. Cơ cấu giá hợp đồng lệch tổng giá hợp đồng ở lần 2 → gắn SUM_MISMATCH
const r5 = chay({
  doc_group: 'HOP_DONG', loai_ho_so: 'hop_dong', so_van_ban: '05/2025/HĐXL', ngay_van_ban: '2025-06-14',
  hop_dong: { la_phu_luc: false, gia_tri_hop_dong_vnd: 5000000000, co_cau_gia: { xay_dung_vnd: 4000000000, thiet_bi_vnd: 800000000 } }
}, { lan2: true });
kiem(r5.flags.some(function (f) { return f.loai === 'SUM_MISMATCH' && /Co cau gia hop dong/.test(f.mo_ta); }), 'Checksum hợp đồng: cơ cấu xây dựng + thiết bị lệch giá hợp đồng → gắn cờ SUM_MISMATCH');

console.log(loi ? 'Thử checksum SW-File: ' + loi + ' lỗi' : 'Thử checksum SW-File: không lỗi');
process.exit(loi ? 1 : 0);
