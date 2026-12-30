// Gom_Ket_Qua_Hoc (WF-Hoc_Tu_Dong — hậu kiểm bản nối B9):
// Chạy ở nhánh `done` (main[0]) của Chia_Tung_Bo để Execute Workflow luôn trả về
// đúng 1 item cho mỗi bo3_key, đúng thứ tự đầu vào của Chot_Quyen_Hoc, với đầy đủ
// dossier_id, bo3_key, trang_thai, ghi_chu khớp với Ket_Thuc_Hoc — không bị ghi đè bởi
// phản hồi HTTP của Tra_Khoa_Hoc hay lỗi Sheets 429 của Ghi_Run_Log.
const theoBo3 = {};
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

let kqNodes = [];
try { kqNodes = $('Ket_Thuc_Hoc').all(); } catch (e) {}
for (let i = 0; i < kqNodes.length; i++) {
  ghiNhan((kqNodes[i] && kqNodes[i].json) || {});
}

// Dựng thứ tự chuẩn theo Chot_Quyen_Hoc (khớp với thứ tự Viec_Hoc ở WF-H).
// Phòng thủ: nếu lượt nào chưa qua Ket_Thuc_Hoc thì bổ sung từ Chot_Quyen_Hoc.
let chot = [];
try { chot = $('Chot_Quyen_Hoc').all(); } catch (e) {}
const thuTu = [];
const daThem = {};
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
      trang_thai: String(c.trang_thai || 'loi_hoc'),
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
