import type { Metadata } from "next";
import { LandingClient } from "./landing-client";

export const metadata: Metadata = {
  title: "EnigmaCoder - The God-Level AI Coding Assistant",
  description: "Experience development like never before with state-of-the-art AI technology. EnigmaCoder offers smart code generation, local model support, and premium features to supercharge your workflow.",
  keywords: ["AI Coding", "Coding Assistant", "EnigmaCoder", "Next.js AI", "React Code Generator", "Local Models", "Ollama"],
  openGraph: {
    title: "EnigmaCoder - The Ultimate AI Coding Assistant",
    description: "Code Faster with EnigmaCoder. Your dedicated AI pair-programmer supporting local models and limitless possibilities.",
    url: "https://enigmacoder.com",
    siteName: "EnigmaCoder",
    images: [
      {
        url: "/logo.png",
        width: 800,
        height: 600,
        alt: "EnigmaCoder Logo",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "EnigmaCoder - Code Faster",
    description: "Code Faster with EnigmaCoder. Your dedicated AI pair-programmer supporting local models.",
    images: ["/logo.png"],
  },
};

export default function LandingPage() {
  return (
    <main className="w-full">
      <LandingClient />
    </main>
  );
}
