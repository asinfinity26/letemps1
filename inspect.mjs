import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-DH8WjY1Q.js");
  const text = await res.text();

  // Find articles array start
  const startIdx = text.indexOf("ug={id:`ePYghfDPMIw`}");
  if (startIdx !== -1) {
    const slice = text.substring(startIdx, startIdx + 30000);
    fs.writeFileSync('/extracted_data.js', slice);
    console.log("Saved slice of length", slice.length);
  }
}

main().catch(console.error);
