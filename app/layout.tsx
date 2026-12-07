import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UniChord · Super Admin",
  description:
    "Manage music schools, subscriptions and renewals across UniChord.",
  icons: { icon: "/unichord.svg" },
};
const themeScript =
  "try{document.documentElement.dataset.theme=localStorage.getItem('unichord.theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch{}";
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
