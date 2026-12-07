import { readFileSync } from "node:fs";

const routeSource = readFileSync(new URL("../app/api/live/session/route.ts", import.meta.url), "utf8");
const clientSource = readFileSync(new URL("../components/concierge/CribbyConcierge.tsx", import.meta.url), "utf8");
const photoRouteSource = readFileSync(new URL("../app/api/live/listing-photos/route.ts", import.meta.url), "utf8");
const configuredBudget = Number(routeSource.match(/max_output_tokens:\s*(\d+)/)?.[1] ?? 0);

const fixtureListing = {
  id: "listing-1",
  name: "Three Bedroom Serviced Apartment in Lekki Phase 1",
  location: "Lekki Phase 1, Lagos",
  price: "₦250,000",
  price_basis: "per night",
  availability: "Check source",
  bedrooms: "3 bedrooms",
  bathrooms: "3 bathrooms",
  guests: "6 guests",
  rating: "4.8",
  description: "Spacious serviced apartment near Admiralty Way with pool, power and security.",
  amenities: ["Wi-Fi", "24/7 power", "Pool", "Security", "Parking", "Kitchen"],
  source_name: "Booking.com",
  source_url: "https://www.booking.com/hotel/ng/example-listing.html",
  photos: Array.from({ length: 6 }, (_, index) => `https://images.example.com/listing-1/room-${index + 1}.jpg`)
};

const eightResultPayload = JSON.stringify({
  query_summary: "Three-bedroom apartment in Lekki for two guests from 14 September for one night",
  listings: Array.from({ length: 8 }, (_, index) => ({
    ...fixtureListing,
    id: `listing-${index + 1}`,
    name: `${fixtureListing.name} ${index + 1}`
  }))
});

// Four characters per token is deliberately conservative and leaves another
// full payload of headroom for reasoning, search orchestration, and narration.
const fixtureTokens = Math.ceil(eightResultPayload.length / 4);
const requiredBudget = fixtureTokens * 2;
const requiredLifecycleMarkers = [
  "response.output_item.done",
  "response.item.create",
  "response.create",
  "response.incomplete"
];
const missingMarkers = requiredLifecycleMarkers.filter((marker) => !clientSource.includes(marker));
const requiredPhotoMarkers = ["photos: string[]", "ListingMedia", "photo_gallery_visible", "onError", "action === \"photos\""];
const missingPhotoMarkers = requiredPhotoMarkers.filter((marker) => !clientSource.includes(marker));
const routePhotoMarkers = ["maxItems: 6", 'required: ["id", "name", "location", "price", "price_basis", "availability", "bedrooms", "bathrooms", "guests", "rating", "description", "amenities", "source_name", "source_url", "photos"]'];
const missingRoutePhotoMarkers = routePhotoMarkers.filter((marker) => !routeSource.includes(marker));
const brittleImageFailureHandling = clientSource.includes('style.display = "none"');
const hasMetadataFallback = clientSource.includes('/api/live/listing-photos') && photoRouteSource.includes("extractPhotos") && photoRouteSource.includes("supportedListingHosts");
const requiredImageSearchMarkers = [
  'search_content_types: ["image", "text"]',
  "image_settings:",
  "source_website_url",
  "image_url"
];
const missingImageSearchMarkers = requiredImageSearchMarkers.filter((marker) => !routeSource.includes(marker));

if (configuredBudget < requiredBudget || missingMarkers.length || missingPhotoMarkers.length || missingRoutePhotoMarkers.length || brittleImageFailureHandling || !hasMetadataFallback || missingImageSearchMarkers.length) {
  console.error("Live search handoff check failed", {
    configuredBudget,
    requiredBudget,
    missingLifecycleMarkers: missingMarkers,
    missingPhotoMarkers,
    missingRoutePhotoMarkers,
    brittleImageFailureHandling,
    hasMetadataFallback,
    missingImageSearchMarkers
  });
  process.exit(1);
}

console.log("Live search handoff check passed", {
  configuredBudget,
  requiredBudget,
  lifecycleMarkers: requiredLifecycleMarkers.length,
  photoMarkers: requiredPhotoMarkers.length
});
