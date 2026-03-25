import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, fetchUsers, resolveOwnership, BASE_URL, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllWorldItems", {
    title: "Get All World Items",
    description: "LIVE CAMPAIGN DATA — lists all standalone items in the campaign world's item directory (items not embedded in an actor's inventory) with name, type, and Foundry user ownership. Pass any name to getWorldItemDetails for full stats.",
    schema: j.object({}),
    execute: async () => {
      const [items, userMap] = await Promise.all([
        fetchDocuments(null, "Item") as Promise<Array<{ name: string; type: string; ownership: Record<string, number> }>>,
        fetchUsers(),
      ]);
      return JSON.stringify(
        items
          .map(i => ({ name: i.name, type: i.type, ownership: resolveOwnership(i.ownership ?? {}, userMap) }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
    },
  });

  worker.tool("getWorldItemDetails", {
    title: "Get World Item Details",
    description: "LIVE CAMPAIGN DATA — returns full details for a standalone item in the campaign world. Fields depend on type: weapons include damage/crit/range/skill/qualities, armor includes defense/soak/qualities, gear includes encumbrance/price/rarity, talents include activation/ranked/force-talent status. Also includes user ownership. Name must match as returned by getAllWorldItems.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type WorldItem = {
        name: string;
        type: string;
        img: string;
        ownership: Record<string, number>;
        system: Record<string, unknown>;
      };
      const [items, userMap] = await Promise.all([
        fetchDocuments(null, "Item") as Promise<WorldItem[]>,
        fetchUsers(),
      ]);
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Item "${name}" not found in the world.` });

      const s = match.system;
      const val = <T>(field: string): T | undefined => (s[field] as { value: T } | undefined)?.value;
      const ownership = resolveOwnership(match.ownership ?? {}, userMap);
      const base = {
        name: match.name,
        type: match.type,
        img: `![${match.name}](${BASE_URL}/${match.img})`,
        description: (s.description as string) ?? "",
        ownership,
      };

      if (match.type === "weapon") {
        const firingArc = s.firingarc as Record<string, boolean> | undefined;
        return JSON.stringify({
          ...base,
          damage: val<number>("damage"),
          crit: val<number>("crit"),
          range: val<string>("range"),
          skill: val<string>("skill"),
          encumbrance: val<number>("encumbrance"),
          hardpoints: val<number>("hardpoints"),
          price: val<number>("price"),
          rarity: val<number>("rarity"),
          restricted: (s.rarity as { isrestricted?: boolean } | undefined)?.isrestricted ?? false,
          firingArc: firingArc ? Object.entries(firingArc).filter(([, v]) => v).map(([k]) => k) : undefined,
          qualities: ((s.itemmodifier as Array<{ name: string; system: { description: string; rank: number } }>) ?? [])
            .map(m => ({ name: m.name, description: m.system.description, rank: m.system.rank })),
        });
      }

      if (match.type === "armour") {
        return JSON.stringify({
          ...base,
          defense: val<number>("defence"),
          soak: val<number>("soak"),
          encumbrance: val<number>("encumbrance"),
          hardpoints: val<number>("hardpoints"),
          price: val<number>("price"),
          rarity: val<number>("rarity"),
          restricted: (s.rarity as { isrestricted?: boolean } | undefined)?.isrestricted ?? false,
          qualities: ((s.itemmodifier as Array<{ name: string; system: { description: string; rank: number } }>) ?? [])
            .map(m => ({ name: m.name, description: m.system.description, rank: m.system.rank })),
        });
      }

      if (match.type === "gear") {
        return JSON.stringify({
          ...base,
          encumbrance: val<number>("encumbrance"),
          price: val<number>("price"),
          rarity: val<number>("rarity"),
          restricted: (s.rarity as { isrestricted?: boolean } | undefined)?.isrestricted ?? false,
        });
      }

      if (match.type === "talent") {
        return JSON.stringify({
          ...base,
          activation: val<string>("activation"),
          ranked: (s.ranked as boolean) ?? false,
          forceTalent: (s.isForceTalent as boolean) ?? false,
        });
      }

      // fallback for all other types
      return JSON.stringify({ ...base });
    },
  });
}
