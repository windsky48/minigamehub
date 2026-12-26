import { readFileSync, writeFileSync } from "node:fs";

const directory = new URL("../../public/games/dawn-route/", import.meta.url);
const json = readFileSync(new URL("game.json", directory), "utf8").replace(/^\uFEFF/, "");
const config = JSON.parse(json);
writeFileSync(new URL("offline-config.js", directory), "const offlineConfig = " + JSON.stringify(config) + ";\n");
