import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllCriticalInjuries", {
    title: "Get All Critical Injuries",
    description: "Lists all critical injury results available in the game rules (compendium reference). Returns names alphabetically — pass any name to getCriticalInjuryDetails for severity and mechanical effect.",
    schema: j.object({}),
    execute: async () => {
      const items = await fetchDocuments("world.oggdudecriticalinjuries") as Array<{ name: string }>;
      return JSON.stringify(items.map(i => i.name).sort());
    },
  });

  worker.tool("getCriticalInjuryDetails", {
    title: "Get Critical Injury Details",
    description: "Returns game-rules data for a critical injury result: severity rating, description of the effect, and the required healing threshold. Pass a name exactly as returned by getAllCriticalInjuries.",
    schema: j.object({ name: j.string() }),
    execute: async ({ name }: { name: string }) => {
      type CritItem = {
        name: string;
        system: { severity: number; description: string; healingthreshold: number };
      };
      const items = await fetchDocuments("world.oggdudecriticalinjuries") as CritItem[];
      const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (!match) return JSON.stringify({ error: `Critical injury "${name}" not found.` });
      return JSON.stringify({
        name: match.name,
        severity: match.system.severity,
        description: match.system.description,
        healingThreshold: match.system.healingthreshold,
      });
    },
  });
}
