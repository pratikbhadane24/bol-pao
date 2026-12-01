import type { Metadata, Viewport } from "next";
import { Baloo_2 } from "next/font/google";
import "./globals.css";

const baloo = Baloo_2({ subsets: ["latin", "devanagari"], variable: "--font-baloo", display: "swap" });

export const metadata: Metadata = {
  title: "Bol Pao",
  description: "Daily speech practice at home, in your language.",
};

export const viewport: Viewport = { themeColor: "#0e7c7b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" className={baloo.variable}>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
