// Chot_Quyen_Hoc (WF-Hoc_Tu_Dong B4): cổng kiểm soát quyền xử lý theo bo3_key trước khi gọi Drive/Gemini hay ghi đề xuất.
// - Đọc payload 10 trường từ WF-H/Viec_Hoc (hoặc Chay_Tay).
// - Kiểm tra lịch sử bo3_key trên Run_Log và De_Xuat_Quy_Tac:
//   + Đã da_hoc -> bỏ qua (không gọi Gemini, không ghi trùng).
//   + Đang dang_hoc ở execution khác chưa quá HOC_TREO_PHUT -> bỏ qua (chặn trùng lượt sau khi đã ghi dang_hoc).
//   + Đang dang_hoc quá hạn treo (>= HOC_TREO_PHUT) -> phục hồi trạng thái treo (phuc_hoi_treo = true).
//   + Đã ghi 1 phần trên De_Xuat_Quy_Tac nhưng chưa da_hoc -> tiếp tục thử lại (appendOrUpdate theo de_xuat_id tất định).
// - Lưu ý kiến trúc runtime: Google Sheets không có atomic CAS giữa 2 execution đọc cùng snapshot mili-giây;
//   khóa nguyên tử runtime (POST /hoc/claim ở http://web:8091) sẽ bổ sung ở B6 trước khi tháo stub B3 ở WF-H.
const inp = $input.first().json || {};
const did = String(inp.dossier_id || '').trim();
const bo3Key = String(inp.bo3_key || '').trim();
if (!did || !bo3Key) {
  return [{ json: { bo_qua: true, dossier_id: did, bo3_key: bo3Key, trang_thai: 'loi_hoc', ly_do: 'thiếu dossier_id hoặc bo3_key' } }];
}

const cfg = {};
try {
  $('Doc_Config').all().forEach(function (i) {
    if (i.json && i.json.key) cfg[String(i.json.key)] = String(i.json.value || '').trim();
  });
} catch (e) { }

const hocTreoPhut = Math.max(15, Number(cfg.HOC_TREO_PHUT) || 60);
const hocTreoMs = hocTreoPhut * 60000;
const choFreeGiay = Math.max(10, Number(cfg.CHO_FREE_GIAY) || 60);
const execId = String((typeof $execution !== 'undefined' && $execution && $execution.id) ? $execution.id : (inp.execution_id || 'local'));
const now = Date.now();

let rlRows = [];
try { rlRows = $('Doc_Run_Log').all().map(function (i) { return i.json || {}; }); } catch (e) { }
let trangThaiCuoi = null;
rlRows.forEach(function (r) {
  const wf = String(r.workflow || '');
  if (wf !== 'WF-Hoc_Tu_Dong' && wf !== 'WF-H_Theo_Doi_Hoan_Chinh') return;
  const gc = String(r.ghi_chu || '');
  const mBo3 = gc.match(/\bbo3\s+(\S+)/);
  if (!mBo3 || mBo3[1] !== bo3Key) return;
  const mEx = gc.match(/\bexec=([^\s|]+)/);
  trangThaiCuoi = {
    trang_thai: String(r.trang_thai || '').trim(),
    thoi_diem: String(r.thoi_diem || ''),
    exec: mEx ? mEx[1] : '',
  };
});

let dxRows = [];
try { dxRows = $('Doc_De_Xuat').all().map(function (i) { return i.json || {}; }); } catch (e) { }
const daGhiMotPhan = dxRows.filter(function (r) { return String(r.bo3_key || '').trim() === bo3Key; }).length;

if (trangThaiCuoi) {
  if (trangThaiCuoi.trang_thai === 'da_hoc') {
    return [{
      json: {
        bo_qua: true, dossier_id: did, bo3_key: bo3Key, trang_thai: 'da_hoc',
        ly_do: 'bo3_key đã hoàn tất da_hoc trước đó, không xử lý trùng',
      },
    }];
  }
  if (trangThaiCuoi.trang_thai === 'dang_hoc') {
    const tuoiMs = now - Date.parse(trangThaiCuoi.thoi_diem || 0);
    const cungLuot = trangThaiCuoi.exec && trangThaiCuoi.exec === execId;
    if (!cungLuot && Number.isFinite(tuoiMs) && tuoiMs >= 0 && tuoiMs < hocTreoMs) {
      return [{
        json: {
          bo_qua: true, dossier_id: did, bo3_key: bo3Key, trang_thai: 'dang_hoc',
          ly_do: 'bo3_key đang được xử lý ở lượt khác (exec=' + (trangThaiCuoi.exec || '?') + '), bỏ qua chống trùng',
        },
      }];
    }
  }
}

const phucHoiTreo = !!(trangThaiCuoi && trangThaiCuoi.trang_thai === 'dang_hoc');
return [{
  json: {
    bo_qua: false,
    dossier_id: did,
    pl_file_id: String(inp.pl_file_id || '').trim(),
    pl_modified_time: String(inp.pl_modified_time || '').trim(),
    bc_file_id: String(inp.bc_file_id || '').trim(),
    bc_modified_time: String(inp.bc_modified_time || '').trim(),
    qd_file_id: String(inp.qd_file_id || '').trim(),
    qd_modified_time: String(inp.qd_modified_time || '').trim(),
    loai_qd: String(inp.loai_qd || 'docx').toLowerCase() === 'pdf' ? 'pdf' : 'docx',
    bo3_key: bo3Key,
    ghi_de: !!inp.ghi_de,
    execution_id: execId,
    phuc_hoi_treo: phucHoiTreo,
    thu_lai_ghi_phan: daGhiMotPhan > 0,
    so_dong_da_ghi_truoc: daGhiMotPhan,
    xuat_folder_id: cfg.XUAT_FOLDER_ID || '',
    luu_tru_folder_id: cfg.LUU_TRU_FOLDER_ID || '',
    danh_muc_id: cfg.DANH_MUC_LUU_TRU_ID || '1SI8I2CA7y3YfHY2L1vKllBZuF7vXPfQXnNIamwJ13qU',
    model_re: cfg.MODEL_RE || 'models/gemini-2.5-flash',
    cho_free_giay: choFreeGiay,
    hoc_treo_phut: hocTreoPhut,
  },
}];
