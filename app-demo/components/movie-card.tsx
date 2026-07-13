"use client"

import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Movie } from "../data/movies";

export function MovieCard({ movie, onOpen }: { movie: Movie; onOpen: (m: Movie) => void }) {
  return (
    <Card className="group cursor-pointer overflow-hidden bg-gradient-to-b from-transparent to-black/40 hover:scale-[1.03] transition-transform">
      <div className="aspect-[16/9] bg-gray-700/30 flex items-end p-4">
        <div className="w-full">
          <div className="text-sm text-muted-foreground">{movie.genres.join(" • ")}</div>
          <div className="text-lg font-semibold">{movie.title}</div>
        </div>
      </div>
      <div className="px-4 pb-4 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">{movie.year} • {movie.duration}</div>
        <Button size="sm" variant="ghost" onClick={() => onOpen(movie)}>Details</Button>
      </div>
    </Card>
  );
}
