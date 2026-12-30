// Cửa vào WF-W: khóa ở tiêu đề x-ttqt-khoa phải khớp bản băm điền sẵn khi máy chủ giao diện xuất workflow (khóa gốc không nằm ở đây).
// Sai khóa, lệnh lạ hoặc thiếu mã hồ sơ thì đi nhánh báo lỗi, không đọc bảng nào.
const KHOA_SHA256 = 'DIEN_KHI_CAI_SHA256_KHOA';
const VIEC = ['thu', 'ds', 'doc', 'mau', 'ghi', '', 'tinh_trang', 'ds_de_xuat', 'quyet_de_xuat', 'thu_lai_pr', 'doi_soat_pr']; // vị trí = nhánh của Re_Viec; nhánh 5 là báo lỗi
const w = $('Webhook_Giao_Dien').first().json, b = w.body || {};
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
const ra = function (o) { return [{ json: o }]; };
if (!/^[0-9a-f]{64}$/.test(KHOA_SHA256) || T($input.first().json.bam) !== KHOA_SHA256) return ra({ nhanh: 5, loi: 'sai_khoa' });
const nhanh = VIEC.indexOf(T(b.viec)), did = T(b.dossier_id);
if (nhanh < 0 || nhanh === 5) return ra({ nhanh: 5, loi: 'Không có lệnh ' + T(b.viec).slice(0, 30) });
if ((nhanh === 2 || nhanh === 4) && !did) return ra({ nhanh: 5, loi: 'Thiếu mã hồ sơ' });
if (nhanh === 3 && !/^[\w-]{10,80}$/.test(T(b.file_id))) return ra({ nhanh: 5, loi: 'Mã file mẫu không hợp lệ' });
if (nhanh === 4 && (!Array.isArray(b.dong) || !b.dong.length || b.dong.length > 500)) return ra({ nhanh: 5, loi: 'Không có dòng để ghi' });
if (nhanh === 8 && (!T(b.de_xuat_id) || (T(b.quyet_dinh) !== 'duyet' && T(b.quyet_dinh) !== 'tu_choi'))) return ra({ nhanh: 5, loi: 'Thiếu mã đề xuất hoặc quyết định không hợp lệ' });
if ((nhanh === 9 || nhanh === 10) && !T(b.de_xuat_id)) return ra({ nhanh: 5, loi: 'Thiếu mã đề xuất' });
return ra({ nhanh: nhanh, ok: 1, phien_ban: 2, dossier_id: did, file_id: T(b.file_id), de_xuat_id: T(b.de_xuat_id), trang_thai: T(b.trang_thai) });
