import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const expectedImage = "https://retools.kr/tool/realty/og-image.png";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const route = basePath ? `${basePath.replace(/\/$/, "")}/` : "/";
const ratesRoute = `${basePath ? basePath.replace(/\/$/, "") : ""}/rates/`;
const termsRoute = `${basePath ? basePath.replace(/\/$/, "") : ""}/terms/`;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      const port = typeof address === "object" && address ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

function contentType(filePath) {
  const extension = path.extname(filePath);
  return {
    ".html": "text/html; charset=utf-8",
    ".png": "image/png",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
  }[extension] ?? "application/octet-stream";
}

function startStaticServer(port) {
  const staticRoot = path.join(root, "out");
  const rootWithSeparator = path.resolve(staticRoot) + path.sep;
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url ?? "/", "http://127.0.0.1").pathname);
      const pathWithoutBase = basePath && pathname.startsWith(basePath)
        ? pathname.slice(basePath.length)
        : pathname;
      const relative = pathWithoutBase.replace(/^\/+/, "");
      const candidates = [
        path.join(staticRoot, relative),
        path.join(staticRoot, relative, "index.html"),
        path.join(staticRoot, relative + ".html"),
      ];
      let filePath;
      for (const candidate of candidates) {
        const resolved = path.resolve(candidate);
        if (!resolved.startsWith(rootWithSeparator)) continue;
        try {
          if ((await stat(resolved)).isFile()) {
            filePath = resolved;
            break;
          }
        } catch {
          // Try the next static export candidate.
        }
      }
      if (!filePath) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }
      response.writeHead(200, { "content-type": contentType(filePath) });
      response.end(await readFile(filePath));
    } catch {
      response.writeHead(400);
      response.end("Bad request");
    }
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

async function waitForHtml(baseUrl, routeToWaitFor) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(new URL(routeToWaitFor, baseUrl));
      if (response.ok) return response;
    } catch {
      // The server may still be starting.
    }
    await sleep(250);
  }
  throw new Error("Timed out waiting for " + routeToWaitFor);
}

function metadataValues(html) {
  const values = {};
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    const property = tag.match(/\bproperty=["']([^"']+)["']/i)?.[1];
    const name = tag.match(/\bname=["']([^"']+)["']/i)?.[1];
    const content = tag.match(/\bcontent=["']([^"']*)["']/i)?.[1];
    const key = property ?? name;
    if (key && content !== undefined) values[key] = content;
  }
  return values;
}

const port = await freePort();
let nextProcess;
let staticServer;
let baseUrl;
try {
  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  nextProcess = spawn(process.execPath, [nextBin, "start", "-p", String(port)], {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let nextOutput = "";
  nextProcess.stdout.on("data", (chunk) => { nextOutput += chunk; });
  nextProcess.stderr.on("data", (chunk) => { nextOutput += chunk; });
  await sleep(1000);

  if (nextProcess.exitCode !== null) {
    if (!existsSync(path.join(root, "out"))) {
      throw new Error("next start exited " + nextProcess.exitCode + ":\n" + nextOutput);
    }
    staticServer = await startStaticServer(port);
    baseUrl = "http://127.0.0.1:" + port;
    console.log("next start is unavailable for output: export; checking out/ with a local HTTP server");
  } else {
    baseUrl = "http://127.0.0.1:" + port;
  }

  const html = await (await waitForHtml(baseUrl, route)).text();
  const values = metadataValues(html);
  const required = [
    ["og:image", expectedImage],
    ["og:image:width", "1200"],
    ["og:image:height", "630"],
    ["og:url", "https://retools.kr/tool/realty"],
    ["og:title", values["og:title"]],
    ["og:description", values["og:description"]],
    ["twitter:card", "summary_large_image"],
    ["twitter:image", expectedImage],
  ];
  const failures = required.filter(([name, value]) => !value || (name !== "og:title" && name !== "og:description" && values[name] !== value));
  if (failures.length) {
    throw new Error("Missing or incorrect metadata: " + failures.map(([name, value]) => name + "=" + (value ?? "<missing>")).join(", "));
  }

  const imageUrl = new URL(values["og:image"]);
  if (imageUrl.protocol !== "https:" || imageUrl.href !== expectedImage) {
    throw new Error("og:image is not the expected absolute URL: " + values["og:image"]);
  }
  const localImagePath = `${basePath ? basePath.replace(/\/$/, "") : ""}/og-image.png`;
  const localImageUrl = new URL(localImagePath, baseUrl);
  const imageResponse = await fetch(localImageUrl);
  if (imageResponse.status !== 200) {
    throw new Error("Built image returned HTTP " + imageResponse.status + ": " + localImageUrl.pathname);
  }

  const ratesHtml = await (await waitForHtml(baseUrl, ratesRoute)).text();
  const ratesValues = metadataValues(ratesHtml);
  if (ratesValues["og:image"] !== expectedImage) {
    throw new Error("Rates page is missing the expected og:image: " + (ratesValues["og:image"] ?? "<missing>"));
  }
  if (ratesValues["og:description"] !== ratesValues.description) throw new Error("Rates page og:description must match description");

  const termsHtml = await (await waitForHtml(baseUrl, termsRoute)).text();
  const termsValues = metadataValues(termsHtml);
  if (termsValues["og:url"] === "https://retools.kr/tool/realty") {
    throw new Error("Terms page must not use the home og:url");
  }

  console.log(JSON.stringify({
    route,
    "og:image": values["og:image"],
    "og:image:width": values["og:image:width"],
    "og:image:height": values["og:image:height"],
    "og:title": values["og:title"],
    "og:description": values["og:description"],
    "twitter:card": values["twitter:card"],
    "twitter:image": values["twitter:image"],
    "built-image": { url: localImageUrl.href, status: imageResponse.status },
    "rates-og:image": ratesValues["og:image"] ?? null,
    "terms-og:url": termsValues["og:url"] ?? null,
  }, null, 2));
} finally {
  nextProcess?.kill();
  staticServer?.close();
}
