import type { DrawingName } from "./drawings";

export type TripId = "castle" | "rocks" | "town";

type Trip = {
  id: TripId;
  path: string;
  /** Prefix of the page texts in i18n/ui.ts. */
  texts: "castlePage" | "mastale" | "townPage";
  drawing: DrawingName;
  sources: readonly { label: string; url: string }[];
};

/** Places with their own page, from the nearest to the farthest. */
export const TRIPS: readonly Trip[] = [
  {
    id: "castle",
    path: "/trips/zamek-nove-hrady",
    texts: "castlePage",
    drawing: "castle",
    sources: [
      { label: "Zámek Nové Hrady", url: "https://www.nove-hrady.cz/" },
      { label: "Kudy z nudy", url: "https://www.kudyznudy.cz/aktivity/na-zamku-v-novych-hradech-zabloudite-v-labyrintu-z" },
      { label: "VisitCzechia", url: "https://www.visitczechia.com/en-us/things-to-do/places/landmarks/chateaux/c-nove-hrady-chateau" },
    ],
  },
  {
    id: "rocks",
    path: "/trips/toulovcovy-mastale",
    texts: "mastale",
    drawing: "rocks",
    sources: [
      { label: "Mikroregion Maštale", url: "https://www.mastale.cz/cs/cyklistika-turistika" },
      { label: "Deník", url: "https://www.denik.cz/cestujeme-doma/toulovcovy-mastale.html" },
      { label: "Kudy z nudy", url: "https://www.kudyznudy.cz/aktivity/toulovcovy-mastale-za-prirodou-na-kole" },
    ],
  },
  {
    id: "town",
    path: "/trips/litomysl",
    texts: "townPage",
    drawing: "town",
    sources: [
      { label: "Státní zámek Litomyšl", url: "https://www.zamek-litomysl.cz/" },
      { label: "Portmoneum", url: "https://www.portmoneum.cz/" },
      { label: "Smetanova Litomyšl", url: "https://smetanovalitomysl.cz/" },
      { label: "Kudy z nudy", url: "https://www.kudyznudy.cz/ceska-nej/unesco/zamek-v-litomysli" },
    ],
  },
];

export const tripById = (id: TripId) => TRIPS.find((trip) => trip.id === id)!;
