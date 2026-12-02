"use client";

import { Play } from "lucide-react";
import { useState } from "react";

/** Saca el id de un enlace de YouTube (watch, youtu.be o shorts). */
export function youTubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/,
  );
  return m ? m[1]! : null;
}

/**
 * Video del ejercicio para los pocos que no tienen animación ni las dos
 * fotos. No carga YouTube hasta que la persona lo pide: primero la miniatura
 * con un botón; al tocarlo, el reproductor sin cookies (youtube-nocookie)
 * empieza solo y sin sonido.
 */
export function ExerciseVideo({
  url,
  title,
  className,
}: {
  url: string;
  title: string;
  className?: string;
}) {
  const id = youTubeId(url);
  const [playing, setPlaying] = useState(false);
  if (!id) return null;
  return (
    <div className={`pc-xvideo ${className ?? ""}`}>
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1`}
          title={`Video: ${title}`}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          className="pc-xvideo-poster"
          onClick={() => setPlaying(true)}
          aria-label={`Ver el video de ${title}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- miniatura de YouTube */}
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" />
          <span className="pc-xvideo-play" aria-hidden="true">
            <Play size={22} fill="currentColor" />
          </span>
          <span className="pc-xvideo-label">Ver cómo se hace</span>
        </button>
      )}
    </div>
  );
}
