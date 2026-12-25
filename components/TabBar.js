'use client';
import Link from 'next/link';

const TABS = {
  customer: [
    { key: 'home', href: '/customer', label: 'الرئيسية' },
    { key: 'orders', href: '/customer/orders', label: 'طلباتي' },
    { key: 'logout', href: '/logout', label: 'خروج' },
  ],
  store: [
    { key: 'home', href: '/store', label: 'الطلبات والمنتجات' },
    { key: 'logout', href: '/logout', label: 'خروج' },
  ],
  driver: [
    { key: 'home', href: '/driver', label: 'التوصيل' },
    { key: 'logout', href: '/logout', label: 'خروج' },
  ],
};

export default function TabBar({ active, role }) {
  return (
    <nav className="tabbar">
      {TABS[role].map((t) => (
        <Link key={t.key} href={t.href} className={active === t.key ? 'on' : ''}>{t.label}</Link>
      ))}
    </nav>
  );
}
