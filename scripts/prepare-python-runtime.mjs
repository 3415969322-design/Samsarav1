import { cp, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = join(root, "node_modules", "pyodide");
const destination = join(root, "public", "python-runtime");
const runtimeFiles = [
  "pyodide.asm.mjs",
  "pyodide.asm.wasm",
  "pyodide-lock.json",
  "pyodide.mjs",
  "python_stdlib.zip",
];

await mkdir(destination, { recursive: true });
await Promise.all(
  runtimeFiles.map((filename) =>
    cp(join(source, filename), join(destination, filename), { force: true }),
  ),
);
await cp(
  join(root, "src", "features", "python-lab", "python-runtime.worker.mjs"),
  join(destination, "python-runtime.worker.mjs"),
  { force: true },
);

console.log(`Prepared self-hosted Pyodide runtime (${runtimeFiles.length + 1} files).`);
