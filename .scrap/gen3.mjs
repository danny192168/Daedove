import sharp from 'sharp';
import fs from 'fs';
const BODY = `M170 790 C240 776 310 742 372 686 C446 618 512 534 592 474 C652 428 716 400 780 392 C806 389 824 404 822 430 C819 458 796 476 770 482 C716 494 676 520 640 558 C598 602 566 656 522 700 C472 750 416 788 352 806 C300 820 250 812 214 792 Z`;
function svg(inner, bg='#0E1F1B'){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${bg}"/>${inner}</svg>`;
}
const BEAK_EYE = `<path fill="#E26D4A" d="M778 394 L872 414 L780 440 Z"/><circle cx="788" cy="412" r="10" fill="#0E1F1B"/>`;
const WING_E2 = `M470 672 C470 528 506 392 574 284 C604 232 642 194 690 166 C676 270 656 364 632 452 C606 560 552 642 470 672 Z`;
// E3: double feather (two stacked crescents)
const WING_E3A = `M470 672 C470 528 506 392 574 284 C604 232 642 194 690 166 C676 270 656 364 632 452 C606 560 552 642 470 672 Z`;
const WING_E3B = `M500 640 C512 540 544 448 600 372 C578 452 560 536 548 622 C532 648 516 650 500 640 Z`;
// E4: slightly rounded, thicker wing tip
const WING_E4 = `M472 668 C470 526 508 388 578 278 C612 224 654 188 704 158 C686 268 662 364 636 454 C608 562 552 640 472 668 Z`;

const variants = {
  E2: svg(`<path fill="#F4EFE6" d="${BODY}"/><path fill="#F4EFE6" d="${WING_E2}"/>${BEAK_EYE}`),
  E3: svg(`<path fill="#F4EFE6" d="${BODY}"/><path fill="#F4EFE6" d="${WING_E3A}"/><path fill="#0E1F1B" d="${WING_E3B}"/><path fill="#F4EFE6" d="${WING_E3B}"/>${BEAK_EYE}`),
  E4: svg(`<path fill="#F4EFE6" d="${BODY}"/><path fill="#F4EFE6" d="${WING_E4}"/>${BEAK_EYE}`),
};
for (const [k,v] of Object.entries(variants)){
  fs.writeFileSync(`.scrap/${k}.svg`, v);
  await sharp(Buffer.from(v)).resize(360,360).png().toFile(`.scrap/${k}.png`);
  await sharp(Buffer.from(v)).resize(48,48).png().toFile(`.scrap/${k}-48.png`);
}
const keys=Object.keys(variants); const tiles=[];
for (const k of keys){
  const big=await sharp(`.scrap/${k}.png`).toBuffer();
  const s48=await sharp(`.scrap/${k}-48.png`).toBuffer();
  tiles.push(await sharp({create:{width:460,height:400,channels:4,background:'#00000000'}})
    .composite([{input:big,top:10,left:20},{input:s48,top:150,left:400}]).png().toBuffer());
}
await sharp({create:{width:1380,height:400,channels:3,background:'#ffffff'}})
  .composite(tiles.map((b,i)=>({input:b,top:0,left:i*460}))).png().toFile('.scrap/sheet3.png');
console.log('ok');
