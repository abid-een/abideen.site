import type { Metadata, Viewport } from "next";
import "@fontsource-variable/geologica/wght.css";
import "./globals.css";

const title = "Syed Zain Ul Abideen Bukhari, Data Engineer";
const description =
  "Data engineer and freelance developer. Python and SQL pipelines, Flutter apps with Django backends, Frappe and ERPNext.";

export const metadata: Metadata = {
  metadataBase: new URL("https://abideen.site"),
  title,
  description,
  alternates: { canonical: "./" },
  openGraph: { title, description, url: "/", images: ["/og.png"], type: "website" },
  twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#08090b" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
