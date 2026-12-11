export type MascotVariant =
  | "full"
  | "head"
  | "turn-front"
  | "turn-34"
  | "turn-back"
  | "expr-1"
  | "expr-2"
  | "expr-3"
  | "expr-4"
  | "expr-5"
  | "expr-6"
  | "icon-outline"
  | "icon-cream-maroon"
  | "icon-tile";

export interface MascotAssetSpec {
  variant: MascotVariant;
  src: string;
  width: number;
  height: number;
  /** True only after the owner supplies the transparent cutout / SVG asset under /public/mascot/. */
  available: boolean;
  caption: string;
  mood: "proud" | "champion" | "cheer" | "faded" | "alert" | "warm";
}

// 1x1 warm night PNG data URI used as blur placeholder while owner WebPs decode
export const MASCOT_BLUR_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkqAcAAIUAgUW0RjgAAAAASUVORK5CYII=";

export const mascotConfig = {
  /** TODO(owner): confirm official lion mascot name */
  name: null as string | null,
  alt: "TRACES lion mascot",
  maxFirstLoadBytes: 250_000,
  wordmarkLion: {
    src: "/brand/traces-wordmark-lion.png",
    width: 1024,
    height: 360,
    /** TODO(owner): flip to true once /public/brand/traces-wordmark-lion.png (transparent, <=250KB) is supplied */
    available: false,
  },
  intro: {
    sceneSrc: "/intro/scene.webp",
    sceneAvailable: false,
    lionThroneSrc: "/intro/lion-throne.webp",
    lionThroneAvailable: false,
  },
  variants: {
    full: {
      variant: "full",
      src: "/mascot/full.webp",
      width: 640,
      height: 880,
      available: false,
      caption: "Standing arms-crossed pose",
      mood: "proud",
    },
    head: {
      variant: "head",
      src: "/mascot/head.webp",
      width: 480,
      height: 480,
      available: false,
      caption: "Amber-maned lion head crest",
      mood: "proud",
    },
    "turn-front": {
      variant: "turn-front",
      src: "/mascot/turn-front.webp",
      width: 560,
      height: 880,
      available: false,
      caption: "Front turnaround",
      mood: "proud",
    },
    "turn-34": {
      variant: "turn-34",
      src: "/mascot/turn-34.webp",
      width: 560,
      height: 880,
      available: false,
      caption: "Three-quarter turnaround",
      mood: "proud",
    },
    "turn-back": {
      variant: "turn-back",
      src: "/mascot/turn-back.webp",
      width: 560,
      height: 880,
      available: false,
      caption: "Back turnaround with gold hem flame-swirl",
      mood: "proud",
    },
    "expr-1": {
      variant: "expr-1",
      src: "/mascot/expr-1.webp",
      width: 400,
      height: 400,
      available: false,
      caption: "Calm confident gaze",
      mood: "proud",
    },
    "expr-2": {
      variant: "expr-2",
      src: "/mascot/expr-2.webp",
      width: 400,
      height: 400,
      available: false,
      caption: "Champion grin",
      mood: "champion",
    },
    "expr-3": {
      variant: "expr-3",
      src: "/mascot/expr-3.webp",
      width: 400,
      height: 400,
      available: false,
      caption: "Celebration cheer",
      mood: "cheer",
    },
    "expr-4": {
      variant: "expr-4",
      src: "/mascot/expr-4.webp",
      width: 400,
      height: 400,
      available: false,
      caption: "Faded trace / puzzling moment",
      mood: "faded",
    },
    "expr-5": {
      variant: "expr-5",
      src: "/mascot/expr-5.webp",
      width: 400,
      height: 400,
      available: false,
      caption: "Alert watchful check",
      mood: "alert",
    },
    "expr-6": {
      variant: "expr-6",
      src: "/mascot/expr-6.webp",
      width: 400,
      height: 400,
      available: false,
      caption: "Warm welcoming smile",
      mood: "warm",
    },
    "icon-outline": {
      variant: "icon-outline",
      src: "/mascot/icon-outline.svg",
      width: 256,
      height: 256,
      available: false,
      caption: "Flat line-art lion icon",
      mood: "proud",
    },
    "icon-cream-maroon": {
      variant: "icon-cream-maroon",
      src: "/mascot/icon-cream-maroon.svg",
      width: 256,
      height: 256,
      available: false,
      caption: "Cream-on-maroon lion badge",
      mood: "proud",
    },
    "icon-tile": {
      variant: "icon-tile",
      src: "/mascot/icon-tile.svg",
      width: 256,
      height: 256,
      available: false,
      caption: "Rounded maroon-gold app tile",
      mood: "proud",
    },
  } satisfies Record<MascotVariant, MascotAssetSpec>,
} as const;

export function getMascotVariantSpec(variant: MascotVariant): MascotAssetSpec {
  return mascotConfig.variants[variant];
}
