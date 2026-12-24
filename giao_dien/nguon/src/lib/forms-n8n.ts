export interface FormN8nItem {
  ma: string;
  ten: string;
  moTa: string;
  webhookId: string;
  nhom: 'nhap_lieu' | 'xuat_file' | 'van_hanh';
  chiQuanTri?: boolean;
}

// Danh sách webhookId lấy chính xác từ docs/ban_do_node.md (không sửa workflows/)
export const FORMS_N8N: readonly FormN8nItem[] = [
  {
    ma: 'WF-0',
    ten: 'Bóc tách hồ sơ mới',
    moTa: 'Quét thư mục Ho_So, bóc tách file và chạy WF-B.',
    webhookId: '8d6f57a2-1552-452b-9900-c80579a1a9f4',
    nhom: 'nhap_lieu',
  },
  {
    ma: 'WF-U',
    ten: 'Cập nhật hồ sơ (nộp lại)',
    moTa: 'Đọc file chủ đầu tư nộp lại ở Ho_So/Cap_Nhat.',
    webhookId: '628f8cac-4fd6-4f2a-9d90-b16018a5faa1',
    nhom: 'nhap_lieu',
  },
  {
    ma: 'WF-B',
    ten: 'Chạy quy tắc đối chiếu',
    moTa: 'Tính lại Findings và Locked_Numbers.',
    webhookId: 'ff9e0732-36dd-4b48-b248-d7903ab2724b',
    nhom: 'nhap_lieu',
  },
  {
    ma: 'WF-R',
    ten: 'Rà soát ý kiến chuyên viên',
    moTa: 'Chạy AI rà y_kien_cv trên Findings và gọi lại WF-B.',
    webhookId: 'f28aeb79-5099-4564-8003-1907cf81bdec',
    nhom: 'nhap_lieu',
  },
  {
    ma: 'WF-C1',
    ten: 'Xuất phụ lục (Bước 1)',
    moTa: 'Xuất file Excel phụ lục chính thức kèm dấu hồ sơ.',
    webhookId: '95104a53-471d-4149-8c8a-1e34010d57c7',
    nhom: 'xuat_file',
  },
  {
    ma: 'WF-C2',
    ten: 'Xuất báo cáo (Bước 2)',
    moTa: 'Sinh báo cáo Word từ phụ lục đã hoàn chỉnh.',
    webhookId: '5de4dfc7-bc0f-4459-8493-41ee9b0ac655',
    nhom: 'xuat_file',
  },
  {
    ma: 'WF-C3',
    ten: 'Xuất dự thảo QĐ (Bước 3)',
    moTa: 'Sinh dự thảo quyết định từ báo cáo đã hoàn chỉnh.',
    webhookId: '528821f0-9569-4a3d-953b-762c601689c8',
    nhom: 'xuat_file',
  },
  {
    ma: 'WF-E',
    ten: 'Báo lỗi hệ thống',
    moTa: 'Ghi nhận lỗi vận hành vào tab Loi_Van_Hanh.',
    webhookId: '63723ae1-2915-4f37-afbc-fdb1def215b7',
    nhom: 'van_hanh',
  },
  {
    ma: 'WF-E2',
    ten: 'Cập nhật trạng thái lỗi',
    moTa: 'Đóng hoặc cập nhật trạng thái lỗi trong Loi_Van_Hanh.',
    webhookId: 'cbf6fc59-f5bd-4bd5-9bd6-0d7387541697',
    nhom: 'van_hanh',
    chiQuanTri: true,
  },
  {
    ma: 'WF-LT',
    ten: 'Lưu trữ hồ sơ đã xong',
    moTa: 'Đối chiếu bản chốt và chuyển sang thư mục Luu_Tru.',
    webhookId: 'f5baad69-0953-4bb0-be75-ae7368b34b9a',
    nhom: 'van_hanh',
    chiQuanTri: true,
  },
  {
    ma: 'WF-X',
    ten: 'Dọn dữ liệu hồ sơ',
    moTa: 'Xóa dữ liệu một hồ sơ hoặc một ref_id ở các tab.',
    webhookId: 'c08924ba-2337-4b16-a0a0-48e1dc1c2e29',
    nhom: 'van_hanh',
    chiQuanTri: true,
  },
];

export function buildFormUrl(n8nUrl: string, webhookId: string): string {
  const base = n8nUrl.replace(/\/+$/, '');
  return base ? `${base}/form/${webhookId}` : '';
}
