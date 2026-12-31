import fs from "node:fs";
import { adaptRuntime } from "./adapt-runtime.mjs";

const srcFile = fs.readdirSync(".").find((name) => name.startsWith("Purpose-Driven") && fs.statSync(name).isDirectory());
const source = fs.readFileSync(`${srcFile}/app.js`, "utf8");
const out = adaptRuntime(source);
fs.writeFileSync("public/reference/app.js", out);
console.log("wrote public/reference/app.js", out.length, "bytes");
