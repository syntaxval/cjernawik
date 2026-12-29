// Rooms where several people play together, and the lobby that counts everyone on the site.
// Each room is one Durable Object. It passes messages on, knows who is here and picks whose browser runs the world.
import { DurableObject } from "cloudflare:workers";

const MOST_PEOPLE = 40, MOST_LETTERS = 60_000, MESSAGES_PER_SECOND = 25;
const LOST = 150_000; // ms without a ping, after which a connection counts as dead. Browsers slow the timers of hidden tabs.
const SILENT = 20_000; // ms without a scene, after which the others may ask for a new host
const MONTH = 30 * 86_400_000;

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.pace = new WeakMap();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch() {
    if (this.open().length >= MOST_PEOPLE && !this.ctx.id.equals(this.env.ROOMS.idFromName("lobby"))) return new Response("Pokój jest pełny.", { status: 503 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), at: Date.now(), isPlaying: false, isAway: false, isHost: false, spokeAt: 0 });
    this.tellPeople();
    return new Response(null, { status: 101, webSocket: client });
  }

  open(except) {
    return this.ctx.getWebSockets().filter((ws) => {
      if (ws === except || ws.readyState !== 1) return false;
      const seen = Math.max(ws.deserializeAttachment().at, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0);
      if (Date.now() - seen < LOST) return true;
      try { ws.close(1001, "lost"); } catch {}
      return false;
    });
  }

  /** The host stays the host until it leaves or looks away. Then the one who has played longest takes over. */
  tellPeople(except) {
    const all = this.open(except).map((ws) => [ws, ws.deserializeAttachment()]), active = all.filter(([, who]) => who.isPlaying && !who.isAway);
    const host = active.find(([, who]) => who.isHost) ?? active.sort(([, a], [, b]) => a.at - b.at)[0];
    for (const pair of all) { const [ws, who] = pair, isHost = pair === host; if (who.isHost !== isHost) { who.isHost = isHost; who.spokeAt = Date.now(); ws.serializeAttachment(who); } }
    const players = active.map(([, who]) => who.id);
    for (const [ws, who] of all) this.send(ws, { t: "people", you: who.id, here: all.length, players, isHost: who.isHost });
  }
  send(ws, message) { try { ws.send(JSON.stringify(message)); } catch {} }

  isTooFast(ws) {
    const second = Math.floor(Date.now() / 1000), pace = this.pace.get(ws);
    if (pace?.second !== second) { this.pace.set(ws, { second, count: 1 }); return false; }
    return ++pace.count > MESSAGES_PER_SECOND;
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > MOST_LETTERS || this.isTooFast(ws)) return;
    let message;
    try { message = JSON.parse(raw); } catch { return; }
    const who = ws.deserializeAttachment(), change = (over) => ws.serializeAttachment(Object.assign(who, over));
    if (message?.t === "play" || message?.t === "back") {
      if (message.t === "play") change({ isPlaying: true, isAway: false, at: Date.now() }); else change({ isAway: false });
      const scene = await this.ctx.storage.get("scene");
      if (scene) this.send(ws, { t: "scene", scene });
      this.tellPeople();
    } else if (message?.t === "away") { change({ isAway: true, isHost: false }); this.tellPeople(); }
    else if (message?.t === "scene" && who.isHost && message.scene) {
      change({ spokeAt: Date.now() });
      for (const other of this.open(ws)) if (other.deserializeAttachment().isPlaying) this.send(other, { t: "scene", scene: message.scene });
      await this.ctx.storage.put("scene", message.scene);
      if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + MONTH);
    } else if (message?.t === "do" && who.isPlaying) {
      if (who.isHost) change({ spokeAt: Date.now() });
      // Everyone gets it in the same order, the sender too.
      for (const other of this.open()) if (other.deserializeAttachment().isPlaying) this.send(other, { ...message, from: who.id, isFromHost: who.isHost });
    } else if (message?.t === "stuck" && who.isPlaying && !who.isHost) {
      for (const other of this.open()) { const them = other.deserializeAttachment(); if (them.isHost && Date.now() - them.spokeAt > SILENT) { Object.assign(them, { isHost: false, isAway: true }); other.serializeAttachment(them); } }
      this.tellPeople();
    }
  }
  webSocketClose(ws) { try { ws.close(); } catch {} this.tellPeople(ws); }
  webSocketError(ws) { this.tellPeople(ws); }

  /** A room that nobody has open is forgotten after a month. */
  async alarm() { if (this.open().length) await this.ctx.storage.setAlarm(Date.now() + MONTH); else await this.ctx.storage.deleteAll(); }
}

// Nobody visits this worker directly. The game reaches the rooms through /api/room/* and /api/lobby.
export default { fetch: () => new Response("Tu nic nie ma.", { status: 404 }) };
