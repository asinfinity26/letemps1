import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-DH8WjY1Q.js");
  const text = await res.text();

  // Find the exact articles array
  const dgEnd = text.indexOf("};", text.indexOf("dg={"));
  const arrStart = text.indexOf("[{id:`a1`", dgEnd);
  const arrEnd = text.indexOf("}].slice(0,7)", arrStart);
  let rawArticles = text.substring(arrStart, arrEnd + 1);

  // We need to replace dg.politique with actual url string, etc.
  const images = {
    politique: "https://media.base44.com/images/public/6ad350161b96842a13df8530/397ae5e84_generated_image.png",
    skyline: "https://media.base44.com/images/public/6ad350161b96842a13df8530/085c73095_generated_image.png",
    marche: "https://media.base44.com/images/public/6ad350161b96842a13df8530/cdb22a89d_generated_image.png",
    port: "https://media.base44.com/images/public/6ad350161b96842a13df8530/8ea3a6ec4_generated_image.png",
    foot: "https://media.base44.com/images/public/6ad350161b96842a13df8530/63122f5d0_generated_image.png",
    peintre: "https://media.base44.com/images/public/6ad350161b96842a13df8530/6200619c9_generated_image.png",
    chef: "https://media.base44.com/images/public/6ad350161b96842a13df8530/d2877797d_generated_image.png",
    kiosque: "https://media.base44.com/images/public/6ad350161b96842a13df8530/86175c5de_generated_image.png",
    ecole: "https://media.base44.com/images/public/6ad350161b96842a13df8530/d2d77e20d_generated_image.png",
    radio: "https://media.base44.com/images/public/6ad350161b96842a13df8530/bf8172b96_generated_image.png",
    une: "https://media.base44.com/images/public/user_6ab1d576fc8f20281531c010/c3bc62392_CRRRR.png"
  };

  for (const [key, val] of Object.entries(images)) {
    rawArticles = rawArticles.replaceAll(`dg.${key}`, `"${val}"`);
  }

  // Evaluate rawArticles safely in node to get JSON
  const articles = eval(`(${rawArticles})`);
  console.log("Parsed articles count:", articles.length);

  fs.writeFileSync('/src/data/articles.json', JSON.stringify(articles, null, 2));
  console.log("Saved /src/data/articles.json!");
}

main().catch(console.error);
