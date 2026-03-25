import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllDuties", {
    title: "Get All Duties",
    description: "Lists all duty types available in the game rules (Age of Rebellion compendium reference). Duty is the AoR equivalent of Obligation — a character's commitment to the Rebel Alliance. Returns names alphabetically — pass any name to getDutyDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudeduties") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getDutyDetails", {
    title: "Get Duty Details",
    description: "Returns game-rules data for a duty type: category type and description. Pass a name exactly as returned by getAllDuties.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Item = { name: string; system: { type: string; description: string } };
      const items = await fetchDocuments("world.oggdudeduties") as Item[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Duty "${name}" not found.` });
      return JSON.stringify({ name: match.name, type: match.system.type, description: match.system.description });
    },
  });
}
