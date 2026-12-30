import type { Metadata } from "next";
import TripArticle, { tripMetadata } from "@/components/TripArticle";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return tripMetadata((await params).lang, "town");
}

export default async function LitomyslPage({ params }: Props) {
  return <TripArticle lang={(await params).lang} id="town" />;
}
