import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllItemQualities", {
    title: "Get All Item Qualities",
    description: "Lists all weapon and armor qualities available in the game rules (compendium reference) — e.g. Accurate, Blast, Burn, Pierce, Vicious. Returns names alphabetically — pass any name to getItemQualityDetails for the full mechanical description.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudeitemqualities") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getItemQualityDetails", {
    title: "Get Item Quality Details",
    description: "Returns game-rules data for a weapon or armor quality: full description, whether it is an active or passive quality, and whether it is ranked. Pass a name exactly as returned by getAllItemQualities.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type QualityItem = {
        name: string;
        system: { description: string; activeeffect: boolean; ranked: boolean };
      };
      const items = await fetchDocuments("world.oggdudeitemqualities") as QualityItem[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Item quality "${name}" not found.` });
      return JSON.stringify({
        name: match.name,
        description: match.system.description,
        active: match.system.activeeffect,
        ranked: match.system.ranked,
      });
    },
  });
}
