import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, KeyRound, Palette } from 'lucide-react';
import { apiPost } from '@/lib/api';
import { DoiMatKhauFormSchema } from '@/lib/schemas';
import { useAuthBrand, type ThemeMode } from '@/context/AuthBrandContext';
import { useToast } from '@/components/ui/toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface AccountPageProps {
  onLogout: () => void;
}

export function AccountPage({ onLogout }: AccountPageProps) {
  const { toi, theme, setTheme, setToi } = useAuthBrand();
  const { notify } = useToast();

  const [cu, setCu] = useState('');
  const [moi, setMoi] = useState('');
  const [lai, setLai] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    document.title = 'Tài khoản, Thẩm tra quyết toán';
  }, []);

  const handlePasswordChange = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    const parsed = DoiMatKhauFormSchema.safeParse({ cu, moi, lai });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Thông tin chưa hợp lệ.');
      return;
    }
    setSaving(true);
    try {
      await apiPost('doi-mat-khau', { cu: parsed.data.cu, moi: parsed.data.moi });
      setCu('');
      setMoi('');
      setLai('');
      notify('Đã đổi mật khẩu. Các máy khác bị đăng xuất.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiPost('dang-xuat', {});
    } catch {
      // vẫn đưa về màn đăng nhập
    }
    setToi(null);
    location.hash = '';
    onLogout();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tài khoản</h1>
        <p className="mo mt-1">
          Đăng nhập với tên <span className="font-semibold text-ink">{toi?.ho_ten}</span> (
          {toi?.ten}).
        </p>
      </div>

      <Card className="max-w-[500px]">
        <CardHeader>
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-brand" />
            <CardTitle>Đổi mật khẩu</CardTitle>
          </div>
          <CardDescription>Đổi xong, mọi phiên đăng nhập trên thiết bị khác sẽ đóng.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            id="fmk"
            onSubmit={(e) => {
              void handlePasswordChange(e);
            }}
            className="grid gap-3.5"
          >
            <input type="text" name="u" autoComplete="username" value={toi?.ten ?? ''} hidden readOnly />
            <label className="o">
              Mật khẩu hiện tại
              <input
                name="cu"
                type="password"
                autoComplete="current-password"
                value={cu}
                onChange={(e) => setCu(e.target.value)}
                required
              />
            </label>
            <label className="o">
              Mật khẩu mới, ít nhất 10 ký tự
              <input
                name="moi"
                type="password"
                minLength={10}
                maxLength={200}
                autoComplete="new-password"
                value={moi}
                onChange={(e) => setMoi(e.target.value)}
                required
              />
            </label>
            <label className="o">
              Nhập lại mật khẩu mới
              <input
                name="lai"
                type="password"
                minLength={10}
                maxLength={200}
                autoComplete="new-password"
                value={lai}
                onChange={(e) => setLai(e.target.value)}
                required
              />
            </label>
            <button className="chinh" type="submit" disabled={saving}>
              {saving ? 'Đang gửi…' : 'Đổi mật khẩu'}
            </button>
            <p className="loi" role="alert">
              {error}
            </p>
          </form>
        </CardContent>
      </Card>

      <Card className="max-w-[500px]">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-brand" />
            <CardTitle>Hiển thị</CardTitle>
          </div>
          <CardDescription>Tùy chỉnh chế độ nền Sáng / Tối cho thiết bị này.</CardDescription>
        </CardHeader>
        <CardContent>
          <label className="o">
            Nền trang
            <select
              id="nen"
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeMode)}
            >
              <option value="">Theo máy</option>
              <option value="light">Sáng</option>
              <option value="dark">Tối</option>
            </select>
          </label>
        </CardContent>
      </Card>

      <div>
        <button
          id="ra"
          type="button"
          className="nut"
          onClick={() => {
            void handleLogout();
          }}
        >
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}
