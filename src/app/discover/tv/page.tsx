import type { Metadata } from "next";
import { DiscoverView } from "@/components/DiscoverView";

export const metadata: Metadata = { title: "Serien entdecken" };

export default function DiscoverTvPage() {
  return <DiscoverView mediaType="tv" />;
}
