import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/tajawal/400.css';
import '@fontsource/tajawal/500.css';
import '@fontsource/tajawal/700.css';
import '@fontsource/tajawal/800.css';
import './globals.css';
import { TopNav } from '@/components/TopNav';

export const metadata: Metadata = {
  title: 'صدى | ذكاء تجربة الشبكة',
  description: 'اكتشاف العملاء المتضررين بصمت من شبكة الاتصالات وتشخيص السبب وعلاجه',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <TopNav />
        <main className="main">{children}</main>
      </body>
    </html>
  );
}
