// The connection to the other players. A room is a code in the address, such as /#pokoj/abcdefghij.
const CODE = /^#pokoj\/([a-z0-9]{10})$/;
export const readRoom = (hash = location.hash) => hash.match(CODE)?.[1];
export const roomLink = (code) => `${location.origin}/#pokoj/${code}`;
export function newRoom() {
  const letters = "abcdefghijkmnpqrstuvwxyz23456789"; // without the ones that look alike
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => letters[n % letters.length]).join("");
}

/** Keeps a connection open and opens it again when it breaks. */
function connect(path, onMessage, onChange) {
  let socket, delay = 1000, beat, heardAt = 0;
  const send = (message) => { if (socket?.readyState !== 1) return false; socket.send(JSON.stringify(message)); return true; };
  function open() {
    try { socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}${path}`); } catch { return; }
    const mine = socket;
    mine.onopen = () => {
      delay = 1000; heardAt = Date.now(); onChange(true);
      clearInterval(beat); beat = setInterval(() => { if (Date.now() - heardAt > 130_000) return mine.close(); if (mine.readyState === 1) mine.send("ping"); }, 25_000);
    };
    mine.onmessage = ({ data }) => { heardAt = Date.now(); if (data === "pong") return; let message; try { message = JSON.parse(data); } catch { return; } onMessage(message); };
    mine.onclose = () => { clearInterval(beat); onChange(false); setTimeout(open, delay * (0.8 + Math.random() * 0.4)); delay = Math.min(delay * 2, 20_000); };
  }
  open();
  return send;
}

/** Counts everyone who has the site open. */
export function openLobby(onCount) { connect("/api/lobby", (m) => { if (m.t === "people") onCount(m.here); }, (isUp) => { if (!isUp) onCount(0); }); }

/** `on` has people(), scene(scene), act(message) and status(isUp). Without a code everything stays in this browser. */
export function openRoom(code, on) {
  const room = { isOn: Boolean(code), isHost: !code, isUp: !code, you: "me", here: 1, players: ["me"], send: () => false, play() {} };
  if (!code) return room;
  let isPlaying = false;
  const greet = () => { room.send({ t: "play" }); if (document.hidden) room.send({ t: "away" }); };
  room.send = connect(`/api/room/${code}`, (m) => {
    if (m.t === "people") { const before = { here: room.here, isHost: room.isHost }; Object.assign(room, { you: m.you, here: m.here, players: m.players, isHost: isPlaying && m.isHost }); on.people(before); }
    if (m.t === "scene") on.scene(m.scene);
    if (m.t === "do") on.act(m);
  }, (isUp) => { room.isUp = isUp; if (isUp && isPlaying) greet(); on.status(isUp); });
  room.play = () => { isPlaying = true; greet(); };
  // A hidden page draws nothing, so someone else has to run the world meanwhile.
  document.addEventListener("visibilitychange", () => { if (isPlaying) room.send({ t: document.hidden ? "away" : "back" }); });
  return room;
}
