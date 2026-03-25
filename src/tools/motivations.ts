import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllMotivations", {
    title: "Get All Motivations",
    description: "Lists all character motivations available in the game rules (compendium reference). Returns names alphabetically — pass any name to getMotivationDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudemotivations") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getMotivationDetails", {
    title: "Get Motivation Details",
    description: "Returns game-rules data for a motivation: type and description. Pass a name exactly as returned by getAllMotivations.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Item = { name: string; system: { type: string; description: string } };
      const items = await fetchDocuments("world.oggdudemotivations") as Item[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Motivation "${name}" not found.` });
      return JSON.stringify({ name: match.name, type: match.system.type, description: match.system.description });
    },
  });
}
