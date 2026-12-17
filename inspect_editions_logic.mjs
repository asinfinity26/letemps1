import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-DH8WjY1Q.js");
  const text = await res.text();

  // Search for editions data or how editions page works
  const edIdx = text.indexOf("/editions");
  console.log("Found /editions references:");
  let pos = 0;
  while ((pos = text.indexOf("/editions", pos)) !== -1) {
    console.log("--- Ref at", pos);
    console.log(text.substring(Math.max(0, pos - 150), pos + 300));
    pos += 9;
  }
}

main().catch(console.error);
