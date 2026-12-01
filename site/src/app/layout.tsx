import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";

import { ROUTES } from "@/config/routes";
import { AppProviders } from "@/providers/app-providers";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MoveSync Admin", template: "%s · MoveSync Admin" },
  description: "MoveSync administrator portal",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <ClerkProvider signInUrl={ROUTES.signIn} afterSignOutUrl={ROUTES.signIn}>
          <AppProviders>{children}</AppProviders>
        </ClerkProvider>
      </body>
    </html>
  );
}
