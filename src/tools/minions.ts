import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, BASE_URL, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllMinions", {
    title: "Get All Minions",
    description: "Lists all minion group templates in the game-rules adversaries compendium. Minions act in groups and share a wound threshold per member. Returns names alphabetically — pass any name to getMinionDetails. For actual campaign actors, use getAllWorldActors instead.",
    schema: j.object({}),
    execute: async () => {
      const actors = await fetchDocuments("world.star-wars-adversaries", "Actor") as Array<{ name: string; type: string }>;
      return JSON.stringify(actors.filter(a => a.type === "minion").map(a => a.name).sort());
    },
  });

  worker.tool("getMinionDetails", {
    title: "Get Minion Details",
    description: "Returns the reference stat block for a minion group template: quantity, wound threshold, soak, defense, characteristics, group skills (flagged), equipment, talents, abilities, and description. Pass a name exactly as returned by getAllMinions. For a live campaign actor, use getWorldActorDetails instead.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type EmbeddedItem = { name: string; type: string; system: Record<string, unknown> };
      type MinionActor = {
        name: string;
        type: string;
        img: string;
        system: {
          biography: string;
          quantity: { value: number };
          unit_wounds: { value: number };
          stats: {
            soak: { value: number };
            defence: { melee: number; ranged: number };
          };
          characteristics: Record<string, { value: number }>;
          skills: Record<string, { rank: number; characteristic: string; groupskill: boolean }>;
        };
        items: EmbeddedItem[];
      };
      const actors = await fetchDocuments("world.star-wars-adversaries", "Actor") as MinionActor[];
      const match = actors.find(a => a.type === "minion" && a.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Minion "${name}" not found.` });

      const s = match.system;
      const skills = Object.entries(s.skills)
        .filter(([, sk]) => sk.rank > 0 || sk.groupskill)
        .map(([skillName, sk]) => ({ name: skillName, rank: sk.rank, characteristic: sk.characteristic, groupSkill: sk.groupskill }));

      const characteristics: Record<string, number> = {};
      for (const [k, v] of Object.entries(s.characteristics)) characteristics[k] = v.value;

      const byType = (type: string) => match.items.filter(i => i.type === type);

      const talents = byType("talent").map(i => ({
        name: i.name,
        description: (i.system.description as string) ?? "",
        ranks: (i.system.ranks as { current: number })?.current ?? 1,
      }));
      const abilities = byType("ability").map(i => ({ name: i.name, description: (i.system.description as string) ?? "" }));
      const gear = byType("gear").map(i => ({ name: i.name, description: (i.system.description as string) ?? "" }));

      const weapons = byType("weapon").map(i => {
        const ws = i.system as Record<string, { value: unknown }>;
        return {
          name: i.name,
          damage: (ws.damage as { value: number })?.value,
          crit: (ws.crit as { value: number })?.value,
          range: (ws.range as { value: string })?.value,
          skill: (ws.skill as { value: string })?.value,
          qualities: ((i.system.itemmodifier as Array<{ name: string; system: { rank: number } }>) ?? [])
            .map(m => ({ name: m.name, rank: m.system?.rank })),
        };
      });

      const armor = byType("armour").map(i => {
        const as_ = i.system as Record<string, { value: number }>;
        return { name: i.name, defense: (as_.defence as unknown as { value: number })?.value, soak: as_.soak?.value };
      });

      return JSON.stringify({
        name: match.name,
        img: `![${match.name}](${BASE_URL}/${match.img})`,
        quantity: s.quantity.value,
        woundThreshold: s.unit_wounds.value,
        soak: s.stats.soak.value,
        defense: { melee: s.stats.defence.melee, ranged: s.stats.defence.ranged },
        characteristics,
        skills,
        weapons,
        armor,
        gear,
        talents,
        abilities,
        description: s.biography,
      });
    },
  });
}
