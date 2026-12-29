// Kiem_Phien_Ban (WF-Hoc_Tu_Dong B4):
// Xác minh file PL/BC/QĐ trên Drive có khớp modifiedTime trong payload không;
// nếu có file đã đổi trả cho_hoc chờ WF-H quét lại; kiểm lỗi đọc Drive;
// với QĐ PDF (Q3B) chỉ gắn tín hiệu pdf_tin_hieu=true, không tải binary PDF.
let ctx = {};
try { ctx = $('Chia_Tung_Bo').first().json || {}; } catch (e) {}
if (!ctx.dossier_id) {
  try { ctx = $('Chot_Quyen_Hoc').first().json || {}; } catch (e) {}
}

const kiemDrive = function (ten) {
  try {
    const arr = $(ten).all();
    const rows = [];
    for (let i = 0; i < arr.length; i++) {
      const j = (arr[i] && arr[i].json) || {};
      if (j.error || j.err || (typeof j.statusCode === 'number' && j.statusCode >= 400)) {
        return { ok: false, rows: [], loi: ten + ':' + String(j.error || j.message || j.statusCode || 'loi_drive') };
      }
      if (Object.keys(j).length > 0) rows.push(j);
    }
    return { ok: true, rows: rows, loi: '' };
  } catch (e) {
    return { ok: true, rows: [], loi: '' };
  }
};

const kqHc = kiemDrive('Doc_Meta_Hoan_Chinh');
const kqHt = kiemDrive('Tim_Ban_He_Thong');
if (!kqHc.ok || !kqHt.ok) {
  return [{
    json: {
      hop_le: false,
      trang_thai: 'loi_hoc',
      ly_do: 'loi_doc_drive:' + [kqHc.loi, kqHt.loi].filter(Boolean).join(';'),
      dossier_id: ctx.dossier_id,
      bo3_key: ctx.bo3_key,
    },
  }];
}

const byId = {};
kqHc.rows.forEach(function (f) { if (f.id) byId[f.id] = f; });

const kiem = function (id, mtCu, ten) {
  const f = byId[id];
  if (!f) return { ok: false, ly_do: 'khong_thay_' + ten };
  if (f.trashed) return { ok: false, ly_do: 'da_xoa_' + ten };
  if (mtCu && f.modifiedTime && String(f.modifiedTime) !== String(mtCu)) {
    return { ok: false, ly_do: 'doi_phien_ban_' + ten };
  }
  return { ok: true, file: f };
};

const kPl = kiem(ctx.pl_file_id, ctx.pl_modified_time, 'PL');
const kBc = kiem(ctx.bc_file_id, ctx.bc_modified_time, 'BC');
const kQd = kiem(ctx.qd_file_id, ctx.qd_modified_time, 'QD');
const loi = [kPl, kBc, kQd].filter(function (x) { return !x.ok; });
if (loi.length) {
  return [{
    json: {
      hop_le: false,
      trang_thai: 'cho_hoc',
      ly_do: loi.map(function (x) { return x.ly_do; }).join('; '),
      dossier_id: ctx.dossier_id,
      bo3_key: ctx.bo3_key,
    },
  }];
}

// Khớp bản gốc từ Ket_Qua (chỉ lấy mới nhất của từng loại PL/BC/QĐ có chứa dossier_id)
const didUp = String(ctx.dossier_id || '').toUpperCase();
const dsHt = kqHt.rows.filter(function (f) {
  return !f.trashed && String(f.name || '').toUpperCase().indexOf(didUp) >= 0;
}).sort(function (a, b) {
  return (Date.parse(b.modifiedTime || '') || 0) - (Date.parse(a.modifiedTime || '') || 0);
});

const timHt = function (loai) {
  return dsHt.find(function (f) {
    const n = String(f.name || '').toLowerCase();
    if (loai === 'PL') return n.endsWith('.xlsx');
    if (loai === 'BC') return n.endsWith('.docx') && (n.indexOf('bao_cao') >= 0 || n.indexOf('báo cáo') >= 0 || n.indexOf('bc_') >= 0);
    if (loai === 'QD') return n.endsWith('.docx') && (n.indexOf('quyet_dinh') >= 0 || n.indexOf('quyết định') >= 0 || n.indexOf('qd_') >= 0);
    return false;
  });
};

const out = [];
const them = function (f, nhom, loai, pdfTinHieu) {
  if (!f) return;
  out.push({
    json: {
      hop_le: true,
      dossier_id: ctx.dossier_id,
      bo3_key: ctx.bo3_key,
      nhom: nhom,
      loai: loai,
      id: f.id,
      name: f.name || (loai + '_' + f.id),
      mimeType: f.mimeType || '',
      modifiedTime: f.modifiedTime || '',
      pdf_tin_hieu: Boolean(pdfTinHieu),
    },
  });
};

them(timHt('PL'), 'he_thong', 'PL', false);
them(kPl.file, 'hoan_chinh', 'PL', false);
them(timHt('BC'), 'he_thong', 'BC', false);
them(kBc.file, 'hoan_chinh', 'BC', false);

const laQdPdf = ctx.loai_qd === 'pdf' || String(kQd.file.mimeType || '').indexOf('pdf') >= 0 || /\.pdf$/i.test(String(kQd.file.name || ''));
if (laQdPdf) {
  // Q3B: QĐ PDF chỉ làm tín hiệu đủ bộ, tuyệt đối không tải binary PDF
  them(kQd.file, 'hoan_chinh', 'QD', true);
} else {
  them(timHt('QD'), 'he_thong', 'QD', false);
  them(kQd.file, 'hoan_chinh', 'QD', false);
}

return out;
