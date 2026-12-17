import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-DH8WjY1Q.js");
  const text = await res.text();

  // Find Xh definition
  const xhIdx = text.indexOf("Xh=");
  if (xhIdx !== -1) {
    console.log("Found Xh= at:", xhIdx);
    console.log(text.substring(xhIdx, xhIdx + 1200));
  }

  // Find all objects with name or slug
  const rubricMatch = text.match(/slug:`[^`]+`,name:`[^`]+`/g);
  console.log("Rubric matches:", Array.from(new Set(rubricMatch)));

  // Find editions list
  const edMatch = text.match(/number:\s*\d+,\s*title:[^}]+/g) || text.match(/pdf_url:[^}]+/g) || text.match(/date:`[^`]+`[^}]+title:/g);
  console.log("Editions matches:", edMatch);

  // Search for any other arrays in data section (between ug={id:`ePYghfDPMIw`} and the React components)
  const dataStart = text.indexOf("ug={id:`ePYghfDPMIw`}");
  const dataEnd = text.indexOf("function Fg()");
  if (dataStart !== -1 && dataEnd !== -1) {
    console.log("Data block length:", dataEnd - dataStart);
    fs.writeFileSync('/full_data_block.js', text.substring(dataStart, dataEnd));
    console.log("Saved full data block!");
  }
}

main().catch(console.error);
