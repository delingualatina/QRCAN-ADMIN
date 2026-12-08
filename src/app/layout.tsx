import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QRCan Admin — Panel de Gestión | Argentina",
  description: "Panel de administración de chapas QR, perros, gatos, dueños y alertas de rescate en toda Argentina.",
  icons: { icon: "/logo.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700&family=Instrument+Sans:wght@400;500;600&family=Red+Hat+Mono:wght@600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
