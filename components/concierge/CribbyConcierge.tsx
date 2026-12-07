"use client";

import {
  ArrowLeft,
  ArrowRight,
  Bath,
  BedDouble,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Home,
  MapPin,
  Mic,
  MicOff,
  Images,
  Search,
  Send,
  Sparkles,
  Users,
  Wifi,
  X
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

type VoiceState = "idle" | "connecting" | "listening" | "thinking" | "speaking" | "error";
type ListingAction = "next" | "previous" | "dislike" | "details" | "photos" | "select";
type AppView = "conversation" | "searching" | "results";

type SearchListing = {
  id: string;
  name: string;
  location: string;
  price: string;
  price_basis: string;
  availability: string;
  bedrooms: string;
  bathrooms: string;
  guests: string;
  rating: string;
  description: string;
  amenities: string[];
  source_name: string;
  source_url: string;
  photos: string[];
};

type RawSearchListing = Partial<SearchListing> & { image_url?: string };

type ConversationMessage = {
  id: string;
  role: "guest" | "nneka";
  text: string;
};

const starterIdeas = [
  "A quiet 2-bed in Ikoyi",
  "Beachfront in Oniru this weekend",
  "Something under ₦150k in Lekki"
];

const statusCopy: Record<VoiceState, string> = {
  idle: "Start a conversation",
  connecting: "Connecting…",
  listening: "Nneka is listening",
  thinking: "Searching and thinking…",
  speaking: "Nneka is speaking",
  error: "Tap to reconnect"
};

function validPublicUrl(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

function normalizeListing(value: RawSearchListing, position: number): SearchListing | null {
  const sourceUrl = validPublicUrl(value.source_url);
  if (!sourceUrl || !value.name || !value.location) return null;
  const photos = [...new Set([
    ...(Array.isArray(value.photos) ? value.photos : []),
    value.image_url
  ].map(validPublicUrl).filter(Boolean))].slice(0, 6);
  return {
    id: value.id || `result-${position}`,
    name: value.name,
    location: value.location,
    price: value.price || "Check source",
    price_basis: value.price_basis || "",
    availability: value.availability || "Check source",
    bedrooms: value.bedrooms || "Not stated",
    bathrooms: value.bathrooms || "Not stated",
    guests: value.guests || "Not stated",
    rating: value.rating || "Not rated",
    description: value.description || "Open the original listing for full details.",
    amenities: Array.isArray(value.amenities) ? value.amenities.filter(Boolean).slice(0, 8) : [],
    source_name: value.source_name || new URL(sourceUrl).hostname.replace(/^www\./, ""),
    source_url: sourceUrl,
    photos
  };
}

function ListingMedia({ listing, gallery = false, onOpen }: { listing: SearchListing; gallery?: boolean; onOpen?: () => void }) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [failedPhotos, setFailedPhotos] = useState<number[]>([]);
  const [discoveredPhotos, setDiscoveredPhotos] = useState<string[]>([]);

  const allPhotos = [...new Set([...listing.photos, ...discoveredPhotos])];

  useEffect(() => {
    setPhotoIndex(0);
    setFailedPhotos([]);
    setDiscoveredPhotos([]);
    const controller = new AbortController();
    if (listing.photos.length < 2) {
      void fetch("/api/live/listing-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source_url: listing.source_url }),
        signal: controller.signal
      }).then(async (response) => response.ok ? response.json() : null)
        .then((payload) => {
          if (Array.isArray(payload?.photos)) setDiscoveredPhotos(payload.photos.map(validPublicUrl).filter(Boolean).slice(0, 6));
        })
        .catch(() => undefined);
    }
    return () => controller.abort();
  }, [listing.id]);

  const available = allPhotos
    .map((url, index) => ({ url, index }))
    .filter(({ index }) => !failedPhotos.includes(index));
  const current = available.find(({ index }) => index === photoIndex) ?? available[0];

  const movePhoto = (direction: number) => {
    if (available.length < 2) return;
    const position = Math.max(0, available.findIndex(({ index }) => index === current?.index));
    setPhotoIndex(available[(position + direction + available.length) % available.length].index);
  };

  return (
    <div className={`result-image ${gallery ? "gallery-media" : ""}`}>
      {current ? (
        <img
          key={current.url}
          src={current.url}
          alt={`${listing.name}, photo ${current.index + 1}`}
          referrerPolicy="no-referrer"
          onClick={onOpen}
          onError={() => setFailedPhotos((failed) => failed.includes(current.index) ? failed : [...failed, current.index])}
        />
      ) : (
        <div className="image-fallback"><Home size={30} /><span>Photos available on the original listing</span></div>
      )}
      {!gallery && <span className="source-badge">From {listing.source_name}</span>}
      {available.length > 1 && (
        <div className="photo-controls">
          <button onClick={(event) => { event.stopPropagation(); movePhoto(-1); }} aria-label="Previous property photo"><ChevronLeft size={18} /></button>
          <span>{(current?.index ?? 0) + 1} / {allPhotos.length}</span>
          <button onClick={(event) => { event.stopPropagation(); movePhoto(1); }} aria-label="Next property photo"><ChevronRight size={18} /></button>
        </div>
      )}
      {!gallery && onOpen && available.length > 0 && (
        <button className="open-photos" onClick={(event) => { event.stopPropagation(); onOpen(); }}><Images size={14} /> {allPhotos.length > 1 ? `View ${allPhotos.length} photos` : "View photo"}</button>
      )}
      {gallery && allPhotos.length > 1 && (
        <div className="photo-thumbnails">
          {allPhotos.map((photo, index) => !failedPhotos.includes(index) && (
            <button key={photo} className={current?.index === index ? "is-active" : ""} onClick={() => setPhotoIndex(index)} aria-label={`Open photo ${index + 1}`}>
              <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setFailedPhotos((failed) => failed.includes(index) ? failed : [...failed, index])} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function CribbyConcierge() {
  const [view, setView] = useState<AppView>("conversation");
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [liveCaption, setLiveCaption] = useState("");
  const [typedInput, setTypedInput] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [results, setResults] = useState<SearchListing[]>([]);
  const [querySummary, setQuerySummary] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [selected, setSelected] = useState(false);

  const activeIndexRef = useRef(0);
  const resultsRef = useRef<SearchListing[]>([]);
  const viewRef = useRef<AppView>("conversation");
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<RTCDataChannel | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inputTranscriptRef = useRef("");
  const outputTranscriptRef = useRef("");
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const continuedDelegationsRef = useRef(new Set<string>());

  const activeListing = results[activeIndex] ?? null;
  activeIndexRef.current = activeIndex;
  resultsRef.current = results;
  viewRef.current = view;

  const addMessage = useCallback((role: ConversationMessage["role"], text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setMessages((current) => [...current.slice(-7), { id: `${role}-${Date.now()}-${Math.random()}`, role, text: clean }]);
  }, []);

  const sendEvent = useCallback((event: Record<string, unknown>) => {
    if (channelRef.current?.readyState === "open") channelRef.current.send(JSON.stringify(event));
  }, []);

  const sendUiContext = useCallback((content: string) => {
    sendEvent({
      type: "session.thinking.append",
      event_id: `ui_context_${Date.now()}`,
      delegation_id: null,
      content
    });
  }, [sendEvent]);

  const moveTo = useCallback((requestedIndex: number, reason: string) => {
    const currentResults = resultsRef.current;
    if (!currentResults.length) return null;
    const nextIndex = (requestedIndex + currentResults.length) % currentResults.length;
    activeIndexRef.current = nextIndex;
    setActiveIndex(nextIndex);
    setDetailsOpen(false);
    setGalleryOpen(false);
    setSelected(false);
    const next = currentResults[nextIndex];
    sendUiContext(`${reason} The visible result is now ${next.name} in ${next.location}, sourced from ${next.source_name}. No booking has been made.`);
    return next;
  }, [sendUiContext]);

  const listingResult = useCallback((listing: SearchListing | null, action: ListingAction) => ({
    success: Boolean(listing),
    action,
    visible_property: listing ? {
      name: listing.name,
      location: listing.location,
      price: `${listing.price} ${listing.price_basis}`.trim(),
      availability: listing.availability,
      bedrooms: listing.bedrooms,
      bathrooms: listing.bathrooms,
      guests: listing.guests,
      rating: listing.rating,
      amenities: listing.amenities,
      source: listing.source_name,
      source_url: listing.source_url
    } : null,
    ui_state: action === "select" ? "selection_actions_visible" : action === "details" ? "details_visible" : action === "photos" ? "photo_gallery_visible" : "result_visible",
    booking_status: "not_requested"
  }), []);

  const performListingAction = useCallback((action: ListingAction) => {
    let visible: SearchListing | null = resultsRef.current[activeIndexRef.current] ?? null;
    if (action === "next" || action === "dislike") {
      visible = moveTo(activeIndexRef.current + 1, action === "dislike" ? "The guest rejected the previous result." : "The guest moved to the next result.");
    } else if (action === "previous") {
      visible = moveTo(activeIndexRef.current - 1, "The guest moved to the previous result.");
    } else if (action === "details") {
      setDetailsOpen(true);
      setGalleryOpen(false);
      setSelected(false);
    } else if (action === "photos") {
      setDetailsOpen(false);
      setGalleryOpen(true);
      setSelected(false);
    } else if (action === "select") {
      setDetailsOpen(true);
      setSelected(true);
    }
    return listingResult(visible, action);
  }, [listingResult, moveTo]);

  const returnToolResult = useCallback((callId: string, output: Record<string, unknown>) => {
    sendEvent({
      type: "response.item.create",
      event_id: `tool_result_${Date.now()}`,
      item: { type: "function_call_output", call_id: callId, output: JSON.stringify(output) }
    });
    sendEvent({ type: "response.create", event_id: `continue_${Date.now()}` });
  }, [sendEvent]);

  const handleFunctionCall = useCallback((item: { name?: string; arguments?: string; call_id?: string }) => {
    if (!item.name || !item.call_id) return;
    let args: Record<string, any> = {};
    try {
      args = JSON.parse(item.arguments || "{}");
    } catch {
      returnToolResult(item.call_id, { success: false, error: "Invalid tool arguments." });
      return;
    }

    if (item.name === "render_listings") {
      const normalized = (Array.isArray(args.listings) ? args.listings : [])
        .map((candidate: RawSearchListing, position: number) => normalizeListing(candidate, position))
        .filter((candidate: SearchListing | null): candidate is SearchListing => Boolean(candidate));

      if (!normalized.length) {
        setView("conversation");
        viewRef.current = "conversation";
        returnToolResult(item.call_id, { success: false, error: "No sourced listing URLs were returned. Search again or ask for a broader area." });
        return;
      }

      resultsRef.current = normalized;
      activeIndexRef.current = 0;
      setResults(normalized);
      setActiveIndex(0);
      setQuerySummary(typeof args.query_summary === "string" ? args.query_summary : "Your Lagos stay search");
      setDetailsOpen(false);
      setGalleryOpen(false);
      setSelected(false);
      setView("results");
      viewRef.current = "results";
      returnToolResult(item.call_id, {
        success: true,
        rendered_count: normalized.length,
        query_summary: args.query_summary,
        visible_property: listingResult(normalized[0], "details").visible_property,
        instruction: "Tell the guest the sourced matches are now visible and invite them to say next or tell me more."
      });
    } else if (item.name === "control_listing") {
      const allowed: ListingAction[] = ["next", "previous", "dislike", "details", "photos", "select"];
      const action = allowed.includes(args.action) ? args.action : "details";
      returnToolResult(item.call_id, performListingAction(action));
    }
  }, [listingResult, performListingAction, returnToolResult]);

  const handleLiveEvent = useCallback((event: Record<string, any>) => {
    if (event.type === "session.started") {
      setVoiceState("listening");
      sendEvent({
        type: "session.instructions.append",
        event_id: `welcome_${Date.now()}`,
        delegation_id: null,
        content: "Speak first now in clear, contemporary Nigerian English with a warm Lagos cadence. Say exactly: ‘Hi, I'm Nneka. How can I help you today? Tell me what kind of stay you need.’ Then listen."
      });
    } else if (event.type === "session.input_transcript.delta") {
      inputTranscriptRef.current += event.delta ?? "";
      setLiveCaption(inputTranscriptRef.current);
      setVoiceState("listening");
    } else if (event.type === "session.input_transcript.done") {
      const completed = event.transcript || inputTranscriptRef.current;
      addMessage("guest", completed);
      inputTranscriptRef.current = "";
      setLiveCaption("");
    } else if (event.type === "session.output_transcript.delta") {
      outputTranscriptRef.current += event.delta ?? "";
      setLiveCaption(outputTranscriptRef.current);
      setVoiceState("speaking");
    } else if (event.type === "session.output_transcript.done") {
      const completed = event.transcript || outputTranscriptRef.current;
      addMessage("nneka", completed);
      outputTranscriptRef.current = "";
      setLiveCaption("");
      setVoiceState("listening");
      if (viewRef.current === "searching" && !resultsRef.current.length) {
        setView("conversation");
        viewRef.current = "conversation";
      }
    } else if (event.type === "session.delegation.created") {
      setVoiceState("thinking");
      if (viewRef.current === "conversation") setView("searching");
    } else if (event.type === "response.event") {
      const nested = event.event;
      if (nested?.type === "response.output_item.done" && nested.item?.type === "function_call") {
        handleFunctionCall(nested.item);
      } else if (
        nested?.type === "response.incomplete" ||
        (nested?.type === "response.completed" && nested.response?.status === "incomplete")
      ) {
        const delegationId = String(event.delegation_id || nested.response?.id || "active");
        if (!continuedDelegationsRef.current.has(delegationId)) {
          continuedDelegationsRef.current.add(delegationId);
          setVoiceState("thinking");
          sendEvent({ type: "response.create", event_id: `continue_incomplete_${Date.now()}` });
        } else {
          setView("conversation");
          viewRef.current = "conversation";
          setVoiceState("listening");
          setErrorMessage("That search did not finish. Please say “search again” or broaden the area.");
        }
      } else if (nested?.type === "response.failed") {
        setView("conversation");
        viewRef.current = "conversation";
        setVoiceState("listening");
        setErrorMessage("I couldn’t complete that property search. Please try again or broaden the area.");
      }
    } else if (event.type === "session.closed") {
      cleanupTransport();
      setVoiceState("idle");
    } else if (event.type === "error") {
      const message = event.error?.message || "The voice session hit a snag.";
      const recoverableHandoff = /responses handoff incomplete/i.test(message) || event.error?.code === "responses_handoff_incomplete";
      if (recoverableHandoff) {
        setView("conversation");
        viewRef.current = "conversation";
        setVoiceState("listening");
        setErrorMessage("That search ran out of room before the results arrived. Please say “search again”.");
        sendEvent({
          type: "session.commentary.append",
          event_id: `search_recovery_${Date.now()}`,
          delegation_id: null,
          content: "The property search did not complete. Briefly apologize, ask the guest to say search again, and keep listening."
        });
      } else {
        setErrorMessage(message);
        setVoiceState("error");
        if (!resultsRef.current.length) setView("conversation");
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addMessage, handleFunctionCall, sendEvent]);

  const cleanupTransport = useCallback(() => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    channelRef.current?.close();
    channelRef.current = null;
    peerRef.current?.close();
    peerRef.current = null;
    if (audioRef.current) audioRef.current.srcObject = null;
  }, []);

  const disconnectVoice = useCallback(() => {
    if (channelRef.current?.readyState === "open") {
      sendEvent({ type: "session.close", event_id: `close_${Date.now()}` });
      closeTimerRef.current = setTimeout(cleanupTransport, 1800);
    } else cleanupTransport();
    setVoiceState("idle");
    setLiveCaption("");
  }, [cleanupTransport, sendEvent]);

  const waitForIce = useCallback(async (peer: RTCPeerConnection) => {
    if (peer.iceGatheringState === "complete") return;
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Timed out while preparing the connection.")), 10_000);
      const onChange = () => {
        if (peer.iceGatheringState !== "complete") return;
        clearTimeout(timeout);
        peer.removeEventListener("icegatheringstatechange", onChange);
        resolve();
      };
      peer.addEventListener("icegatheringstatechange", onChange);
      onChange();
    });
  }, []);

  const connectVoice = useCallback(async () => {
    setVoiceState("connecting");
    setErrorMessage("");
    try {
      const peer = new RTCPeerConnection();
      peerRef.current = peer;
      const audio = new Audio();
      audio.autoplay = true;
      audioRef.current = audio;
      peer.addEventListener("track", (event) => {
        audio.srcObject = event.streams[0] ?? new MediaStream([event.track]);
        void audio.play();
      });
      peer.addEventListener("connectionstatechange", () => {
        if (peer.connectionState === "failed" || peer.connectionState === "disconnected") {
          cleanupTransport();
          setErrorMessage("The connection ended. Tap the orb to reconnect.");
          setVoiceState("error");
        }
      });

      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      streamRef.current = stream;
      stream.getAudioTracks().forEach((track) => peer.addTrack(track, stream));

      const channel = peer.createDataChannel("oai-events");
      channelRef.current = channel;
      channel.addEventListener("message", ({ data }) => handleLiveEvent(JSON.parse(data)));
      channel.addEventListener("open", () => setVoiceState("connecting"));

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      await waitForIce(peer);
      const sdp = peer.localDescription?.sdp;
      if (!sdp) throw new Error("Could not prepare the voice connection.");

      const response = await fetch("/api/live/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sdp })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not start Nneka.");
      if (!result.transport?.sdp) throw new Error("The voice service returned an incomplete connection.");
      await peer.setRemoteDescription({ type: "answer", sdp: result.transport.sdp });
    } catch (error) {
      cleanupTransport();
      setErrorMessage(error instanceof Error ? error.message : "Voice is unavailable right now.");
      setVoiceState("error");
    }
  }, [cleanupTransport, handleLiveEvent, sendEvent, waitForIce]);

  const toggleVoice = useCallback(() => {
    if (["listening", "thinking", "speaking", "connecting"].includes(voiceState)) disconnectVoice();
    else void connectVoice();
  }, [connectVoice, disconnectVoice, voiceState]);

  const submitTyped = useCallback((event: FormEvent) => {
    event.preventDefault();
    const text = typedInput.trim();
    if (!text || channelRef.current?.readyState !== "open") return;
    addMessage("guest", text);
    setTypedInput("");
    setVoiceState("thinking");
    sendEvent({
      type: "response.item.create",
      event_id: `typed_${Date.now()}`,
      item: { type: "message", role: "user", content: [{ type: "input_text", text }] }
    });
    sendEvent({ type: "response.create", event_id: `typed_response_${Date.now()}` });
  }, [addMessage, sendEvent, typedInput]);

  const visibleCards = useMemo(() => {
    if (!results.length) return [];
    const offsets = results.length === 1 ? [0] : results.length === 2 ? [0, 1] : [-1, 0, 1];
    return offsets.map((offset) => {
      const resultIndex = (activeIndex + offset + results.length) % results.length;
      return { listing: results[resultIndex], resultIndex, offset };
    });
  }, [activeIndex, results]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (viewRef.current !== "results") return;
      if (event.key === "ArrowRight") performListingAction("next");
      if (event.key === "ArrowLeft") performListingAction("previous");
      if (event.key === "Escape") { setDetailsOpen(false); setGalleryOpen(false); setSelected(false); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [performListingAction]);

  useEffect(() => cleanupTransport, [cleanupTransport]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || new URLSearchParams(window.location.search).get("__preview") !== "photos") return;
    const preview = ["Ikoyi Waterfront Residence", "Oniru Beach Apartment", "Lekki City Loft"].map((name, index) => normalizeListing({
      id: `preview-${index}`,
      name,
      location: index === 0 ? "Ikoyi, Lagos" : index === 1 ? "Oniru, Lagos" : "Lekki Phase 1, Lagos",
      price: `₦${120_000 + (index * 45_000)}`,
      price_basis: "per night",
      availability: "Check source",
      bedrooms: `${index + 1} bedrooms`,
      bathrooms: `${index + 1} bathrooms`,
      guests: `${(index + 1) * 2} guests`,
      rating: "Preview",
      description: "Development-only photo gallery preview.",
      amenities: ["Wi-Fi", "24/7 power", "Security", "Kitchen"],
      source_name: "Preview source",
      source_url: "https://example.com",
      photos: [
        `https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85&sig=${index}`,
        `https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=85&sig=${index}`,
        `https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85&sig=${index}`
      ]
    }, index)).filter((listing): listing is SearchListing => Boolean(listing));
    resultsRef.current = preview;
    setResults(preview);
    setQuerySummary("Photo gallery preview");
    setView("results");
    viewRef.current = "results";
  }, []);

  return (
    <main className={`search-concierge view-${view}`}>
      <header className="search-header">
        <a className="brand dark-brand" href="#" aria-label="Cribby home"><span className="brand-mark"><Home size={17} /></span><span>cribby</span></a>
        <span className="live-search-label"><span /> Live Lagos search</span>
        {view === "results" && <button className="new-search-button" onClick={() => { setView("conversation"); setDetailsOpen(false); }}>New search</button>}
      </header>

      {view !== "results" ? (
        <section className="conversation-stage">
          <div className="ambient ambient-one" /><div className="ambient ambient-two" />
          <div className="conversation-intro">
            <span className="intro-kicker"><Sparkles size={14} /> Your Lagos stay concierge</span>
            <h1>{view === "searching" ? "Let me look around Lagos." : "Tell me where you want to stay."}</h1>
            <p>{view === "searching" ? "Nneka is checking current public listings and preparing the best sourced matches." : "Have a real conversation. Nneka will understand what matters, search live listings, then bring the right options into view."}</p>
          </div>

          <div className="conversation-orb-wrap">
            <button className={`conversation-orb voice-${voiceState}`} onClick={toggleVoice} aria-label={voiceState === "idle" || voiceState === "error" ? "Start talking to Nneka" : "End voice conversation"}>
              <span className="conversation-orb-ring ring-one" /><span className="conversation-orb-ring ring-two" />
              <span className="conversation-orb-core">{voiceState === "error" ? <MicOff size={28} /> : view === "searching" ? <Search size={27} /> : <Mic size={28} />}</span>
            </button>
            <strong>{statusCopy[voiceState]}</strong>
            <span className="voice-hint">{voiceState === "idle" ? "Tap the orb and allow microphone access" : "You can interrupt at any time"}</span>
          </div>

          {(messages.length > 0 || liveCaption) && (
            <div className="conversation-thread" aria-live="polite">
              {messages.map((message) => <p key={message.id} className={message.role}><span>{message.role === "nneka" ? "Nneka" : "You"}</span>{message.text}</p>)}
              {liveCaption && <p className={voiceState === "speaking" ? "nneka live" : "guest live"}><span>{voiceState === "speaking" ? "Nneka" : "You"}</span>{liveCaption}</p>}
            </div>
          )}

          {voiceState === "idle" && !messages.length && <div className="starter-ideas"><span>For example</span>{starterIdeas.map((idea) => <button key={idea} onClick={() => setTypedInput(idea)}>{idea}</button>)}</div>}

          <form className="typed-search" onSubmit={submitTyped}>
            <input value={typedInput} onChange={(event) => setTypedInput(event.target.value)} placeholder={channelRef.current?.readyState === "open" ? "Or type what you’re looking for…" : "Start voice to chat with Nneka"} disabled={channelRef.current?.readyState !== "open"} aria-label="Type a message to Nneka" />
            <button type="submit" disabled={!typedInput.trim() || channelRef.current?.readyState !== "open"} aria-label="Send message"><Send size={17} /></button>
          </form>
          {errorMessage && <div className="conversation-error" role="alert">{errorMessage}</div>}
        </section>
      ) : (
        <section className="results-stage">
          <div className="results-heading">
            <button className="back-to-chat" onClick={() => setView("conversation")}><ArrowLeft size={16} /> Conversation</button>
            <p>Matches for</p><h1>{querySummary}</h1>
            <span>{results.length} sourced result{results.length === 1 ? "" : "s"} · Prices and availability can change</span>
          </div>

          <div className="listing-carousel" aria-live="polite">
            {visibleCards.map(({ listing: card, resultIndex, offset }) => (
              <article key={`${card.id}-${offset}`} className={`search-result-card offset-${offset}`} onClick={() => offset !== 0 && moveTo(resultIndex, "The guest selected another visible result.")}>
                <ListingMedia listing={card} onOpen={offset === 0 ? () => performListingAction("photos") : undefined} />
                <div className="result-card-copy">
                  <span className="result-rating">{card.rating}</span>
                  <h2>{card.name}</h2>
                  <p className="result-location"><MapPin size={14} /> {card.location}</p>
                  <div className="result-facts"><span><BedDouble size={14} /> {card.bedrooms}</span><span><Bath size={14} /> {card.bathrooms}</span><span><Users size={14} /> {card.guests}</span></div>
                  <div className="result-price"><strong>{card.price}</strong><span>{card.price_basis}</span></div>
                  {offset === 0 && <div className="result-actions"><button onClick={(event) => { event.stopPropagation(); performListingAction("details"); }}>View details</button><a href={card.source_url} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>Original listing <ExternalLink size={14} /></a></div>}
                </div>
              </article>
            ))}
          </div>

          <div className="results-controls">
            <button onClick={() => performListingAction("previous")} aria-label="Previous result"><ChevronLeft size={22} /></button>
            <span>{activeIndex + 1} of {results.length}</span>
            <button onClick={() => performListingAction("next")} aria-label="Next result"><ChevronRight size={22} /></button>
          </div>

          <div className="results-voice-bar">
            <button className={`mini-orb voice-${voiceState}`} onClick={toggleVoice}>{voiceState === "error" ? <MicOff size={18} /> : <Mic size={18} />}</button>
            <div><strong>{statusCopy[voiceState]}</strong><span>{liveCaption || "Say “next”, “not this one”, or “tell me more”"}</span></div>
          </div>
        </section>
      )}

      {activeListing && <aside className={`search-details ${detailsOpen ? "is-open" : ""}`} aria-hidden={!detailsOpen}>
        <button className="drawer-close" onClick={() => { setDetailsOpen(false); setSelected(false); }} aria-label="Close details"><X size={20} /></button>
        <span className="drawer-source">Live result from <strong>{activeListing.source_name}</strong></span>
        <h2>{selected ? "This looks promising." : activeListing.name}</h2>
        <p>{selected ? "Continue on the original listing to verify dates and book, or send the Cribby team a viewing enquiry." : activeListing.description}</p>
        {!selected ? <>
          <button className="drawer-photos" onClick={() => performListingAction("photos")}><Images size={17} /> See property photos</button>
          <div className="search-amenities">{activeListing.amenities.map((amenity, index) => <span key={amenity}>{index === 1 ? <Wifi size={15} /> : <Check size={15} />}{amenity}</span>)}</div>
          <div className="verified-facts"><div><CalendarDays size={18} /><span>Availability<strong>{activeListing.availability}</strong></span></div><div><MapPin size={18} /><span>Source<strong>{activeListing.source_name}</strong></span></div></div>
          <button className="search-primary" onClick={() => performListingAction("select")}>I like this one <ArrowRight size={17} /></button>
        </> : <div className="selection-actions">
          <a className="search-primary" href={activeListing.source_url} target="_blank" rel="noreferrer">Check dates on {activeListing.source_name} <ExternalLink size={16} /></a>
          <a className="search-secondary" href={`mailto:viewings@cribby.africa?subject=Enquiry: ${encodeURIComponent(activeListing.name)}&body=${encodeURIComponent(activeListing.source_url)}`}>Ask Cribby about this stay</a>
          <small>Cribby has not made a reservation. Confirm all details on the original source.</small>
        </div>}
      </aside>}
      {activeListing && galleryOpen && (
        <section className="photo-gallery" role="dialog" aria-modal="true" aria-label={`${activeListing.name} photos`}>
          <button className="gallery-close" onClick={() => setGalleryOpen(false)} aria-label="Close photos"><X size={22} /></button>
          <div className="gallery-heading"><span>{activeListing.location}</span><h2>{activeListing.name}</h2></div>
          <ListingMedia listing={activeListing} gallery />
          <a href={activeListing.source_url} target="_blank" rel="noreferrer">See every photo on {activeListing.source_name} <ExternalLink size={15} /></a>
        </section>
      )}
      {detailsOpen && <button className="drawer-scrim" onClick={() => { setDetailsOpen(false); setSelected(false); }} aria-label="Close listing details" />}
      {galleryOpen && <button className="drawer-scrim gallery-scrim" onClick={() => setGalleryOpen(false)} aria-label="Close property photos" />}
    </main>
  );
}
