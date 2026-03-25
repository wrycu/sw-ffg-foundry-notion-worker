import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllForcePowers", {
    title: "Get All Force Powers",
    description: "Lists all Force powers available in the game rules (compendium reference). Returns names alphabetically — pass any name to getForcePowerDetails.",
    schema: j.object({}),
    execute: async () => {
      const powers = await fetchDocuments("world.oggdudeforcepowers") as Array<{ name: string }>;
      return JSON.stringify(powers.map(p => p.name).sort());
    },
  });

  worker.tool("getForcePowerDetails", {
    title: "Get Force Power Details",
    description: "Returns game-rules data for a Force power: description, required Force rating, base XP cost, and all upgrades with name and description. Pass a name exactly as returned by getAllForcePowers.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Upgrade = { name: string; description: string; visible: boolean };
      type ForcePowerItem = {
        name: string;
        system: {
          description: string;
          required_force_rating: string;
          base_cost: string;
          upgrades: Record<string, Upgrade>;
        };
      };
      const powers = await fetchDocuments("world.oggdudeforcepowers") as ForcePowerItem[];
      const match = powers.find(p => p.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Force power "${name}" not found.` });
      const upgrades = Object.values(match.system.upgrades ?? {})
        .filter(u => u.visible)
        .map(u => ({ name: u.name, description: u.description }));
      return JSON.stringify({
        name: match.name,
        description: match.system.description,
        requiredForceRating: match.system.required_force_rating,
        baseXPCost: match.system.base_cost,
        upgrades,
      });
    },
  });
}
