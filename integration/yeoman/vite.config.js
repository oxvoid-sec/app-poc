import react from "@vitejs/plugin-react";
import fastGlob from "fast-glob";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import { createHtmlPlugin } from "vite-plugin-html";
import { viteStaticCopy } from "vite-plugin-static-copy";
import pkg from "./package.json";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const sourceRoot = path.join(projectRoot, "src");
const packagesPath = "node_modules/@bnppf";
const providerBuildPath = `${packagesPath}/mfglobal-provider/build`;
const contribAssetsPath = "rsc/contrib/mc_assets";
const assetUrlPrefixes = [
  "/mc_assets/",
  `/${contribAssetsPath}/fonts/`,
  `/${contribAssetsPath}/images/`,
];

const serveRootAssetUrls = {
  name: "fortis-assets:root-urls",
  apply: "serve",
  configureServer({ config: { base }, middlewares }) {
    if (base === "/") return;

    // Les URL absolues émises par le CSS peuvent omettre la base de l’application.
    middlewares.use((request, _response, next) => {
      const { url } = request;
      if (
        url &&
        !url.startsWith(base) &&
        assetUrlPrefixes.some((prefix) => url.startsWith(prefix))
      ) {
        request.url = `${base.slice(0, -1)}${url}`;
      }
      next();
    });
  },
};

function fortisAssets() {
  // Les globs partent de la racine Vite (src) et utilisent des slashs sous Windows aussi.
  const providerDirectory = `../${providerBuildPath}/mc_assets`;
  const providerAssets = `${providerDirectory}/**/*`;
  const targets = [];

  if (fastGlob.sync(providerAssets, { cwd: sourceRoot, dot: true }).length) {
    targets.push({
      src: providerAssets,
      dest: ".",
      rename: { stripBase: providerBuildPath.split("/").length },
    });
  } else {
    console.warn(`[Fortis assets] Aucun fichier trouvé dans ${path.resolve(sourceRoot, providerDirectory)}`);
  }

  for (const kind of ["fonts", "images"]) {
    const dest = `${contribAssetsPath}/${kind}`;
    const src = `../${packagesPath}/**/build/${dest}/*`;
    if (fastGlob.sync(src, { cwd: sourceRoot }).length) {
      targets.push({ src, dest, rename: { stripBase: true } });
    }
  }

  return targets.length ? [serveRootAssetUrls, ...viteStaticCopy({ targets })] : [];
}

function assetFileName(asset) {
  const extension = path.extname(asset.names?.[0] ?? asset.name ?? "").toLowerCase();

  if (/^\.(?:png|jpe?g|svg|gif|ico)$/.test(extension)) {
    return "assets/images/[name].[hash][extname]";
  }
  if (/^\.(?:woff2?|eot|ttf|otf)$/.test(extension)) {
    return "assets/fonts/[name].[hash][extname]";
  }
  if (extension === ".css") return "style[extname]";

  return "assets/[name].[hash][extname]";
}

function configureProxyCookie(cookie) {
  return (proxy) => {
    proxy.on("proxyReq", (proxyRequest, request) => {
      const combinedCookies = [request.headers.cookie, cookie].filter(Boolean).join("; ");
      proxyRequest.setHeader("Cookie", combinedCookies);
    });
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, projectRoot, ["VITE_", "FORTIS_PROXY_COOKIE"]);
  const production = mode === "production";
  const buildDate = new Date().toISOString();
  const banner = `/*!\n * ${pkg.name}\n * Version: ${pkg.version}\n * Build Date: ${buildDate}\n */`;

  return {
    root: sourceRoot,
    envDir: projectRoot,
    publicDir: false,
    base: env.VITE_PUBLIC_PATH || "",
    build: {
      outDir: path.join(projectRoot, "build"),
      emptyOutDir: true,
      assetsDir: "assets",
      assetsInlineLimit: 4096,
      cssCodeSplit: true,
      sourcemap: true,
      minify: production ? "terser" : false,
      terserOptions: {
        compress: { drop_console: true, drop_debugger: true },
        format: { preamble: banner, comments: /^!|@preserve|@license|@cc_on/i },
      },
      rollupOptions: {
        input: { main: path.join(sourceRoot, "index.tsx") },
        output: {
          banner: production ? undefined : banner,
          chunkFileNames: "chunks/[name].chunk.[hash].js",
          entryFileNames: ({ name }) =>
            name === "main" ? "main.js" : "chunks/[name].chunk.[hash].js",
          assetFileNames: assetFileName,
        },
      },
    },
    plugins: [
      react(),
      createHtmlPlugin({
        entry: "/index.tsx",
        minify: production,
        pages: [
          { filename: "index.html", template: "index.html" },
          { filename: "snippet.html", template: "snippet.html" },
        ],
      }),
      fortisAssets(),
    ],
    resolve: {
      extensions: [".ts", ".tsx", ".js", ".jsx", ".json"],
      dedupe: ["react", "react-dom"],
      alias: {
        "@/types": path.join(sourceRoot, "types"),
        "@components": path.join(sourceRoot, "components"),
        "@": sourceRoot,
      },
    },
    define: {
      "process.env": { NODE_ENV: process.env.NODE_ENV ?? mode },
      __APP_VERSION__: JSON.stringify(pkg.version),
      __BUILD_DATE__: JSON.stringify(buildDate),
    },
    server: {
      port: 5173,
      open: true,
      proxy: {
        "^/api(?:/|\\?|$)": {
          target: env.VITE_PROXY_TARGET || "http://localhost:3100",
          changeOrigin: true,
          secure: false,
          ...(env.FORTIS_PROXY_COOKIE && {
            configure: configureProxyCookie(env.FORTIS_PROXY_COOKIE),
          }),
        },
      },
    },
  };
});
