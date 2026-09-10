import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Клавиши — стеклянная клавиатура',
  description: 'Интерактивный веб-прототип экранной клавиатуры с растущим полем ввода.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="antialiased">{children}</body>
    </html>
  );
}
