// Gom_Sai_Lech (WF-Hoc_Tu_Dong B4): 0-token gom cụm sai lệch từ Doi_Chieu, lọc nhiễu (chỗ trống/PDF ký),
// tách sơ bộ lỗi thực thi (sw_kt_sua_lo) với sai quy tắc, lọc dấu vân tay đã từ chối (Tu_Choi_Quy_Tac)
// và che toàn bộ dữ liệu nhạy cảm (tên dự án, số tiền thật, email, khóa/token) trước khi gửi AI.
const crypto = require('crypto');
const ctx = $('Chot_Quyen_Hoc').first().json || {};
const did = ctx.dossier_id || '';
const bo3Key = ctx.bo3_key || '';

const gon = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); };
const cheNhayCam = function (s) {
  return String(s == null ? '' : s)
    .replace(/AIza[0-9A-Za-z_-]{20,}|ya29\.[0-9A-Za-z._-]+|sk-[0-9A-Za-z_-]{16,}|eyJ[0-9A-Za-z_-]+\.[0-9A-Za-z_-]+\.[0-9A-Za-z_-]+/g, '[AN_KHOA]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[AN_EMAIL]')
    .replace(/https?:\/\/\S+/g, '[AN_LINK]')
    .replace(/\b\d{1,3}(?:[.,]\d{3}){2,}\b/g, '[SO_TIEN]')
    .replace(/\b\d{7,}\b/g, '[SO_LON]')
    .replace(/\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}\b/g, '[NGAY]');
};
const chuanHoaMau = function (s) {
  return cheNhayCam(s).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
};
const taoDauVanTay = function (nhom, maCu, noiDung) {
  const goc = [gon(nhom).toLowerCase(), gon(maCu).toUpperCase(), chuanHoaMau(noiDung)].join('|');
  return crypto.createHash('sha256').update(goc).digest('hex').slice(0, 16);
};

// Đọc danh sách từ chối (Hợp đồng 4 — 6 cột: dau_van_tay | ma_quy_tac_cu | tom_tat_mau | ly_do_tu_choi | nguoi_tu_choi | ngay_tu_choi)
const tuChoi = new Set();
try {
  $('Doc_Tu_Choi').all().forEach(function (i) {
    const k = gon((i.json || {}).dau_van_tay);
    if (k) tuChoi.add(k);
  });
} catch (e) { }

const dsDong = $input.all().map(function (i) { return i.json || {}; });
const cumMap = new Map();
let boQuaNhieu = 0, boQuaTuChoi = 0, qdPdfTinHieu = false;

dsDong.forEach(function (r) {
  const kieu = gon(r.kieu), nguon = gon(r.nguon_sai), loai = gon(r.loai);
  if (kieu === 'pdf_da_ky' || nguon === 'pdf_da_ky') { qdPdfTinHieu = true; boQuaNhieu++; return; }
  if (!kieu || kieu === 'không đổi' || kieu === 'dien_cho_trong' || nguon === 'dien_cho_trong' || kieu === 'thiếu file' || kieu === 'lỗi đọc' || kieu === 'cắt bớt') {
    boQuaNhieu++;
    return;
  }
  const muc = String(r.vi_tri || '').split('!')[0].split(' / ')[0].replace(/\d+$/, '').trim() || loai;
  const nhomSoBo = nguon === 'sw_kt_sua_lo' ? 'loi_thuc_thi' : 'quy_tac';
  const mauHT = chuanHoaMau(r.ban_he_thong);
  const mauCV = chuanHoaMau(r.ban_chuyen_vien);
  const mau = (loai + ':' + muc + ':' + kieu + ':' + mauHT.slice(0, 40) + '->' + mauCV.slice(0, 40)).slice(0, 140);
  const dvt = taoDauVanTay(nhomSoBo, '', mau);
  if (tuChoi.has(dvt)) { boQuaTuChoi++; return; }

  const key = [loai, muc, kieu, nguon, dvt].join('|');
  if (!cumMap.has(key)) {
    cumMap.set(key, {
      dau_van_tay_so_bo: dvt,
      loai: loai,
      muc: muc,
      kieu: kieu,
      nguon_sai: nguon || 'wf_c',
      nhom_so_bo: nhomSoBo,
      so_lan: 0,
      vi_du_ht: cheNhayCam(r.ban_he_thong).slice(0, 260),
      vi_du_cv: cheNhayCam(r.ban_chuyen_vien).slice(0, 260),
    });
  }
  cumMap.get(key).so_lan++;
});

const cum = Array.from(cumMap.values())
  .sort(function (a, b) {
    const u = function (x) { return x.kieu === 'sửa số' ? 1 : x.nguon_sai === 'sw_kt_sua_lo' ? 2 : /dòng/.test(x.kieu) ? 3 : 4; };
    return u(a) - u(b) || b.so_lan - a.so_lan;
  })
  .slice(0, 20);

if (!cum.length) {
  return [{
    json: {
      khong_co_de_xuat: true,
      dossier_id: did,
      bo3_key: bo3Key,
      qd_pdf_tin_hieu: qdPdfTinHieu,
      so_cum: 0,
      bo_qua_nhieu: boQuaNhieu,
      bo_qua_tu_choi: boQuaTuChoi,
      trang_thai: 'da_hoc',
      ghi_chu: 'không có sai lệch thực chất cần đề xuất (lọc ' + boQuaNhieu + ' nhiễu, ' + boQuaTuChoi + ' đã từ chối)',
    },
  }];
}

let qtg = null;
try {
  if (ctx.quy_tac_goc && typeof ctx.quy_tac_goc === 'object') qtg = ctx.quy_tac_goc;
  else if (typeof ctx.quy_tac_goc_json === 'string' && ctx.quy_tac_goc_json) qtg = JSON.parse(ctx.quy_tac_goc_json);
} catch (e) { }
const rutGonQT = qtg
  ? JSON.stringify({
      nt: (qtg.nguyen_tac_bat_bien || []).map(function (x) { return x.ma + ': ' + x.ten; }),
      qt: (qtg.quy_tac_nghiep_vu || []).map(function (x) { return x.ma + ' (' + x.chu_de + '): ' + String(x.noi_dung || '').slice(0, 180); }),
    })
  : 'NT-01..NT-07, QT-01..QT-39 (docs/quy_tac_goc.json)';

return [{
  json: {
    khong_co_de_xuat: false,
    dossier_id: did,
    bo3_key: bo3Key,
    qd_pdf_tin_hieu: qdPdfTinHieu,
    so_cum: cum.length,
    bo_qua_nhieu: boQuaNhieu,
    bo_qua_tu_choi: boQuaTuChoi,
    quy_tac_goc_rut_gon: rutGonQT,
    quy_tac_goc_json: qtg ? JSON.stringify(qtg) : '',
    cum_sai_lech_json: JSON.stringify(cum),
  },
}];
