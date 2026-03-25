import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllSpecializations", {
    title: "Get All Specializations",
    description: "Lists all career specializations available in the game rules (compendium reference). Returns names alphabetically — pass any name to getSpecializationDetails.",
    schema: j.object({}),
    execute: async () => {
      const specs = await fetchDocuments("world.oggdudespecializations") as Array<{ name: string }>;
      return JSON.stringify(specs.map(s => s.name).sort());
    },
  });

  worker.tool("getSpecializationDetails", {
    title: "Get Specialization Details",
    description: "Returns game-rules data for a specialization: description, whether it is universal, bonus career skills, and all talent upgrades with name and description. Pass a name exactly as returned by getAllSpecializations.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type Talent = { name: string; description: string };
      type SpecializationItem = {
        name: string;
        system: {
          description: string;
          universal: boolean;
          careerSkills: Record<string, string>;
          talents: Record<string, Talent>;
        };
      };
      const specs = await fetchDocuments("world.oggdudespecializations") as SpecializationItem[];
      const match = specs.find(s => s.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Specialization "${name}" not found.` });
      return JSON.stringify({
        name: match.name,
        description: match.system.description,
        universal: match.system.universal ?? false,
        bonusCareerSkills: Object.values(match.system.careerSkills ?? {}).filter(s => s !== "(none)"),
        upgrades: Object.values(match.system.talents ?? {}).map(t => ({ name: t.name, description: t.description })),
      });
    },
  });
}
