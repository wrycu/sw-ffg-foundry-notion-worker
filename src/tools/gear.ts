import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, BASE_URL, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllGear", {
    title: "Get All Gear",
    description: "Lists all gear items available in the game rules (compendium reference). Returns names alphabetically — pass any name to getGearDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudegear") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getGearDetails", {
    title: "Get Gear Details",
    description: "Returns game-rules data for a gear item: encumbrance, rarity, price, restricted status, description, and image. Pass a name exactly as returned by getAllGear.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type GearItem = {
        name: string;
        img: string;
        system: {
          description: string;
          encumbrance: { value: number };
          price: { value: number };
          rarity: { value: number; isrestricted: boolean };
        };
      };
      const items = await fetchDocuments("world.oggdudegear") as GearItem[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Gear "${name}" not found.` });
      return JSON.stringify({
        name: match.name,
        img: `![${match.name}](${BASE_URL}/${match.img})`,
        description: match.system.description,
        encumbrance: match.system.encumbrance.value,
        price: match.system.price.value,
        rarity: match.system.rarity.value,
        restricted: match.system.rarity.isrestricted,
      });
    },
  });
}
