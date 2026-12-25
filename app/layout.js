import './globals.css';

export const metadata = {
  title: 'توصيل رداع',
  description: 'توصيل من السوبر ماركت والصيدليات والمخابز في رداع',
  manifest: '/manifest.json',
};

export const viewport = { themeColor: '#0B1208', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
