"""Ten darker avatars, made after the colourful neon night one felt too loud: black or near-black backgrounds,
one or two colours, the Hrot star with the eye always in the middle. Nods to things I like: three to Hotline Miami
(night, VHS, the floor), HAL from 2001, Death Stranding's timefall, Matrix code rain, the rune ring of old shooters,
Drive's night road, the fog of Inside and Limbo, and a campfire. Same 7 px grid as the rest, 1008 x 1008.
Run from the site's root folder: python3 tools/avatar/dark.py"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R=''
OUT='assets/lab/avatars/fav/'
src=np.asarray(Image.open(R+'assets/lab/avatars/cross/01-black-white.png').convert('L'))
P=7;N=144
star=src[P//2::P,P//2::P]>128
eye=nd.binary_fill_holes(star)&~star
pupil=nd.binary_fill_holes(eye|star)&star&nd.binary_dilation(eye,iterations=3)&~nd.binary_erosion(nd.binary_fill_holes(star),iterations=0)
# pupil = star pixels inside the eye's filled outline
eyefill=nd.binary_fill_holes(nd.binary_dilation(eye,iterations=1))&nd.binary_erosion(nd.binary_dilation(eye,iterations=1),iterations=0)
pupil=nd.binary_fill_holes(eye)&star
body=star&~pupil
yy,xx=np.mgrid[0:N,0:N]
cx,cy=72,72
rng=np.random.default_rng(44)
B4=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
bayer=np.tile(B4,(N//4,N//4))
def C(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
def canvas(c): a=np.zeros((N,N,3)); a[:]=C(c); return a
def mix(a,mask,c,alpha=1.0):
    a[mask]=a[mask]*(1-alpha)+C(c)*alpha
def dither(t): return t>bayer   # t in 0..1 -> bool
def ring(r,w=1): d=np.hypot(xx-cx+.5,yy-cy+.5); return (d>=r-w/2)&(d<r+w/2)
def outline(m,k=1): return nd.binary_dilation(m,iterations=k)&~m
def shift(m,dx,dy): return np.roll(np.roll(m,dy,0),dx,1)
def vignette(a,strength=.55):
    d=np.hypot(xx-cx,yy-cy)/100; f=np.clip(1-strength*d**2,0,1); a*=f[...,None]
def scan(a,k=.82,keep=None):
    m=np.zeros((N,N),bool); m[::2]=True
    if keep is not None: m&=~keep
    a[m]*=k
def save(a,name):
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
    if len(np.unique(a.reshape(-1,3).astype(np.uint8),axis=0))<=256: im=im.quantize(colors=256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
    im.resize((1008,1008),Image.NEAREST).save(OUT+name+'.png',optimize=True)
    print(name)
def palm(a,x0,base,h,c):
    # trunk curving, fronds
    m=np.zeros((N,N),bool)
    for i in range(h):
        x=int(round(x0+ (i/h)**2*4)); m[base-i, x:x+2]=True
    tx,ty=int(round(x0+4)),base-h
    for ang in np.linspace(-2.6,-0.5,5).tolist()+np.linspace(-0.4,0.6,0).tolist():
        for s in range(14):
            px=int(round(tx+np.cos(ang)*s)); py=int(round(ty+np.sin(ang)*s*0.55+ (s/14)**2*6))
            if 0<=px<N and 0<=py<N: m[py,px]=True; m[min(py+1,N-1),px]=True
    for ang in (0.2,3.0):
        for s in range(13):
            px=int(round(tx+np.cos(ang)*s)); py=int(round(ty+ (s/13)**2*8))
            if 0<=px<N and 0<=py<N: m[py,px]=True; m[min(py+1,N-1),px]=True
    a[m]=C(c)

PINK='#ff3d8b'
# 1 Hotline Miami: night, muted sunset strip, palms, pink edge
a=canvas('#0a080c')
t=np.clip((yy-70)/60,0,1)
mix(a,dither(t*0.9),'#2a0e24'); mix(a,dither(np.clip((yy-100)/30,0,1)*0.8),'#4a1233')
sun=(np.hypot(xx-cx,yy-112)<20)&(yy<118)&((yy%4)!=0)
mix(a,sun,'#5c1a3a')
a[118:]=C('#060406')
for x0,b,h in ((14,118,34),(24,118,26),(112,118,30),(124,118,22)): palm(a,x0,b,h,'#060406')
a[outline(star,2)]=C('#060406'); a[outline(star,1)&~outline(star,0)]=C(PINK)
a[outline(star)]=C(PINK); a[body]=C('#f2eef0'); a[pupil]=C(PINK); a[eye]=C('#0a080c')
scan(a,.86,nd.binary_dilation(star,iterations=1)); save(a,'08-hotline-night')

# 2 Hotline Miami: VHS mask, chromatic split, glitch lines
a=canvas('#08080a')
for y in rng.choice(N,9,replace=False): a[y, :]=C('#141018')
mix(a,shift(star,3,2),'#7a1844'); mix(a,shift(star,-2,-1),'#13505e')
a[body]=C('#eeeaf0'); a[pupil]=C(PINK); a[eye]=C('#08080a')
for y,dx in ((50,4),(51,4),(96,-3)): a[y]=np.roll(a[y],dx,0)
scan(a,.8,star); vignette(a,.35); save(a,'09-hotline-vhs')

# 3 Hotline Miami: dark checker floor, neon pink square frame
a=canvas('#0b0a0d')
u=((xx+yy)//12)%2; v=((xx-yy+144)//12)%2
mix(a,(u^v)==1,'#16121b')
vignette(a,.9)
fr=(np.maximum(abs(xx-cx+.5),abs(yy-cy+.5))>=46)&(np.maximum(abs(xx-cx+.5),abs(yy-cy+.5))<47)
mix(a,nd.binary_dilation(fr,iterations=1),'#3a0f26'); a[fr]=C(PINK)
a[outline(star,2)]=C('#0b0a0d'); a[body]=C('#f2eef0'); a[pupil]=C(PINK); a[eye]=C('#0b0a0d')
save(a,'10-hotline-floor')

# 4 HAL (2001): black, silver star, red lens with glow
a=canvas('#050505')
d=np.hypot(xx-73,yy-50)
for r,c in ((46,'#160202'),(32,'#2a0404'),(22,'#4a0707'),(15,'#701010')): mix(a,dither(np.clip(1-d/r,0,1)*1.6),c)
a[outline(star)]=C('#050505'); a[body]=C('#b9bcc2'); a[eye]=C('#050505')
pd=np.hypot(xx-73,yy-50)
a[pupil]=C('#ff2a1a'); a[pupil&(pd<2.5)]=C('#ffd2a0')
save(a,'11-hal')

# 5 Timefall (Death Stranding): dark, rain, dark star with gold rim
a=canvas('#0b0d0e')
mix(a,dither(np.clip((yy-90)/50,0,1)*.6),'#14181a')
for _ in range(70):
    x=rng.integers(0,N); y=rng.integers(-10,N); L=rng.integers(4,10)
    for s in range(L):
        px,py=x-s//3,y+s
        if 0<=px<N and 0<=py<N: a[py,px]=C('#323a3e')
a[outline(star,2)]=C('#0b0d0e'); a[outline(star)]=C('#c9a44c'); a[body]=C('#15191b'); a[eye]=C('#c9a44c'); a[pupil]=C('#15191b')
save(a,'12-timefall')

# 6 Code rain (Matrix): dim green glyph columns
a=canvas('#030604')
for col in range(1,N,6):
    head=rng.integers(0,N+40); L=rng.integers(20,70)
    for gy in range(0,N,7):
        dist=head-gy
        if 0<=dist<L:
            g=rng.random((5,4))>.5; c=C('#9dffb0') if dist<7 else C('#0e3d1c')*(1-dist/L*.6)+C('#071a0c')*(dist/L*.6)
            sub=a[gy:gy+5,col:col+4]; m=g[:sub.shape[0],:sub.shape[1]]; sub[m]=c
a[outline(star,2)]=C('#030604'); a[outline(star)]=C('#1f8a3c'); a[body]=C('#d8f5dd'); a[eye]=C('#030604'); a[pupil]=C('#3dff6e')
save(a,'13-code-rain')

# 7 Rune ring (Quake/Doom): rust ring, bone star, red eye
a=canvas('#090706')
d=np.hypot(xx-cx+.5,yy-cy+.5)
mix(a,dither(np.clip(1-d/70,0,1)*.5),'#1c120c')
mix(a,ring(56,3),'#5a2c14'); mix(a,ring(50,1),'#3b1d0e')
ang=np.arctan2(yy-cy,xx-cx)
for k in range(12):
    t=k/12*2*np.pi; rx,ry=cx+np.cos(t)*56,cy+np.sin(t)*56
    m=(abs(xx-rx)<2.5)&(abs(yy-ry)<2.5); mix(a,m,'#8a4a20')
a[outline(star,2)]=C('#090706'); a[body]=C('#d6ccb4'); a[eye]=C('#090706'); a[pupil]=C('#d0261a')
save(a,'14-rune')

# 8 Night drive (Drive): black, road in perspective with amber dashes
a=canvas('#07070a')
hor=96
mix(a,(yy==hor),'#2a1c10')
road=(yy>hor)&(abs(xx-cx)<(yy-hor)*1.6)
mix(a,road,'#0e0d10')
edge=(yy>hor)&(abs(abs(xx-cx)-(yy-hor)*1.6)<1)
a[edge]=C('#3a2a18')
for y in range(hor+2,N):
    z=60/(y-hor)
    if int(z*1.2)%2==0:
        w=max(0,int((y-hor)*.04))
        for sgn in (-1,1):
            x=int(cx+sgn*(y-hor)*0.8); a[y,x-w:x+w+1]=C('#c98a28')
for _ in range(25):
    x,y=rng.integers(0,N),rng.integers(0,hor-4); a[y,x]=C('#3a3640')
a[outline(star,2)]=C('#07070a'); a[body]=C('#efece6'); a[eye]=C('#07070a'); a[pupil]=C('#e0a030')
save(a,'15-night-drive')

# 9 Fog (Inside/Limbo): grey fog, black silhouette, only the eye lit
a=canvas('#0a0a0a')
d=np.hypot(xx-cx,yy-60)
g=np.clip(1-d/85,0,1)
for lv,c in ((.15,'#151515'),(.35,'#1f1f1f'),(.55,'#2a2a2a'),(.75,'#343434')): mix(a,dither(np.clip((g-lv+.2)/.2,0,1)),c)
a[star]=C('#050505'); a[eye]=C('#e8e8e8'); a[pupil]=C('#050505')
save(a,'16-fog')

# 10 Embers (campfire, Outer Wilds-ish): black, rising sparks
a=canvas('#080605')
mix(a,dither(np.clip((yy-100)/44,0,1)*.7),'#1e0f07')
for _ in range(60):
    x=rng.normal(cx,30); y=rng.integers(10,N)
    x=int(np.clip(x,0,N-1)); b=1-y/N
    c='#ffb347' if rng.random()<.25 else ('#c2551a' if rng.random()<.5 else '#5a2208')
    a[y,x]=C(c)
a[outline(star,2)]=C('#080605'); a[body]=C('#f3ede4'); a[eye]=C('#080605'); a[pupil]=C('#ff8a2a')
save(a,'17-embers')
