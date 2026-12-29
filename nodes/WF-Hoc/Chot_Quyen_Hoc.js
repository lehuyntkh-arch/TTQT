// Chot_Quyen_Hoc (WF-Hoc_Tu_Dong B4):
// 1. Đọc đủ toàn bộ payload từ Nhan_Payload (không bị đè bởi hàng Sheets Doc_Tu_Choi).
// 2. Phân biệt sheet rỗng hợp lệ với lỗi đọc Sheets (Doc_Config/Doc_Run_Log/Doc_De_Xuat/Doc_Tu_Choi).
// 3. Kiểm tra cổng khóa nguyên tử bo3_key trước khi cho phép gọi Gemini / ghi đề xuất
//    (chặn cả Tu_WF_H lẫn Chay_Tay nếu thiếu cổng khóa runtime đã kiểm chứng).
// 4. Kiểm chống trùng trong batch, da_hoc, dang_hoc (<60p), phục hồi dang_hoc treo (>=60p),
//    và nạp checkpoint batch_retry_json khi retry sau ghi một phần.
const nowMs = Date.now();
const TREO_MS = 60 * 60 * 1000;
const execId = (typeof $execution !== 'undefined' && $execution && $execution.id)
  ? String($execution.id)
  : 'exec_' + nowMs;

const docNodeAnToan = function (ten) {
  try {
    const arr = $(ten).all();
    if (!Array.isArray(arr)) return { ok: true, rows: [], loi: '' };
    const rows = [];
    for (let i = 0; i < arr.length; i++) {
      const j = (arr[i] && arr[i].json) || {};
      if (j.error || j.err || (typeof j.statusCode === 'number' && j.statusCode >= 400)) {
        return { ok: false, rows: [], loi: ten + ':' + String(j.error || j.message || j.statusCode || 'loi_doc') };
      }
      if (Object.keys(j).length > 0) rows.push(j);
    }
    return { ok: true, rows: rows, loi: '' };
  } catch (e) {
    // Trong test đơn vị không khai báo 1 node tùy chọn: coi là rỗng nếu là lỗi chưa tồn tại node
    const msg = String((e && e.message) || e || '');
    if (/not found|khong ton tai|no node|is not defined/i.test(msg)) return { ok: true, rows: [], loi: '' };
    return { ok: false, rows: [], loi: ten + ':' + msg.slice(0, 120) };
  }
};

// 1. Lấy danh sách payload gốc (tuyệt đối không lấy hàng Sheets ở $input sau Doc_Tu_Choi)
let dsPayload = [];
try { dsPayload = $('Nhan_Payload').all().map(function (x) { return x.json || {}; }); } catch (e) {}
if (!dsPayload.length) {
  try { dsPayload = $('Tu_WF_H').all().map(function (x) { return x.json || {}; }); } catch (e) {}
}
if (!dsPayload.length) {
  try { dsPayload = $('Chay_Tay').all().map(function (x) { return x.json || {}; }); } catch (e) {}
}
if (!dsPayload.length) {
  // Fallback chỉ dùng khi test đơn vị gọi trực tiếp Chot_Quyen_Hoc không qua Nhan_Payload
  dsPayload = $input.all().map(function (x) { return x.json || {}; }).filter(function (j) {
    return j.dossier_id || j.bo3_key || j._loi_payload;
  });
}
if (!dsPayload.length) {
  return [{ json: { cho_phep: false, trang_thai: 'loi_hoc', ly_do: 'khong_co_payload', dossier_id: '', bo3_key: '', exec_id: execId } }];
}

// 2. Đọc 4 tab Sheets và phân biệt sheet rỗng vs lỗi đọc
const kqCfg = docNodeAnToan('Doc_Config');
const kqLog = docNodeAnToan('Doc_Run_Log');
const kqDx = docNodeAnToan('Doc_De_Xuat');
const kqTc = docNodeAnToan('Doc_Tu_Choi');
const loiDoc = [kqCfg, kqLog, kqDx, kqTc].filter(function (x) { return !x.ok; }).map(function (x) { return x.loi; });

const cfg = {};
kqCfg.rows.forEach(function (r) {
  if (r.key) cfg[String(r.key).trim()] = String(r.value == null ? '' : r.value).trim();
});

const luuTruId = cfg.LUU_TRU_FOLDER_ID || '1IrY50WPKC2x3cYfow7ZXozNDCMlgIdHc';
const ketQuaId = cfg.XUAT_FOLDER_ID || '18phy64rnB7rqAcXu5umeXv9Q5ctR1FdM';
const modelFree = cfg.MODEL_RE || 'models/gemini-2.5-flash';
const hocLockUrl = cfg.HOC_LOCK_URL || '';

const daChonTrongBatch = {};
const out = [];

for (let idx = 0; idx < dsPayload.length; idx++) {
  const p = dsPayload[idx] || {};
  const did = String(p.dossier_id || '').trim();
  const bo3 = String(p.bo3_key || '').trim();
  const plId = String(p.pl_file_id || '').trim();
  const bcId = String(p.bc_file_id || '').trim();
  const qdId = String(p.qd_file_id || '').trim();
  const plMt = String(p.pl_modified_time || '').trim();
  const bcMt = String(p.bc_modified_time || '').trim();
  const qdMt = String(p.qd_modified_time || '').trim();
  const loaiQd = String(p.loai_qd || 'docx').trim().toLowerCase();
  const ghiDe = Boolean(p.ghi_de);
  const nguonGoi = String(p._nguon_goi || 'wf_h');

  const base = {
    dossier_id: did,
    pl_file_id: plId,
    pl_modified_time: plMt,
    bc_file_id: bcId,
    bc_modified_time: bcMt,
    qd_file_id: qdId,
    qd_modified_time: qdMt,
    loai_qd: loaiQd,
    bo3_key: bo3,
    ghi_de: ghiDe,
    _nguon_goi: nguonGoi,
    exec_id: execId,
    luu_tru_folder_id: luuTruId,
    ket_qua_folder_id: ketQuaId,
    model_free: modelFree,
    hoc_lock_url: hocLockUrl,
  };

  if (loiDoc.length) {
    out.push({ json: Object.assign({}, base, { cho_phep: false, trang_thai: 'loi_hoc', ly_do: 'loi_doc_sheets:' + loiDoc.join(';') }) });
    continue;
  }

  if (!did || !bo3 || !plId || !bcId || !qdId) {
    out.push({ json: Object.assign({}, base, { cho_phep: false, trang_thai: 'loi_hoc', ly_do: 'thieu_payload_bo3' }) });
    continue;
  }

  if (daChonTrongBatch[bo3]) {
    out.push({ json: Object.assign({}, base, { cho_phep: false, trang_thai: 'cho_hoc', ly_do: 'trung_bo3_trong_batch' }) });
    continue;
  }

  // Kiểm tra trạng thái Run_Log của đúng bo3_key
  const logCuaBo = kqLog.rows.filter(function (r) {
    return String(r.ghi_chu || '').indexOf('bo3 ' + bo3) >= 0;
  }).sort(function (a, b) {
    return (Date.parse(b.thoi_diem || '') || 0) - (Date.parse(a.thoi_diem || '') || 0);
  });

  const daHoc = logCuaBo.some(function (r) {
    return String(r.trang_thai || '').toLowerCase() === 'da_hoc';
  });
  if (daHoc) {
    out.push({ json: Object.assign({}, base, { cho_phep: false, trang_thai: 'da_hoc', ly_do: 'bo3_da_hoc' }) });
    continue;
  }

  const dangHocMoiNhat = logCuaBo.find(function (r) {
    return String(r.trang_thai || '').toLowerCase() === 'dang_hoc';
  });
  let phucHoiTreo = false;
  if (dangHocMoiNhat) {
    const tMs = Date.parse(dangHocMoiNhat.thoi_diem || '') || 0;
    const cungLuot = String(dangHocMoiNhat.ghi_chu || '').indexOf('exec=' + execId) >= 0;
    const sauDoLoi = logCuaBo.some(function (r) {
      const st = String(r.trang_thai || '').toLowerCase();
      const rt = Date.parse(r.thoi_diem || '') || 0;
      return rt >= tMs && (st === 'loi_hoc' || st === 'cho_hoc');
    });
    if (!cungLuot && !sauDoLoi) {
      if (tMs > 0 && (nowMs - tMs) < TREO_MS) {
        out.push({ json: Object.assign({}, base, { cho_phep: false, trang_thai: 'cho_hoc', ly_do: 'dang_hoc_tu_luot_khac' }) });
        continue;
      }
      phucHoiTreo = true;
    }
  }

  // 3. Kiểm tra cổng khóa nguyên tử bo3_key trước khi cho vào nhánh tải file / Gemini / ghi đề xuất
  // KHÔNG coi appendOrUpdate Sheets là khóa nguyên tử.
  const khoa = p._khoa_nguyen_tu || null;
  if (!khoa) {
    out.push({
      json: Object.assign({}, base, {
        cho_phep: false,
        trang_thai: 'cho_hoc',
        ly_do: 'thieu_cong_khoa_nguyen_tu',
        can_khoa_nguyen_tu: true,
      }),
    });
    continue;
  }
  const expMs = Date.parse(khoa.expires_at || '') || 0;
  const khoaHopLe = Boolean(khoa.claimed) && Boolean(khoa.owner_id) && (expMs === 0 || expMs > nowMs);
  if (!khoaHopLe) {
    out.push({
      json: Object.assign({}, base, {
        cho_phep: false,
        trang_thai: 'cho_hoc',
        ly_do: khoa.claimed ? 'khoa_nguyen_tu_het_han' : 'khong_gianh_duoc_khoa_nguyen_tu',
        lock_owner_id: String(khoa.owner_id || ''),
      }),
    });
    continue;
  }

  // 4. Phát hiện retry sau ghi 1 phần & nạp checkpoint batch_retry_json nếu có
  const dxCuaBo = kqDx.rows.filter(function (r) {
    return String(r.bo3_key || '').trim() === bo3;
  });
  let batchRetryJson = '';
  const dongCheckpoint = logCuaBo.find(function (r) {
    return String(r.trang_thai || '').toLowerCase() === 'cho_ghi_de_xuat' &&
      String(r.ghi_chu || '').indexOf('batch_json=') >= 0;
  });
  if (dongCheckpoint) {
    const rawGc = String(dongCheckpoint.ghi_chu || '');
    const viTri = rawGc.indexOf('batch_json=');
    if (viTri >= 0) {
      const chuoi = rawGc.slice(viTri + 'batch_json='.length).trim();
      try {
        const parsed = JSON.parse(chuoi);
        if (Array.isArray(parsed) && parsed.length > 0) batchRetryJson = chuoi;
      } catch (e) {}
    }
  }

  daChonTrongBatch[bo3] = true;
  out.push({
    json: Object.assign({}, base, {
      cho_phep: true,
      trang_thai: 'dang_hoc',
      ly_do: phucHoiTreo ? 'phuc_hoi_dang_hoc_treo' : (batchRetryJson ? 'thu_lai_tu_checkpoint' : (dxCuaBo.length ? 'thu_lai_sau_ghi_1_phan' : 'chot_quyen_moi')),
      phuc_hoi_treo: phucHoiTreo,
      so_de_xuat_da_co_bo3: dxCuaBo.length,
      la_thu_lai_ghi_1_phan: dxCuaBo.length > 0 || Boolean(batchRetryJson),
      batch_retry_json: batchRetryJson,
      lock_owner_id: String(khoa.owner_id),
      lock_expires_at: String(khoa.expires_at || ''),
    }),
  });
}

return out;
