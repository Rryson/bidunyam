import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/organisms/Navbar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["400", "500", "600", "700"],
});

export const metadata = {
  title: "biDünya | Kaliteli Ürünler, Bilinçli Alışveriş",
  description: "Sürdürülebilir, el yapımı ve özenle seçilmiş binlerce ürün. Güvenli ödeme, hızlı kargo, kolay iade garantisi ile alışveriş yapın.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${inter.variable} ${playfair.variable}`}>
      <body className="bg-warm-white min-h-screen text-text-primary font-sans antialiased">
        <Navbar />
        <main>{children}</main>
      </body>
    </html>
  );
}
