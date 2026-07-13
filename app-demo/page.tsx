"use client"

import React, { useMemo, useState, useEffect } from "react";
import Hero from "./components/hero";
import { MovieCard } from "./components/movie-card";
import { MovieModal } from "./components/movie-modal";
import { MOVIES, type Movie } from "./data/movies";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function Page() {
  const [selected, setSelected] = useState<Movie | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem("favorites_v1");
      if (raw) setFavorites(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("favorites_v1", JSON.stringify(favorites));
    } catch {}
  }, [favorites]);

  const sections = useMemo(() => [
    { id: "trending", title: "Trending Now", items: MOVIES.slice(0,6) },
    { id: "new", title: "New Releases", items: MOVIES.slice(0,4) },
    { id: "recommend", title: "Because you watched Neon Run", items: MOVIES.slice(1,6) },
  ], []);

  function openDetails(movie: Movie) {
    setSelected(movie);
    setIsOpen(true);
  }

  function toggleFavorite(movieId: string) {
    setFavorites((s) => {
      const next = { ...s, [movieId]: !s[movieId] };
      return next;
    });
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <Hero onPlay={() => alert("Play action (mock)")} />

        <div className="mt-10 space-y-10">
          {sections.map((section) => (
            <section key={section.id}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">{section.title}</h2>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm">View all</Button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {section.items.map((movie) => (
                  <div key={movie.id}>
                    <MovieCard movie={movie} onOpen={openDetails} />
                    <div className="mt-2 flex items-center justify-between px-1">
                      <button
                        aria-label={favorites[movie.id] ? "Remove favorite" : "Add favorite"}
                        onClick={() => toggleFavorite(movie.id)}
                        className={cn("text-sm px-2 py-1 rounded-md", favorites[movie.id] ? "bg-red-600 text-white" : "bg-white/6 text-muted-foreground")}
                      >
                        {favorites[movie.id] ? "Favorited" : "+ Favorite"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>

        <MovieModal movie={selected ?? undefined} open={isOpen} onOpenChange={(v) => setIsOpen(v)} />
      </div>

      <footer className="border-t border-white/6 mt-12 py-6">
        <div className="max-w-7xl mx-auto px-6 text-sm text-muted-foreground">Made with ❤️ — Local mock data, dark mode enabled.</div>
      </footer>
    </main>
  );
}
