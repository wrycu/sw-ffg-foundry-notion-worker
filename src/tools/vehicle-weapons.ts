import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, BASE_URL, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllVehicleWeapons", {
    title: "Get All Vehicle Weapons",
    description: "Lists all vehicle weapons available in the game rules (compendium reference). Returns names alphabetically — pass any name to getVehicleWeaponDetails.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudevehicleweapons") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getVehicleWeaponDetails", {
    title: "Get Vehicle Weapon Details",
    description: "Returns game-rules data for a vehicle weapon: damage, crit rating, encumbrance, hardpoints, rarity, price, firing arc, skill, range, attachments, qualities, restricted status, and image. Pass a name exactly as returned by getAllVehicleWeapons.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Modifier = { name: string; system: { description: string; rank: number } };
      type Attachment = { name: string; system: { description: string } };
      type VehicleWeaponItem = {
        name: string;
        img: string;
        system: {
          description: string;
          damage: { value: number };
          crit: { value: number };
          encumbrance: { value: number };
          hardpoints: { value: number };
          price: { value: number };
          rarity: { value: number; isrestricted?: boolean };
          skill: { value: string };
          range: { value: string };
          firingarc: Record<string, boolean>;
          itemattachment: Attachment[];
          itemmodifier: Modifier[];
        };
      };
      const items = await fetchDocuments("world.oggdudevehicleweapons") as VehicleWeaponItem[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Vehicle weapon "${name}" not found.` });
      const firingArc = Object.entries(match.system.firingarc ?? {})
        .filter(([, active]) => active)
        .map(([arc]) => arc);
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
        restricted: match.system.rarity.isrestricted ?? false,
        skill: match.system.skill.value,
        range: match.system.range.value,
        firingArc,
        attachments: (match.system.itemattachment ?? []).map(a => ({ name: a.name, description: a.system.description })),
        qualities: (match.system.itemmodifier ?? []).map(m => ({ name: m.name, description: m.system.description, rank: m.system.rank })),
      });
    },
  });
}
