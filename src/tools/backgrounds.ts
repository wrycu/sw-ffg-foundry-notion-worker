import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllBackgrounds", {
    title: "Get All Backgrounds",
    description: "Lists all character backgrounds available in the game rules (compendium reference). Returns names alphabetically — pass any name to getBackgroundDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudebackgrounds") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getBackgroundDetails", {
    title: "Get Background Details",
    description: "Returns game-rules data for a background: type and description. Pass a name exactly as returned by getAllBackgrounds.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Item = { name: string; system: { type: string; description: string } };
      const items = await fetchDocuments("world.oggdudebackgrounds") as Item[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Background "${name}" not found.` });
      return JSON.stringify({ name: match.name, type: match.system.type, description: match.system.description });
    },
  });
}
