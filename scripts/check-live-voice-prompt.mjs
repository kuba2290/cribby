import { readFileSync } from "node:fs";

const routeSource = readFileSync(new URL("../app/api/live/session/route.ts", import.meta.url), "utf8");
const clientSource = readFileSync(new URL("../components/concierge/CribbyConcierge.tsx", import.meta.url), "utf8");
const prompt = routeSource.match(/const liveInstructions = `([\s\S]*?)`;\n\nconst backendInstructions/)?.[1] ?? "";

const requiredDirections = [
  "contemporary Lagos professional",
  "expressive rises and falls",
  "occasional playful exclamation",
  "no wahala",
  "Do not force Pidgin",
  "Backchannel policy:",
  "Interruption policy:",
  "Delegation policy:"
];
const missingDirections = requiredDirections.filter((direction) => !prompt.includes(direction));
const opening = "Hi, I'm Nneka. How can I help you today? Tell me what kind of stay you need.";
const greetingIsAligned = prompt.includes(opening) && clientSource.includes(opening);
const conciseEnoughForLive = prompt.length > 900 && prompt.length < 4_500;
const workflowsRemainDelegated = !prompt.includes("render_listings") && !prompt.includes("web_search");

if (missingDirections.length || !greetingIsAligned || !conciseEnoughForLive || !workflowsRemainDelegated) {
  console.error("GPT-Live voice prompt check failed", {
    missingDirections,
    greetingIsAligned,
    conciseEnoughForLive,
    workflowsRemainDelegated,
    promptCharacters: prompt.length
  });
  process.exit(1);
}

console.log("GPT-Live voice prompt check passed", {
  promptCharacters: prompt.length,
  styleDirections: requiredDirections.length,
  greetingIsAligned
});
