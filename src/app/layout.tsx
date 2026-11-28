import type { Metadata } from "next";
import { Arimo, Inter, Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const arimo = Arimo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arimo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DevWeave — Community-First Open Source",
  description:
    "Discover interest-based developer communities, learn together, get issue-specific help, and grow through real open-source collaboration.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${inter.variable} ${arimo.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-bg text-ink flex flex-col font-sans">
        {children}
      </body>
    </html>
  );
}
