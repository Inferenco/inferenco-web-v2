// Store/web availability for Inferenco's media & everyday apps.
//
// Every URL here is a user-supplied, verified value — do not invent or
// "tidy" one. `ios: "coming-soon"` and `ios: null` are deliberate,
// asymmetric states: "coming-soon" marks a product with no App Store
// listing yet (rendered as a note, never a link), and Make My Image Fit
// has no iOS app at all (`null`), so neither state may ever render an
// apps.apple.com link.
//
// `web: null` is the third deliberate state: the product has no public web
// build, so the catalogue and the product page render no "Web" platform
// entry and no "Open web app" action for it.
export interface MediaProduct {
  readonly name: string;
  readonly android: string | null;
  /** App Store URL, the literal `"coming-soon"`, or `null` for "no iOS app". */
  readonly ios: string | null;
  readonly web: string | null;
  readonly legal?: { readonly privacy: string; readonly terms: string };
}

export const mediaProducts = {
  nemesis: {
    name: "Nemesis Go",
    android: "https://play.google.com/store/apps/details?id=com.inferenco.nemesisgo",
    ios: "https://apps.apple.com/app/nemesis-go/id6832446508",
    web: null,
    legal: {
      privacy: "/nemesis-go/privacy/",
      terms: "/nemesis-go/terms/",
    },
  },
  sound: {
    name: "Sound Flipper",
    android: "https://play.google.com/store/apps/details?id=com.soundflipper.app",
    ios: "https://apps.apple.com/app/sound-flipper/id6830835335",
    web: null,
  },
  resize: {
    name: "Image: Resize & Compress",
    android: "https://play.google.com/store/apps/details?id=com.inferenco.imagefit",
    ios: null,
    web: null,
  },
} as const satisfies Record<string, MediaProduct>;
