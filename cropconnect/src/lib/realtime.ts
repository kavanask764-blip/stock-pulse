/**
 * Lightweight Server-Sent Events hub used for in-app realtime notifications.
 * A production deployment on multiple instances should replace this with
 * Supabase Realtime / Redis pub-sub. The client also polls as a fallback.
 */

type Client = {
  id: string;
  userId: string;
  send: (event: string, data: unknown) => void;
};

const globalForSse = globalThis as unknown as { __ccSseClients?: Map<string, Client> };
const clients = globalForSse.__ccSseClients ?? new Map<string, Client>();
globalForSse.__ccSseClients = clients;

export function addSseClient(client: Client) {
  clients.set(client.id, client);
  return () => clients.delete(client.id);
}

export function publishToUser(userId: string, event: string, data: unknown) {
  for (const client of clients.values()) {
    if (client.userId === userId) {
      try {
        client.send(event, data);
      } catch {
        clients.delete(client.id);
      }
    }
  }
}

export function publishToUsers(userIds: string[], event: string, data: unknown) {
  for (const id of new Set(userIds)) publishToUser(id, event, data);
}

export function sseCount() {
  return clients.size;
}
