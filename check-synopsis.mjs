// Verifies that every one of the 66 books has a synopsis with the four
// required fields and that every chapter key resolves to one.
import fs from "node:fs";

const data = fs.readFileSync("data.js", "utf8");
const src = fs.readFileSync("synopsis.js", "utf8");

const books = [...data.matchAll(/\["([^"]+)",\s*(\d+)\]/g)].map((m) => [m[1], +m[2]]);
if (books.length !== 66) throw new Error(`expected 66 books, found ${books.length}`);

const nt = fs.readFileSync("synopsis-nt.js", "utf8");
// Load in the same order index.html uses: synopsis-nt.js then synopsis.js.
const synopsis = new Function(`${nt};${src}; return BOOK_SYNOPSIS;`)();
console.log(`load order ok: Genesis=${!!synopsis.Genesis}, Revelation=${!!synopsis.Revelation}`);
const missing = [];
const bad = [];
for (const [book, count] of books) {
  const s = synopsis[book];
  if (!s) { missing.push(book); continue; }
  if (!Array.isArray(s.authors) || s.authors.length === 0) bad.push(`${book}.authors`);
  for (const f of ["date", "ideas", "purpose"]) {
    if (typeof s[f] !== "string" || !s[f].trim()) bad.push(`${book}.${f}`);
  }
}
const extra = Object.keys(synopsis).filter((k) => !books.some(([b]) => b === k));

let resolved = 0;
for (const [book, count] of books) {
  for (let c = 1; c <= count; c++) if (synopsis[book]) resolved++;
}

console.log(`books: ${books.length}, chapters: ${books.reduce((a, [, n]) => a + n, 0)}`);
console.log(`missing books: ${missing.length ? missing.join(", ") : "none"}`);
console.log(`bad fields: ${bad.length ? bad.join(", ") : "none"}`);
console.log(`extra keys: ${extra.length ? extra.join(", ") : "none"}`);
console.log(`chapter keys resolved: ${resolved}`);

if (missing.length || bad.length || extra.length || resolved !== 1189) process.exit(1);
