import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Flagship — Feature Decision Control",
    template: "%s · Flagship",
  },
  description:
    "A reference feature-flag control center: projects, environments, targeting rules, deterministic rollouts and evaluation analytics.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
