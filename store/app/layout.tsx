import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { StoreProvider } from "@/components/store-provider";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Anmol Mobile — Original Phones, Best Prices", template: "%s | Anmol Mobile" },
  description: "New and used iPhone, Samsung, Xiaomi, Infinix, Tecno, Vivo, Oppo, Realme, Pixel and OnePlus phones. Cash on Delivery all over Pakistan. Shop in Cantt Plaza, Abbottabad.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
