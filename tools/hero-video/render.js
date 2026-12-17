const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('file:///tmp/vid/scene.html');const N=+process.argv[2]||360,FPS=30;
for(let i=0;i<N;i++){const d=await p.evaluate(t=>draw(t),i/FPS);fs.writeFileSync(`/tmp/vid/frames/f${String(i).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'));}
await b.close();})();
