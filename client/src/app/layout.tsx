import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AppShell from "./components/AppShell";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ToastProvider from "./components/ToastProvider";
import ConfirmProvider from "./components/dashboard/ConfirmProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CaterPro",
  description: "Catering packages and event services",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>
          <ConfirmProvider>
            <AppShell navbar={<Navbar />} footer={<Footer />}>
              {children}
            </AppShell>
          </ConfirmProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
