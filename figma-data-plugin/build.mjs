import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";

fs.mkdirSync("dist", { recursive: true });

await esbuild.build({
  entryPoints: ["src/code.ts"],
  bundle: true,
  outfile: "dist/code.js",
  target: "es2018",
  format: "iife",
});

const uiResult = await esbuild.build({
  entryPoints: ["src/ui.ts"],
  bundle: true,
  write: false,
  target: "es2020",
  format: "iife",
});

const uiHtml = fs.readFileSync("src/ui.html", "utf8");
const inlineScript = `<script>\n${uiResult.outputFiles[0].text}\n</script>`;
const finalHtml = uiHtml.replace("<!-- INLINE_SCRIPT -->", inlineScript);
fs.writeFileSync(path.join("dist", "ui.html"), finalHtml, "utf8");
console.log("Built figma-data-plugin -> dist/code.js & dist/ui.html");
