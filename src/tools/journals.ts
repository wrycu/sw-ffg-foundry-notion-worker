import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllJournals", {
    title: "Get All Journals",
    description: "LIVE CAMPAIGN DATA — lists all journal entries in the campaign world (GM notes, session recaps, lore documents, campaign logs). Pass any name to getJournalDetails to read the full contents.",
    schema: j.object({}),
    execute: async () => {
      const entries = await fetchDocuments(null, "JournalEntry") as Array<{ name: string }>;
      return JSON.stringify(entries.map(e => e.name).sort());
    },
  });

  worker.tool("getJournalDetails", {
    title: "Get Journal Details",
    description: "LIVE CAMPAIGN DATA — returns the full contents of a campaign journal entry: all pages with their name, type (text/image/video), and content (HTML for text pages, src URL for image/video pages). Use for GM notes, session recaps, lore, and campaign logs. Name must match as returned by getAllJournals.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type JournalPage = {
        name: string;
        type: string;
        src: string | null;
        text?: { content?: string };
        image?: { caption?: string };
      };
      type JournalEntry = { name: string; pages: JournalPage[] };
      const entries = await fetchDocuments(null, "JournalEntry") as JournalEntry[];
      const match = entries.find(e => e.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Journal "${name}" not found.` });

      const pages = match.pages.map(p => ({
        name: p.name,
        type: p.type,
        ...(p.type === "text" ? { content: p.text?.content ?? "" } : {}),
        ...(p.type === "image" ? { src: p.src, caption: p.image?.caption ?? "" } : {}),
        ...(p.type === "video" ? { src: p.src } : {}),
      }));

      return JSON.stringify({ name: match.name, pages });
    },
  });
}
