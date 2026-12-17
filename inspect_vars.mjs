import fs from 'fs';

const text = fs.readFileSync('/full_data_block.js', 'utf8');

// Let's print out what other variables or structures exist
const vars = text.match(/([a-zA-Z0-9_$]+)\s*=\s*(\[[^\]]+\]|\{[^\}]+\})/g) || [];
console.log("Found vars count:", vars.length);
vars.forEach((v, i) => {
  if (v.length > 30) {
    console.log(`Var #${i}: ${v.substring(0, 150)}...`);
  }
});
