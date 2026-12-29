import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "MORDEN WARFARE — Zero-Assumption Project-Brief Intelligence",
  description:
    "Convert informal client messages from WhatsApp, email, or chat into evidence-backed project briefs under a strict Zero-Assumption Contract.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-charcoal-950 font-sans text-slate-100 antialiased selection:bg-accent/30 selection:text-slate-50">
        {children}
      </body>
    </html>
  );
}
