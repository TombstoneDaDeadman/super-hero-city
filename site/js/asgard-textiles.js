// In wardrobe's rest coordinates, measurements in metres. The detail stays
// registered with the cloth while the crowd moves. Only 80–95 use this block.
export const regalia = `
 float y=R.y, ang=atan(R.x,-R.z);
 vec3 thread=vec3(.55,.276,.067);
 if(m<87.5){
  float grain=vn(R.xy*46.+R.z*24.);
  gR=.78;
  c*=.83+.20*grain+.12*vn(vec2((R.x+R.z*.6)*530.,y*240.));
  bool tunic=m<80.5, linen=m>80.5&&m<81.5, vest=m>81.5&&m<82.5;
  bool robe=m>82.5&&m<83.5, gown=m>85.5&&m<86.5, apron=m>86.5;
  if(vest&&pt>.5){
   c=(h2<.45?vec3(.068,.023,.014):vec3(.125,.052,.019))*(.8+.4*grain);
   gR=.56;
  }
  if(m>83.5&&m<84.5)c=vec3(.44,.36,.23);
  if(m>84.5&&m<85.5){
   c*=.72+.4*grain;
   c=mix(c,thread,lin(abs(y-1.08)-.024,.002)*step(1.03,y));
  }
  float gilt=0.;
  // Always filter narrow lines in proportion to their projected width.
  float aa=max(fwidth(y),.00001);
  if(!linen&&(tunic||gown||apron||robe||vest)){
   // Overlapping petals, staggered diamonds or fluted wool, by dye lot.
   vec2 uv=vec2(ang*3.1831,y*8.);
   uv.x+=.5*floor(uv.y);
   vec2 cell=abs(fract(uv)-.5);
   float motif=h3<.33?abs(cell.x+cell.y-.38):
     h3<.67?abs(length(cell*vec2(1.4,1.))-.38):abs(cell.x-.26);
   float weave=1.-smoothstep(.01,.07,motif);
   c*=.92+.22*weave;
   // Contrast plackets widen toward each hem. A pair of cords frames the brocade.
   float w=(gown?.045:vest?.029:apron?.034:.052)+.078*max(0.,1.1-y);
   if(robe)w+=.26*max(0.,y-1.19);
   float edge=ax-w;
   if(apron&&y>.33&&y<1.305){
    float trim=abs(ang)-.77;
    c*=1.-.37*inn(abs(trim)-.086);
    gilt=.74*lin(abs(trim)-.074,.009);
    gilt=max(gilt,.64*lin(abs(trim)+abs(fract(y*14.)-.5)*.16-.064,.009));
   }else if(R.z<-.045&&!apron&&y<(tunic?1.304:1.462)&&y>(tunic?1.076:vest?1.085:gown?.172:.182)){
    vec3 panel=vest||apron?c*.43:mix(c*.36,vC2.rgb,.34);
    c=mix(c,panel,inn(edge));
    gilt=max(lin(edge,.0022),.58*lin(edge+.010,.0012));
    if(tunic||vest)gilt*=.58;
    vec2 tile=vec2(ax/w,abs(fract((y-1.08)*(vest?17.:9.))-.5)*2.);
    if(robe){
     float chevron=abs(fract((y-ax*.76)*18.)-.5);
     gilt=max(gilt,.78*lin(chevron,.045)*step(tile.x,.69));
     gilt=max(gilt,.86*lin(ax,.0025));
    }else if(y<1.07||(!vest&&y<1.32)){
     float d=tile.x+tile.y*.68;
     gilt=max(gilt,.75*lin(d-.66,.041)*step(tile.x,.72));
     c=mix(c,thread*.60,.78*inn(length(tile*vec2(1.2,.9))-.14));
    }
    if(vest&&y>1.1){
     float crossLace=abs(fract(y*21.)-.5)*.041;
     gilt=max(gilt,.65*lin(ax-crossLace,.0025)*step(ax,.023));
    }
   }
   // A dark shoulder capelet with a curved, double-stitched lower edge.
   if(!apron){
    float seam=tunic?y-1.282-.70*ax:y-1.342-.38*ax;
    c=mix(c,c*.50,inn(-seam));
    float braid=max(lin(seam,.0026),.62*lin(seam-.011,.0014));
    if(vest)braid*=.48;
    if(tunic)braid=max(braid,knot(vec2(ang*6.,(seam-.037)/.018))*step(abs(seam-.037),.018));
    gilt=max(gilt,braid);
   }else if(y>1.304){
    c*=.56;
    gilt=max(gilt,knot(vec2(ang*8.,(y-1.325)/.019))*step(y,1.346));
   }
  }
  if(ax>.25&&y>.90&&y<1.28&&(!linen||fem)){
   float cuff=y+.355*(ax-.35)-(fem?.994:.977);
   if(cuff<.118){
    c=mix(c*.32,vC2.rgb*.55,.45);
    gilt=max(lin(cuff-.107,.003),knot(vec2(atan(R.z,ax-.35)*3.82,(cuff-.066)/.024))*step(abs(cuff-.066),.025));
   }
  }
  float hem=tunic?.60:vest?.70:robe?.06:gown?.05:apron?.24:linen&&fem?.10:-1.;
  if(hem>0.&&y<hem+.143){
   float width=robe||gown?.042:.028, v=(y-hem-.064)/width;
   if(abs(v)<1.38){c*=.32;gilt=max(gilt,knot(vec2(ang*12.732,v)));}
   gilt=max(gilt,lin(abs(y-hem-.064)-width*1.47,.0028));
  }
  gilt*=mix(1.,.62,smoothstep(.002,.010,aa))*(vest?.68:1.);
  c=mix(c,thread*(.75+.28*grain),gilt);
  gR=mix(gR,.43,gilt);gM=.34*gilt;
  gE+=thread*gilt*.072;
 }else if(m<90.5){
  vec2 link=vec2((R.x+R.z*.7)*85.,y*85.);
  link.x+=.5*mod(floor(link.y),2.);
  c=vec3(.068,.082,.10)*(.55+lin(length(fract(link)-.5)-.36,.085));
  gM=.72;gR=.46;
 }else if(m<91.5){
  // Blue steel plate, chevron fluting and a pair of swept wings around the sun boss.
  float edge=0.;
  if(y>1.50){
   edge=max(lin(abs(y-1.690)-.009,.003),lin(ax-.005,.002)*fr);
   if(y>1.70)edge=max(edge,lin(sin(ang*8.),.052));
  }else if(y>1.03){
   float border=ax-.128+.34*abs(y-1.268);
   edge=max(lin(border,.004),lin(border+.012,.0016));
   if(R.z<-.075){
    float sun=length(vec2(ax,y-1.33));
    edge=max(edge,lin(sun-.046,.002));
    float feather=(y-1.271-.83*ax)*55.;
    if(ax<.097&&feather>0.&&feather<5.&&sun>.041)
     edge=max(edge,lin(fract(feather)-.48,.082));
    if(y<1.27&&ax<.103)edge=max(edge,.76*lin(sin((y-ax*.49)*50.+1.57),.088));
   }
  }else if(y>.6)edge=lin(fract((y-.70)/.085)-.15,.055);
  else edge=max(lin(abs(ax-.10)-.020,.003)*fr,lin(y-.533,.007));
  c=mix(vec3(.032,.065,.112)*(.88+.24*vn(R.xy*90.)),gold,edge);
  gR=.45;gM=.61;gE+=c*(.13+.17*edge);
 }else{
  c=gold*(.75+.25*vn(R.xy*50.));gM=.84;gR=.34;
  if(m>93.5&&m<94.5){
   c=h1<.38?vec3(.014,.26,.28):h1<.66?vec3(.38,.012,.036):vec3(.012,.103,.42);
   gM=.36;gR=.17;gE+=c*.50;
  }else if(m>94.5){c=vec3(.76,.63,.44);gR=.26;gM=.27;}
  else if(m<92.5&&y<1.26&&ax>.24){
   float stripe=abs(fract((y+.355*ax)*14.)-.5);
   c=mix(c,vec3(.021,.054,.084),inn(stripe-.30));
  }
  gE+=c*.18+envCol(reflect(-V,WN),.4)*c*.15;
 }`;

// Print 20 is reserved for Asgard. Other realms reuse the same hair, boots,
// skin and cloak materials.
export const courtFinish = `
 if(abs(vQ.x-20.)<.1){
  float y=R.y;
  if(m<.5){
   c*=vec3(.83,.70,.62);
   if(y>1.51&&R.z<-.045){
    vec2 eye=vec2((ax-.0315)/.022,(y-1.642)/.013);
    vec2 cheek=vec2((ax-.043)/.021,(y-1.61)/.015);
    c*=1.-.36*exp(-dot(eye,eye));
    c*=mix(vec3(1.),vec3(1.02,.68,.63),.64*exp(-dot(cheek,cheek)));
    float brow=1.656+.006*sin(clamp((ax-.012)/.039,0.,1.)*2.35);
    c*=1.-.42*lin(y-brow,.0016)*step(.013,ax)*step(ax,.050);
    c*=mix(vec3(1.),vec3(.89,.62,.60),inn(length(vec2(ax,(y-1.576)*2.5))-.021));
    gE+=c*.07;
   }
  }else if(m>39.5&&m<44.5){
   float lock=atan(R.x,.008-R.z)*18.+1.2*sin(y*20.+sd*21.);
   c*=.83+.12*cos(lock)+.08*sin(3.*lock);
   gE+=c*gz*gz*.28;
  }else if(m>24.5&&m<25.5){
   // A branching World Tree picked out in gold on the back of the mantle.
   vec2 p=vec2(ax,y-.93);
   float radius=length(p);
   float crest=max(lin(radius-.166,.004),lin(radius-.180,.002));
   if(radius<.158){
    float stem=p.x-.008-.20*max(0.,-p.y-.05);
    float limbs=abs(fract((p.y-.76*p.x)*18.+.5)-.5);
    crest=max(crest,max(inn(stem),lin(limbs,.065)*step(-.060,p.y-.76*p.x)));
    crest=max(crest,lin(p.y+.063+.62*p.x,.004));
   }
   if(R.z>.04){c=mix(c,gold*.76,crest);gE+=gold*crest*.09;}
  }else if(m>51.5&&m<54.5){
   float edge=m<52.5?max(lin(y-.32,.005),lin(y-.12,.004)):lin(abs(y-1.075)-.013,.0015)*step(ax,.23);
   c=mix(c,gold*.64,edge);
  }
 }`;

export const distantFinish = `
 if(abs(vQ.x-20.)<.1){
  if(m<.5)c*=vec3(.83,.70,.62);
  if(m>90.5&&m<91.5)c=mix(vec3(.032,.065,.112),gold,step(abs(R.y-1.69),.01));
  if((abs(m-83.)<.5||abs(m-86.)<.5)&&R.z<-.045&&ax<.05+.078*max(0.,1.1-R.y))c*=.52;
  if(m>79.5&&m<87.5&&abs(m-81.)>.5&&abs(R.y-1.342-.38*ax)<.014)c=mix(c,gold,.56);
 }`;
