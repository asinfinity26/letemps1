import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-DH8WjY1Q.js");
  const text = await res.text();

  // Find the exact dg images object
  const dgStart = text.indexOf("dg={");
  const dgEnd = text.indexOf("};", dgStart);
  console.log("Images object:", text.substring(dgStart, dgEnd + 2));

  // Find the exact articles array
  // starts after dg.une, [
  const arrStart = text.indexOf("[{id:`a1`", dgEnd);
  // ends at ].slice(0,7)
  const arrEnd = text.indexOf("}].slice(0,7)", arrStart);
  const articlesRaw = text.substring(arrStart, arrEnd + 2);
  console.log("Articles raw length:", articlesRaw.length);

  // Write articles and images to a json/ts file
  fs.writeFileSync('/articles_raw.txt', articlesRaw);
}

main().catch(console.error);
