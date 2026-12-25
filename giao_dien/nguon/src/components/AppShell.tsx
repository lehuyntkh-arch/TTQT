import { useState, type ReactNode } from 'react';
import { FolderKanban, Users, ServerCog, UserCircle, LogOut } from 'lucide-react';
import { useAuthBrand } from '@/context/AuthBrandContext';
import { useQueryClient } from '@tanstack/react-query';
import { apiPost } from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { VAI_LABEL } from '@/lib/utils';

export type ShellRoute = 'ho-so' | 'nguoi-dung' | 'he-thong' | 'tai-khoan';

interface AppShellProps {
  active: ShellRoute;
  children: ReactNode;
}

export function useLogout() {
  const { setToi } = useAuthBrand();
  const client = useQueryClient();
  const { notify } = useToast();
  const [busy, setBusy] = useState(false);

  async function logout(onSuccess?: () => void) {
    if (busy) return;
    setBusy(true);
    try {
      await apiPost('dang-xuat', {});
      client.clear();
      setToi(null);
      location.hash = '';
      onSuccess?.();
    } catch {
      notify('Chưa xác nhận được đăng xuất. Kiểm tra kết nối và thử lại.');
      setBusy(false);
    }
  }

  return { busy, logout };
}

export function AppShell({ active, children }: AppShellProps) {
  const { toi, thuongHieu } = useAuthBrand();
  const { busy, logout } = useLogout();
  if (!toi) return null;

  const isAdmin = toi.vai === 'quan_tri';
  const navItems: Array<{ key: ShellRoute; label: string; icon: ReactNode }> = [
    { key: 'ho-so', label: 'Hồ sơ', icon: <FolderKanban className="h-4 w-4" /> },
    ...(isAdmin
      ? [
          {
            key: 'nguoi-dung' as const,
            label: 'Người dùng',
            icon: <Users className="h-4 w-4" />,
          },
          {
            key: 'he-thong' as const,
            label: 'Hệ thống',
            icon: <ServerCog className="h-4 w-4" />,
          },
        ]
      : []),
    { key: 'tai-khoan', label: 'Tài khoản', icon: <UserCircle className="h-4 w-4" /> },
  ];

  const donVi = [thuongHieu.ten_so, thuongHieu.ten_phong].filter(Boolean).join(' · ');

  return (
    <div id="khung" className="grid min-h-full grid-rows-[auto_auto_1fr]">
      <header id="dau">
        <a href="#/ho-so" className="flex items-center gap-2.5" aria-label="Trang chủ TTQT">
          <span className="dauhieu">TTQT</span>
        </a>
        <div className="ten">
          <b>{toi.ho_ten}</b>
          <small>
            {VAI_LABEL[toi.vai]}
            {donVi ? ` · ${donVi}` : ''}
          </small>
        </div>
        <nav className="menu" aria-label="Trang">
          {navItems.map((item) => (
            <a
              key={item.key}
              href={`#/${item.key}`}
              aria-current={item.key === active ? 'page' : undefined}
            >
              {item.icon}
              <span>{item.label}</span>
            </a>
          ))}
        </nav>
        <button type="button" aria-label="Đăng xuất" title="Đăng xuất" disabled={busy}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg hover:bg-white/10"
          onClick={() => void logout()}>
          <LogOut className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {toi.mau ? (
        <div className="mau">
          <span><strong>Chế độ xem thử dữ liệu mẫu</strong> — thao tác không ghi vào hồ sơ thật.</span>
          {isAdmin ? <a href="#/he-thong">Kết nối n8n</a> : null}
        </div>
      ) : (
        <div />
      )}

      <main className="mx-auto w-full max-w-[1260px] px-[max(16px,3vw)] pb-16 pt-6">{children}</main>
    </div>
  );
}
