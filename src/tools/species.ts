import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, BASE_URL, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllSpecies", {
    title: "Get All Species",
    description: "Lists all playable species available in the game rules (compendium reference). Returns names alphabetically — pass any name to getSpeciesDetails for full stats.",
    schema: j.object({}),
    execute: async () => {
      const species = await fetchDocuments("world.oggdudespecies") as Array<{ name: string }>;
      return JSON.stringify(species.map(s => s.name).sort());
    },
  });

  worker.tool("getSpeciesDetails", {
    title: "Get Species Details",
    description: "Returns game-rules stats for a species: starting characteristics, starting XP, description, image, and starting talent/ability names. Pass a name exactly as returned by getAllSpecies.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type SpeciesItem = {
        name: string;
        img: string;
        system: {
          description: string;
          startingXP: number;
          attributes: Record<string, { value: number }>;
          talents: Record<string, { name: string }>;
          abilities: Record<string, { name: string }>;
        };
      };
      const species = await fetchDocuments("world.oggdudespecies") as SpeciesItem[];
      const match = species.find(s => s.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Species "${name}" not found.` });
      const characteristics: Record<string, number> = {};
      for (const [key, attr] of Object.entries(match.system.attributes)) {
        characteristics[key] = attr.value;
      }
      return JSON.stringify({
        name: match.name,
        img: `![${match.name}](${BASE_URL}/${match.img})`,
        description: match.system.description,
        startingXP: match.system.startingXP,
        characteristics,
        talents: Object.values(match.system.talents ?? {}).map(t => t.name),
        abilities: Object.values(match.system.abilities ?? {}).map(a => a.name),
      });
    },
  });
}
