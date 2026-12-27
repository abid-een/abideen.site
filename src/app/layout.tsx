import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/standard.css";
import "./globals.css";

const title = "Syed Zain Ul Abideen Bukhari, Data Engineer";
const description =
  "Data engineer working with Python and SQL on data migration, pipelines, master data and query optimization. Open to roles in Riyadh and Jeddah.";

export const metadata: Metadata = {
  metadataBase: new URL("https://abideen.site"),
  title,
  description,
  openGraph: { title, description, url: "/", images: ["/og.png"], type: "website" },
  twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#0b0b0c" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
