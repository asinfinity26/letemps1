import fs from 'fs';

const raw = fs.readFileSync('/articles_raw.txt', 'utf8');
console.log("Length:", raw.length);
console.log("Start:", raw.substring(0, 100));
console.log("End:", raw.substring(raw.length - 150));
