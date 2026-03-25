import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, BASE_URL, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllNemeses", {
    title: "Get All Nemeses",
    description: "Lists all nemesis-tier NPC templates in the game-rules adversaries compendium. Nemeses have both wounds and strain and represent elite individuals. Returns names alphabetically — pass any name to getNemesisDetails. For actual campaign NPCs, use getAllWorldActors instead.",
    schema: j.object({}),
    execute: async () => {
      const actors = await fetchDocuments("world.star-wars-adversaries", "Actor") as Array<{ name: string; type: string }>;
      return JSON.stringify(actors.filter(a => a.type === "nemesis").map(a => a.name).sort());
    },
  });

  worker.tool("getNemesisDetails", {
    title: "Get Nemesis Details",
    description: "Returns the reference stat block for a nemesis NPC template: species, wounds, strain, soak, defense, characteristics, skills, encumbrance, credits, equipment, talents, abilities, notable features, and biography. Pass a name exactly as returned by getAllNemeses. For a live campaign actor, use getWorldActorDetails instead.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type EmbeddedItem = { name: string; type: string; system: Record<string, unknown> };
      type NemesisActor = {
        name: string;
        type: string;
        img: string;
        system: {
          biography: string;
          species: { value: string };
          stats: {
            wounds: { max: number };
            strain: { max: number };
            soak: { value: number };
            defence: { melee: number; ranged: number };
            encumbrance: { max: number };
            credits: { value: number };
          };
          characteristics: Record<string, { value: number }>;
          skills: Record<string, { rank: number; characteristic: string }>;
          general: { features: string };
        };
        items: EmbeddedItem[];
      };
      const actors = await fetchDocuments("world.star-wars-adversaries", "Actor") as NemesisActor[];
      const match = actors.find(a => a.type === "nemesis" && a.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Nemesis "${name}" not found.` });

      const s = match.system;
      const skills = Object.entries(s.skills)
        .filter(([, sk]) => sk.rank > 0)
        .map(([skillName, sk]) => ({ name: skillName, rank: sk.rank, characteristic: sk.characteristic }));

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
        return {
          name: i.name,
          defense: (as_.defence as unknown as { value: number })?.value,
          soak: as_.soak?.value,
        };
      });

      return JSON.stringify({
        name: match.name,
        img: `![${match.name}](${BASE_URL}/${match.img})`,
        species: s.species.value,
        wounds: s.stats.wounds.max,
        strain: s.stats.strain.max,
        soak: s.stats.soak.value,
        defense: { melee: s.stats.defence.melee, ranged: s.stats.defence.ranged },
        characteristics,
        skills,
        encumbrance: s.stats.encumbrance.max,
        credits: s.stats.credits.value,
        weapons,
        armor,
        gear,
        talents,
        abilities,
        notableFeatures: s.general.features,
        biography: s.biography,
      });
    },
  });
}
