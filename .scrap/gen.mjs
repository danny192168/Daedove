import sharp from 'sharp';
import fs from 'fs';

// Candidate A: calligraphic dove, single silhouette, wing cut by background gap
function candA(bg='#0E1F1B', fg='#F4EFE6', beak='#E26D4A'){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="${bg}"/>
  <defs>
    <mask id="m">
      <rect width="1024" height="1024" fill="#000"/>
      <path fill="#fff" d="M170 790
        C240 776 310 742 372 686
        C446 618 512 534 592 474
        C652 428 716 400 780 392
        C806 389 824 404 822 430
        C819 458 796 476 770 482
        C716 494 676 520 640 558
        C598 602 566 656 522 700
        C472 750 416 788 352 806
        C300 820 250 812 214 792 Z"/>
      <path fill="#fff" d="M470 700
        C452 596 470 486 526 386
        C556 452 580 522 590 596
        C556 646 516 684 470 700 Z"/>
    </mask>
  </defs>
  <g mask="url(#m)">
    <path fill="${fg}" d="M170 790
      C240 776 310 742 372 686
      C446 618 512 534 592 474
      C652 428 716 400 780 392
      C806 389 824 404 822 430
      C819 458 796 476 770 482
      C716 494 676 520 640 558
      C598 602 566 656 522 700
      C472 750 416 788 352 806
      C300 820 250 812 214 792 Z"/>
    <path fill="${fg}" d="M470 700
      C452 596 470 486 526 386
      C556 452 580 522 590 596
      C556 646 516 684 470 700 Z"/>
  </g>
  <path fill="${beak}" d="M780 392 L868 412 L782 436 Z"/>
  <circle cx="788" cy="410" r="9" fill="${bg}"/>
</svg>`;
}

// Candidate B: paper/origami dove, 3 planes
function candB(bg='#0E1F1B', fg='#F4EFE6', fg2='#D9D2C4', beak='#E26D4A'){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="${bg}"/>
  <path fill="${fg}" d="M214 796 L560 720 L700 470 L560 500 L470 640 Z"/>
  <path fill="${fg2}" d="M560 720 L700 470 L760 512 L640 740 Z"/>
  <path fill="${fg}" d="M470 640 L560 500 L520 330 L420 470 Z"/>
  <path fill="${beak}" d="M700 470 L812 488 L706 512 Z"/>
  <circle cx="712" cy="488" r="9" fill="${bg}"/>
</svg>`;
}

// Candidate C: rounded minimal flying dove facing right, one raised wing, clean gap
function candC(bg='#0E1F1B', fg='#F4EFE6', beak='#E26D4A'){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="${bg}"/>
  <path fill="${fg}" d="M206 742
    C286 748 356 720 416 668
    C482 610 528 536 574 470
    C620 404 668 352 730 322
    C756 310 786 304 812 312
    C830 318 838 336 834 356
    C826 388 800 408 770 414
    C716 424 676 452 644 496
    C600 556 568 626 512 682
    C452 742 372 782 292 790
    C262 793 232 782 210 764 Z"/>
  <path fill="${fg}" d="M470 690
    C462 592 488 490 548 402
    C586 470 606 546 612 620
    C572 662 524 688 470 690 Z"/>
  <path fill="${beak}" d="M812 312 L902 336 L816 358 Z"/>
  <circle cx="792" cy="330" r="9" fill="${bg}"/>
</svg>`;
}

// Candidate D: classic dove-of-peace left-facing, plump, olive branch feel removed
function candD(bg='#0E1F1B', fg='#F4EFE6', beak='#E26D4A'){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="${bg}"/>
  <path fill="${fg}" d="M760 300
    C700 250 610 240 540 280
    C470 320 430 400 400 470
    C370 540 320 590 250 610
    C200 624 160 640 150 670
    C230 690 320 682 400 660
    C500 632 580 590 640 530
    C700 470 740 400 760 340 Z"/>
  <path fill="${fg}" d="M470 470 C430 360 440 260 500 190 C540 280 560 380 550 470 C530 486 500 486 470 470 Z"/>
  <path fill="${beak}" d="M540 280 L620 250 L556 330 Z"/>
  <circle cx="548" cy="298" r="9" fill="${bg}"/>
</svg>`;
}

const cands = { A: candA(), B: candB(), C: candC(), D: candD() };
for (const [k,v] of Object.entries(cands)){
  fs.writeFileSync(`.scrap/${k}.svg`, v);
  await sharp(Buffer.from(v)).resize(300,300).png().toFile(`.scrap/${k}.png`);
  await sharp(Buffer.from(v)).resize(72,72).png().toFile(`.scrap/${k}-small.png`);
}
// contact sheet
const imgs = ['A','B','C','D'];
const tiles = [];
for (const k of imgs){
  const big = await sharp(`.scrap/${k}.png`).toBuffer();
  const small = await sharp(`.scrap/${k}-small.png`).toBuffer();
  const row = await sharp({create:{width:400,height:320,channels:4,background:'#00000000'}})
    .composite([{input:big,top:10,left:50},{input:small,top:120,left:320}])
    .png().toBuffer();
  tiles.push(row);
}
await sharp({create:{width:800,height:660,channels:3,background:'#ffffff'}})
  .composite(tiles.map((b,i)=>({input:b,top: Math.floor(i/2)*330, left:(i%2)*400})))
  .png().toFile('.scrap/sheet.png');
console.log('ok');
