// Cloudflare Pages runs this for /api/*. Everything else is a static file from site/.
import hall from "../../worker/index.js";

/** Rooms and the lobby are WebSockets, and each one lives in its own Durable Object (rooms/index.js). */
function room(request, env) {
  const { pathname, host } = new URL(request.url), name = pathname === "/api/lobby" ? "lobby" : pathname.match(/^\/api\/room\/([a-z0-9]{10})$/)?.[1];
  if (!name) return;
  if (request.headers.get("Upgrade") !== "websocket") return new Response("Tu trzeba WebSocketu.", { status: 426 });
  // Other websites must not be able to connect.
  let from; try { from = new URL(request.headers.get("Origin")).host; } catch {}
  if (from !== host) return new Response("Stąd nie można.", { status: 403 });
  if (!env.ROOMS) return new Response("Pokoje są zamknięte.", { status: 503 });
  return env.ROOMS.get(env.ROOMS.idFromName(name)).fetch(request);
}
export const onRequest = ({ request, env }) => room(request, env) ?? hall.fetch(request, env);
