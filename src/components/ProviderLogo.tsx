import Image from "next/image";
import { tmdbImage } from "@/lib/images";

type ProviderLogoProps = {
  name: string;
  logoPath: string | null;
  /** Kantenlänge in Pixeln. */
  size?: number;
  className?: string;
};

/** Offizielles Anbieter-Logo aus TMDB, mit Initialen als Fallback. */
export function ProviderLogo({ name, logoPath, size = 28, className = "" }: ProviderLogoProps) {
  const src = tmdbImage(logoPath, size > 45 ? "w92" : "w45");
  const style = { width: size, height: size };

  if (!src) {
    return (
      <span
        title={name}
        style={style}
        className={`flex items-center justify-center rounded-[28%] bg-surface-3 text-[0.6rem] font-bold text-muted ${className}`}
      >
        {name.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={name}
      title={name}
      width={size}
      height={size}
      style={style}
      unoptimized // Logos werden bereits in passender Größe (w45/w92) angefragt
      className={`rounded-[28%] object-cover ${className}`}
    />
  );
}
