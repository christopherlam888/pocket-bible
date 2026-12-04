import type { Metadata, Viewport } from "next";
import "./globals.css";
import TopBar from "@/components/TopBar";

export const metadata: Metadata = {
  title: { default: "Pocket Bible", template: "%s · Pocket Bible" },
  description: "The four Gospels and Acts of the Apostles, Douay-Rheims text, with spiritual and doctrinal footnotes.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const themeBootstrap = `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark");}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>
        <div className="shell">
          <TopBar />
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
