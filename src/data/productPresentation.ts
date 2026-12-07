import { mediaProducts } from "./mediaProducts";

export const cataloguePath = "/games-and-apps/";

export const productKeys = ["nemesis", "sound", "resize"] as const;
export type ProductKey = (typeof productKeys)[number];

type Screenshot = {
  file: string;
  small?: { file: string; width: number };
  width: number;
  height: number;
};

type ProductPresentation = {
  name: string;
  path: string;
  anchor: string;
  slug: string;
  cover: Screenshot;
  details: Screenshot[];
};

export const productPresentation = {
  nemesis: {
    name: mediaProducts.nemesis.name,
    path: cataloguePath + "nemesis-go/",
    anchor: "nemesis-go",
    slug: "nemesis-go",
    cover: { file: "nemesis-match.webp", small: { file: "nemesis-match-small.webp", width: 384 }, width: 640, height: 1219 },
    details: [{ file: "nemesis-gameplay.webp", width: 640, height: 1290 }],
  },
  sound: {
    name: mediaProducts.sound.name,
    path: cataloguePath + "sound-flipper/",
    anchor: "sound-flipper",
    slug: "sound-flipper",
    cover: { file: "sound-convert.webp", small: { file: "sound-convert-small.webp", width: 396 }, width: 648, height: 1152 },
    details: [{ file: "sound-edit.webp", width: 648, height: 1152 }],
  },
  resize: {
    name: mediaProducts.resize.name,
    path: cataloguePath + "resize-and-compress/",
    anchor: "image-fit",
    slug: "resize-and-compress",
    cover: { file: "resize-home.webp", small: { file: "resize-home-small.webp", width: 396 }, width: 648, height: 1152 },
    details: [
      { file: "resize-workspace.webp", width: 648, height: 1152 },
      { file: "resize-inspection.webp", width: 648, height: 1152 },
    ],
  },
} satisfies Record<ProductKey, ProductPresentation>;

export function productIcon(slug: string) {
  return `/img/app-icons/${slug}.webp`;
}

export function pageFavicon(path: string | null) {
  const product = Object.values(productPresentation).find((entry) => entry.path === path);
  return product ? productIcon(product.slug) : "/favicon.ico";
}
