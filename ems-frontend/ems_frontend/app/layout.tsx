import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./providers/AuthProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "EMS System",
  description: "Employee Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>

        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              fontSize: "14px",
              borderRadius: "18px",
              padding: "14px 16px",
            },
          }}
        />
      </body>
    </html>
  );
}
