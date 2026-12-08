import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, renameSync, watch, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const directory = dirname(fileURLToPath(import.meta.url));
const output = join(directory, "bgfe-sp01.mockoon.json");

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`${relative(directory, file)} : ${error.message}`, { cause: error });
  }
}

function readFragments(folder) {
  const path = join(directory, folder);
  return readdirSync(path)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => readJson(join(path, name)));
}

function serializeContent(value) {
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

function assemble() {
  const environment = readJson(join(directory, "environment.json"));
  const routes = readFragments("routes").map((route) => ({
    ...route,
    responses: route.responses.map((response) => ({
      ...response,
      body: serializeContent(response.body),
    })),
  }));
  const data = readFragments("data").map((bucket) => ({
    ...bucket,
    value: serializeContent(bucket.value),
  }));

  const content = JSON.stringify({
    ...environment,
    routes,
    rootChildren: routes.map(({ uuid }) => ({ type: "route", uuid })),
    data,
  }, null, 2) + "\n";

  if (existsSync(output) && readFileSync(output, "utf8") === content) return;

  // Mockoon watches the assembled file. Publish it only after the write is complete.
  const temporary = join(directory, `.mockoon-${process.pid}.tmp`);
  writeFileSync(temporary, content);
  renameSync(temporary, output);
  console.log(`Configuration assemblée : ${relative(process.cwd(), output)}`);
}

function serve() {
  const require = createRequire(import.meta.url);
  const manifest = require.resolve("@mockoon/cli/package.json");
  const cli = resolve(dirname(manifest), readJson(manifest).bin["mockoon-cli"]);
  const server = spawn(process.execPath, [
    cli, "start", "--data", output, "--watch", "--disable-log-to-file", "--disable-admin-api",
  ], { stdio: "inherit" });

  let pending;
  const watcher = watch(directory, { recursive: true }, (_event, fileName) => {
    const [folder] = fileName?.split(/[/\\]/) ?? [];
    if (folder && !["environment.json", "routes", "data"].includes(folder)) return;
    clearTimeout(pending);
    pending = setTimeout(() => {
      try {
        assemble();
      } catch (error) {
        console.error(`Configuration non rechargée : ${error.message}`);
      }
    }, 100);
  });

  function closeWatcher() {
    clearTimeout(pending);
    watcher.close();
  }

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      closeWatcher();
      server.kill(signal);
    });
  }

  server.once("error", (error) => {
    closeWatcher();
    console.error(error.message);
    process.exitCode = 1;
  });
  server.once("exit", (code) => {
    closeWatcher();
    process.exitCode = code ?? 0;
  });
}

try {
  assemble();
  if (process.argv[2] === "serve") serve();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
