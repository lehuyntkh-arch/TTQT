// Gom dữ liệu một hồ sơ cho bản nháp phụ lục: đúng các tab WF-B, WF-C đọc, chỉ giữ dòng của hồ sơ, chưa tính gì (trình duyệt chạy mã WF-B, WF-C)
const did = $('Kiem_Khoa').first().json.dossier_id;
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
const lay = function (n) { return $(n).all().map(function (i) { return i.json || {}; }); };
const cua = function (n) { return lay(n).filter(function (r) { return T(r.dossier_id) === did; }); };
const xuat = cua('HS_Xuat')[0];
return [{ json: {
  ttda: cua('HS_TTDA'), raw: cua('HS_Raw_CP'), nv: cua('HS_Nguon_Von'), vtn: cua('HS_Von_Theo_Nam'), phap_ly: cua('HS_Raw_Phap_Ly'), hop_dong: cua('HS_Raw_Hop_Dong'), nghiem_thu: cua('HS_Nghiem_Thu'), findings: cua('HS_Findings'),
  index_manifest: cua('HS_Index_Manifest').map(r => ({
    ref_id: T(r.ref_id), file_id: T(r.file_id), file_name: T(r.file_name) || T(r.source_file),
    doc_group: T(r.doc_group), doc_no: T(r.doc_no), doc_date: T(r.doc_date)
  })),
  config: lay('HS_Config').filter(function (r) { return /^MAU_|_FOLDER_ID$/.test(T(r.key)); }).map(function (r) { return { key: r.key, value: r.value }; }),
  mau_bieu: lay('HS_Liet_Ke_Mau').filter(function (f) { return f.id && f.name; }).map(function (f) { return { id: f.id, name: f.name, trashed: f.trashed === true, modifiedTime: f.modifiedTime, createdTime: f.createdTime }; }),
  xuat: xuat ? { trang_thai: T(xuat.trang_thai), luc_xong: T(xuat.luc_xong), file: T(xuat.file_phu_luc), ghi_chu: T(xuat.ghi_chu) } : null
} }];
