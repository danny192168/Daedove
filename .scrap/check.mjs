import sharp from 'sharp';
// icon | foreground(on evergreen) | mono(on evergreen) | splash(on paper) | favicon
const icon = await sharp('assets/icon.png').resize(300,300).toBuffer();
const bg = await sharp('assets/android-icon-background.png').resize(300,300).toBuffer();
const fg = await sharp('assets/android-icon-foreground.png').resize(300,300).toBuffer();
const fore = await sharp(bg).composite([{input:fg}]).png().toBuffer();
const mono = await sharp('assets/android-icon-monochrome.png').resize(300,300).toBuffer();
const monoOn = await sharp({create:{width:300,height:300,channels:4,background:'#0E1F1B'}}).composite([{input:mono}]).png().toBuffer();
const splash = await sharp('assets/splash-icon.png').resize(300,300).toBuffer();
const splashOn = await sharp({create:{width:300,height:300,channels:4,background:'#F2EEE6'}}).composite([{input:splash}]).png().toBuffer();
const fav = await sharp('assets/favicon.png').resize(96,96).toBuffer();
await sharp({create:{width:1600,height:340,channels:3,background:'#ffffff'}})
 .composite([
   {input:icon,top:20,left:20},
   {input:fore,top:20,left:340},
   {input:monoOn,top:20,left:660},
   {input:splashOn,top:20,left:980},
   {input:fav,top:120,left:1320},
 ]).png().toFile('.scrap/check.png');
console.log('ok');
