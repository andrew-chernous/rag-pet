import type { ReactNode } from "react";

/** Provides the HTML document shared by all App Router pages. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
