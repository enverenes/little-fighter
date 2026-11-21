from PIL import Image,ImageDraw
import numpy as np,json,re,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
# Deterministic import: isolate authored cells, nearest-neighbor downsample, palette snap.
def cuts(counts,n):
 size=len(counts); out=[0]
 for i in range(1,n):
  center=size*i/n; lo=max(out[-1]+1,int(center-size/n*.22)); hi=int(center+size/n*.22)
  scores=np.convolve(counts,np.ones(5),mode='same'); candidates=np.arange(lo,hi)
  score=scores[lo:hi]+abs(candidates-center)*.02
  out.append(int(candidates[np.argmin(score)]))
 return out+[size]
def run(src,dest,cols,rows,height,ref,fx=False):
 a=np.array(Image.open(root/src).convert('RGBA')); mask=a[:,:,3]>=160; a[:,:,3]=np.where(mask,255,0)
 ys=cuts(mask.sum(axis=1),rows)
 if fx and Path(dest).stem=='water':ys=[0,380,557,850,a.shape[0]]
 if fx and Path(dest).stem=='enemy':ys=[0,260,483,707,a.shape[0]]
 cells=[]
 for row in range(rows):
  xs=cuts(mask[ys[row]:ys[row+1]].sum(axis=0),cols)
  for col in range(cols):
   cell=Image.fromarray(a[ys[row]:ys[row+1],xs[col]:xs[col+1]])
   if cols==6 and not fx:
    from scipy.ndimage import label
    part=np.array(cell);labels,_=label(part[:,:,3]>0,np.ones((3,3)));sizes=np.bincount(labels.ravel());sizes[0]=0;main=int(sizes.argmax());part[:,:,3]=np.where(labels==main,255,0);cell=Image.fromarray(part)
   box=cell.getbbox()
   if not box: raise Exception(f'Empty {src} frame {len(cells)}')
   cells.append((cell,box))
 if Path(dest).stem=='isana' and cols==6:
  from scipy.ndimage import label,find_objects
  labels,_=label(mask,np.ones((3,3)));sizes=np.bincount(labels.ravel()); mapped={}
  for n,obj in enumerate(find_objects(labels),1):
   if obj is None or sizes[n]<1000:continue
   yy,xx=obj; row=next((j for j,edge in enumerate([240,465,700,928,1080,1255]) if yy.start<edge),5); col=min(5,int(((xx.start+xx.stop)/2)/a.shape[1]*6));part=a[yy,xx].copy();part[:,:,3]=np.where(labels[yy,xx]==n,255,0);cell=Image.fromarray(part);mapped[row*6+col]=(cell,cell.getbbox())
  mapped[32]=mapped[26];mapped[33]=mapped[27]
  cells=[mapped[i] for i in range(36)]
 scale=height/(cells[ref][1][3]-cells[ref][1][1]); cw,ch=160,112; origin=[80,88]
 if Path(dest).stem=='enemy-warden':cw=200;origin=[100,88]
 if fx: scale=96/max(max(b[2]-b[0],b[3]-b[1]) for _,b in cells); cw=ch=128;origin=[64,112]
 id=Path(dest).stem
 palette=None
 txt=(root/'src/core-sprites.ts').read_text();m=re.search(r'\b'+re.escape(id)+r": \[([^\]]+)\]",txt)
 if m: palette=[bytes.fromhex(s) for s in re.findall("'([0-9a-f]{6})'",m[1])]
 if id in ['isana','harpoon']:palette=[bytes.fromhex(s) for s in ['241d30','393047','674775','936095','c093b2','eee1d1','746778','a6a0ba','d9d4de','744631','ab7047','dda16b','2b303e','454758','655d67','704b31','ae803b','e3b66a']]
 if not palette:
  opaque=a[mask,:3]; sample=Image.fromarray(opaque.reshape((1,len(opaque),3))); quant=sample.quantize(colors=24,method=Image.Quantize.MEDIANCUT); palette=[bytes(quant.getpalette()[i*3:i*3+3]) for i in range(24)]
 atlas=Image.new('RGBA',(cw*cols,ch*rows)); data=[];preview=Image.new('RGB',(cw*cols*3,ch*rows*3),(30,40,49));draw=ImageDraw.Draw(preview)
 for i,(cell,box) in enumerate(cells):
  if Path(dest).stem=='isana' and cols==6:
   registration=[0,6,6,18,24,35][i//6]; rb=cells[registration][1];scale=height/(rb[3]-rb[1])
  x0,y0,x1,y1=box; pix=np.array(cell); boot=pix[max(y0,y1-12):y1,:,3]>=160; bx=np.where(boot)[1]; pivot=float(np.median(bx)) if len(bx) else (x0+x1)/2
  if fx:pivot=(x0+x1)/2
  resized=cell.resize((round(cell.width*scale),round(cell.height*scale)),Image.Resampling.NEAREST)
  frame=Image.new('RGBA',(cw,ch));frame.paste(resized,(round(origin[0]-pivot*scale),round(origin[1]-y1*scale)))
  p=np.array(frame); visible=p[:,:,3]>0
  if palette:
   colors=np.array([list(c) for c in palette],dtype=np.int32); rgb=p[visible,:3].astype(np.int32);nearest=((rgb[:,None]-colors[None])**2).sum(axis=2).argmin(axis=1);p[visible,:3]=colors[nearest];frame=Image.fromarray(p)
  else:
   quant=frame.convert('RGB').quantize(colors=24,method=Image.Quantize.MEDIANCUT).convert('RGB'); frame=Image.merge('RGBA',(*quant.split(),frame.getchannel('A')))
  bounds=frame.getbbox(); atlas.paste(frame,((i%cols)*cw,(i//cols)*ch));data.append({'box':[bounds[0],bounds[1],bounds[2]-bounds[0],bounds[3]-bounds[1]],'origin':origin})
  preview.paste(frame.resize((cw*3,ch*3),Image.Resampling.NEAREST),((i%cols)*cw*3,(i//cols)*ch*3),frame.resize((cw*3,ch*3),Image.Resampling.NEAREST));draw.text(((i%cols)*cw*3+4,(i//cols)*ch*3+4),str(i),fill='white')
 output=root/dest;output.parent.mkdir(parents=True,exist_ok=True);atlas.save(output); output.with_suffix('.json').write_text(json.dumps({'cols':cols,'cell':[cw,ch],'frames':data},indent=2));preview.save('/tmp/'+id+'-review.png');print(dest,'scale',scale,'frames',len(data))
if __name__=='__main__':run(sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),float(sys.argv[5]),int(sys.argv[6]),len(sys.argv)>7)
