import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllTalents", {
    title: "Get All Talents",
    description: "Lists all talents available in the game rules (compendium reference). Returns names alphabetically — pass any name to getTalentDetails.",
    schema: j.object({}),
    execute: async () => {
      const talents = await fetchDocuments("world.oggdudetalents") as Array<{ name: string }>;
      return JSON.stringify(talents.map(t => t.name).sort());
    },
  });

  worker.tool("getTalentDetails", {
    title: "Get Talent Details",
    description: "Returns game-rules data for a talent: short and long descriptions, activation type, ranked status, max ranks, and whether it is a Force talent or conflict talent. Pass a name exactly as returned by getAllTalents.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type TalentItem = {
        name: string;
        system: {
          description: string;
          longDesc: string;
          activation: { value: string };
          ranks: { ranked: boolean; current: number };
          isForceTalent: boolean;
          isConflictTalent: boolean;
        };
      };
      const talents = await fetchDocuments("world.oggdudetalents") as TalentItem[];
      const match = talents.find(t => t.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Talent "${name}" not found.` });
      return JSON.stringify({
        name: match.name,
        description: match.system.description,
        longDescription: match.system.longDesc,
        activation: match.system.activation.value,
        ranked: match.system.ranks.ranked,
        ranks: match.system.ranks.current,
        isForceTalent: match.system.isForceTalent,
        isConflictTalent: match.system.isConflictTalent,
      });
    },
  });
}
