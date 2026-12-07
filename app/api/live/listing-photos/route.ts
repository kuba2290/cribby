import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const supportedListingHosts = [
  "airbnb.com",
  "booking.com",
  "hotels.ng",
  "nigeria-property-centre.com",
  "propertypro.ng",
  "privateproperty.com.ng",
  "expedia.com",
  "vrbo.com",
  "agoda.com",
  "trip.com"
];

function supportedUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    const hostname = url.hostname.toLowerCase();
    return supportedListingHosts.some((host) => hostname === host || hostname.endsWith(`.${host}`)) ? url : null;
  } catch {
    return null;
  }
}

function publicImageUrl(value: unknown, pageUrl: URL) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value, pageUrl);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

function collectStructuredImages(value: unknown, output: string[], pageUrl: URL) {
  if (!value || output.length >= 6) return;
  if (Array.isArray(value)) {
    value.forEach((item) => collectStructuredImages(item, output, pageUrl));
    return;
  }
  if (typeof value !== "object") return;
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    if (key === "image") {
      if (typeof nested === "string") output.push(publicImageUrl(nested, pageUrl));
      else if (Array.isArray(nested)) nested.forEach((item) => {
        if (typeof item === "string") output.push(publicImageUrl(item, pageUrl));
        else if (item && typeof item === "object") output.push(publicImageUrl((item as Record<string, unknown>).url, pageUrl));
      });
      else if (nested && typeof nested === "object") output.push(publicImageUrl((nested as Record<string, unknown>).url, pageUrl));
    } else {
      collectStructuredImages(nested, output, pageUrl);
    }
  }
}

function extractPhotos(html: string, pageUrl: URL) {
  const photos: string[] = [];
  for (const tag of html.match(/<meta\s[^>]*>/gi) ?? []) {
    const key = tag.match(/(?:property|name)=["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (!["og:image", "og:image:url", "twitter:image", "twitter:image:src"].includes(key || "")) continue;
    photos.push(publicImageUrl(tag.match(/content=["']([^"']+)["']/i)?.[1], pageUrl));
  }
  for (const match of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      collectStructuredImages(JSON.parse(match[1]), photos, pageUrl);
    } catch {
      // Invalid third-party metadata is ignored.
    }
  }
  return [...new Set(photos.filter(Boolean))].slice(0, 6);
}

export async function POST(request: NextRequest) {
  let body: { source_url?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ photos: [] }, { status: 400 });
  }
  const sourceUrl = supportedUrl(body.source_url);
  if (!sourceUrl) return NextResponse.json({ photos: [] }, { status: 400 });

  try {
    const response = await fetch(sourceUrl, {
      headers: { Accept: "text/html", "User-Agent": "CribbyBot/1.0 (+https://cribby.africa)" },
      redirect: "follow",
      signal: AbortSignal.timeout(6_000),
      cache: "no-store"
    });
    const finalUrl = supportedUrl(response.url);
    if (!response.ok || !finalUrl || !response.headers.get("content-type")?.includes("text/html")) {
      return NextResponse.json({ photos: [] });
    }
    const html = (await response.text()).slice(0, 1_500_000);
    return NextResponse.json(
      { photos: extractPhotos(html, finalUrl) },
      { headers: { "Cache-Control": "public, max-age=900, stale-while-revalidate=3600" } }
    );
  } catch {
    return NextResponse.json({ photos: [] });
  }
}
