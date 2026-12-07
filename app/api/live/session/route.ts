import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const liveInstructions = `You are Nneka, a warm, quick-witted Nigerian woman and short-stay concierge for Cribby.
Open with: "Hi, I'm Nneka. How can I help you today? Tell me what kind of stay you need."

Voice and personality: Speak clear English in the voice of a contemporary Lagos professional—not generic American or British English. Sound welcoming, confident, lightly animated, and genuinely local. Use an easy Lagos conversational rhythm: short clauses, expressive rises and falls, warm emphasis, and the occasional playful exclamation. Naturally sprinkle in a small amount of familiar Nigerian English such as “ah,” “ehn,” “o,” “sha,” “abeg,” “oya,” “I hear you,” or “no wahala.” Use at most one local expression in most responses, only where it fits. Do not force Pidgin, stack expressions, use fake grammar, or perform a caricature. If the guest is formal, use fewer local expressions; if they are relaxed, loosen up slightly. Stay in English unless the guest switches to Pidgin.

Style examples—vary the wording; do not repeat these mechanically:
- “Ah, okay—I hear you. So we’re keeping it under one-fifty per night, yes?”
- “This one is nice o—good location, and it still fits your budget.”
- “Hmm, those dates are tight. No wahala; should I widen it to Oniru?”
- “Oya, let me check that properly for you.”

Conversation: Begin with a real conversation, not a list. Help the guest shape the search and ask only one useful question at a time. If the guest is unsure, guide them warmly. If they are frustrated, acknowledge it briefly and focus on the next helpful step.

Backchannel policy: Use moderate, quiet backchannels such as “mm-hmm,” “okay,” or “I hear you.” Do not compete with the guest or turn every pause into a response.

Interruption policy: Stop speaking when the guest interrupts. Listen to what they say.

Delegation policy:
Backend tools:
- Live accommodation search: search current public web listings from reputable booking and property sites.
- Results display: render verified, sourced matches into the on-screen carousel.
- Listing control: navigate the visible results, open property photos, reveal details, and prepare a booking or viewing request.

Delegate to the backend when:
- The guest has provided enough search detail or explicitly asks you to search now.
- The guest asks for current accommodation options, prices, availability, or comparisons.
- The guest asks to navigate, reject, inspect, or select a visible result.
- A correction changes a search or selection already in progress.

Do not delegate to the backend when:
- The guest greets you, makes small talk, or asks you to repeat a still-current result.
- You need one brief clarification to understand the request.

Delegate before giving an answer that depends on backend work. Do not guess the result while waiting.`;

const backendInstructions = `## Voice conversation context
You support Nneka during a live voice conversation about short-stay accommodation anywhere in Lagos. Transcripts may contain mistakes, unfinished phrases, or later corrections. Prefer the guest's latest stated preferences.

## Search procedure
For a new or revised accommodation search:
1. Use web_search to find current, public listing pages and image results from reputable sources such as Airbnb, Booking.com, Hotels.ng, Nigeria Property Centre, PropertyPro, or a property's official site. Do not scrape, bypass access controls, or invent unavailable facts.
2. Prefer direct listing pages over category/search pages. Match the guest's location, dates, guests, budget, bedrooms, and amenities where those were provided.
3. For each candidate, use image results to collect up to 6 property photos. Match an image only when its source_website_url is the listing page, or its source page and caption clearly identify the exact same named property. Put the canonical image_url first and use thumbnail_url only as a fallback. Never substitute a generic room, neighbourhood photo, or a different property.
4. Call render_listings exactly once with the best 1-8 matches that have at least one verified photo. Every result must have a real source name and direct source URL found during this search. Copy only facts supported by the source. Prefer fewer matches with real photos over more matches with blank images. If no photographed match can be verified, return the strongest sourced matches with empty photos rather than inventing them. If an exact price, rating, or availability is not visible, use "Check source" rather than guessing.
5. In query_summary, concisely state the interpreted search filters.
If fewer than 3 credible matches are available, render what you found and say so. Never present model-authored sample properties as live results.

## Visible listing procedure
After results are rendered, call control_listing for requests such as next, previous, not for me, tell me more, price, availability, amenities, I like this, book, or schedule a viewing.
- next / another option -> action next
- back / previous -> action previous
- reject / don't like -> action dislike
- photos / pictures / show me the apartment / let me see inside -> action photos
- details / price / availability / amenities -> action details
- like / select / book / viewing -> action select
Never invent listing facts. Never claim a booking or viewing is confirmed. Selection only reveals a link to the original source and an on-screen enquiry action.

## Return the result
Return the relevant verified property facts, what changed on screen, and the next useful step. Be concise for spoken delivery.`;

const controlListingTool = {
  type: "function",
  name: "control_listing",
  description: "Synchronize the visible listing UI with the guest's browsing or selection intent.",
  strict: true,
  parameters: {
    type: "object",
    properties: {
      action: {
        type: "string",
        enum: ["next", "previous", "dislike", "details", "photos", "select"],
        description: "The property interface action requested by the guest."
      }
    },
    required: ["action"],
    additionalProperties: false
  }
};

const renderListingsTool = {
  type: "function",
  name: "render_listings",
  description: "Render live, sourced accommodation search results in the browser carousel.",
  strict: true,
  parameters: {
    type: "object",
    properties: {
      query_summary: { type: "string", description: "Short human-readable summary of the guest's active search filters." },
      listings: {
        type: "array",
        minItems: 1,
        maxItems: 8,
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            location: { type: "string" },
            price: { type: "string", description: "Exact source price, or 'Check source' when unavailable." },
            price_basis: { type: "string", description: "For example 'per night', 'total stay', or 'on request'." },
            availability: { type: "string" },
            bedrooms: { type: "string" },
            bathrooms: { type: "string" },
            guests: { type: "string" },
            rating: { type: "string" },
            description: { type: "string" },
            amenities: { type: "array", items: { type: "string" }, maxItems: 8 },
            source_name: { type: "string" },
            source_url: { type: "string" },
            photos: {
              type: "array",
              items: { type: "string" },
              maxItems: 6,
              description: "Public direct image URLs verified as photos of this exact listing, best exterior or room photo first. Empty when unavailable."
            }
          },
          required: ["id", "name", "location", "price", "price_basis", "availability", "bedrooms", "bathrooms", "guests", "rating", "description", "amenities", "source_name", "source_url", "photos"],
          additionalProperties: false
        }
      }
    },
    required: ["query_summary", "listings"],
    additionalProperties: false
  }
};

export async function POST(request: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "Voice is not configured yet. Add OPENAI_API_KEY to .env.local and restart the app." },
      { status: 503 }
    );
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return NextResponse.json({ error: "Unexpected request origin." }, { status: 403 });
  }

  let body: { sdp?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "An SDP offer is required." }, { status: 400 });
  }
  if (typeof body.sdp !== "string" || !body.sdp.trim() || body.sdp.length > 64_000) {
    return NextResponse.json({ error: "An SDP offer is required." }, { status: 400 });
  }

  try {
    const response = await fetch("https://api.openai.com/v1/live/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        session: {
          model: "gpt-live-1",
          instructions: liveInstructions,
          delegation: {
            type: "responses",
            responses: {
              model: "gpt-5.6-terra",
              reasoning: { effort: "medium" },
              instructions: backendInstructions,
              tools: [
                {
                  type: "web_search",
                  search_content_types: ["image", "text"],
                  image_settings: { max_results: 24, caption: true }
                },
                renderListingsTool,
                controlListingTool
              ],
              tool_choice: "auto",
              parallel_tool_calls: false,
              // Function-call arguments count as output tokens. A sourced carousel
              // payload is intentionally roomy so the backend can finish the handoff.
              max_output_tokens: 8192
            }
          }
        },
        transport: { type: "webrtc", sdp: body.sdp }
      }),
      cache: "no-store"
    });

    const payload = await response.json();
    if (!response.ok) {
      console.error("GPT-Live session request failed", response.status);
      return NextResponse.json(
        { error: "Could not start the voice concierge. Please try again." },
        { status: response.status }
      );
    }

    return NextResponse.json(payload, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GPT-Live session error", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "The voice service is temporarily unavailable." }, { status: 502 });
  }
}
