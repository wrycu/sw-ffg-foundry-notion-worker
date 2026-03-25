import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllObligations", {
    title: "Get All Obligations",
    description: "Lists all obligation types available in the game rules (compendium reference). Returns names alphabetically — pass any name to getObligationDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudeobligations") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getObligationDetails", {
    title: "Get Obligation Details",
    description: "Returns game-rules data for an obligation: type, magnitude, and description. Pass a name exactly as returned by getAllObligations.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Item = { name: string; system: { type: string; description: string; magnitude: number } };
      const items = await fetchDocuments("world.oggdudeobligations") as Item[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Obligation "${name}" not found.` });
      return JSON.stringify({ name: match.name, type: match.system.type, magnitude: match.system.magnitude, description: match.system.description });
    },
  });
}
