// Form Báo lỗi: chuyên viên báo lỗi khi thao tác → một sự kiện lỗi nguồn chuyen_vien.
const f = $input.first().json || {};
const T = function (v) { return String(v === undefined || v === null ? '' : v).trim(); };
return [{ json: { nguon: 'chuyen_vien', che_do: 'cong', workflow: T(f.buoc), node: T(f.loai), dossier_id: T(f.dossier_id), loai: T(f.loai) || 'khác',
  muc_do: T(f.muc_do) || 'Trung bình', thong_diep: T(f.mo_ta), link: T(f.link_file), lan: new Date().toISOString() } }];
