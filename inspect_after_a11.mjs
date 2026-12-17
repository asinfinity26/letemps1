import fs from 'fs';

const text = fs.readFileSync('/full_data_block.js', 'utf8');

// Find where a11 ends
const idxA11 = text.indexOf("a11");
if (idxA11 !== -1) {
  console.log("After a11:");
  console.log(text.substring(idxA11, idxA11 + 3500));
}
