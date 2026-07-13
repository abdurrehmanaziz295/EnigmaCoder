"use client"

import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { Movie } from "../data/movies";

export function MovieModal({ movie, open, onOpenChange }: { movie?: Movie | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-slate-900 via-indigo-900 to-black rounded-md p-4">
            <h3 className="text-2xl font-bold">{movie?.title}</h3>
            <p className="text-sm text-muted-foreground">{movie?.genres?.join(" • ")}</p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="col-span-2 bg-gray-800/40 rounded-md p-4">
              <p className="text-sm">{movie?.description}</p>
            </div>
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">{movie?.year} • {movie?.duration}</div>
              <Button variant="default">Play</Button>
              <Button variant="ghost" onClick={() => onOpenChange(false)}>Close</Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
