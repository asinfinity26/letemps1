import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-DH8WjY1Q.js");
  const text = await res.text();

  // Find the exact rubriques list
  // Look for {slug: ... or [{name:
  const rubricsMatch = text.match(/\[\{id:[^,]+,slug:[^,]+,name:[^}]+/);
  console.log("Rubrics match:", rubricsMatch);

  // Search for editions array
  const edIdx = text.indexOf("editions");
  console.log("Editions idx:", edIdx);
  if (edIdx !== -1) {
    console.log(text.substring(edIdx - 100, edIdx + 2000));
  }
}

main().catch(console.error);
