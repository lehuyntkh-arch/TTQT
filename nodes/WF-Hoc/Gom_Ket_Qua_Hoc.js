// Gom_Ket_Qua_Hoc (WF-Hoc_Tu_Dong — hậu kiểm bản nối B9):
// Chạy ở nhánh `done` (main[0]) của Chia_Tung_Bo để Execute Workflow luôn trả về
// đúng 1 item cho mỗi bo3_key, đúng thứ tự đầu vào của Chot_Quyen_Hoc, với đầy đủ
// dossier_id, bo3_key, trang_thai, ghi_chu khớp với Ket_Thuc_Hoc — không bị ghi đè bởi
// phản hồi HTTP của Tra_Khoa_Hoc hay lỗi Sheets 429 của Ghi_Run_Log.
const theoBo3 = Object.create(null);
const thuTuKetThuc = [];

const khoaItem = function (r) {
  const bo3 = String((r && r.bo3_key) || '').trim();
  const did = String((r && r.dossier_id) || '').trim();
  return bo3 || (did ? 'did:' + did : '');
};

const ghiNhan = function (r) {
  if (!r || typeof r !== 'object') return;
  const khoa = khoaItem(r);
  if (!khoa) return;
  if (!Object.prototype.hasOwnProperty.call(theoBo3, khoa)) {
    thuTuKetThuc.push(khoa);
  }
  theoBo3[khoa] = r;
};

let chot = [];
try { chot = $('Chot_Quyen_Hoc').all(); } catch (e) {}

// Ket_Thuc_Hoc chạy riêng ở từng vòng; mỗi lần đọc chỉ lấy một run.
for (let run = 0; run < chot.length; run++) {
  try {
    for (const item of $('Ket_Thuc_Hoc').all(0, run)) ghiNhan(item.json);
  } catch (e) {
    break;
  }
}

// Khi mất khóa, item quay thẳng về vòng lặp để WF-Hoc không ghi Sheets.
for (const item of $input.all()) {
  const r = item.json || {};
  if (r._mat_quyen_khoa !== true) continue;
  ghiNhan({
    dossier_id: r.dossier_id,
    bo3_key: r.bo3_key,
    trang_thai: 'mat_quyen_khoa_hoc',
    ly_do: r.ly_do,
    ghi_chu: ['bo3 ' + r.bo3_key, 'exec=' + r.exec_id, 'ly_do=' + r.ly_do]
      .join(' | ').slice(0, 450),
    node: 'Gom_Ket_Qua_Hoc',
  });
}

// Dựng thứ tự theo Chot_Quyen_Hoc, khớp thứ tự Viec_Hoc ở WF-H.
const thuTu = [];
const daThem = Object.create(null);
for (let i = 0; i < chot.length; i++) {
  const c = (chot[i] && chot[i].json) || {};
  const khoa = khoaItem(c);
  if (!khoa || daThem[khoa]) continue;
  daThem[khoa] = true;
  if (!Object.prototype.hasOwnProperty.call(theoBo3, khoa)) {
    const bo3 = String(c.bo3_key || '').trim();
    const did = String(c.dossier_id || '').trim();
    theoBo3[khoa] = {
      thoi_diem: new Date().toISOString(),
      workflow: 'WF-Hoc_Tu_Dong',
      node: 'Gom_Ket_Qua_Hoc',
      dossier_id: did,
      trang_thai: c.can_claim_khoa ? 'loi_hoc' : String(c.trang_thai || 'loi_hoc'),
      token_vao: 0,
      token_ra: 0,
      ghi_chu: ['bo3 ' + bo3, c.ly_do ? 'ly_do=' + c.ly_do : 'chua_qua_ket_thuc_hoc'].filter(Boolean).join(' | '),
      bo3_key: bo3,
      ly_do: String(c.ly_do || 'chua_qua_ket_thuc_hoc'),
      so_de_xuat: 0,
    };
  }
  thuTu.push(khoa);
}
for (let i = 0; i < thuTuKetThuc.length; i++) {
  const khoa = thuTuKetThuc[i];
  if (!daThem[khoa]) {
    daThem[khoa] = true;
    thuTu.push(khoa);
  }
}

if (!thuTu.length) {
  return $input.all();
}

return thuTu.map(function (k) {
  const r = theoBo3[k] || {};
  return {
    json: {
      thoi_diem: r.thoi_diem || new Date().toISOString(),
      workflow: r.workflow || 'WF-Hoc_Tu_Dong',
      node: r.node || 'Ket_Thuc_Hoc',
      dossier_id: String(r.dossier_id || ''),
      trang_thai: String(r.trang_thai || 'loi_hoc'),
      token_vao: Number(r.token_vao || 0),
      token_ra: Number(r.token_ra || 0),
      ghi_chu: String(r.ghi_chu || ''),
      bo3_key: String(r.bo3_key || ''),
      ly_do: String(r.ly_do || ''),
      so_de_xuat: Number(r.so_de_xuat || 0),
    },
  };
});
