import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, BASE_URL, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllArmor", {
    title: "Get All Armor",
    description: "Lists all armor available in the game rules (compendium reference). Returns names alphabetically — pass any name to getArmorDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudearmor") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getArmorDetails", {
    title: "Get Armor Details",
    description: "Returns game-rules data for an armor piece: defense, soak, encumbrance, hardpoints, rarity, restricted status, price, attachments, qualities, description, and image. Pass a name exactly as returned by getAllArmor.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Modifier = { name: string; system: { description: string } };
      type Attachment = { name: string; system: { description: string } };
      type ArmorItem = {
        name: string;
        img: string;
        system: {
          description: string;
          defence: { value: number };
          soak: { value: number };
          encumbrance: { value: number };
          hardpoints: { value: number };
          price: { value: number };
          rarity: { value: number; isrestricted: boolean };
          itemattachment: Attachment[];
          itemmodifier: Modifier[];
        };
      };
      const items = await fetchDocuments("world.oggdudearmor") as ArmorItem[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Armor "${name}" not found.` });
      return JSON.stringify({
        name: match.name,
        img: `![${match.name}](${BASE_URL}/${match.img})`,
        description: match.system.description,
        defense: match.system.defence.value,
        soak: match.system.soak.value,
        encumbrance: match.system.encumbrance.value,
        hardpoints: match.system.hardpoints.value,
        price: match.system.price.value,
        rarity: match.system.rarity.value,
        restricted: match.system.rarity.isrestricted,
        attachments: (match.system.itemattachment ?? []).map(a => ({ name: a.name, description: a.system.description })),
        qualities: (match.system.itemmodifier ?? []).map(m => ({ name: m.name, description: m.system.description })),
      });
    },
  });
}
