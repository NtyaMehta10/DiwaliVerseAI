import type { Metadata } from "next";
import { Inter, Cinzel } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
});
const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cinzel",
});

export const metadata: Metadata = {
  title: "Swarna Deepotsav — Aethon Labs",
  description:
    "Swarna Deepotsav — a living royal palace of light, art, play, learning, and wishes by Aethon Labs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${cinzel.variable} font-sans bg-royal-bg text-[#f3ede2] antialiased selection:bg-gold/30 selection:text-gold-light`}
      >
        {children}
      </body>
    </html>
  );
}
