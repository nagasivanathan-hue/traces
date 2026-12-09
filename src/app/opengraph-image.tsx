import { siteConfig } from "@/config/site";
import { createTracesOgImage } from "@/lib/ogImage";

export const alt = `${siteConfig.name} 2027 — ${siteConfig.descriptor} at ${siteConfig.venue}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createTracesOgImage();
}
