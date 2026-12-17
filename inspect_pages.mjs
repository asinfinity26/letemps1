import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-DH8WjY1Q.js");
  const text = await res.text();

  // Find functions xD, SD, wD, hR, gR, etc.
  const components = ['_D', 'bD', 'xD', 'SD', 'wD', 'hR', 'gR'];
  for (const name of components) {
    const reg = new RegExp(`function\\s+${name}\\s*\\(`, 'g');
    const match = reg.exec(text);
    if (match) {
      console.log(`\n================== ${name} ==================`);
      console.log(text.substring(match.index, match.index + 2000));
    } else {
      console.log(`Not found by function ${name}(, searching ${name}=`);
      const reg2 = new RegExp(`(?:var|let|const)\\s+${name}\\s*=`, 'g');
      const match2 = reg2.exec(text);
      if (match2) {
        console.log(`\n================== ${name} ==================`);
        console.log(text.substring(match2.index, match2.index + 2000));
      }
    }
  }
}

main().catch(console.error);
