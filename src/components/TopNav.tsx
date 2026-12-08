'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DataBadge } from '@/components/ui';
import { useApi } from '@/lib/useApi';
import { api } from '@/services/api';

const LINKS = [
  { href: '/', label: 'لوحة القيادة' },
  { href: '/network-map', label: 'الخريطة' },
  { href: '/silent-customers', label: 'الإشارات الصامتة' },
  { href: '/diagnostics', label: 'التشخيص' },
  { href: '/predictions', label: 'التنبؤات' },
  { href: '/data-sources', label: 'مصادر البيانات' },
];

export function TopNav() {
  const path = usePathname();
  const meta = useApi(() => api.meta());
  return (
    <header className="topnav">
      <div className="brand">
        <span className="brand-mark" aria-hidden>ص</span>
        <div>
          <strong>صدى</strong>
          <small>اكتشاف المتضررين الصامتين قبل أن يغادروا</small>
        </div>
      </div>
      <nav aria-label="التنقل الرئيسي">
        {LINKS.map((l) => {
          const active = l.href === '/' ? path === '/' : path.startsWith(l.href);
          return (
            <Link key={l.href} href={l.href} className={active ? 'nav-link active' : 'nav-link'} aria-current={active ? 'page' : undefined}>
              {l.label}
            </Link>
          );
        })}
      </nav>
      <div className="nav-status">
        {meta.data ? <DataBadge kind={meta.data.source === 'demo' ? 'simulated' : 'real'} /> : <span className="muted small">{meta.error ? 'الخادم غير متصل' : '…'}</span>}
      </div>
    </header>
  );
}
