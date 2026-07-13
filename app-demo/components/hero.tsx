"use client"

import React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Hero({ onPlay }: { onPlay?: () => void }) {
  return (
    <section className={cn("relative w-full overflow-hidden rounded-lg", "bg-gradient-to-r from-[#0f172a] via-[#0b1220] to-[#020617] text-white") }>
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.03),transparent_30%),linear-gradient(90deg,rgba(255,255,255,0.02),transparent)] mix-blend-overlay" />
      <div className="relative z-10 px-6 py-16 sm:py-24 lg:py-32 max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row items-center gap-8">
          <div className="flex-1">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight">
              Stream the best stories
            </h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl">
              Discover new movies and timeless classics, all in one place. Tailored recommendations, sleek design, and an immersive viewing experience.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <Button onClick={() => onPlay?.()} variant="default">Play</Button>
              <Button variant="ghost">More Info</Button>
            </div>
          </div>

          <div className="w-full lg:w-1/3 aspect-[16/9] rounded-md bg-gray-800/40 flex items-end p-4">
            <div className="flex-1">
              <div className="h-full w-full rounded-md bg-gradient-to-tr from-indigo-600/30 to-rose-500/20 flex items-end p-4">
                <div className="text-sm text-muted-foreground">Featured</div>
                <div className="text-xl font-semibold mt-1">Neon Run</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
