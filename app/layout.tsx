import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Everlast RAG - YouTube Video Q&A",
  description: "Ask questions about YouTube video content using AI-powered retrieval",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background text-text-primary antialiased">
        {children}
      </body>
    </html>
  );
}
