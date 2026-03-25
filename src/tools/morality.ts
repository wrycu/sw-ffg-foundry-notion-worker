import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllMorality", {
    title: "Get All Morality",
    description: "Lists all morality strength/weakness pairs available in the game rules (Force and Destiny compendium reference). Morality represents a Force-sensitive character's emotional strengths and weaknesses. Returns names alphabetically — pass any name to getMoralityDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudemorality") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getMoralityDetails", {
    title: "Get Morality Details",
    description: "Returns game-rules data for a morality entry: the emotional strength, its paired weakness, and the description of both. Pass a name exactly as returned by getAllMorality.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Item = { name: string; system: { strength: string; weakness: string; description: string } };
      const items = await fetchDocuments("world.oggdudemorality") as Item[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Morality "${name}" not found.` });
      return JSON.stringify({
        name: match.name,
        strength: match.system.strength,
        weakness: match.system.weakness,
        description: match.system.description,
      });
    },
  });
}
