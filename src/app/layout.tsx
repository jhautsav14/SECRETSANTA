import type { Metadata } from "next";
import { Nunito, Bebas_Neue } from "next/font/google";
import "./globals.css";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { SantaSleighOverlay } from "@/components/layout/SantaSleighOverlay";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const bebasNeue = Bebas_Neue({
  variable: "--font-bebas",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "Secret Santa — This Christmas Be A Secret Santa!",
  description:
    "Send Gifts to your Loved One's. Create a Secret Santa event or join with a code.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${nunito.variable} ${bebasNeue.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-festive-gradient text-dark-cocoa flex flex-col">
        <ToastContainer />
        <SantaSleighOverlay />
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
