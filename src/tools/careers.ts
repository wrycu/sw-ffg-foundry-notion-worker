import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllCareers", {
    title: "Get All Careers",
    description: "Lists all careers available in the game rules (compendium reference). Returns names alphabetically — pass any name to getCareerDetails.",
    schema: j.object({}),
    execute: async () => {
      const careers = await fetchDocuments("world.oggdudecareers") as Array<{ name: string }>;
      return JSON.stringify(careers.map(c => c.name).sort());
    },
  });

  worker.tool("getCareerDetails", {
    title: "Get Career Details",
    description: "Returns game-rules data for a career: description, career skills, specialization names, and signature ability names. Pass a name exactly as returned by getAllCareers.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type CareerItem = {
        name: string;
        system: {
          description: string;
          careerSkills: Record<string, string>;
          specializations: Record<string, { name: string }>;
          signatureabilities: Record<string, { name: string }>;
        };
      };
      const careers = await fetchDocuments("world.oggdudecareers") as CareerItem[];
      const match = careers.find(c => c.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Career "${name}" not found.` });
      return JSON.stringify({
        name: match.name,
        description: match.system.description,
        careerSkills: Object.values(match.system.careerSkills).filter(s => s !== "(none)"),
        specializations: Object.values(match.system.specializations ?? {}).map(s => s.name),
        signatureAbilities: Object.values(match.system.signatureabilities ?? {}).map(s => s.name),
      });
    },
  });
}
