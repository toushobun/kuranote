import "./globals.css";

import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { RootLayoutShell } from "templates/root/RootLayoutShell";
import { getAppDescription, getAppName } from "config/appName";

export const metadata: Metadata = {
  applicationName: getAppName(),
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: getAppName(),
  },
  description: getAppDescription(),
  formatDetection: {
    telephone: false,
  },
  icons: {
    apple: "/apple-touch-icon.png",
  },
  manifest: "/manifest.webmanifest",
  title: getAppName(),
};

export const viewport: Viewport = {
  colorScheme: "light",
  initialScale: 1,
  themeColor: "#FDF8F0",
  viewportFit: "cover",
  width: "device-width",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <RootLayoutShell>{children}</RootLayoutShell>;
}
