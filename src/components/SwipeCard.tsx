"use client";

import { useCallback, useImperativeHandle, useRef, type PointerEvent, type Ref } from "react";
import type { MediaItem } from "@/types/media";
import { MovieCard } from "./MovieCard";

export type SwipeDirection = "left" | "right";

/** Imperative API, damit Buttons und Tastatur dieselbe Animation auslösen wie eine Geste. */
export type SwipeCardHandle = { swipe: (direction: SwipeDirection) => void };

/** Anteil der Kartenbreite, ab dem ein Loslassen als Swipe zählt. */
const DISTANCE_THRESHOLD = 0.3;
/** Schneller "Flick" zählt auch bei kurzer Strecke (px/ms). */
const VELOCITY_THRESHOLD = 0.55;
const MAX_ROTATION_DEG = 16;
const FLY_OUT_MS = 320;

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  lastX: number;
  lastT: number;
  velocityX: number;
};

type SwipeCardProps = {
  item: MediaItem;
  /** Nur die oberste Karte reagiert auf Gesten. */
  active: boolean;
  onSwiped: (item: MediaItem, direction: SwipeDirection) => void;
  preferredProviderIds?: number[];
  ref?: Ref<SwipeCardHandle>;
};

/**
 * Ziehbare Karte (Touch + Maus über Pointer Events).
 * Während des Ziehens wird die Transformation direkt ins DOM geschrieben –
 * ohne React-Render pro Bewegung, damit die Geste auch auf schwächeren Geräten flüssig bleibt.
 */
export function SwipeCard({ item, active, onSwiped, preferredProviderIds, ref }: SwipeCardProps) {
  const node = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState | null>(null);
  const leaving = useRef(false);

  /** Setzt Position, Rotation und die Deckkraft der LIKE/NOPE-Stempel. */
  const render = useCallback((dx: number, dy: number, transition?: string) => {
    const el = node.current;
    if (!el) return;
    const width = el.offsetWidth || 1;
    const rotation = Math.max(-1, Math.min(1, dx / width)) * MAX_ROTATION_DEG;
    const progress = Math.max(-1, Math.min(1, dx / (width * DISTANCE_THRESHOLD)));

    el.style.transition = transition ?? "none";
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rotation}deg)`;
    el.style.setProperty("--like", String(Math.max(0, progress)));
    el.style.setProperty("--nope", String(Math.max(0, -progress)));
  }, []);

  const flyOut = useCallback(
    (direction: SwipeDirection, dy = 0) => {
      const el = node.current;
      if (!el || leaving.current) return;
      leaving.current = true;
      drag.current = null;

      const sign = direction === "right" ? 1 : -1;
      const distance = (window.innerWidth / 2 + el.offsetWidth) * sign;
      render(distance, dy * 1.5, `transform ${FLY_OUT_MS}ms cubic-bezier(0.4, 0, 0.9, 0.6)`);
      el.style.setProperty(direction === "right" ? "--like" : "--nope", "1");

      window.setTimeout(() => onSwiped(item, direction), FLY_OUT_MS);
    },
    [item, onSwiped, render],
  );

  useImperativeHandle(ref, () => ({ swipe: (direction) => flyOut(direction) }), [flyOut]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!active || leaving.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      dx: 0,
      dy: 0,
      lastX: e.clientX,
      lastT: e.timeStamp,
      velocityX: 0,
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dt = Math.max(1, e.timeStamp - d.lastT);
    // geglättete Geschwindigkeit für die Flick-Erkennung
    d.velocityX = 0.7 * ((e.clientX - d.lastX) / dt) + 0.3 * d.velocityX;
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
    d.dx = e.clientX - d.startX;
    d.dy = (e.clientY - d.startY) * 0.4; // vertikal gedämpft
    render(d.dx, d.dy);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    const width = node.current?.offsetWidth ?? 1;
    const farEnough = Math.abs(d.dx) > width * DISTANCE_THRESHOLD;
    const flicked = Math.abs(d.velocityX) > VELOCITY_THRESHOLD && Math.abs(d.dx) > 30;

    if (farEnough || flicked) flyOut(d.dx > 0 ? "right" : "left", d.dy);
    else render(0, 0, "transform 420ms cubic-bezier(0.18, 1.25, 0.4, 1)"); // zurückfedern
  };

  const onPointerCancel = () => {
    if (!drag.current) return;
    drag.current = null;
    render(0, 0, "transform 300ms ease-out");
  };

  return (
    <div
      ref={node}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onPointerCancel}
      className={`absolute inset-0 touch-pan-y will-change-transform ${
        active ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"
      }`}
    >
      <MovieCard item={item} preferredProviderIds={preferredProviderIds} priority={active} />

      {/* Swipe-Feedback: Stempel + farbiger Rand, Deckkraft folgt der Zugstrecke */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-card ring-4 ring-like ring-inset"
        style={{ opacity: "var(--like, 0)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-card ring-4 ring-dislike ring-inset"
        style={{ opacity: "var(--nope, 0)" }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-16 left-5 -rotate-12 rounded-xl border-4 border-like bg-black/30 px-3 py-0.5 font-display text-4xl tracking-widest text-like backdrop-blur-sm"
        style={{ opacity: "var(--like, 0)" }}
      >
        LIKE
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute top-16 right-5 rotate-12 rounded-xl border-4 border-dislike bg-black/30 px-3 py-0.5 font-display text-4xl tracking-widest text-dislike backdrop-blur-sm"
        style={{ opacity: "var(--nope, 0)" }}
      >
        NOPE
      </span>
    </div>
  );
}
