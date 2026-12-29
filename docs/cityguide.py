# Builds the city and mission guide (PDF) from the game's own map data.
# 1. node shot.mjs index.html 160x90 "::$(cat docs/cityguide.js)" > /tmp/ex.txt     2. python3 docs/cityguide.py OUT.pdf
import json,sys,glob,collections as C
from reportlab.lib.pagesizes import letter
from reportlab.lib.colors import HexColor as H,white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import *
from reportlab.platypus.flowables import Flowable
from reportlab.lib.styles import ParagraphStyle as PS
F='/usr/share/fonts/truetype/crosextra/Carlito-'
for n,f in(('T','Regular'),('TB','Bold'),('TI','Italic'),('TBI','BoldItalic')):pdfmetrics.registerFont(TTFont(n,F+f+'.ttf'))
pdfmetrics.registerFontFamily('T',normal='T',bold='TB',italic='TI',boldItalic='TBI')
t=open('/tmp/ex.txt').read();o=json.JSONDecoder().raw_decode(t[t.index('{"b"'):])[0]
B=o['b'];S=o['S'];ax=o['ax'];AV=o['ave'];ST=o['north'];ft=lambda m:round(m*3.2808)
D={'heights':'The Heights','uptown':'Uptown','midtown':'Midtown','docks':'West Docks','lofts':'Foundry District','oldtown':'Old Town','financial':'Harbor Point'}
import re
hb=open('site/js/harbor.js').read();seen=lambda t:list(dict.fromkeys(t))
STALLS={'market':re.findall(r"n:'([^']+)'",hb[hb.index("'HARBOR MARKET HALL',["):hb.index("'TIDEWATER ARCADE',[")]),'arcade':re.findall(r"n:'([^']+)'",hb[hb.index("'TIDEWATER ARCADE',["):].split('\n')[0]),'pier':seen(re.findall(r"\['([^']+)','(?:food|game|shop|goods)'\]",hb))}
near_=sorted(range(len(S)),key=lambda j:abs(S[j]['z']-302))[:2];PIERST=ST[near_[0]] if abs(S[near_[0]]['z']-302)<14 else 'the block between '+' and '.join(ST[j] for j in sorted(near_))
CODE={'heights':'HT','uptown':'UP','midtown':'MT','docks':'WD','lofts':'FD','oldtown':'OT','financial':'HP'}
def where(b):
    x,z=b['door'] if not b['poly'] else (b['x'],b['z'])
    if b['dir']>=2 and not b['poly']:
        i=min(range(8),key=lambda i:abs(ax[i]-x));r=next(j for j in range(24) if z<S[j+1]['z']);return AV[i],ST[r+1],ST[r]
    j=min(range(25),key=lambda j:abs(S[j]['z']-z));c=max(0,min(6,sum(a<x for a in ax)-1));return ST[j],AV[c],AV[c+1]
sh=lambda s:s.replace(' Ave','').replace(' St','').replace(' Blvd','')
def addr(b):a,p,q=where(b);return f'{a}, between {p} and {q}'
INK,MUT,LINE,ACC,TINT=H('#1b1d2a'),H('#5b6072'),H('#cfd2dc'),H('#5b3a8c'),H('#f3f1f7')
body=PS('b',fontName='T',fontSize=10,leading=13.6,textColor=INK,spaceAfter=6)
h1=PS('h1',fontName='TB',fontSize=20,leading=24,textColor=INK,spaceBefore=12,spaceAfter=8,keepWithNext=1);h2=PS('h2',fontName='TB',fontSize=12.5,leading=16,textColor=ACC,spaceBefore=9,spaceAfter=3,keepWithNext=1)
cell=PS('c',parent=body,fontSize=9,leading=11.4,spaceAfter=0);head=PS('hd',parent=cell,fontName='TB',textColor=white);dirS=PS('d',parent=body,fontSize=8.2,leading=10.4,spaceAfter=4.5)
P=lambda s,st=body:Paragraph(s,st)
def bul(*a):return[Paragraph(s,PS('bu',parent=body,leftIndent=12,bulletIndent=2,spaceAfter=3),bulletText='•') for s in a]
def tab(hd,rows,w):
    T=Table([[P(x,head) for x in hd]]+[[P(str(x),cell) for x in r] for r in rows],colWidths=w,repeatRows=1)
    T.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),ACC),('VALIGN',(0,0),(-1,-1),'TOP'),('LINEBELOW',(0,1),(-1,-1),.4,LINE),('ROWBACKGROUNDS',(0,1),(-1,-1),[white,TINT]),('LEFTPADDING',(0,0),(-1,-1),5),('RIGHTPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),3),('BOTTOMPADDING',(0,0),(-1,-1),3.5)]));return T
W=letter[0]-108
class Map(Flowable):
    def __init__(s,h):s.h=h;s.k=h/2120;s.w=W
    def wrap(s,*a):return W,s.h
    def draw(s):
        c=s.canv;k=s.k;cx=W/2-6;X=lambda x:cx+x*k;Y=lambda z:s.h/2-(z+45)*k
        c.setFillColor(H('#dfe9f1'));c.rect(0,0,W,s.h,0,1)
        p=c.beginPath();L=o['coast'];p.moveTo(X(L[0][1]),Y(L[0][0]))
        for z,w,e in L:p.lineTo(X(w),Y(z))
        for z,w,e in L[::-1]:p.lineTo(X(e),Y(z))
        p.close();c.setFillColor(H('#e6e3da'));c.drawPath(p,0,1)
        c.setFillColor(H('#c9a57c'))
        for x0,z0,x1,z1 in o['pier']:c.rect(X(x0),Y(z1),(x1-x0)*k,(z1-z0)*k,0,1)
        col={'heights':'#e9c9b4','uptown':'#efdcae','park':'#b9d3a0','midtown':'#c9bfe4','docks':'#c6cdd3','lofts':'#eab9a4','oldtown':'#f0cfd0','financial':'#b3cfe3'}
        for r in range(24):
            for q in range(7):
                d=o['grid'][r][q]
                if d and d!='park':c.setFillColor(H(col[d]));c.rect(X(ax[q]+9),Y(S[r+1]['z']-S[r+1]['road']),(122-18)*k,(S[r+1]['z']-S[r]['z']-S[r]['road']-S[r+1]['road'])*k,0,1)
        q=o['PARK'];c.setFillColor(H(col['park']));c.rect(X(q['x0']),Y(q['z1']),(q['x1']-q['x0'])*k,(q['z1']-q['z0'])*k,0,1)
        q=o['LAKE'];c.setFillColor(H('#8fb9d6'));c.ellipse(X(q['x']-q['rx']),Y(q['z']-q['rz']),X(q['x']+q['rx']),Y(q['z']+q['rz']),0,1)
        q=o['DIAG'];c.setStrokeColor(H('#e6e3da'));c.setLineWidth(16*k);c.line(X(q['a'][0]),Y(q['a'][1]),X(q['b'][0]),Y(q['b'][1]))
        z=S[16]['z'];c.setStrokeColor(H('#7d7a72'));c.setLineWidth(14*k);c.line(X(445),Y(z),W,Y(z))
        # transit
        c.setLineWidth(2);c.setStrokeColor(H('#c8372b'));c.line(X(183),Y(S[2]['z']),X(183),Y(S[22]['z']-20))
        c.setStrokeColor(H('#0c7f8c'));c.roundRect(X(-305),Y(S[20]['z']),610*k,(S[20]['z']-S[3]['z'])*k,26*k,1,0)
        for s_ in o['st']:
            c.setFillColor(white);c.setStrokeColor(H('#c8372b' if s_['line']=='sub' else '#0c7f8c'));c.setLineWidth(1.4);c.circle(X(s_['x']),Y(s_['z']),3,1,1)
        # names
        c.setFillColor(INK)
        for j,n in enumerate(ST):
            w=o['strAt'][j];a=min(i for i in range(7) if w[i]);c.setFont('TB' if not n[0].isdigit() else 'T',7);x=min(X(ax[0])-16,X(o['coast'][min(132,max(0,int((S[j]['z']+995)/15)))][1])-4+(9 if n=='Bridge St' else 0));c.drawRightString(x,Y(S[j]['z'])-2.3,n);c.setStrokeColor(LINE);c.setLineWidth(.4);c.line(x+2,Y(S[j]['z']),X(ax[a])-10*k,Y(S[j]['z']))
        for i,n in enumerate(AV):
            for z,up in((S[1]['z']-22 if i in(0,7) else S[0]['z']-12,1),):
                c.saveState();c.translate(X(ax[i])+2.3,Y(z));c.rotate(90 if up else -90);c.setFont('TB',7);c.setFillColor(INK);c.drawString(0,0,n);c.restoreState()
        def lab(x,z,t,sz=9.5,col=INK,f='TB'):
            c.setFont(f,sz);w=c.stringWidth(t,f,sz);c.setFillColor(white);c.setFillAlpha(.78);c.roundRect(X(x)-w/2-2.5,Y(z)-sz*.36-1.5,w+5,sz+2,2,0,1);c.setFillAlpha(1);c.setFillColor(col);c.drawCentredString(X(x),Y(z)-sz*.22,t)
        for t_,x,z in(('THE HEIGHTS',-60,-800),('UPTOWN',-305,-430),('UPTOWN',345,-430),('SENTINEL PARK',0,-400),('MIDTOWN',0,0),('WEST DOCKS',-405,345),('FOUNDRY DISTRICT',-190,455),('OLD TOWN',290,400),('HARBOR POINT',0,870)):lab(x,z,t_,8.5)
        for n,(b) in enumerate([b for b in B if b['s']],1):
            x,z=X(b['x']),Y(b['z']);c.setFillColor(INK);c.circle(x,z,5.4,0,1);c.setFillColor(white);c.setFont('TB',7.5);c.drawCentredString(x,z-2.6,str(n))
        x,z=X(122),Y((S[11]['z']+S[12]['z'])/2);c.setFillColor(H('#c9722c'));c.circle(x,z,5.4,0,1);c.setFillColor(white);c.setFont('TB',7.5);c.drawCentredString(x,z-2.6,'9')
        lab(-700,196,'LANTERN PIER',7);c.setFillColor(H('#3a6a8c'));c.setFont('TI',9);c.drawString(6,Y(-560),'The harbor');c.drawRightString(W-6,Y(-560),'East River');c.setFont('TI',8);c.drawRightString(W-4,Y(S[16]['z'])+6,'East River Bridge');c.drawString(6,16,'South: harbor island with lighthouse')
        c.setFillColor(INK);c.setFont('TB',10);c.drawCentredString(W-20,s.h-16,'N');c.setStrokeColor(INK);c.setLineWidth(1.2);c.line(W-20,s.h-42,W-20,s.h-20);c.line(W-20,s.h-20,W-23.5,s.h-26);c.line(W-20,s.h-20,W-16.5,s.h-26)
        a=304.8*k;c.line(W-12-a,14,W-12,14);c.setFont('T',7.5);c.drawCentredString(W-12-a/2,17,'1,000 ft')
def pic(n,w,h=None):
    from PIL import Image as I;f=glob.glob(f'production-pictures/{n}-*')[0];im=I.open(f).convert('RGB');r=min(1,1100/im.width);im=im.resize((int(im.width*r),int(im.height*r)));g=f'/tmp/cg{n}.jpg';im.save(g,quality=82);return Image(g,w,w*im.height/im.width)
def pics(ns,cap):
    w=(W-8*(len(ns)-1))/len(ns);T=Table([[pic(n,w) for n in ns]],colWidths=[w+8]*(len(ns)-1)+[w]);T.setStyle(TableStyle([('LEFTPADDING',(0,0),(-1,-1),0),('RIGHTPADDING',(0,0),(-1,-1),0),('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),2)]));return[T,P(cap,PS('cap',parent=body,fontName='TI',fontSize=8.5,textColor=MUT,spaceAfter=8))]
def pics35():
    q=pic(130,W);q.hAlign='LEFT';return q
s=[];A=s.append;E=s.extend
ent=sum(b['e'] for b in B)
A(pic(12,W));A(Spacer(1,16));A(P('Super Hero City',PS('t',fontName='TB',fontSize=32,leading=36,textColor=INK)));A(P('City and mission guide for writing the story',PS('st',fontName='T',fontSize=15,leading=20,textColor=MUT,spaceAfter=12)))
A(P('<b>What this is for.</b> This guide describes the city of a browser-based superhero game, so that a writer can set a story in it. The plan is a set of missions that send the heroes to real places in the city: streets, buildings and rooftops. Each hero gets their own origin story, told through their own missions. Those stories lead to one final mission that all of the heroes must face together to win.'))
A(P('<b>What is fixed.</b> The map, the street names, the districts, the landmarks and the building addresses in this guide are exactly what is in the game today. Please use these names and addresses as written.'))
A(P('<b>What is open.</b> Five characters have names: Atlas, Afterburn, Elastic Man, Thor and Freya. The Vigilante and Magic are still labels for what they do. The game tells no histories and shows no personalities yet, apart from a few jokes in Elastic Man’s mission. There is no named villain, and nobody has decided who sends the troopers or the machines. The city itself has no name in the game other than the working title. Building names can be changed, and new named places can be added.'))
A(P('<b>How to name a place.</b> Many shops and hotels are chains with several branches, so always give the name and the block. For example: Third Rail Coffee, on 8th St between Foundry Ave and Liberty Ave. The directory at the end lists every branch.'))
A(PageBreak());A(P('The map',h1));A(Map(575))
sp=[b for b in B if b['s']]
A(P('<b>Landmarks:</b> '+'; '.join(f"{i} {b['n']}" for i,b in enumerate(sp,1))+'; 9 construction site. <b>Red line:</b> Meridian Line subway. <b>Teal loop:</b> Skyline Loop sky rail. White dots are stations.',PS('ml',parent=cell,spaceBefore=6)))
A(PageBreak());A(P('The city at a glance',h1))
A(tab(['Fact','In the game'],[
['Shape','One long island, about 1.2 miles north to south and up to about 0.65 miles across. The Heights in the north sit about 60 ft higher than the flat south end.'],
['Water','The harbor on the west side, the East River on the east side. Water moves and splashes, and people can swim in it. A stone sea wall and a brick promenade, the Harborwalk, run around the shore.'],
['Waterfront','Lantern Pier, a festival pier with rides, shops, food and fireworks, stands on the west side. See the next chapters.'],
['Streets','8 avenues run north to south, 25 cross streets run west to east, and one old diagonal road cuts through the grid.'],
['Block size','Avenues are about 400 ft apart. Cross streets are about 245 to 265 ft apart.'],
['Buildings',f'{len(B):,} in total. {ent:,} can be entered ({round(100*ent/len(B))}%), with furniture inside. The other {len(B)-ent} are closed.'],
['Districts','Seven built-up districts and one large park.'],
['Transit','One underground subway with 5 stations, one elevated sky rail with 8 stations. The trains run and can be ridden.'],
['Times of day','Midday, violet dusk (the usual one), red sunset and night.'],
['People and traffic','Civilians walk the pavements, wait for the lights and run from danger. Cars, vans and yellow taxis drive the streets.'],
['Beyond the city','Atlas, Thor and Odin can climb through the clouds into space and land on the Moon or the Sun. The others can only walk there through one of Freya’s portals.']],[95,W-95]))
A(P('Finding your way',h2))
E(bul('<b>Street numbers go down as you go south.</b> 25th St is at the north end and 1st St is at the south end.','<b>Avenues from west to east:</b> '+', '.join(AV)+'.','<b>Four cross streets have names instead of numbers:</b> Highland Blvd is where 22nd St would be, Parkside St is where 14th St would be, Bridge St is where 9th St would be, and Exchange St is where 5th St would be. So there is no 22nd, 14th, 9th or 5th St.','<b>Naming trap:</b> the Meridian Line subway runs under Union Ave, not under Meridian Ave.'))
A(PageBreak());A(P('Every street',h1));A(P('Avenues, west to east',h2))
note=['The west waterfront road. West Docks lies on its east side.','The sky rail runs above it from Highland Blvd to Exchange St.','Runs along the west side of Sentinel Park. The old diagonal road starts here at Parkside St.','Stops at the north edge of the park and starts again on the south side. Most of the current missions happen on it, in Midtown.','Stops at the north edge of the park and starts again on the south side. The old diagonal road ends here at 6th St.','Runs along the east side of the park. The Meridian Line subway runs beneath it.','The sky rail runs above it from Highland Blvd to Exchange St.','The east waterfront road, facing the East River.']
rw=[]
for i,n in enumerate(AV):
    r=[k for k in range(24) if o['aveAt'][i][k]];rw.append([f'<b>{n}</b>',f'{ST[r[0]]} to {ST[r[-1]+1]}',note[i]])
A(tab(['Avenue','Runs from','Notes'],rw,[88,110,W-198]))
A(P('Other roads',h2));E(bul('<b>The old diagonal road (no name yet).</b> It is older than the grid. It starts at Liberty Ave and Parkside St, crosses Midtown and ends at Meridian Ave and 6th St. Its Midtown stretch is lined with huge lit advertising screens and is the brightest place in the city. It has no name in the game, so the story can give it one.','<b>East River Bridge.</b> A suspension bridge that carries Bridge St from Harbor Ave across the East River towards the mainland. You can walk on it and stand under its two towers. The mainland itself is only scenery.'))
A(PageBreak())
A(P('Cross streets, north to south',h2))
sn={0:'The north end of the island.',3:'Wide boulevard. The north side of the sky rail loop runs above it, with a station between Beacon Ave and Meridian Ave.',4:'City General Hospital.',5:'The north edge of Sentinel Park.',9:'Museum of Natural Wonders.',11:'Wide street along the south edge of Sentinel Park. North edge of Midtown.',13:'The Daily Signal. The back of Sentinel Tower also faces it.',14:'Sentinel Tower has its main entrance here.',15:'Public Library and City Police.',16:'Wide street. It leads onto the East River Bridge at the east end. South edge of Midtown.',20:'Wide street. The south side of the sky rail loop runs above it, with a station between Beacon Ave and Meridian Ave. North edge of Harbor Point.',22:'City Hall and One Harbor Point.',24:'The south end of the island.'}
rw=[]
for j,n in enumerate(ST):
    c=[q for q in range(7) if o['strAt'][j][q]];sp_=f'{AV[c[0]]} to {AV[c[-1]+1]}'
    if len(c)==4 and c==[0,1,5,6]:sp_='Tidewater Ave to Liberty Ave, and Union Ave to Harbor Ave (the park is in between)'
    ds=[]
    for r in(j-1,j):
        if 0<=r<24:
            for q in range(7):
                d=o['grid'][r][q]
                if d and (o['strAt'][j][q]) and d not in ds:ds.append(d)
    rw.append([f'<b>{n}</b>',sp_,', '.join({**D,'park':'Sentinel Park'}[d] for d in ds)+('. '+sn[j] if j in sn else '')])
A(tab(['Street','Runs from','Districts it touches, and notes'],rw,[72,168,W-240]))
A(PageBreak());A(P('The districts',h1))
desc={'heights':('North end, 25th St to 20th St','Brownstones, brick walk-ups and corner shops on the highest ground. The biggest neighborhood by number of homes. City General Hospital is here.'),
'uptown':('Both sides of Sentinel Park, 20th St to Parkside St','Apartment houses and hotels facing the park, with brownstone rows behind them. The Museum of Natural Wonders is on the west side.'),
'midtown':('Foundry Ave to Harbor Ave, Parkside St to Bridge St','The tall heart of the city: office towers, hotels, banks and the bright screens along the diagonal road. Sentinel Tower, The Daily Signal, the Public Library, City Police and the construction site are here.'),
'docks':('Tidewater Ave to Foundry Ave, Parkside St to Exchange St','Low warehouses, bars, gyms, galleries and hardware stores along the west waterfront.'),
'lofts':('Foundry Ave to Beacon Ave, Bridge St to Exchange St','Cast-iron and brick loft buildings with galleries, record stores and cafes. The roofs are close together and similar in height, which suits rooftop missions.'),
'oldtown':('Beacon Ave to Harbor Ave, Bridge St to Exchange St','Dense, low tenements and brownstones with shops on the corners. The bridge to the mainland starts at its north-east corner.'),
'financial':('South end, Exchange St to 1st St','A second group of skyscrapers at the water, with offices, hotels and banks. One Harbor Point and City Hall are here.')}
rw=[]
for d in ['heights','uptown','midtown','docks','lofts','oldtown','financial']:
    q=[b for b in B if b['d']==d];rw.append([f'<b>{D[d]}</b><br/>{desc[d][0]}',desc[d][1],f"{len(q)} buildings, {sum(b['e'] for b in q)} can be entered. Average height {ft(sum(b['h'] for b in q)/len(q))} ft, tallest {ft(max(b['h'] for b in q))} ft."])
A(tab(['District and limits','What it is like','Numbers'],rw,[150,W-290,140]))
A(P('Sentinel Park',h2));pk=o['PARK'];A(P(f"The park runs from Liberty Ave to Union Ave and from 20th St to Parkside St, about {round(ft(pk['x1']-pk['x0']),-1):,} ft wide and {round(ft(pk['z1']-pk['z0']),-1):,} ft long. It has winding paths, hundreds of trees, an open lawn, a round stone fountain near the middle, a rocky hill in the north-west and a lake in the southern half that you can swim in. People stroll around the lake and the fountain, and it is quieter than the streets."))
E(pics([20,14],'Sentinel Park and Midtown from the north, and the East River Bridge at dusk.'))
A(PageBreak());A(P('Landmarks',h1));A(P('There is only one of each of these. All of them can be entered except the construction site and the lighthouse, and the lift goes to the roof.'))
ins={'hospital':'Reception, waiting area and a row of beds with monitors.','museum':'Columned hall with a large dinosaur skeleton on a plinth in the middle.','press':'The city newspaper. Lobby with a big globe, and newsroom-style office floors above.','tower':'The tallest building in the city. Prewar setback tower with a grand columned lobby and a golden sunburst wall.','police':'Front desk, waiting chairs, rows of desks and a holding cell with bars.','library':'Long rows of bookshelves and reading tables with green lamps.','glasstower':'A twisting all-glass tower. Lobby only: the lift goes straight from the lobby to the roof.','cityhall':'Columned hall with a red carpet, a front desk, benches and flags.'}
rw=[[f"{i} <b>{b['n']}</b>",addr(b)+f" ({D[b['d']]})",f"{b['fl']} floors, {ft(b['h'])} ft",ins[b['s']]] for i,b in enumerate(sp,1)]
rw+=[['9 <b>Construction site</b>','The block between Meridian Ave and Union Ave, from Parkside St to 13th St (Midtown)','22 floors, 290 ft. Crane about 400 ft','A steel tower going up behind a green fence. The lower floors are bare concrete slabs, the top is open steel. A red tower crane stands beside it. No lift.'],
['<b>Lighthouse island</b>','In the harbor, south of the island','Lighthouse about 150 ft','A small grass island with a red and white lighthouse and one brick house. Reached by flying, swimming or running on water. The buildings are closed.'],
['<b>Lantern Pier</b>','West waterfront, off Tidewater Ave at '+PIERST,'About 1,000 ft out into the harbor. The wheel is about 200 ft tall','A wooden festival pier with a lit entrance arch. It has its own page after the landmarks.'],
['<b>East River Bridge</b>','East end of Bridge St','Two towers, about 200 ft above the road','A suspension bridge with lights along its cables.']]
A(tab(['Landmark','Where','Size','What is there'],rw,[112,140,92,W-344]))
A(P('The tallest roofs you can reach by lift',h2))
rw=[[i,b['n'],addr(b)+f" ({D[b['d']]})",f"{b['fl']} floors, {ft(b['h'])} ft"] for i,b in enumerate(sorted([b for b in B if b['e']],key=lambda b:-b['h'])[:12],1)]
A(tab(['','Building','Where','Height'],rw,[20,120,W-240,100]))
A(P('Rooftops in general',h2));A(P('Almost every building has a roof you can stand on. Most have a low wall around the edge. Roofs carry water tanks, air coolers, ducts, satellite dishes, skylights, solar panels, antennas and wooden decks. Buildings that can be entered have a lift, or the vigilante can climb the outside of any building.'))
A(PageBreak());A(P('The waterfront',h1))
A(P('The west shore is where the city goes to have fun. Tourists come for the rides and the view, and locals come for the food, the market and the fireworks. All of these places were added after the first version of this guide. No street or building name has changed.'))
E(pics([83,87],'The festival deck during the fireworks, and inside Harbor Market Hall.'))
A(P('Lantern Pier',h2));A(P('The entrance is on the west side of Tidewater Ave, at '+PIERST+'. Going out from the street, a visitor passes these places in order:'))
E(bul('<b>The festival plaza.</b> Brick paving, a fountain, trees and parasol tables, between two halls.','<b>Harbor Market Hall</b>, north of the plaza. An open-sided brick market with a glass roof ridge. Counters: '+', '.join(STALLS['market'])+'.','<b>Tidewater Arcade</b>, south of the plaza. The same kind of hall, with small craft and gift shops. Counters: '+', '.join(STALLS['arcade'])+'.','<b>The arch.</b> Two towers and a lit sign with the name of the pier.','<b>The food walk.</b> Striped stalls on both sides of the narrow part of the pier.','<b>The festival deck.</b> The wide part, with the rides, game stalls, a carousel and strings of lights.','<b>The pier head.</b> A red and white pier light with a sweeping beam, and a bandstand. This is the best place to watch the fireworks.'))
A(P('Stalls on the pier: '+', '.join(STALLS['pier'])+'.'))
A(P('The rides',h2));A(tab(['Ride','What it is','For a story'],[
['<b>Skylark Wheel</b>','A big wheel with 30 glass cabins. One turn takes about a minute and a half.','A slow, high place with the whole skyline in view. Good for a meeting, or a cabin that has to be saved.'],
['<b>Tidebreaker</b>','A white wooden roller coaster over the north edge of the deck. One lap takes about a minute, at up to 47 mph.','A runaway train, or a chase along the track.'],
['<b>Gravity Bell</b>','A drop tower. The seats rise to about 150 ft and fall.','A lookout, a sniper nest, or people stuck at the top.'],
['<b>Wave Swinger</b>','Chairs on long chains that swing out as the top turns.','Crowded and easy to sabotage.'],
['<b>Carousel</b>','A painted carousel with horses. It turns but cannot be ridden yet.','A quiet place for a memory from childhood.']],[92,W-92-200,200]))
A(P('On the water',h2));E(bul('<b>Tidewater Marina</b>, south of the pier. Two long docks with moored boats.','<b>The Morning Star</b>, a three-masted tall ship tied to the Harborwalk north of the pier. Visitors can walk aboard.','<b>The Harbor Belle</b>, a white dinner boat tied to the pier.','<b>The fireworks barge</b>, moored out in the harbor beyond the pier head. A show goes up every few minutes at dusk and at night, and a player can start one from the pier.','Sailing boats, a water taxi and tugboats move around the harbor.'))
A(P('<b>The Harborwalk</b> is the brick promenade along the stone sea wall. It has railings, lamps and benches, lawns with winding paths, and basketball courts. People walk, sit and stop to watch the fireworks. No mission uses the waterfront yet.'))
A(P('Transit',h1));A(P('<b>Meridian Line (subway).</b> Runs under Union Ave. Stations from north to south, each with stairs from the street: '+', '.join(q['n'] for q in o['st'] if q['line']=='sub')+'. Heroes can run or fly through the tunnels between stations while trains are running.'))
A(P('<b>Skyline Loop (sky rail).</b> A loop above the streets: along Highland Blvd, down Citadel Ave, along Exchange St and back up Foundry Ave. Stations:'))
E(bul('On Foundry Ave: 17th St, 11th St, 6th St.','On Citadel Ave: 17th St, 11th St, 6th St.','On Highland Blvd, between Beacon Ave and Meridian Ave: Highland.','On Exchange St, between Beacon Ave and Meridian Ave: Exchange.'))
A(PageBreak());A(P("What is inside the buildings",h1));A(P('A building that can be entered has a furnished ground floor, up to four furnished upper floors reached by lift, and the roof. One Harbor Point has only its lobby and roof.'))
A(tab(['Kind of place','What is inside'],[
['Homes','Living room, kitchen and bedroom upstairs. Lamps, sofas, shelves, a television.'],['Apartment houses','Lobby with a wall of mailboxes, then flats upstairs.'],['Hotels','Front desk, sofas and a chandelier, then hotel rooms with a bath.'],['Offices','Reception wall and lifts, then rows of desks, often with a meeting room.'],['Banks','Teller windows, queue ropes, columns and desks. There is no vault yet.'],
['Food and drink','Diners, cafes, pizza places, noodle bars, bakeries and bars, with counters, booths and a kitchen in the back.'],['Shops','Groceries, pharmacies, books, comics, records, clothes, electronics, hardware and florists, most with a stock room in the back.'],['Services and fun','Barbers, laundries, gyms with treadmills, arcades with lit machines.'],['Galleries and warehouses','Picture walls and sculpture. Pallet racks full of boxes and crates.']],[130,W-130]))
A(PageBreak());A(P('The heroes',h1));A(P('There are seven playable characters. Atlas, Afterburn, Elastic Man, Thor and Freya have their names. Vigilante and Magic are only labels for what they do. Each one has a four-hit melee combo. The player controls one hero at a time and can change hero outside a mission.'))
A(pics35());A(P('From left to right: Atlas, Afterburn, Vigilante, Magic, Elastic Man. Thor and Freya are shown below.',PS('cap',parent=body,fontName='TI',fontSize=8.5,textColor=MUT,spaceAfter=8)))
A(tab(['Hero','What they can do','What they cannot do'],[
['<b>Atlas</b> (the powerhouse)','Flies, up to about 270 mph in the city. Lifts and throws cars and other heavy things. Fires glowing purple beams from the eyes, which blow up a car after about a second. Can fly into space, to the Moon and to the Sun.','The eyes overheat after about five seconds of steady fire and need a moment to cool.'],
['<b>Afterburn</b>','Runs up to about 460 mph, fast enough to run across water and straight up the side of a building. Slows the world down. Makes a whirlwind. Runs through walls, cars and people without touching them, and fights with spinning capoeira kicks.','Cannot fly or lift cars. Only runs up walls at speed, and cannot hang on one.'],
['<b>Vigilante</b>','A little stronger than an ordinary person. Climbs any building, leaps about 80 ft between roofs, glides, and uses a grapple. Carries pistols that find their own target, smoke bombs and explosive charges.','Has no superpowers. Cannot fly or lift cars.'],
['<b>Magic</b>','Floats and flies up to about 150 mph. Moves cars and other heavy things from a distance. Fires energy bolts, teleports, and raises a shield that sends shots back. Charges the fists for stronger hits. Can rise just above the clouds, about 11,500 ft up, but cannot reach space.','Slower in the air than Atlas.'],
['<b>Elastic Man</b>','Stretches his own body and turns it into other shapes. Punches things about 160 ft away. Reaches out and grabs a car or an enemy, and slings the car. Turns his hands into a whip, a sword, a hammer or one giant fist. Flattens his arms into a shield that sends shots back. Slingshots himself up off a building, jumps high on spring legs, and grows about three stories tall.','Cannot fly or shoot. Everything he does is his own body. The shield covers only his front. Cannot be tall indoors, underground or in the water.'],
['<b>Thor</b>','The god of Norse mythology, taller and stronger than Atlas. Lightning is part of him, so he does not depend on his hammer. The player can switch the hammer on or off at any time. With it, he fights with wide swings and a slam, and throws it charged with lightning. It strikes everyone in its way and flies back to his hand. Throws lightning that jumps from one enemy to the next, calls bolts down from the sky, and travels as a bolt of lightning. Flies up to about 370 mph with lightning behind him. Lifts and throws cars and buses, charged with lightning. Controls the weather over the whole city: rain, thunderstorm, snow and hurricane winds that throw cars and people about. Can fly to the Moon and the Sun.','He cannot call bolts from the sky indoors or underground. He has no mission of his own yet, and his part in the story is not in the game.'],
['<b>Freya</b>','A goddess of Norse mythology: love, gold, war and foresight. As strong as Atlas, not quite Thor. Her enchanted bow never misses and her quiver never runs empty. Held back, an arrow fills with golden divine light and goes through several enemies. Shoots a short portal arrow that bursts open into a golden gate: to Asgard, the Moon or the Sun, chosen on the World Tree. Every hero can walk through it and back. Calls down a rain of golden arrows, the Tears of Gold. Golden falcon wings carry her forward, and she can glide on them. Her two great cats of golden light come and hunt for a while. Foresight slows time and lets her see enemies through walls. Half of the slain are hers, so every beaten enemy makes her next arrow stronger. Fights with the bow as a weapon, leaps about 280 ft at a run, jumps a second time in the air to reach the rooftops, about 130 ft up, lifts and throws cars.','Cannot fly. She reaches the Moon and the Sun only through her portals. The cats, the rain of arrows and Foresight each need a rest before they can be used again. She has no mission of her own yet, and her part in the story is not in the game.']],[70,W-220,150]))
E(pics([133,134,136],'Thor on the street, calling a storm, and charging a thunder punch.'))
E(pics([148,145,146],'Lightning from the hammer, the charge before the throw, and the hammer in flight.'))
E(pics([167,170,173],'Freya with a charged arrow, her falcon cloak, and her two cats on the hunt.'))
E(pics([165],'Freya from the front, from behind, and with her bow drawn.'))
E(pics([138,139,140],'The city in a thunderstorm, in snow and in a hurricane. Only Thor can change the weather today.'))
A(CondPageBreak(330));A(P('The enemies that exist today',h1))
A(tab(['Enemy','What it is'],[
['<b>Trooper</b>','An armored foot soldier with a glowing visor. Walks up and punches, and shoots when it cannot reach you. The eye flares just before a punch.'],['<b>Gun drone</b>','A flying machine that circles and shoots. An armored kind can only be hurt by its own shots, sent back by a shield.'],['<b>Colossus</b>','A walking war machine about 80 ft tall. It shakes the street with each step and fires a beam from its eye. Fists, beams and bullets barely mark it. Cars thrown at it do real damage.'],['<b>Jammer</b>','A tall antenna device set up on a roof. It cuts off communications around it. In Rooftop War only explosives can destroy it. In Stretch Goals it is a drone antenna, and hard hits break it.'],['<b>Rift</b>','A glowing violet tear in the air. Things come out of it until it is closed by throwing heavy objects into it or by magic bolts. A Great Rift is about 65 ft across.'],['<b>Wisp</b>','A small violet creature of light that comes out of a rift and attacks.'],['<b>Bomb</b>','A ticking device about as high as a person’s chest.']],[80,W-80]))
A(CondPageBreak(300));A(P('The missions as they are now',h1));A(P('These are first test missions, one built around each hero’s powers, plus one fight for any hero. Every mission is lost if the hero’s health runs out. The story can keep them, change them or replace them.'))
def mission(n,hero,brief,wh,steps,lose):
    A(CondPageBreak(165));A(KeepTogether([P(n,h2),P(f'<b>Hero:</b> {hero}. <b>Where:</b> {wh}'),P(f'<i>Text in the game: “{brief}”</i>')]))
    for i,x in enumerate(steps,1):A(Paragraph(x,PS('n',parent=body,leftIndent=16,bulletIndent=2,spaceAfter=2),bulletText=f'{i}.'))
    A(P(f'<b>Lost if:</b> {lose}',PS('l',parent=body,spaceBefore=3)))
mission('Iron Tide','Atlas','War machines are coming up Beacon Avenue. Troopers come first. Behind them walks something that only a flying car will stop.','Midtown, on Beacon Ave at 12th St.',['Four troopers walk up Beacon Ave from the south. Beat them hand to hand.','Four gun drones fly in. Burn them with the eye beams or throw things at them.','The Colossus appears near 8th St, guarded by two drones, and walks north up Beacon Ave.','Throw cars at it until it falls.'],'the Colossus reaches 12th St.')
mission('Twelve to Midnight','Afterburn','Bombs are ticking all over the island, one far from the next. Nobody else alive can reach them in time.','the whole island. It starts on Beacon Ave at 13th St.',['Run through twelve bombs in order: Beacon Ave and 11th St; Beacon Ave and Exchange St; Foundry Ave and Exchange St; Foundry Ave and 13th St; Tidewater Ave and 17th St; Foundry Ave and 23rd St; Meridian Ave and 23rd St; Citadel Ave and 21st St; Citadel Ave and Parkside St; Union Ave and Bridge St; Liberty Ave and 8th St; Liberty Ave and 13th St.','The clock starts at two minutes, and each bomb adds two seconds.','The twelfth bomb will not shut down. Carry it west, across the harbor, within 24 seconds, and get clear before it goes off at sea.'],'the clock runs out.')
mission('Rooftop War','Vigilante','Troopers and gun drones hold four rooftops and guard a jammer that has the whole district cut off.','Foundry District, on four roofs in the blocks between Foundry Ave and Liberty Ave, around 8th St.',['Climb Meridian Place, on Bridge St between Foundry Ave and Liberty Ave, and clear two drones and two troopers from the roof.','Leap to Sharp Edge Barber, on 8th St between Foundry Ave and Liberty Ave, and clear the roof.','Leap to Loom, on 8th St between Foundry Ave and Liberty Ave, and clear the roof.','Leap to Third Rail Coffee, on 8th St between Foundry Ave and Liberty Ave. Beat three drones and put an explosive charge on the jammer.','The roof starts to go. Jump and glide away within about six seconds.'],'the hero is still near the roof when it blows up.')
mission('The Rift','Magic','Something is tearing holes in the air over Midtown, and things are coming through.','Midtown, around Beacon Ave. It starts just south of 12th St.',['Close three rifts: Beacon Ave and 13th St, Liberty Ave and 11th St, then Meridian Ave and 10th St. Wisps keep coming out of each one.','A message says “It was only testing the door”, and the Great Rift opens above Beacon Ave and 12th St.','Hurl cars into the Great Rift until it closes.'],'health runs out. There is no clock. Nobody has decided what “it” is.')
mission('Stretch Goals','Elastic Man','Somebody parked gun drones over Beacon Avenue, far too high for any sensible person to reach. Lucky for the city, you are not a sensible person.','Midtown, on Beacon Ave around 12th St, and then a nearby roof.',['Punch five gun drones out of the sky from the street.','Three armored drones arrive. Raise the shield and send their own shots back at them.','Seven troopers come up the avenue. Grow tall and wade in.','Slingshot up to a roof close by, where an antenna controls the drones.','Smash the antenna, best with one giant fist.'],'health runs out. There is no clock. Nobody has decided who flies the drones.')
mission('Street Fight','any hero','Three waves of troopers on Beacon Avenue. No tricks, only fists. Any hero can play.','Midtown, on Beacon Ave at 12th St.',['Beat waves of three, four and then six troopers.'],'health runs out.')
E(pics([122,127,129],'Elastic Man in the city: a long punch, grown tall, and slingshotting off a building.'))
E(pics([50,52,54],'The Colossus on Beacon Ave, the first rift, and the vigilante on the roofs of the Foundry District.'))
A(P('Space, the Moon and the Sun',h1));A(P('<b>Only Atlas, Thor and Odin can fly there.</b> Freya can open a portal to the Moon or the Sun, and every hero can walk through it and back. The climb starts anywhere in the city, passes through the clouds, and the sky turns black with the round Earth below. Every other hero stays behind: Magic can fly just above the clouds, where the air gets too thin, and the Speedster, the Vigilante and Elastic Man do not fly.'))
A(P('<b>The Moon</b> takes about half a minute to reach. It has craters, boulders, footprints that stay, and one sixth of normal gravity, so jumps are long and slow. The Earth hangs in the sky.'))
A(P('<b>The Sun</b> is ten times further away and takes about 40 seconds at full speed. It is larger than the Earth of this game. Up close it is a boiling ball of light with dark spots, long rays and arches of fire up to about eight miles high that the hero can fly through. They can land and walk on the burning ground. The pull is stronger than at home, so jumps are short. At night the Sun is behind the Earth, so the way there goes round the edge of the world. No mission uses space, the Moon or the Sun yet.'))
E(pics([93,95],'The Sun from close by, and Atlas standing on it.'))
A(CondPageBreak(420));A(P('What a mission can be made of',h1));A(P('<b>Already working in the game</b>, so the story can use these freely:'))
E(bul('Go to a street corner, a building entrance, a rooftop or a point out at sea.','Fight a group of enemies, or waves of them, on a street or a roof.','A race against the clock across the city.','Stop something big before it reaches a certain street.','Carry something dangerous away. Escape before an explosion.','Destroy a device with an explosive charge. Close a rift by throwing things into it.','A boss with a health bar, short slow-motion moments and a closing camera shot.','Short lines of text on screen that tell the player what to do or what just happened.'))
A(P('<b>Possible, but would have to be built first:</b>'))
E(bul('Spoken lines and conversations. The game has background music and sound effects.','Named characters other than the seven playable ones, including a villain with a face.','Missions inside buildings, on trains, in the subway tunnels, in space, on the Moon or on the Sun. The places exist, but no enemies or goals have been placed there.','Civilians who can be rescued, followed or talked to. Today they only walk and run away.','A mission for all the heroes together. Today each mission has one hero from start to finish, so the final mission needs a way to switch between heroes or have them side by side.','Lasting changes to the city, such as a building that stays damaged between missions.'))
A(P('For each mission, it helps the builders most to have',h2));E(bul('The hero, and where the mission falls in that hero’s origin story.','The exact places, in order, with the name and the block from this guide.','The time of day.','What the player has to do at each place, and how the mission can be lost.','Which enemies appear, and anything new that has to be made.','The lines of text the player sees.'))
s.append(NextPageTemplate('two'));A(PageBreak());A(P('Directory of named places',h1))
N=C.defaultdict(list)
for b in B:
    if b['n'] and b['e'] and not b['s']:N[b['n']].append(b)
tot=sum(map(len,N.values()))
A(P(f'All {tot} branches of the {len(N)} named businesses, hotels, offices and apartment houses that can be entered. Private homes have no name and are not listed. A mission can still use one by its block.',dirS))
A(P('Each entry gives the street the door is on, the two cross streets, the district and the number of floors. Example: <b>12th St, Beacon to Meridian, MT 37</b> means on 12th St between Beacon Ave and Meridian Ave, in Midtown, 37 floors.',dirS))
A(P('<b>District codes:</b> '+', '.join(f'{CODE[d]} {D[d]}' for d in D)+'.',dirS))
kind={'apts':'Apartment houses','office':'Offices','hotel':'Hotels','bank':'Banks','gallery':'Galleries','warehouse':'Warehouses','diner':'Diners','cafe':'Cafes','bar':'Bars','pizza':'Pizza','noodles':'Noodle bars','bakery':'Bakeries','grocery':'Groceries','pharmacy':'Pharmacies','books':'Bookstores','comics':'Comic stores','records':'Record stores','clothes':'Clothes','electronics':'Electronics','hardware':'Hardware stores','florist':'Florists','barber':'Barbers','laundry':'Laundries','gym':'Gyms','arcade':'Arcades'}
nmS=PS('nm',parent=body,fontSize=8.8,leading=11,spaceAfter=0,keepWithNext=1);lnS=PS('ln',parent=body,fontSize=8,leading=9.7,spaceAfter=0)
hk=PS('hk',parent=h2,fontSize=11,leading=14,spaceBefore=5,spaceAfter=2)
for k,v in kind.items():
    first=True
    for n in sorted(x for x in N if N[x][0]['t']==k):
        q=sorted(N[n],key=lambda b:(b['z'],b['x']));L=[]
        for b in q:a,p,r=where(b);L.append(f"{a}, {sh(p)} to {sh(r)}, {CODE[b['d']]} {b['fl']}")
        g=list(C.Counter(L).items());X=[Paragraph(f'<b>{n}</b> ({len(q)})',nmS)]+[Paragraph(l+(f' (x{m})' if m>1 else ''),lnS) for l,m in g];X[-1]=Paragraph(g[-1][0]+(f' (x{g[-1][1]})' if g[-1][1]>1 else ''),PS('le',parent=lnS,spaceAfter=5))
        if first:A(P(v,hk));first=False
        A(X[0]);E(X[1:])
def foot(c,d):
    c.saveState();c.setFont('T',8.5);c.setFillColor(MUT);c.drawString(54,30,'Super Hero City: city and mission guide');c.drawRightString(letter[0]-54,30,str(d.page));c.restoreState()
out=sys.argv[1];d=BaseDocTemplate(out,pagesize=letter,title='Super Hero City: city and mission guide',leftMargin=54,rightMargin=54,topMargin=50,bottomMargin=50)
hh=letter[1]-100;cw=(W-28)/3
d.addPageTemplates([PageTemplate('one',[Frame(54,50,W,hh,0,0,0,0)],onPage=foot),PageTemplate('two',[Frame(54,50,cw,hh,0,0,0,0),Frame(54+cw+14,50,cw,hh,0,0,0,0),Frame(54+2*cw+28,50,cw,hh,0,0,0,0)],onPage=foot)])
d.build(s);print('pages',d.page,'listed',tot,len(N))
