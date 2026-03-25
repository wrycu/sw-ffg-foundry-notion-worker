import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, BASE_URL, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllWeapons", {
    title: "Get All Weapons",
    description: "Lists all weapons available in the game rules (compendium reference). Returns names alphabetically — pass any name to getWeaponDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudeweapons") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getWeaponDetails", {
    title: "Get Weapon Details",
    description: "Returns game-rules data for a weapon: damage, crit rating, encumbrance, hardpoints, price, rarity, restricted status, skill, range, characteristic, attachments, qualities, description, and image. Pass a name exactly as returned by getAllWeapons.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Modifier = { name: string; system: { description: string; rank: number } };
      type Attachment = { name: string; system: { description: string } };
      type WeaponItem = {
        name: string;
        img: string;
        system: {
          description: string;
          damage: { value: number };
          crit: { value: number };
          encumbrance: { value: number };
          hardpoints: { value: number };
          price: { value: number };
          rarity: { value: number; isrestricted: boolean };
          skill: { value: string; useBrawn: boolean };
          range: { value: string };
          characteristic: { value: string };
          itemattachment: Attachment[];
          itemmodifier: Modifier[];
        };
      };
      const items = await fetchDocuments("world.oggdudeweapons") as WeaponItem[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Weapon "${name}" not found.` });
      return JSON.stringify({
        name: match.name,
        img: `![${match.name}](${BASE_URL}/${match.img})`,
        description: match.system.description,
        damage: match.system.damage.value,
        critRating: match.system.crit.value,
        encumbrance: match.system.encumbrance.value,
        hardpoints: match.system.hardpoints.value,
        price: match.system.price.value,
        rarity: match.system.rarity.value,
        restricted: match.system.rarity.isrestricted,
        skill: match.system.skill.value,
        range: match.system.range.value,
        characteristic: match.system.characteristic.value || null,
        useBrawn: match.system.skill.useBrawn,
        attachments: (match.system.itemattachment ?? []).map(a => ({ name: a.name, description: a.system.description })),
        qualities: (match.system.itemmodifier ?? []).map(m => ({ name: m.name, description: m.system.description, rank: m.system.rank })),
      });
    },
  });
}
