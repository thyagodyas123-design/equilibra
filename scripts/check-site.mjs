// Validação estática do protótipo: estrutura HTML, idioma, estilo e links internos.
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";

const root = resolve("site");
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f);
  statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") && files.push(p);
});
walk(root);

let errors = 0;
const fail = (f, msg) => { errors++; console.error(`✗ ${f.replace(root + "/", "")}: ${msg}`); };

for (const f of files) {
  const html = readFileSync(f, "utf8");
  if (!/^<!DOCTYPE html>/i.test(html.trim())) fail(f, "falta <!DOCTYPE html>");
  if (!/<html[^>]*lang="pt-BR"/.test(html)) fail(f, 'falta lang="pt-BR"');
  if (!/<title>[^<]+<\/title>/.test(html)) fail(f, "falta <title>");
  if (!/<meta[^>]*name="viewport"/.test(html)) fail(f, "falta meta viewport");
  if (!/assets\/style\.css/.test(html)) fail(f, "não usa assets/style.css");
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(m[0])) fail(f, "imagem sem alt");
  for (const [, href] of html.matchAll(/(?:href|src)="([^"#?]+)/g)) {
    if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(href)) continue;
    if (!existsSync(resolve(dirname(f), href))) fail(f, `link quebrado → ${href}`);
  }
}

console.log(`${files.length} páginas verificadas, ${errors} erro(s).`);
process.exit(errors ? 1 : 0);
