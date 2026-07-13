"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { SignedIn, SignedOut, SignInButton, SignUpButton } from "@clerk/nextjs";

import { cn } from "@/lib/utils";
import { useScroll } from "@/hooks/use-scroll";
import { Button } from "@/components/ui/button";
import { UserControl } from "@/components/user-control";
import { SettingsIcon } from "lucide-react";
import { AiSettings } from "@/modules/projects/ui/components/ai-settings";

export const Navbar = () => {
  const isScrolled = useScroll();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <>
    <nav
      className={cn(
        "p-4 bg-transparent fixed top-0 left-0 right-0 z-50 transition-all duration-200 border-b border-transparent",
        isScrolled && "bg-background border-border"
      )}
    >
      <div className="max-w-5xl mx-auto w-full flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.png" alt="EnigmaCoder" width={36} height={36} />
          <span className="font-semibold text-lg">EnigmaCoder</span>
        </Link>
        <SignedOut>
          <div className="flex gap-2">
            <SignUpButton>
              <Button variant="outline" size="sm">
                Sign up
              </Button>
            </SignUpButton>
            <SignInButton>
              <Button size="sm">
                Sign in
              </Button>
            </SignInButton>
          </div>
        </SignedOut>
        <SignedIn>
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => setIsSettingsOpen(true)}>
              <SettingsIcon className="size-4 mr-2" />
              AI Settings
            </Button>
            <UserControl showName />
          </div>
        </SignedIn>
      </div>
    </nav>
    <AiSettings open={isSettingsOpen} onOpenChange={setIsSettingsOpen} />
    </>
  );
};
