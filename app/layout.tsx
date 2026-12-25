
import Navbar from "../components/navbar";
import { AuthProvider } from "../components/auth-provider";
import ModalsHost from "../components/modals-host";
import AnalyticsTracker from "../components/analytics-tracker";
import "../styles/globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "NES 2027 | Wolves of Wall Street",
  description:
    "National Entrepreneurship Summit 2027 at NIT Rourkela. Where ambitious minds meet visionary founders, investors, and innovators to turn bold ideas into reality.",
  keywords: [
    "NES 2027",
    "National Entrepreneurship Summit",
    "NIT Rourkela",
    "E-Cell NITR",
    "Entrepreneurship",
    "Startups",
    "Innovation",
    "Wolves of Wall Street",
  ],
  applicationName: "NES 2027",
  openGraph: {
    title: "NES 2027 | Wolves of Wall Street",
    description:
      "Think big. Build empires. Own the future. Join the National Entrepreneurship Summit at NIT Rourkela.",
    siteName: "NES 2027",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-nes-dark text-nes-ivory antialiased">
        <AuthProvider>
          <Navbar />
          {children}
          <ModalsHost />
        </AuthProvider>
        <AnalyticsTracker />
      </body>
    </html>
  );
}
