import type { Metadata } from "next";
import "@fontsource/fraunces/latin-400.css";
import "@fontsource/fraunces/latin-400-italic.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource/fraunces/latin-600-italic.css";
import "@fontsource/fraunces/latin-700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "ResumeFit | Tailor your resume to the job",
  description:
    "Upload a resume and paste a job description. ResumeFit scores the match, rewrites bullets using only facts already in your resume, and exports an ATS-safe PDF and DOCX.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
