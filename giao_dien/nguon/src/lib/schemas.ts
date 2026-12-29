import { z } from 'zod';

export const VaiTroSchema = z.enum(['quan_tri', 'chuyen_vien', 'chi_xem']);
export type VaiTro = z.infer<typeof VaiTroSchema>;

export const StatusFindingSchema = z.enum(['Mới', 'Chấp nhận', 'Bỏ qua', 'Ý kiến riêng']);
export type StatusFinding = z.infer<typeof StatusFindingSchema>;

export const ThuongHieuSchema = z.object({
  ten_so: z.string().default(''),
  ten_phong: z.string().default(''),
  mau: z.string().default('#0b4a58'),
  ban: z.string().default(''),
  n8n_url: z.string().default(''),
});
export type ThuongHieu = z.infer<typeof ThuongHieuSchema>;

export const NguoiToiSchema = z.object({
  ten: z.string(),
  ho_ten: z.string(),
  vai: VaiTroSchema,
  mau: z.boolean(),
});
export type NguoiToi = z.infer<typeof NguoiToiSchema>;

export const ToiRespSchema = z.object({
  nguoi: NguoiToiSchema.nullable(),
  chua_cai: z.boolean().optional(),
});
export type ToiResp = z.infer<typeof ToiRespSchema>;

export const PhanCongSchema = z.object({
  ten: z.string().default(''),
  ho_ten: z.string().default(''),
  han: z.string().default(''),
});
export type PhanCong = z.infer<typeof PhanCongSchema>;

export const HoSoSoSchema = z
  .object({
    cdt_total: z.number().optional(),
    verified_total: z.number().optional(),
    paid_total: z.number().optional(),
    no_phai_tra_total: z.number().optional(),
    no_phai_thu_total: z.number().optional(),
  })
  .catchall(z.number().optional());
export type HoSoSo = z.infer<typeof HoSoSoSchema>;

export const XuatTrangThaiSchema = z
  .object({
    trang_thai: z.string().optional(),
    file: z.string().optional(),
  })
  .passthrough();

export const HoSoTomTatSchema = z.object({
  dossier_id: z.string(),
  ten: z.string().optional().default(''),
  chu_dau_tu: z.string().optional().default(''),
  nhom: z.string().optional().default(''),
  tong: z.number(),
  xong: z.number(),
  cao: z.number(),
  so: HoSoSoSchema.default({}),
  phan_cong: PhanCongSchema.nullable().default(null),
  cho_ghi: z.number().default(0),
  cuoi: z
    .object({
      ai: z.string(),
      luc: z.number(),
    })
    .nullable()
    .default(null),
  xuat: XuatTrangThaiSchema.nullable().default(null),
});
export type HoSoTomTat = z.infer<typeof HoSoTomTatSchema>;

export const DanhSachHoSoRespSchema = z.object({
  ho_so: z.array(HoSoTomTatSchema),
});

export const FindingSchema = z
  .object({
    dossier_id: z.string().optional(),
    finding_id: z.string(),
    rule_id: z.string().optional().default(''),
    severity: z.string().optional().default(''),
    message: z.string().optional().default(''),
    can_quyet: z.string().optional().default(''),
    amount_vnd: z.union([z.number(), z.string()]).optional().nullable(),
    status: z.string().optional().default(''),
    y_kien_cv: z.string().optional().default(''),
    evidence_refs: z.string().optional().default(''),
    package_id: z.string().optional().default(''),
    ai_ra_soat: z.string().optional().default(''),
    ai_noi_dung_bc: z.string().optional().default(''),
    ai_da_ra: z.string().optional().default(''),
  })
  .passthrough();
export type Finding = z.infer<typeof FindingSchema>;

export const RawRowSchema = z
  .object({
    row_number: z.number(),
    code: z.string().optional().default(''),
    parent_code: z.string().optional().default(''),
    name: z.string().optional().default(''),
    ref_id: z.string().optional().default(''),
    verified_settlement_vnd: z.union([z.number(), z.string()]).optional().nullable(),
    paid_amount_vnd: z.union([z.number(), z.string()]).optional().nullable(),
    cdt_settlement_vnd: z.union([z.number(), z.string()]).optional().nullable(),
  })
  .passthrough();
export type RawRow = z.infer<typeof RawRowSchema>;

export const TtdaRowSchema = z
  .object({
    dossier_id: z.string().optional(),
    key: z.string(),
    value: z.union([z.string(), z.number(), z.boolean()]).optional().nullable(),
    nguon: z.string().optional(),
  })
  .passthrough();

export const KhoaGhiSchema = z.object({
  cho_den: z.number(),
  con_lai_giay: z.number(),
  uoc_tinh_giay: z.number(),
  da_do_giay: z.number().nullable().optional(),
  ly_do: z.string().optional(),
});
export type KhoaGhi = z.infer<typeof KhoaGhiSchema>;

export const HoSoChiTietSchema = z
  .object({
    did: z.string(),
    ttda: z.array(TtdaRowSchema).default([]),
    raw: z.array(RawRowSchema).default([]),
    index_manifest: z.array(z.object({
      ref_id: z.string(), file_id: z.string().optional(), file_name: z.string().optional(),
      doc_group: z.string().optional(), doc_no: z.string().optional(), doc_date: z.string().optional(),
    })).optional(),
    nv: z.array(z.record(z.unknown())).default([]),
    vtn: z.array(z.record(z.unknown())).default([]),
    phap_ly: z.array(z.record(z.unknown())).optional().default([]),
    hop_dong: z.array(z.record(z.unknown())).optional().default([]),
    nghiem_thu: z.array(z.record(z.unknown())).optional().default([]),
    findings: z.array(FindingSchema).default([]),
    chon_mau: z.array(z.record(z.unknown())).optional().default([]),
    mau: z.record(z.string()).optional().default({}),
    loi_mau: z.string().optional(),
    xuat: XuatTrangThaiSchema.nullable().optional(),
    khoa_ghi: KhoaGhiSchema.nullable().optional(),
    do_tinh_lai_giay: z.number().nullable().optional(),
  })
  .passthrough();
export type HoSoChiTiet = z.infer<typeof HoSoChiTietSchema>;

export const NhapLieuSchema = z.object({
  dong: z.string(),
  loai: z.enum(['verified_settlement_vnd', 'paid_amount_vnd']),
  so: z.union([z.string(), z.number()]).nullable().optional(),
  y: z.string(),
});
export type NhapLieu = z.infer<typeof NhapLieuSchema>;

export const QuyetSoSchema = z.object({
  row_number: z.number(),
  truong: z.enum(['verified_settlement_vnd', 'paid_amount_vnd']),
  gia_tri: z.number(),
});
export type QuyetSo = z.infer<typeof QuyetSoSchema>;

export const QuyetDinhSchema = z.object({
  g: z.string(),
  v: z.string().optional().default(''),
  ids: z.array(z.string()),
  status: z.string(),
  y: z.string().optional().default(''),
  noi_dung: z.string().optional(),
  so: QuyetSoSchema.nullable().optional(),
  nhap: NhapLieuSchema.nullable().optional(),
  dong: z.array(FindingSchema).optional().default([]),
  ai: z.string().optional(),
  ten: z.string().optional(),
  luc: z.number().optional(),
  cu: z.boolean().optional(),
});
export type QuyetDinh = z.infer<typeof QuyetDinhSchema>;

export const GhiChuItemSchema = z.object({
  ai: z.string(),
  ten: z.string(),
  luc: z.number(),
  noi: z.string(),
});
export type GhiChuItem = z.infer<typeof GhiChuItemSchema>;

export const DangSoanSchema = z.object({
  so: z.number().default(0),
  quyet: z.record(QuyetDinhSchema).default({}),
  tach: z.record(z.number()).optional().default({}),
  ghi_chu: z.record(z.array(GhiChuItemSchema)).optional().default({}),
});
export type DangSoan = z.infer<typeof DangSoanSchema>;

export const HoSoDocRespSchema = z.object({
  ho_so: HoSoChiTietSchema,
  soan: DangSoanSchema,
});

export const XungDotItemSchema = z.object({
  finding_id: z.string(),
  status: z.string().default(''),
  y: z.string().default(''),
});
export type XungDotItem = z.infer<typeof XungDotItemSchema>;

export const GhiRespSchema = z.object({
  da_ghi: z.number(),
  xung_dot: z.array(XungDotItemSchema).default([]),
  cho_sau: z.number().default(0),
  khoa_ghi: KhoaGhiSchema.nullable().optional(),
});
export type GhiResp = z.infer<typeof GhiRespSchema>;

export const NhatKyDongSchema = z.object({
  luc: z.number(),
  viec: z.string(),
  did: z.string().optional(),
  g: z.string().optional(),
  ai: z.string().optional().default(''),
  ten: z.string().optional().default(''),
  tieu_de: z.string().optional(),
  tu: z.string().nullable().optional(),
  sang: z.string().optional(),
  y: z.string().optional(),
  so: z.number().optional(),
  xung_dot: z.number().optional(),
});
export type NhatKyDong = z.infer<typeof NhatKyDongSchema>;

export const NhatKyRespSchema = z.object({
  dong: z.array(NhatKyDongSchema),
});

export const NguoiPhanCongSchema = z.object({
  ten: z.string(),
  ho_ten: z.string(),
});
export const DanhSachNguoiPhanCongSchema = z.object({
  nguoi: z.array(NguoiPhanCongSchema),
});

export const NguoiDungQTSchema = z.object({
  ten: z.string(),
  ho_ten: z.string(),
  vai: VaiTroSchema,
  khoa: z.boolean(),
  cho_kich_hoat: z.boolean(),
  han_moi: z.number().nullable(),
  lan_cuoi: z.number().nullable(),
});
export type NguoiDungQT = z.infer<typeof NguoiDungQTSchema>;

export const DanhSachNguoiDungQTRespSchema = z.object({
  nguoi: z.array(NguoiDungQTSchema),
});

export const ThemSuaNguoiRespSchema = z.object({
  u: NguoiDungQTSchema,
  ma_moi: z.string().nullable().optional(),
});
export type ThemSuaNguoiResp = z.infer<typeof ThemSuaNguoiRespSchema>;

export const LoiVanHanhSchema = z.object({
  workflow: z.string().default(''),
  node: z.string().default(''),
  muc_do: z.string().default(''),
  so_lan: z.number().default(0),
  lan_cuoi: z.string().default(''),
  dossier_id: z.string().default(''),
  thong_diep: z.string().default(''),
});
export type LoiVanHanh = z.infer<typeof LoiVanHanhSchema>;

export const TinhTrangRespSchema = z.object({
  ban: z.string(),
  ban_moi: z.string().default(''),
  chup: z.string().default(''),
  dia: z
    .object({
      trong: z.number(),
      tong: z.number(),
    })
    .nullable(),
  nguoi: z.number(),
  n8n: z.string().default(''),
  loi_n8n: z.string().default(''),
  van_hanh: z
    .object({
      so_loi_mo: z.number(),
      ds_loi: z.array(LoiVanHanhSchema),
    })
    .nullable(),
});
export type TinhTrangResp = z.infer<typeof TinhTrangRespSchema>;

export const KetNoiRespSchema = z.object({
  n8n: z.string().default(''),
});

// Schema xác thực biểu mẫu client bằng Zod
export const DangNhapFormSchema = z.object({
  ten: z.string().trim().min(2, 'Nhập tên đăng nhập hợp lệ.').max(31),
  mat_khau: z.string().min(1, 'Nhập mật khẩu.').max(200),
});

export const KichHoatFormSchema = z
  .object({
    ten: z.string().trim().min(2, 'Nhập tên đăng nhập hợp lệ.').max(31),
    ma_moi: z.string().trim().min(4, 'Nhập mã mời do quản trị cấp.'),
    mat_khau: z.string().min(10, 'Mật khẩu cần ít nhất 10 ký tự.').max(200),
    lai: z.string().min(10, 'Nhập lại mật khẩu.').max(200),
  })
  .refine((v) => v.mat_khau === v.lai, {
    message: 'Hai lần nhập mật khẩu chưa giống nhau.',
    path: ['lai'],
  });

export const CaiDatFormSchema = z
  .object({
    ma: z.string().trim().min(4, 'Nhập mã cài đặt.'),
    ho_ten: z.string().trim().min(1, 'Nhập họ tên.').max(60),
    ten: z
      .string()
      .trim()
      .regex(/^[a-z0-9][a-z0-9._-]{1,30}$/, 'Tên đăng nhập gồm 2–31 chữ thường không dấu, số, dấu chấm, gạch.'),
    mat_khau: z.string().min(10, 'Mật khẩu cần ít nhất 10 ký tự.').max(200),
    lai: z.string().min(10, 'Nhập lại mật khẩu.').max(200),
  })
  .refine((v) => v.mat_khau === v.lai, {
    message: 'Hai lần nhập mật khẩu chưa giống nhau.',
    path: ['lai'],
  });

export const DoiMatKhauFormSchema = z
  .object({
    cu: z.string().min(1, 'Nhập mật khẩu hiện tại.'),
    moi: z.string().min(10, 'Mật khẩu mới cần ít nhất 10 ký tự.').max(200),
    lai: z.string().min(10, 'Nhập lại mật khẩu mới.').max(200),
  })
  .refine((v) => v.moi === v.lai, {
    message: 'Hai lần nhập mật khẩu mới chưa giống nhau.',
    path: ['lai'],
  });

export const ThemNguoiFormSchema = z.object({
  ho_ten: z.string().trim().min(1, 'Nhập họ tên.').max(60),
  ten: z
    .string()
    .trim()
    .regex(/^[a-z0-9][a-z0-9._-]{1,30}$/, 'Tên đăng nhập gồm 2–31 chữ thường không dấu, số, dấu chấm, gạch.'),
  vai: VaiTroSchema,
});

// Kiểu dữ liệu trả về từ Web Worker (may.js)
export interface SheetCell {
  tep?: string[];
  c: number;
  t: string;
  n: number | null;
  b: number;
  i: number;
  h: string;
  k: number;
  g: [number, number] | null;
}

export interface SheetRow {
  r: number;
  o: SheetCell[];
}

export interface SheetData {
  ten: string;
  cols: (number | undefined)[];
  max: number;
  hang: SheetRow[];
}

export interface WorkerKetQua {
  lock: Record<string, number | undefined>;
  sheets: SheetData[];
  loi: string;
  canhBao?: string;
  findings: Finding[];
  file?: Uint8Array;
}

// Đề xuất cải tiến tự học (Hợp đồng 4 & 5 - B6/B7)
export const DeXuatItemSchema = z.object({
  de_xuat_id: z.string(),
  ngay_tao: z.string().default(''),
  bo3_key: z.string().default(''),
  nhom_de_xuat: z.string().default('quy_tac'),
  ma_quy_tac_cu: z.string().default(''),
  quy_tac_cu: z.string().default(''),
  quy_tac_moi: z.string().default(''),
  loai_de_xuat: z.string().default(''),
  cham_nguyen_tac: z.string().default(''),
  so_ho_so: z.coerce.number().default(1),
  danh_sach_ho_so: z.string().default(''),
  tom_tat_bang_chung: z.string().default(''),
  trang_thai: z.string().default('cho_duyet'),
  nguoi_quyet: z.string().default(''),
  ghi_chu_quyet: z.string().default(''),
});
export type DeXuatItem = z.infer<typeof DeXuatItemSchema>;

export const DsDeXuatRespSchema = z.object({
  de_xuat: z.array(DeXuatItemSchema).default([]),
  dem: z
    .object({
      cho_duyet: z.coerce.number().default(0),
      da_duyet: z.coerce.number().default(0),
      da_tu_choi: z.coerce.number().default(0),
      da_mo_pr: z.coerce.number().default(0),
      da_ap_dung: z.coerce.number().default(0),
    })
    .default({ cho_duyet: 0, da_duyet: 0, da_tu_choi: 0, da_mo_pr: 0, da_ap_dung: 0 }),
});
export type DsDeXuatResp = z.infer<typeof DsDeXuatRespSchema>;

export const QuyetDeXuatRespSchema = z.object({
  ok: z.coerce.number().optional(),
  de_xuat: DeXuatItemSchema.optional(),
  san_sang_b8: z.boolean().optional(),
  loi: z.string().optional(),
});
export type QuyetDeXuatResp = z.infer<typeof QuyetDeXuatRespSchema>;
