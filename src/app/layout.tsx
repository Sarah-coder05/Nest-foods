import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["600", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "Nest Foods: 100% pure palm oil in Abuja",
    template: "%s | Nest Foods",
  },
  description:
    "Pure palm oil from 1L bottles to 25L jerrycans. Order online, on WhatsApp, or pick up at our shop in Abuja.",
};

export const viewport: Viewport = {
  themeColor: "#B23A16",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${bricolage.variable} antialiased`}
    >
      <body className="min-h-dvh font-sans text-ink">{children}</body>
    </html>
  );
}
