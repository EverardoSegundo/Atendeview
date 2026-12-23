import "./globals.css";
export const metadata = { title: "AtendeView · Ianny Imóveis" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Lato:wght@400;700&family=Space+Mono:wght@400;700&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
