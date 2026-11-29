import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";


export const metadata: Metadata = {
  title: "ResumeFit — Tailor your resume to the job, truthfully",
  description:
    "Upload a resume and paste a job description. ResumeFit scores the match, rewrites bullets using only facts already in your resume, and exports an ATS-safe PDF and DOCX.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-white text-neutral-900">{children}</body>
    </html>
  );
}
