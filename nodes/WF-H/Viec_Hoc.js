// Hồ sơ đã đủ bộ 3 file hoàn chỉnh (PL + BC + QĐ) cần bàn giao sang WF-Hoc_Tu_Dong (B4). Không có thì dừng nhánh.
return $('Chia_Viec').all().map(function (i) { return i.json; }).filter(function (v) { return v.viec === 'HOC'; })
  .map(function (v) {
    return {
      json: {
        dossier_id: v.dossier_id,
        pl_file_id: v.pl_file_id,
        pl_modified_time: v.pl_modified_time,
        bc_file_id: v.bc_file_id,
        bc_modified_time: v.bc_modified_time,
        qd_file_id: v.qd_file_id,
        qd_modified_time: v.qd_modified_time,
        loai_qd: v.loai_qd,
        bo3_key: v.bo3_key,
        ghi_de: !!v.ghi_de,
      },
    };
  });
