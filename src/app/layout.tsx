import "./globals.css";
import { ThemeProvider } from "@/lib/theme/ThemeContext";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#173D32",
};

export const metadata = {
  title: "Fabricare • Grekam Dry Cleaners",
  description: "Multi-Store Dry Cleaning Operations Management System",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Fabricare",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        style={{
          fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
          margin: 0,
          padding: 0,
          lineHeight: 1.5,
          WebkitFontSmoothing: "antialiased",
        }}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
