// Kiem_Phien_Ban (WF-Hoc_Tu_Dong B4): minh định phiên bản 3 file hoàn chỉnh trên Drive và ghép đúng bản hệ thống tạo trong Ket_Qua.
// - Nếu bất kỳ file hoàn chỉnh nào đã đổi modifiedTime hoặc bị xóa -> dừng (trang_thai='cho_hoc') để WF-H quét lại bản mới.
// - Với QĐ PDF (Q3B): KHÔNG đưa QĐ PDF vào danh sách tải binary; chỉ giữ tín hiệu đủ bộ để đối chiếu PL và BC.
const ctx = $('Chot_Quyen_Hoc').first().json || {};
if (ctx.bo_qua) return [{ json: { dung: true, trang_thai: ctx.trang_thai, ly_do: ctx.ly_do, dossier_id: ctx.dossier_id, bo3_key: ctx.bo3_key } }];

const did = ctx.dossier_id;
const dsMeta = {};
let metaRows = [];
try { metaRows = $('Doc_Meta_Hoan_Chinh').all().map(function (i) { return i.json || {}; }); } catch (e) { }
metaRows.forEach(function (f) { if (f.id) dsMeta[f.id] = f; });

const kiem = [
  { loai: 'PL', id: ctx.pl_file_id, mt: ctx.pl_modified_time },
  { loai: 'BC', id: ctx.bc_file_id, mt: ctx.bc_modified_time },
  { loai: 'QD', id: ctx.qd_file_id, mt: ctx.qd_modified_time },
];
const sai = [];
kiem.forEach(function (k) {
  const f = dsMeta[k.id];
  if (!f || f.trashed === true) { sai.push(k.loai + ' không còn trên Drive'); return; }
  if (k.mt && String(f.modifiedTime || '') !== k.mt) {
    sai.push(k.loai + ' đã đổi phiên bản (' + k.mt + ' -> ' + (f.modifiedTime || '') + ')');
  }
});
if (sai.length) {
  return [{
    json: {
      dung: true,
      dossier_id: did,
      bo3_key: ctx.bo3_key,
      trang_thai: 'cho_hoc',
      ly_do: 'chờ quét lại vì file đã đổi: ' + sai.join('; '),
    },
  }];
}

// Tìm bản hệ thống tạo mới nhất trong Ket_Qua (theo chuẩn tên của WF-C / WF-LT Lap_Tim_Chot)
const e = did.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = {
  PL: new RegExp('^PhuLuc_' + e + '_\\d{8}-\\d{4}\\.xlsx$'),
  BC: new RegExp('^BaoCao_(?!Phong_NoiBo_)[A-Za-z_]+?_' + e + '_\\d{8}-\\d{4}\\.docx$'),
  QD: new RegExp('^DuThao_QD_[A-Za-z_]+?_' + e + '_\\d{8}-\\d{4}\\.docx$'),
};
const ht = {};
let kqRows = [];
try { kqRows = $('Tim_Ban_He_Thong').all().map(function (i) { return i.json || {}; }); } catch (e2) { }
kqRows.forEach(function (f) {
  if (!f.id || f.trashed === true) return;
  const ten = String(f.name || ''), t = String(f.createdTime || f.modifiedTime || '');
  Object.keys(RE).forEach(function (l) {
    if (RE[l].test(ten) && (!ht[l] || t > ht[l].tao)) ht[l] = { id: f.id, ten: ten, tao: t };
  });
});

const out = [];
const them = function (loai, vai, id, ten, boQuaTai) {
  out.push({
    json: {
      dung: false,
      dossier_id: did,
      bo3_key: ctx.bo3_key,
      loai: loai,
      vai: vai,
      id: id,
      ten: ten,
      pdf_tin_hieu: !!boQuaTai,
    },
  });
};

if (ht.PL) them('PL', 'he_thong', ht.PL.id, ht.PL.ten, false);
them('PL', 'hoan_chinh', ctx.pl_file_id, dsMeta[ctx.pl_file_id].name || 'PhuLuc.xlsx', false);

if (ht.BC) them('BC', 'he_thong', ht.BC.id, ht.BC.ten, false);
them('BC', 'hoan_chinh', ctx.bc_file_id, dsMeta[ctx.bc_file_id].name || 'BaoCao.docx', false);

if (ctx.loai_qd === 'pdf') {
  // Q3B: QĐ PDF chỉ làm tín hiệu đủ bộ 3, KHÔNG tải và KHÔNG bóc nội dung PDF
  them('QD', 'hoan_chinh', ctx.qd_file_id, dsMeta[ctx.qd_file_id].name || 'QuyetDinh.pdf', true);
} else {
  if (ht.QD) them('QD', 'he_thong', ht.QD.id, ht.QD.ten, false);
  them('QD', 'hoan_chinh', ctx.qd_file_id, dsMeta[ctx.qd_file_id].name || 'QuyetDinh.docx', false);
}

return out;
