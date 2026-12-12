import type { Metadata, Viewport } from "next";
import "@fontsource/marcellus";
import "@fontsource-variable/jost";
import "./globals.css";

export const metadata: Metadata = {
  title: "Solenne | Lakeside residences",
  description: "Explore Solenne in 3D: choose a floor, view apartment plans, take a 360° tour and book a viewing.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
