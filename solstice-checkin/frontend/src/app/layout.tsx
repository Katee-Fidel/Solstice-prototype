import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Solstice Events Co. — Check-In Kiosk',
  description: 'Solstice Tech Summit 2026 asynchronous badge check-in kiosk.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
