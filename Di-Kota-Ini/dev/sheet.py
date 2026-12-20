import sys
from PIL import Image
files=sys.argv[2:];n=len(files);cols=min(n,4);rows=(n+cols-1)//cols
w,h=270,480
s=Image.new('RGB',(cols*w,rows*h))
for i,f in enumerate(files): s.paste(Image.open(f).resize((w,h)),((i%cols)*w,(i//cols)*h))
s.save(sys.argv[1])
