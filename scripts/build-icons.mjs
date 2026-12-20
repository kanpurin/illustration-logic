import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

// Original nonogram icon, drawn from the game's navy, light grey and gold
// palette. The diamond has matching 1, 3, 5, 3, 1 clues on both axes.
const size=1536;
const navy=[48,74,112],paper=[245,247,251],white=[255,255,255];
const clues=[230,235,244],grid=[187,199,213],outline=[83,96,120],gold=[213,154,34];
const glyphs={
  1:['010','110','010','010','111'],
  3:['111','001','111','001','111'],
  5:['111','100','111','001','111'],
};
function makeMaster(maskable=false){
  const pixels=Buffer.alloc(size*size*3);
  pixels.fill(Buffer.from(navy));
  // The maskable foreground fits inside Android's circular safe area.
  const foreground=maskable ? 0.8 : 1,scale=size/512*foreground;
  const margin=(size-size*foreground)/2;
  const at=value=>Math.round(margin+value*scale);
  function rect(x,y,w,h,color){
    const left=at(x),right=at(x+w),top=at(y),bottom=at(y+h);
    const rgb=Buffer.from(color);
    for(let row=top;row<bottom;row++){
      pixels.fill(rgb,(row*size+left)*3,(row*size+right)*3);
    }
  }
  function panel(x,y,w,h,r,color){
    const left=at(x),right=at(x+w),top=at(y),bottom=at(y+h),radius=r*scale;
    for(let row=top;row<bottom;row++)for(let col=left;col<right;col++){
      const dx=Math.max(left+radius-col,0,col-(right-radius));
      const dy=Math.max(top+radius-row,0,row-(bottom-radius));
      if(dx*dx+dy*dy<=radius*radius){
        const i=(row*size+col)*3;
        pixels[i]=color[0];pixels[i+1]=color[1];pixels[i+2]=color[2];
      }
    }
  }
  function digit(v,cx,cy){
    glyphs[v].forEach((row,r)=>[...row].forEach((bit,c)=>{
      if(bit==='1')rect(cx-6+4*c,cy-10+4*r,4,4,navy);
    }));
  }
  panel(80,80,352,352,28,paper);
  rect(112,112,288,288,white);
  rect(112,112,288,48,clues);
  rect(112,160,48,240,clues);
  const hints=[1,3,5,3,1];
  for(let i=0;i<5;i++){
    digit(hints[i],184+48*i,136);
    digit(hints[i],136,184+48*i);
  }
  // Small gold diamond in the top-left clue corner, echoing the site brand.
  for(let i=-2;i<=2;i++){
    const width=3-Math.abs(i);
    rect(136-width*3,136+i*6-3,width*6,6,gold);
  }
  for(let r=0;r<5;r++)for(let c=0;c<5;c++){
    if(Math.abs(r-2)+Math.abs(c-2)<=2)rect(160+c*48,160+r*48,48,48,r===2&&c===2?gold:navy);
  }
  for(let i=0;i<=5;i++){
    rect(159+i*48,160,2,240,grid);
    rect(160,159+i*48,240,2,grid);
  }
  for(let i=0;i<6;i++){
    rect(159+i*48,112,2,48,grid);
    rect(112,159+i*48,48,2,grid);
  }
  rect(158,158,244,4,outline);
  rect(158,398,244,4,outline);
  rect(158,158,4,244,outline);
  rect(398,158,4,244,outline);
  return pixels;
}
function resize(master,width){
  const result=Buffer.alloc(width*width*3);
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const x0=Math.floor(x*size/width),x1=Math.floor((x+1)*size/width);
    const y0=Math.floor(y*size/width),y1=Math.floor((y+1)*size/width);
    const count=(x1-x0)*(y1-y0),sum=[0,0,0];
    for(let yy=y0;yy<y1;yy++)for(let xx=x0;xx<x1;xx++){
      const i=(yy*size+xx)*3;
      for(let c=0;c<3;c++)sum[c]+=master[i+c];
    }
    const i=(y*width+x)*3;
    for(let c=0;c<3;c++)result[i+c]=Math.round(sum[c]/count);
  }
  return result;
}
function crc32(bytes){
  let value=0xffffffff;
  for(const byte of bytes){
    value^=byte;
    for(let i=0;i<8;i++)value=(value>>>1)^((value&1)?0xedb88320:0);
  }
  return (value^0xffffffff)>>>0;
}
function chunk(name,data){
  const type=Buffer.from(name),header=Buffer.alloc(4),crc=Buffer.alloc(4);
  header.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([type,data])));
  return Buffer.concat([header,type,data,crc]);
}
function png(pixels,width){
  const header=Buffer.alloc(13);
  header.writeUInt32BE(width,0);header.writeUInt32BE(width,4);header[8]=8;header[9]=2;
  const scanlines=Buffer.alloc(width*(width*3+1));
  for(let y=0;y<width;y++)pixels.copy(scanlines,y*(width*3+1)+1,y*width*3,(y+1)*width*3);
  return Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
    chunk('IDAT',deflateSync(scanlines,{level:9})),chunk('IEND',Buffer.alloc(0)),
  ]);
}
mkdirSync('icons',{recursive:true});
const master=makeMaster();
for(const [name,width] of [['apple-touch-icon',180],['icon-192',192],['icon-512',512],['favicon-32',32]]){
  writeFileSync('icons/'+name+'.png',png(resize(master,width),width));
}
writeFileSync('icons/icon-maskable-512.png',png(resize(makeMaster(true),512),512));
console.log('Generated home-screen and browser icons.');
