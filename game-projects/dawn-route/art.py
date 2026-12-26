from PIL import Image, ImageDraw
import random
from pathlib import Path
out = Path(__file__).resolve().parents[2] / 'public/games/dawn-route'
# Draw in world coordinates on a finer native pixel grid.
SCALE = 3

class PixelDrawing:
    def __init__(self, image):
        self.pen = ImageDraw.Draw(image)

    def coords(self, points):
        if isinstance(points[0], tuple):
            return [(round(x*SCALE), round(y*SCALE)) for x,y in points]
        return tuple(round(v*SCALE) for v in points)

    def rectangle(self, points, fill):
        self.pen.rectangle(self.coords(points), fill=fill)

    def ellipse(self, points, fill):
        self.pen.ellipse(self.coords(points), fill=fill)

    def polygon(self, points, fill):
        self.pen.polygon(self.coords(points), fill=fill)

    def line(self, points, fill, width=1):
        self.pen.line(self.coords(points), fill=fill, width=max(1,round(width*SCALE)))

for level in range(3):
    rng=random.Random(200+level)
    im=Image.new('RGB',(480*SCALE,208*SCALE))
    d=PixelDrawing(im)
    sky, mist, shadow, face, accent=[('#ffc7a1','#dfafa2','#594859','#a27671','#ffd79c'),('#566e90','#8296aa','#27384e','#465367','#de8458'),('#384957','#566469','#1d3039','#33454b','#9dc7bb')][level]
    d.rectangle((0,0,480,208),fill=sky)
    # Narrow bands carry the sky from its upper hue into the horizon haze.
    for y in range(0,118,2):
        t=y/160
        color=tuple(round(int(sky[k:k+2],16)*(1-t)+int(mist[k:k+2],16)*t) for k in (1,3,5))
        d.rectangle((0,y,480,y+2),color)
    if level==0:d.ellipse((335,15,363,43),fill='#ffe9bb')
    for x in range(-6,480,19):
        top=rng.randint(33,78)
        d.rectangle((x,top,x+17,122),fill=mist)
        for y in range(top+4,100,9):d.rectangle((x+4,y,x+7,y+2),fill=sky)
    for x in range(-24,480,55):
        y=rng.randrange(67,89)
        d.rectangle((x,y,x+51,144),fill=face)
        d.rectangle((x-2,y-3,x+53,y),fill=shadow)
        for dx in (5,18,34):
            d.rectangle((x+dx,y+7,x+dx+7,y+19),fill=shadow)
            d.line((x+dx+.6,y+8,x+dx+.6,y+18),fill=mist,width=.35)
            d.line((x+dx,y+15,x+dx+7,y+15),fill=face,width=.65)
            d.line((x+dx-1,y+20,x+dx+8,y+20),fill=shadow,width=.65)
        # Separately shaded shop entrances, vent grilles and masonry seams.
        door=x+31
        d.rectangle((door,116,door+13,143),shadow)
        d.rectangle((door+1,117,door+12,128),mist)
        d.line((door+7,117,door+7,129),face,.7)
        d.rectangle((door+10,131,door+11,133),accent)
        d.rectangle((x+5,122,x+20,137),shadow)
        for sy in range(124,137,2):d.line((x+6,sy,x+19,sy),face,.65)
        d.line((x+48,y+3,x+48,139,x+50,141),shadow,.8)
        if level==1:
            d.polygon([(x,y+25),(x+44,y+25),(x+50,y+39),(x-5,y+39)],fill=accent)
            for k in range(0,42,10):d.line((x+k,y+25,x+k-3,y+38),fill='#f5bc88',width=3)
    if level==0:
        for x in (24,189,410):
            d.rectangle((x,50,x+2,143),fill=shadow)
            d.line((x-12,54,x+12,54),fill=shadow,width=2)
            d.line((x,55,x+95,68,x+165,55),fill=shadow)
        d.rectangle((177,95,244,99),fill=shadow)
        for x in (181,239):d.rectangle((x,99,x+2,145),fill=shadow)
        d.rectangle((184,128,234,131),fill=accent)
    if level==2:
        d.rectangle((0,0,480,36),fill=shadow)
        for x in range(-25,480,86):
            d.line((x,141,x,58,x+22,31,x+56,31,x+80,58,x+80,141),fill=face,width=7)
            d.rectangle((x+25,38,x+50,40),fill=accent)
    d.rectangle((0,144,480,207),fill=shadow)
    d.rectangle((0,145,480,148),fill=mist)
    for _ in range(200):
        x,y=rng.randrange(480),rng.randrange(151,208)
        d.line((x,y,x+rng.randrange(2,12),y),fill=face)
    for x in range(6,480,45):d.rectangle((x,185,x+19,186),fill=mist)
    for x in range(4,480,18):
        d.line((x,145.3,x+1,147.6),fill=face,width=.4)
    if level==0:
        # Timetable case and sheltered seating.
        d.rectangle((192,102,207,122),shadow)
        d.rectangle((193,103,206,121),'#d7c6a8')
        d.rectangle((194,105,205,108),'#6d7771')
        for y in range(110,120,2):d.line((195,y,203,y),'#908676',.45)
        for x in (188,211,229):d.line((x,132,x-1,143),shadow,1)
    elif level==1:
        for x in (23,131,251,356,452):
            d.line((x,95,x,104),shadow,.7)
            d.ellipse((x-3,104,x+3,112),'#eab07a')
            d.line((x-2,106,x+2,106),'#f8cd88',.6)
            for k in range(6):
                d.line((x-2-k%3,153+k*1.5,x+2+k%4,153+k*1.5),'#a58d80',.4)
    else:
        for x in (18,173,344):
            d.line((x,141,x,89,x+6,82,x+46,82,x+50,78),shadow,5)
            d.line((x-1,139,x-1,88,x+6,81,x+46,81),'#889393',1)
            for dx in (12,33):d.rectangle((x+dx,79,x+dx+2,85),'#596668')
            d.ellipse((x+24,92,x+35,103),shadow)
            d.ellipse((x+25,93,x+34,102),'#c4c5ad')
            d.line((x+29,98,x+32,95),'#a35e46',.8)
    im.save(out/f'stage{level}.png')
    # Dispatch desk overlooking the district, with a folded route map and radio.
    room=im.copy()
    d=PixelDrawing(room)
    d.rectangle((0,0,480,9),fill='#293740')
    for x in (0,256,420,473): d.rectangle((x,0,x+6,144),fill='#293740')
    d.rectangle((0,137,480,147),fill='#36454a')
    d.polygon([(0,155),(480,144),(480,208),(0,208)],fill='#574943')
    d.polygon([(247,165),(394,156),(435,190),(260,201)],fill='#cfbd96')
    for x in (275,310,347,383):d.line((x,164,x+20,196),fill='#ad9979',width=2)
    d.line((267,186,300,179,335,182,363,169,398,174),fill='#934c36',width=2)
    for x,y in ((300,179),(335,182),(363,169)):d.rectangle((x-2,y-2,x+2,y+2),fill='#5e3834')
    d.rectangle((429,127,469,153),fill='#333b3d')
    d.line((460,127,469,94),fill='#374548',width=2)
    d.rectangle((433,131,456,136),fill='#b2c6a3')
    room.save(out/f'room{level}.png')
