import sharp from 'sharp';
import fs from 'fs';

const BODY = `M170 790 C240 776 310 742 372 686 C446 618 512 534 592 474 C652 428 716 400 780 392 C806 389 824 404 822 430 C819 458 796 476 770 482 C716 494 676 520 640 558 C598 602 566 656 522 700 C472 750 416 788 352 806 C300 820 250 812 214 792 Z`;

function svg(inner, bg='#0E1F1B'){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${bg}"/>${inner}</svg>`;
}
const BEAK_EYE = `<path fill="#E26D4A" d="M780 392 L868 412 L782 436 Z"/><circle cx="788" cy="410" r="9" fill="#0E1F1B"/>`;

// E: body + detached elegant raised wing (clear gap)
const WING_E = `M486 656 C486 520 520 392 584 288 C612 240 646 204 690 178 C672 272 650 360 628 444 C604 544 556 624 486 656 Z`;
// A2: big attached wing
const WING_A2 = `M470 690 C462 560 490 425 548 312 C572 264 604 224 648 196 C636 286 620 372 604 452 C586 546 540 632 470 690 Z`;
// F: two-tone attached wing (darker bone)
const WING_F = WING_A2;

const variants = {
  E: svg(`<path fill="#F4EFE6" d="${BODY}"/><path fill="#F4EFE6" d="${WING_E}"/>${BEAK_EYE}`),
  A2: svg(`<path fill="#F4EFE6" d="${BODY}"/><path fill="#F4EFE6" d="${WING_A2}"/>${BEAK_EYE}`),
  F: svg(`<path fill="#F4EFE6" d="${BODY}"/><path fill="#CFC7B7" d="${WING_F}"/>${BEAK_EYE}`),
};

for (const [k,v] of Object.entries(variants)){
  fs.writeFileSync(`.scrap/${k}.svg`, v);
  await sharp(Buffer.from(v)).resize(320,320).png().toFile(`.scrap/${k}.png`);
  await sharp(Buffer.from(v)).resize(64,64).png().toFile(`.scrap/${k}-s.png`);
}
const keys=Object.keys(variants);
const tiles=[];
for (const k of keys){
  const big=await sharp(`.scrap/${k}.png`).toBuffer();
  const small=await sharp(`.scrap/${k}-s.png`).toBuffer();
  tiles.push(await sharp({create:{width:420,height:340,channels:4,background:'#00000000'}})
    .composite([{input:big,top:10,left:40},{input:small,top:130,left:335}]).png().toBuffer());
}
await sharp({create:{width:1260,height:340,channels:3,background:'#ffffff'}})
  .composite(tiles.map((b,i)=>({input:b,top:0,left:i*420}))).png().toFile('.scrap/sheet2.png');
console.log('ok');
