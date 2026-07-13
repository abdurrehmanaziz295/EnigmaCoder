import { Inngest } from "inngest";

const isDev = process.env.NODE_ENV !== "production";

export const inngest = new Inngest({
  id: "vibe-development",
  isDev,
  eventKey: process.env.INNGEST_EVENT_KEY || "local",
  signingKey: process.env.INNGEST_SIGNING_KEY,
});
