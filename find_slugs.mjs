import fs from 'fs';

const text = fs.readFileSync('/extracted_data.js', 'utf8');

// Find matches for Xh or rubriques array
const reg = /Xh\s*=\s*(\[[^\]]+\])/;
const m = text.match(reg);
if (m) {
  console.log("Xh array:", m[1]);
} else {
  // Let's find any array of objects with slug:
  const reg2 = /\[\s*\{[^}]*slug:[^}]+\}[^\]]*\]/g;
  let m2;
  while ((m2 = reg2.exec(text)) !== null) {
    console.log("Found slug array:", m2[0].substring(0, 300));
  }
}
