import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, KeyRound, Palette } from 'lucide-react';
import { PasswordField } from './AuthScreen';
import { useLogout } from '@/components/AppShell';
import { apiPost } from '@/lib/api';
import { DoiMatKhauFormSchema } from '@/lib/schemas';
import { useAuthBrand, type ThemeMode } from '@/context/AuthBrandContext';
import { useToast } from '@/components/ui/toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface AccountPageProps {
  onLogout: () => void;
}

export function AccountPage({ onLogout }: AccountPageProps) {
  const { toi, theme, setTheme } = useAuthBrand();
  const { busy, logout } = useLogout();
  const { notify } = useToast();

  const [cu, setCu] = useState('');
  const [moi, setMoi] = useState('');
  const [lai, setLai] = useState('');
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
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
      setRevision(v => v + 1);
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
            <PasswordField
              key={`cu-${revision}`}
              label="Mật khẩu hiện tại"
              name="cu"
              autoComplete="current-password"
              value={cu}
              onChange={(e) => setCu(e.target.value)}
              required
            />
            <PasswordField
              key={`moi-${revision}`}
              label="Mật khẩu mới, ít nhất 10 ký tự"
              name="moi"
              minLength={10}
              maxLength={200}
              autoComplete="new-password"
              value={moi}
              onChange={(e) => setMoi(e.target.value)}
              required
            />
            <PasswordField
              key={`lai-${revision}`}
              label="Nhập lại mật khẩu mới"
              name="lai"
              minLength={10}
              maxLength={200}
              autoComplete="new-password"
              value={lai}
              onChange={(e) => setLai(e.target.value)}
              required
            />
            <button className="chinh" type="submit" disabled={saving}>
              {saving ? 'Đang gửi…' : 'Đổi mật khẩu'}
            </button>
            {error && <p className="loi" role="alert">{error}</p>}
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
              onChange={e => {
                setTheme(e.target.value as ThemeMode);
                notify(`Đã đổi giao diện sang chế độ ${e.target.selectedOptions[0].text}.`);
              }}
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
          disabled={busy}
          onClick={() => void logout(onLogout)}
        >
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}
