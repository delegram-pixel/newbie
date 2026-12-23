import { registerHooks } from "node:module";

// `server-only` is a Next.js bundler guard with no runtime module in Node.
// Map it to an empty module so the admin acceptance tests can import server code.
const stub = new URL("./server-only.mjs", import.meta.url).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return { url: stub, shortCircuit: true };
    return nextResolve(specifier, context);
  },
});
