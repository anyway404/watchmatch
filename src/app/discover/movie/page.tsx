import type { Metadata } from "next";
import { DiscoverView } from "@/components/DiscoverView";

export const metadata: Metadata = { title: "Filme entdecken" };

export default function DiscoverMoviePage() {
  return <DiscoverView mediaType="movie" />;
}
