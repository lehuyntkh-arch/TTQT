import { useMemo, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, KeyRound, Lock, Search, Unlock, UserPlus } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api';
import {
  DanhSachNguoiDungQTRespSchema,
  ThemNguoiFormSchema,
  ThemSuaNguoiRespSchema,
  type NguoiDungQT,
  type ThemSuaNguoiResp,
  type VaiTro,
} from '@/lib/schemas';
import { fmtGio, khongDau, VAI_LABEL } from '@/lib/utils';
import { useAuthBrand } from '@/context/AuthBrandContext';
import { useToast } from '@/components/ui/toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type UserChange = {
  user: NguoiDungQT;
  action: string;
  consequence: string;
  update: { vai: VaiTro } | { khoa: boolean } | { cap_lai: true };
};

export function UsersPage() {
  const { toi } = useAuthBrand();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [hoTen, setHoTen] = useState('');
  const [ten, setTen] = useState('');
  const [vai, setVai] = useState<VaiTro>('chuyen_vien');
  const [formError, setFormError] = useState('');
  const [adding, setAdding] = useState(false);

  const [search, setSearch] = useState('');
  const [inviteModal, setInviteModal] = useState<ThemSuaNguoiResp | null>(null);
  const [change, setChange] = useState<UserChange | null>(null);
  const [updating, setUpdating] = useState(false);

  const usersQuery = useQuery({
    queryKey: ['quan-tri-nguoi-dung'],
    queryFn: () => apiGet('quan-tri/nguoi-dung', DanhSachNguoiDungQTRespSchema).then((r) => r.nguoi),
  });

  const filtered = useMemo(() => {
    const q = khongDau(search);
    const list = usersQuery.data ?? [];
    if (!q) return list;
    return list.filter((u) => khongDau(`${u.ho_ten} ${u.ten}`).includes(q));
  }, [usersQuery.data, search]);

  const handleAddUser = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError('');
    const parsed = ThemNguoiFormSchema.safeParse({ ho_ten: hoTen, ten, vai });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Thông tin chưa hợp lệ.');
      return;
    }
    setAdding(true);
    try {
      const res = await apiPost('quan-tri/them', parsed.data, ThemSuaNguoiRespSchema);
      setHoTen('');
      setTen('');
      setVai('chuyen_vien');
      setInviteModal(res);
      await queryClient.invalidateQueries({ queryKey: ['quan-tri-nguoi-dung'] });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Chưa thêm được người dùng.');
    } finally {
      setAdding(false);
    }
  };

  const handleUpdateUser = async () => {
    if (!change || updating) return;
    const payload = { ten: change.user.ten, ...change.update };
    setChange(null);
    setUpdating(true);
    try {
      const res = await apiPost('quan-tri/sua', payload, ThemSuaNguoiRespSchema);
      if (res.ma_moi) {
        setInviteModal(res);
      } else {
        notify('Đã lưu.');
      }
      await queryClient.invalidateQueries({ queryKey: ['quan-tri-nguoi-dung'] });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Chưa cập nhật được người dùng.');
    } finally {
      setUpdating(false);
    }
  };

  const copyInviteText = async () => {
    if (!inviteModal || !inviteModal.ma_moi) return;
    const text = `Trang thẩm tra quyết toán: ${location.origin}\nTên đăng nhập: ${inviteModal.u.ten}\nMã mời: ${inviteModal.ma_moi}\nChọn "Tôi có mã mời" để tự đặt mật khẩu. Mã dùng một lần, hết hạn sau 72 giờ.`;
    try {
      await navigator.clipboard.writeText(text);
      notify('Đã chép.');
    } catch {
      notify('Trình duyệt chặn chép tự động. Giữ vào mã để chép.');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Người dùng</h1>
        <p className="mo mt-1">
          Mỗi người một tài khoản và tự đặt mật khẩu qua mã mời dùng một lần (72 giờ). Quản trị
          không thấy mật khẩu của ai.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="h-5 w-5 text-brand" />
            Thêm người
          </CardTitle>
          <CardDescription>Tạo tài khoản và sinh mã mời kích hoạt lần đầu.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            id="fthem"
            onSubmit={(e) => {
              void handleAddUser(e);
            }}
            className="space-y-3"
          >
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_220px_auto] md:items-end">
              <label className="o">
                Họ tên
                <input
                  name="ho_ten"
                  maxLength={60}
                  autoComplete="off"
                  value={hoTen}
                  onChange={(e) => setHoTen(e.target.value)}
                  required
                />
              </label>
              <label className="o">
                Tên đăng nhập, không dấu
                <input
                  name="ten"
                  maxLength={31}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={ten}
                  onChange={(e) => setTen(e.target.value)}
                  required
                />
              </label>
              <label className="o">
                Vai trò
                <select
                  name="vai"
                  value={vai}
                  onChange={(e) => setVai(e.target.value as VaiTro)}
                >
                  <option value="chuyen_vien">Chuyên viên, được quyết</option>
                  <option value="chi_xem">Chỉ xem</option>
                  <option value="quan_tri">Quản trị</option>
                </select>
              </label>
              <button type="submit" className="chinh" disabled={adding}>
                {adding ? 'Đang tạo…' : 'Tạo mã mời'}
              </button>
            </div>
            {formError && <p className="loi" role="alert">{formError}</p>}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg">Danh sách tài khoản</CardTitle>
            <CardDescription>{usersQuery.data?.length ?? 0} tài khoản trong hệ thống</CardDescription>
          </div>
          <label className="relative min-w-[220px]">
            <span className="an">Tìm người dùng</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              placeholder="Tìm tên hoặc tài khoản"
              className="flex min-h-[38px] w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </CardHeader>
        <CardContent>
          {usersQuery.isLoading ? (
            <p className="mo py-6 text-center">Đang tải danh sách…</p>
          ) : (
            <ul id="ds" className="divide-y divide-line">
              {filtered.map((u) => {
                const isSelf = u.ten === toi?.ten;
                const expired = Boolean(u.han_moi && u.han_moi < Date.now());
                return (
                  <li
                    key={u.ten}
                    className="grid gap-3 py-3.5 md:grid-cols-[minmax(0,1fr)_230px_auto] md:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <b className="text-[15px]">{u.ho_ten}</b>
                        {isSelf ? <Badge variant="brand">bạn</Badge> : null}
                        {u.khoa ? (
                          <Badge variant="danger">Đang khóa</Badge>
                        ) : u.cho_kich_hoat ? (
                          <Badge variant={expired ? 'danger' : 'gold'}>
                            {expired ? 'Mã mời hết hạn' : 'Chờ đặt mật khẩu'}
                          </Badge>
                        ) : (
                          <Badge variant="success">Hoạt động</Badge>
                        )}
                      </div>
                      <p className="mo text-xs mt-0.5">
                        {u.ten}{u.lan_cuoi ? ` · Lần đăng nhập gần nhất ${fmtGio(u.lan_cuoi)}` : ''}
                      </p>
                    </div>

                    <select
                      data-vai={u.ten}
                      aria-label={`Vai trò của ${u.ho_ten}`}
                      className="min-h-[38px] rounded-lg border border-line bg-surface px-2.5 text-sm disabled:opacity-50"
                      disabled={isSelf || updating}
                      value={u.vai}
                      onChange={(e) => {
                        const next = e.target.value as VaiTro;
                        if (next !== u.vai) setChange({
                          user: u,
                          action: 'Đổi vai trò',
                          consequence: `Quyền truy cập sẽ đổi ngay từ ${VAI_LABEL[u.vai]} sang ${VAI_LABEL[next]}.`,
                          update: { vai: next },
                        });
                      }}
                    >
                      {(Object.keys(VAI_LABEL) as VaiTro[]).map((role) => (
                        <option key={role} value={role}>
                          {VAI_LABEL[role]}
                        </option>
                      ))}
                    </select>

                    <div className="flex flex-wrap gap-2">
                      {!isSelf ? (
                        <>
                          <button
                            type="button"
                            className="nut min-h-[36px] px-3 py-1 text-xs"
                            data-cap={u.ten}
                            disabled={updating}
                            onClick={() => setChange({
                              user: u,
                              action: 'Cấp lại mã mời',
                              consequence: 'Mật khẩu hiện tại sẽ mất hiệu lực và người dùng sẽ bị đăng xuất khỏi mọi thiết bị.',
                              update: { cap_lai: true },
                            })}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Cấp lại mã mời
                          </button>
                          <button
                            type="button"
                            className="nut min-h-[36px] px-3 py-1 text-xs"
                            data-khoa={u.ten}
                            data-gt={u.khoa ? '0' : '1'}
                            disabled={updating}
                            onClick={() => setChange({
                              user: u,
                              action: u.khoa ? 'Mở khóa' : 'Khóa tài khoản',
                              consequence: u.khoa
                                ? 'Lệnh khóa sẽ được gỡ ngay. Người dùng có thể đăng nhập lại sau khi đã đặt mật khẩu.'
                                : 'Người dùng sẽ bị đăng xuất ngay khỏi mọi thiết bị và không thể đăng nhập đến khi được mở khóa.',
                              update: { khoa: !u.khoa },
                            })}
                          >
                            {u.khoa ? (
                              <>
                                <Unlock className="h-3.5 w-3.5" />
                                Mở khóa
                              </>
                            ) : (
                              <>
                                <Lock className="h-3.5 w-3.5" />
                                Khóa
                              </>
                            )}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Modal hiển thị mã mời */}
      <Dialog
        open={inviteModal !== null}
        onOpenChange={(open) => {
          if (!open) setInviteModal(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mã mời cho {inviteModal?.u.ho_ten}</DialogTitle>
            <DialogDescription>
              Gửi mã này cho đúng người đó để tự đặt mật khẩu. Mã chỉ hiện một lần.
            </DialogDescription>
          </DialogHeader>
          <div className="ma">{inviteModal?.ma_moi}</div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              className="nut"
              data-dong=""
              onClick={() => setInviteModal(null)}
            >
              Đóng
            </button>
            <button
              type="button"
              className="chinh"
              id="cm"
              onClick={() => {
                void copyInviteText();
              }}
            >
              <Copy className="h-4 w-4" />
              Chép lời nhắn
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={change !== null} onOpenChange={open => { if (!open) setChange(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{change?.action}?</DialogTitle>
            <DialogDescription>
              <strong>{change?.user.ho_ten} ({change?.user.ten})</strong>. {change?.consequence}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="nut" data-dong="" onClick={() => setChange(null)}>
              Không
            </button>
            <button type="button" className="chinh" id="dy" disabled={updating}
              onClick={() => void handleUpdateUser()}>
              {change?.action}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
