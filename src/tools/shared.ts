import { io } from "socket.io-client";

export const BASE_URL = process.env.FOUNDRY_BASE_URL!;
const USER_ID = process.env.FOUNDRY_USER_ID!;
const PASSWORD = process.env.FOUNDRY_PASSWORD!;

/**
 * Logs in to a Foundry instance and issues a websocket command to retrieve documents
 * @param pack - compendium to retrieve document from (or null to retrieve from the world)
 * @param documentType - type of document; defaults to item (can be actor, journal, or user)
 */
export async function fetchDocuments(pack: string | null, documentType = "Item"): Promise<unknown[]> {
  const loginResp = await fetch(`${BASE_URL}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ userid: USER_ID, password: PASSWORD, action: "join" }),
    redirect: "manual",
  });

  const cookies = loginResp.headers.get("set-cookie") ?? "";
  const sessionToken = cookies.match(/session=([^;]+)/)?.[1] ?? "";
  const cookieHeader = `session=${sessionToken}`;

  return new Promise((resolve, reject) => {
    const socket = io(`${BASE_URL}?session=${sessionToken}`, {
      transports: ["websocket"],
      extraHeaders: { Cookie: cookieHeader },
    });

    socket.on("connect_error", (err) => { socket.disconnect(); reject(err); });

    socket.on("session", () => {
      socket.emit("world", () => {
        socket.emit(
          "modifyDocument",
          { type: documentType, action: "get", operation: pack ? { pack, query: {} } : { query: {} } },
          (response: { result: unknown[] }) => {
            socket.disconnect();
            resolve(response.result);
          }
        );
      });
    });
  });
}

/**
 * Retrieves users from the world. super handy to help determine ownership
 */
export async function fetchUsers(): Promise<Map<string, string>> {
  type FoundryUser = { _id: string; name: string };
  const users = await fetchDocuments(null, "User") as FoundryUser[];
  return new Map(users.map(u => [u._id, u.name]));
}

/**
 * Figure out who owns a thing based on the ownership dictionary from document properties
 */
export function resolveOwnership(
  ownership: Record<string, number>,
  userMap: Map<string, string>,
): Array<{ id: string; name: string; level: number }> {
  return Object.entries(ownership)
    .filter(([id]) => id !== "default")
    .map(([id, level]) => ({ id, name: userMap.get(id) ?? id, level }));
}

export type AttachmentItem = {
  name: string;
  img: string;
  system: {
    description: string;
    type: string;
    hardpoints: { value: number };
    price: { value: number };
    rarity: { value: number; isrestricted?: boolean };
    itemmodifier: Array<{ name: string; system: { description: string; rank: number } }>;
  };
};

export async function fetchAttachmentDetails(pack: string, name: string): Promise<string> {
  const items = await fetchDocuments(pack) as AttachmentItem[];
  const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
  if (!match) return JSON.stringify({ error: `Attachment "${name}" not found.` });
  return JSON.stringify({
    name: match.name,
    img: `![${match.name}](${BASE_URL}/${match.img})`,
    description: match.system.description,
    type: match.system.type,
    hardpoints: match.system.hardpoints.value,
    price: match.system.price.value,
    rarity: match.system.rarity.value,
    restricted: match.system.rarity.isrestricted ?? false,
    qualities: (match.system.itemmodifier ?? []).map(m => ({ name: m.name, description: m.system.description, rank: m.system.rank })),
  });
}

export type ModItem = {
  name: string;
  img: string;
  system: { description: string; type: string; rank: number };
};

export async function fetchModDetails(pack: string, name: string): Promise<string> {
  const items = await fetchDocuments(pack) as ModItem[];
  const match = items.find(i => i.name.toLowerCase() === name.toLowerCase());
  if (!match) return JSON.stringify({ error: `Mod "${name}" not found.` });
  return JSON.stringify({
    name: match.name,
    img: `![${match.name}](${BASE_URL}/${match.img})`,
    description: match.system.description,
    type: match.system.type,
    rank: match.system.rank,
  });
}

export type { Worker as WorkerLike } from "@notionhq/workers";
