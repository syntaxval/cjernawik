// Runs the game at http://localhost:4020/ together with the worker that holds the rooms.
import { spawn } from "node:child_process";

const wrangler = "node_modules/wrangler/bin/wrangler.js";
const run = (...args) => spawn(process.execPath, [wrangler, ...args], { stdio: ["ignore", "inherit", "inherit"] });
const both = [run("dev", "-c", "rooms/wrangler.jsonc", "--port", "4021"), run("pages", "dev", "--port", "4020")];
const stop = () => { for (const one of both) one.kill(); };
for (const one of both) one.on("exit", (code) => { stop(); process.exitCode = code ?? 0; });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, stop);
