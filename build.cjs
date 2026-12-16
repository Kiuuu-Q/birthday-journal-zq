// Run from the journal directory. The first spread is self-contained even on slow connections.
const fs = require('node:fs');
const sharp = require('sharp');
const read = name => fs.readFileSync(name, 'utf8');
const opening = ['desk','wood','first','front18'];
const filenames = fs.readdirSync('assets').filter(name =>
  name.endsWith('.webp') && !name.startsWith('layer_') && !/^arch15-(?!48\.)/.test(name) && name !== 'notes18.webp' && !name.startsWith('arch16-')
);
async function build(offline) {
  const data = {};
  for (const name of filenames) {
    const stem = name.slice(0,-5);
    if (!offline && !opening.includes(stem)) continue;
    const path = 'assets/'+name;
    let bytes = fs.readFileSync(path);
    if (!offline || /^(rollnew|snap\d\.|newmini)/.test(name)) {
      const width = stem === 'wood' ? 700 : stem === 'front18' ? 640 : stem.startsWith('newmini') ? 330 : 1440;
      const optimized = await sharp(bytes).resize({width,withoutEnlargement:true}).webp({quality:79}).toBuffer();
      if (optimized.length < bytes.length) bytes = optimized;
    }
    data[path] = 'data:image/webp;base64,'+bytes.toString('base64');
  }
  if (offline) data['assets/music.m4a']='data:audio/mp4;base64,'+fs.readFileSync('assets/music.m4a').toString('base64');
  const css = read('style.css').replace(/url\((assets\/[\w.-]+)\)/g,(match,path)=>
    data[path] ? 'var(--img-'+path.split('/')[1].split('.')[0]+')' : match);
  const bootstrap = `const embedded = ${JSON.stringify(data)};
for (const [path, dataUrl] of Object.entries(embedded)) {
  const [header, payload] = dataUrl.split(',');
  const bytes = Uint8Array.from(atob(payload), c => c.charCodeAt(0));
  embedded[path] = URL.createObjectURL(new Blob([bytes], { type:header.slice(5,-7) }));
}
function mediaURL(path) {return embedded[path] || path}
for (const [path, url] of Object.entries(embedded)) {
  if (path.endsWith('.webp')) document.documentElement.style.setProperty('--img-'+path.split('/')[1].split('.')[0], 'url("'+url+'")');
}
for (const element of document.querySelectorAll('[data-embedded]')) {
  element.src = mediaURL(element.dataset.embedded);
}`;
  const app = read('app.js');
  const three = offline ? '<script>'+read('three.min.js')+'</script>' : '';
  let template = read('template.html');
  // Hidden layer images only establish the proportions of the three cutouts.
  for (const layer of ['buds','flowers','letter']) {
    const path = 'assets/layer_'+layer+'.webp';
    const {width,height} = await sharp(path).metadata();
    template = template.replace('<img src="'+path+'" alt="">','<span style="display:block;aspect-ratio:'+width+'/'+height+'"></span>');
  }
  const samples = offline ? 'window.pianoSamples='+read('assets/piano-samples.json')+';' : '';
  const html = template
    .replace(/<link rel="preload".*\n/g,'')
    .replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>')
    .replace('assets/background.mp3','assets/music.m4a').replace('preload="auto"','preload="none"')
    .replace(/ src="(assets\/[^"]+)"/g,(match,path)=>data[path]?' data-embedded="'+path+'"':match)
    .replace(/<script src="three.min.js".*<\/script>/,()=>three+'<script>'+samples+bootstrap+'\n'+app+'</script>');
  const dest=offline?'../../../outputs/生日手账-离线版.html':'index.html';
  fs.writeFileSync(dest,html);
  console.log(dest,fs.statSync(dest).size);
}
build(false).then(()=>build(true));
