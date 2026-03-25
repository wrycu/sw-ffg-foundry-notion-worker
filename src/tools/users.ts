import { j } from "@notionhq/workers/schema-builder";
import { fetchDocuments, type WorkerLike } from "./shared.js";

export function register(worker: WorkerLike) {
  worker.tool("getAllUsers", {
    title: "Get All Users",
    description: "LIVE CAMPAIGN DATA — returns all Foundry users with their ID and name. Use this to resolve a user's name to their ID, which appears in the ownership field of world actors and items. Useful when asked about what a specific player owns or has access to.",
    schema: j.object({}),
    execute: async () => {
      type FoundryUser = { _id: string; name: string; role: number };
      const users = await fetchDocuments(null, "User") as FoundryUser[];
      return JSON.stringify(
        users.map(u => ({ id: u._id, name: u.name, role: u.role })).sort((a, b) => a.name.localeCompare(b.name)),
      );
    },
  });
}
