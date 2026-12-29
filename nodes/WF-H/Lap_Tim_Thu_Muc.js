// WF-H (rà soát kho Đ15, nâng cấp tu_hoc_tu_dong B3): tìm mọi thư mục "Hoàn chỉnh" (cả NFC/NFD),
// trả kèm XUAT_FOLDER_ID để loại trừ Ket_Qua, thời gian yên HOAN_CHINH_CHO_PHUT và ngưỡng treo học HOC_TREO_PHUT.
// Config HOAN_CHINH_TEN_THU_MUC (tùy chọn, nhiều tên cách nhau dấu phẩy) thay tên mặc định.
const cfg = {};
$('Doc_Config').all().forEach(function (i) { if (i.json && i.json.key) cfg[String(i.json.key)] = String(i.json.value || '').trim(); });
const ten = (cfg.HOAN_CHINH_TEN_THU_MUC || 'Hoàn chỉnh,Hoan chinh,Hoan_Chinh').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
const ds = [];
ten.forEach(function (t) { [t.normalize('NFC'), t.normalize('NFD')].forEach(function (x) { if (ds.indexOf(x) < 0) ds.push(x); }); });
const q = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); };
return [{
  json: {
    q: "mimeType = 'application/vnd.google-apps.folder' and trashed = false and (" + ds.map(function (x) { return "name = '" + q(x) + "'"; }).join(' or ') + ')',
    ngay_giu: Number.isSafeInteger(+cfg.RUN_LOG_GIU_NGAY) && +cfg.RUN_LOG_GIU_NGAY > 0 ? +cfg.RUN_LOG_GIU_NGAY : 90,
    cho_phut: Math.max(0, Number(cfg.HOAN_CHINH_CHO_PHUT) || 10),
    xuat_folder_id: cfg.XUAT_FOLDER_ID || '',
    hoc_treo_phut: Math.max(15, Number(cfg.HOC_TREO_PHUT) || 60),
  },
}];
