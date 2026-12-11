import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/render.js', import.meta.url), 'utf8');
const urls = [...source.matchAll(/loadImage\(['"]([^'"]+)['"]\)/g)].map(match => match[1]).concat('/assets/Ci.png');
if (!urls.length) throw new Error('No game image assets found in renderer');
const pngSignature = Buffer.from([137,80,78,71,13,10,26,10]);
for (const path of urls) {
  const file = new URL(`../public${path}`, import.meta.url);
  let bytes;
  try { bytes = await readFile(file); }
  catch { throw new Error(`Missing game image: ${path}`); }
  if (!bytes.subarray(0,8).equals(pngSignature)) throw new Error(`Invalid PNG game image: ${path}`);
}
const font = await readFile(new URL('../public/assets/fonts/KERISKEDU_R.ttf', import.meta.url));
if (font.readUInt32BE(0) !== 65536) throw new Error('Invalid KERIS font asset');
console.log(`Verified ${urls.length} game images and KERIS font.`);
const pretendard=await readFile(new URL('../public/assets/fonts/Pretendard-Bold.woff2',import.meta.url));
if(pretendard.toString('ascii',0,4)!=='wOF2')throw new Error('Invalid Pretendard font asset');
console.log('Verified local Pretendard Bold WOFF2.');
const gunhami=await readFile(new URL('../public/assets/fonts/GFCGunhamiTalks.woff2',import.meta.url));
if(gunhami.toString('ascii',0,4)!=='wOF2')throw new Error('Invalid Gunhami Talks font asset');
console.log('Verified user-provided Gunhami Talks WOFF2.');
const scoreFont=await readFile(new URL('../public/assets/fonts/HSJiptokki-Black.ttf',import.meta.url));
if(scoreFont.readUInt32BE(0)!==65536)throw new Error('Invalid HS Jiptokki font asset');
console.log('Verified user-provided HS Jiptokki score font.');
const peace=await readFile(new URL('../public/assets/fonts/PyeongChangPeace-Bold.ttf',import.meta.url));
if(peace.readUInt32BE(0)!==65536)throw new Error('Invalid PyeongChang Peace font asset');
const bgm=await readFile(new URL('../public/assets/sound/background.mp3',import.meta.url));
if(bgm.length<1000 || !(bgm.toString('ascii',0,3)==='ID3' || (bgm[0]===255 && (bgm[1]&224)===224)))throw new Error('Invalid background MP3 asset');
console.log('Verified PyeongChang Peace Bold and user-provided background music.');
