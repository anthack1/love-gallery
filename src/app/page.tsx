"use client";

import React, { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Heart, Music, Upload, Download, Trash2, ImagePlus, Import, Play, Pause } from "lucide-react";
import localforage from "localforage";

// Types
type PhotoItem = {
  id: string;
  dataUrl: string; // base64 image data
  caption: string;
  date: string; // ISO date
  createdAt: number;
};

type SongData = {
  name: string;
  dataUrl: string; // base64 audio
};

// Helpers
const db = localforage.createInstance({ name: "love-gallery" });
const PHOTOS_KEY = "photos";
const SONG_KEY = "song";

const readFileAsDataURL = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const formatDate = (iso: string) => {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { day: "2-digit", month: "long", year: "numeric" });
  } catch {
    return iso;
  }
};

export default function LoveGallery() {
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [song, setSong] = useState<SongData | null>(null);
  const [preview, setPreview] = useState<PhotoItem | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Load from storage
  useEffect(() => {
    (async () => {
      const savedPhotos = (await db.getItem<PhotoItem[]>(PHOTOS_KEY)) || [];
      const savedSong = (await db.getItem<SongData | null>(SONG_KEY)) || null;
      setPhotos(savedPhotos);
      setSong(savedSong);
    })();
  }, []);

  // Persist changes
  useEffect(() => {
    db.setItem(PHOTOS_KEY, photos);
  }, [photos]);

  useEffect(() => {
    db.setItem(SONG_KEY, song);
  }, [song]);

  // Audio controls
  const onTogglePlay = async () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch (e) {
        console.warn(e);
      }
    }
  };

  // Add photo handler
  const onAddPhoto = async (form: HTMLFormElement) => {
    const fd = new FormData(form);
    const file = fd.get("photo") as File | null;
    const caption = String(fd.get("caption") || "").trim();
    const date = String(fd.get("date") || "");

    if (!file) return;
    const dataUrl = await readFileAsDataURL(file);
    const item: PhotoItem = {
      id: crypto.randomUUID(),
      dataUrl,
      caption,
      date,
      createdAt: Date.now(),
    };
    setPhotos((p) => [item, ...p]);
    form.reset();
  };

  // Remove photo
  const removePhoto = (id: string) => {
    setPhotos((p) => p.filter((x) => x.id !== id));
  };

  // Set song
  const onSetSongFile = async (file: File | null) => {
    if (!file) return;
    const dataUrl = await readFileAsDataURL(file);
    setSong({ name: file.name, dataUrl });
    setIsPlaying(false);
  };

  // Export / Import backup
  const onExport = () => {
    const payload = JSON.stringify({ photos, song }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `love-gallery-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImport = async (file: File | null) => {
    if (!file) return;
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      if (Array.isArray(data.photos)) setPhotos(data.photos);
      if (data.song && typeof data.song === "object") setSong(data.song);
    } catch (e) {
      alert("File non valido");
    }
  };

  const totalPhotos = photos.length;

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gradient-to-b from-rose-50 via-white to-pink-50 text-gray-800">
        {/* Header */}
        <header className="sticky top-0 z-30 backdrop-blur bg-white/70 border-b">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-2xl bg-rose-100 shadow">
                <Heart className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold">La Nostra Galleria</h1>
                <p className="text-sm opacity-70">Foto, ricordi, e una canzone solo nostra ♡</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="secondary" onClick={onExport}>
                    <Download className="h-4 w-4 mr-2" /> Backup
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Esporta tutte le foto + canzone in un file .json</TooltipContent>
              </Tooltip>

              <label className="relative">
                <input type="file" accept="application/json" className="sr-only" onChange={(e) => onImport(e.target.files?.[0] || null)} />
                <Button variant="secondary">
                  <Import className="h-4 w-4 mr-2" /> Importa
                </Button>
              </label>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="max-w-6xl mx-auto px-4 py-6 grid gap-6">
          {/* Song player */}
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-rose-100">
                    <Music className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">La nostra canzone</p>
                    <p className="text-xs opacity-70">Carica un file audio (mp3/m4a/ogg)</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="relative">
                    <input className="sr-only" type="file" accept="audio/*" onChange={(e) => onSetSongFile(e.target.files?.[0] || null)} />
                    <Button>
                      <Upload className="h-4 w-4 mr-2" /> Carica canzone
                    </Button>
                  </label>

                  {song && (
                    <Button variant="outline" onClick={onTogglePlay}>
                      {isPlaying ? <Pause className="h-4 w-4 mr-2" /> : <Play className="h-4 w-4 mr-2" />} 
                      {isPlaying ? "Pausa" : "Riproduci"}
                    </Button>
                  )}
                </div>
              </div>

              {song ? (
                <div className="mt-3 text-sm opacity-80">Canzone: <span className="font-medium">{song.name}</span></div>
              ) : (
                <div className="mt-3 text-sm opacity-60">Nessuna canzone impostata.</div>
              )}

              {/* Hidden audio element */}
              <audio
                ref={audioRef}
                src={song?.dataUrl}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
              />
            </CardContent>
          </Card>

          {/* Add photo */}
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="p-4 sm:p-6">
              <form
                className="grid gap-4 sm:grid-cols-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  onAddPhoto(e.currentTarget as HTMLFormElement);
                }}
              >
                <div className="grid gap-2">
                  <Label htmlFor="photo" className="font-semibold">Foto</Label>
                  <div className="flex items-center gap-2">
                    <Input id="photo" name="photo" type="file" accept="image/*" required />
                  </div>
                  <p className="text-xs opacity-60">Consiglio: usa immagini compresse per prestazioni migliori.</p>
                </div>

                <div className="grid gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="caption" className="font-semibold">Didascalia</Label>
                    <Textarea id="caption" name="caption" placeholder="Scrivi una frase, un ricordo, una dedica…" />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="date" className="font-semibold">Data della foto</Label>
                    <Input id="date" name="date" type="date" />
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" className="">
                      <ImagePlus className="h-4 w-4 mr-2" /> Aggiungi alla galleria
                    </Button>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Gallery */}
          <section className="grid gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Le nostre foto ({totalPhotos})</h2>
            </div>

            {totalPhotos === 0 ? (
              <div className="text-center py-12 opacity-70">
                Nessuna foto ancora. Aggiungine una qui sopra ♡
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {photos.map((p) => (
                  <Card key={p.id} className="rounded-2xl overflow-hidden hover:shadow-md transition-shadow">
                    <div className="relative group cursor-pointer" onClick={() => setPreview(p)}>
                      <img src={p.dataUrl} alt={p.caption || "Foto"} className="w-full h-64 object-cover" />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                    </div>
                    <CardContent className="p-4 grid gap-2">
                      <div className="text-sm opacity-70">{p.date ? formatDate(p.date) : "Data sconosciuta"}</div>
                      {p.caption && <div className="text-base">{p.caption}</div>}
                      <div className="flex justify-end">
                        <Button variant="destructive" size="sm" onClick={() => removePhoto(p.id)}>
                          <Trash2 className="h-4 w-4 mr-1" /> Elimina
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </main>

        {/* Lightbox */}
        <Dialog open={!!preview} onOpenChange={() => setPreview(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>{preview?.date ? formatDate(preview.date) : ""}</DialogTitle>
            </DialogHeader>
            {preview && (
              <div className="grid gap-3">
                <img src={preview.dataUrl} alt={preview.caption || "Foto"} className="w-full max-h-[70vh] object-contain rounded-xl" />
                {preview.caption && <p className="text-sm">{preview.caption}</p>}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Footer */}
        <footer className="py-8 text-center text-xs opacity-60">
          Fatto con ❤ da voi due · Tutto resta nel vostro browser (nessun server)
        </footer>
      </div>
    </TooltipProvider>
  );
}
