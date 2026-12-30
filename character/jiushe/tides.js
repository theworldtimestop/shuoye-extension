import { PI, TAU, sin, cos, abs, clamp, mix, frac, smooth, tint, stage, traceSilk } from "./painter.js";
const blue="#25b9ff",cyan="#62f3ed",white="#f3fcff",teal="#0c759d",deep="#0c285e",gold="#ffc772",paper="#ffefd1",ink="#0e2433",scarlet="#d83826";

function bead(d,x,y,r,col,drop=false){
    const {at,radial,oval,ring,glow,glyph,star,dot,line}=d;
    at(x,y,0,r/15,()=>{
        glow(0,0,35,col,.51);
        const glass=radial(3,4,19,"#f7ffff",col,"#0c548c","#50e3f1");
        if(drop)glyph("M-14 0 C-13 -11 -2 -18 0 -30 C 3 -16 14 -13 14 1 A14 14 0 1 1 -14 0Z",glass,white,1.2);
        else dot(0,0,15,glass);
        ring(0,0,14,white,1.3,-.37,PI+.21);
        oval(-4,-7,2.5,6,white,null,0,.8);star(8,7,4.8,white);
    });
}
function wave(d,x,y,s,sign,phase){
    const {at,glyph,t,radial,gradient,glow,line,low,silk,rand,dot}=d;
    at(x,y,.1*sign,s*sign,()=>{
        const paint=gradient(-98,-114,56,32,"#e6ffff","#48e4e6","#1585c9","#1561a3","#0d2964");
        glyph("M -218 66 Q -139 31 -118 -61 C-100 -154 -10 -158 42 -130 C78 -112 77 -71 45 -50 C62 -91 14 -101 0 -67 C-33 -1 109 46 182 41 Q83 86 -28 49 Q-111 25 -218 66 Z",paint,"#cdefff",1.15);
        glyph("M -208 62 Q-116 31 -99 -55 C-80 -123 -21 -124 14 -106 Q -41 -98 -22 -51 C-11 19 69 22 129 49 Q-13 46 -53 -16 Q-73 -53 -60 -87 Q-75 -81 -90 -38 Q-106 37 -208 62 Z",
            gradient(-67,-105,-19,39,"#279cd4","#0c518b","#53c7ec"),"#6cd5ee",.88);
        glyph("M-179 62 Q-100 38 -84 -40 Q-66 -84 -43 -85 Q-68 -42 -19 9 Q-7 24 45 46 Q-38 19 -77 28Z","#12447d");
        glyph("M -140 -1 Q-132 -46 -107 -91 L-124 -84 Q-107 -121 -74 -126 L-95 -133 Q-58 -151 -39 -143 Q-30 -166 -9 -158 Q-23 -155 -23 -142 Q-7 -145 5 -150 L-1 -139 Q 42 -145 62 -122 Q43 -125 36 -120 Q 82 -117 81 -87 L 70 -94 Q84 -72 59 -54 L66 -70 Q55 -53 43 -47 Q 56 -83 31 -83 Q 42 -96 56 -88 Q49 -103 22 -96 L30 -106 Q2 -106 1 -85 Q-6 -96 -2 -108 Q-33 -116 -45 -98 L-44 -111 Q -77 -113 -100 -69 L-98 -82 Q -121 -50 -140 -1Z",
          gradient(-15,-150,-20,-46,white,"#a8f6ff","#60d5df"),white,.84);
        for(let i=0;i<(low?9:19);i++){
            const q=frac(rand(i+18)+t*.92+phase),a=q*4.4-2.86,r=89+rand(i+10)*48;
            const x=-19+cos(a)*r,y=-42+sin(a)*r;
            dot(x,y,1+rand(i+2)*3.4,i%2?white:cyan);
            if(i%3===0)glow(x,y,11,cyan,.73);
        }
        for(let i=0;i<(low?4:8);i++){
            const l=i*4;
            silk(q=>[mix(-197,133,q),43+l+sin(q*PI*2-t*5-i*.15)*7-12*sin(q*PI)],1.37,i%2?"#65dcff":white,28);
        }
    },s);
}
function koi(d,x,y,a,s,col=gold){
    const {at,t,glyph,gradient,glow,poly,line,star,dot,silk}=d;
    at(x,y,a,s,()=>{
        for(let side of [-1,1])at(0,0,0,1,()=>{
            glyph("M 5 5 Q -1 31 -23 22 L -9 13 L -21 17 Q -18 11 -5 3 Z",tint(col,.63),white,.54);
            at(-38,0,.33*sin(t*12)*side,1,()=>{
                glyph("M 2 0 C -10 -12 -19 -15 -34 -7 Q -24 4 -1 2 Z",col,white,.68);
            });
        },side);
        glyph("M 37 0 C30 -16 7 -16 -9 -11 Q -26 -5 -42 -4 L-42 3 L-17 8 Q26 20 37 0Z",gradient(0,-14,0,13,white,col,"#fff5df"),white,.75);
        glyph("M26 -9 Q 21 -3 24 9 L16 4 L9 8 L4 -2 L14 -9Z",col===gold?"#f3581a":"#1b6ab0");
        glyph("M-4 -10 L-11 9 L-19 8 L-22 -3Z",col===gold?"#dc5417":"#3675ac");
        dot(28,-5,2,"#151735");dot(28,-5,.9,white);dot(28,5,1.6,"#151735");
        for(let k of [-1,1])silk(q=>[35+q*20,k*(3+sin(PI*q)*6)],.72,white,16);
        glow(-2,0,45,col,.29);
    });
}
function ripple(d,x,y,r,col,ang=0){
    for(let j=0;j<4;j++){
        const q=frac(j/4+d.t*.88);
        d.oval(x,y,r*q,r*.31*q,null,tint(j%2?col:white,(1-q)*.92),.67+(1-q)*2,ang);
    }
}
function lotus(d,x,y,s){
    const {at,t,glyph,gradient,glow,line,star}=d;
    at(x,y,0,s,()=>{
        for(let j=0;j<2;j++)for(let k=-3;k<=3;k++){
            at(0,0,k*(.46+j*.14),1-j*.34,()=>{
                glyph("M0 5 C-31 -20 -22 -61 0 -90 Q31 -30 0 5",gradient(0,-80,0,1,white,"#75f2fb","#265fd595"),"#efffff",1.4);
                glyph("M0 -88 Q-4 -40 0 -3 L-10 -56Z","#768ee7");
            });
        }
        glow(0,-14,72,cyan,.83);star(0,-8,19,white);
    });
}
export function seaArt(d){
    const {key,t,n,w,h,ax,ay,bx,by,angle,length,low,charge,fire,tail,impact,at,alpha,rand,gradient,glow,haze,ring,oval,line,star,silk,flare}=d;
    const dream=key==="dream",tear=key==="tears",bind=key==="luo",tide=key==="tide",mirror=key==="reflect";
    const x=dream?ax:bx,y=dream?ay:by;
    haze(x,y,260,"#072450",.94);
    if(dream||mirror){
        const r=(dream?164:129)*(.12+.88*charge);
        ripple(d,x,y+53,r*1.22,cyan);
        for(let j=0;j<(mirror?3:1);j++){
            const s=mirror?1-j*.18:1;
            const u=mirror?x+(j-1)*39:x;
            oval(u,y,r*s,r*(mirror?.9:.52),mirror?"#67dffa21":null,tint(cyan,.72),1.7,mirror?-.1:.1);
        }
        for(let i=0;i<(dream?8:2);i++){
            const a=TAU*i/(dream?8:2)-t*1.41;
            const v=y+r*sin(a)*.52,u=x+r*cos(a);
            if(dream)bead(d,u,v,12+4*sin(a),cyan);
            else koi(d,u,v,a-PI/2,1.17,i?gold:cyan);
        }
        if(dream){
            lotus(d,x,y+53,charge*1.14);
            for(let i=0;i<2;i++){const a=t*2+i*PI;koi(d,x+102*cos(a),y+64*sin(a),a+PI/2,.97,i?cyan:gold);}
        }else{
            for(let i of [-1,1])at(x+i*32*charge,y+tail*26,i*.14,.9,()=>{
                d.poly([-29,-49,29,-49,29,49,-29,49],"#124382d6",cyan,1.2);
                d.text("水",0,0,35,white);d.ring(0,0,24,cyan,.76);
            });
            if(n===2){
                d.line(x-78,y+94,x+78,y-94,white,2.6);
                d.thunder(x-72,y+77,x+80,y-88,blue,8,2);
            }
        }
        flare(x,y-7,.19+impact*.37,cyan);
    }else if(tear){
        const total=clamp(n,1,10);
        for(let i=0;i<total;i++){
            const q=smooth(.03+i*.014,.61+i*.014,t),u=x+(i-(total-1)/2)*34,v=y-122+153*q*q;
            d.trail(u,v,u,v-16-70*q,blue,2.84);bead(d,u,v,22,cyan,true);
            ripple(d,u,y+45,101,cyan);
        }
        d.shock(x,y+45,112,cyan,tail,.29);
    }else if(bind){
        for(let j=0;j<3;j++){
            const r=133*charge+9*j;
            oval(x,y,r,39, null,j===1?white:cyan,1.65,-.32+j*.28);
            const a=t*6+j*TAU/3;
            koi(d,x+r*cos(a),y+55*sin(a)+18*j-15,a+PI/2,.89,j===1?gold:cyan);
        }
        lotus(d,x,y+32,charge*1.5);bead(d,x,y-42,24,blue,true);
        for(let i=-1;i<=1;i++)silk(q=>[mix(ax,x,q)-sin(q*PI)*i*22,mix(ay,y,q)+i*63*sin(q*PI)+9*sin(q*11-t*7)],2.7,cyan,32,white);
        if(n>1)for(let i=0;i<6;i++){
            const a=i*PI/3;
            d.thunder(x+cos(a)*165,y+sin(a)*165,x,y,"#928aff",20,i);
        }
        glow(x,y,139,cyan,.74);flare(x,y,.46+impact*.6,cyan,.18);
        d.shock(x,y,221,cyan,tail);
    }else if(tide){
        const r=.22+charge*.9,mx=clamp(mix(ax,bx,fire),150,w-150),my=clamp(mix(ay,by,fire),150,h-110);
        for(let i=-1;i<=1;i+=2)wave(d,mx+(1-fire)*i*127,my+10,r,i,.31*i);
        for(let i=0;i<clamp(n,2,8);i++){
            const f=(i-(clamp(n,2,8)-1)*.5)*44;
            const u=bx+f*(1-.72*tail),v=by-201+198*fire*fire;
            d.trail(u,v,u+f*.58,v-154,cyan,6.8);bead(d,u,v,14,blue,true);
        }
        flare(mx,my,.18+.92*impact,cyan);ripple(d,bx,by+45,184,cyan);d.shock(bx,by,230,blue,tail,.41);
    }else{
        const u=mix(ax,bx,fire),v=mix(ay,by,fire);
        for(let i=0;i<7;i++){
            const a=i*.9+t*9;
            silk(q=>[u+sin(q*10-a)*104*(.38+q),v+128-q*255],5,gradient(u,v-120,u,v+115,"#bffbff11",cyan,i%2?teal:white,"#5dfaff05"),52,white);
        }
        koi(d,u,v,angle-.17,1.23,cyan);d.shock(u,v,145,cyan,tail,.37);
    }
    d.sparks(x,y,tear?96:189,cyan,tear?21:63,tail,.82,t*.25);if(!tear)d.remote(blue);
}
export function riverArt(d){
    const {key,t,n,ax,ay,bx,by,angle,charge,fire,tail,impact,rand,glow,haze,at,line,poly,silk,gradient,star,flare}=d;
    const exchange=key==="swap",x=exchange?ax:bx,y=exchange?ay:by;
    haze(x,y,180,"#19253b",.96);
    if(exchange){
        for(const j of [0,1]){
            const a=t*PI*1.27+j*PI;
            at(x+cos(a)*71*charge,y+sin(a)*63*charge,a*.16-.29,.93,()=>{
                poly([-33,-49,33,-49,33,49,-33,49],gradient(-33,-49,33,49,"#182347",j?"#163f73":"#a83816","#26394e"),j?white:gold,1.8);
                poly([-27,-43,27,-43,27,43,-27,43],null,white,.76);
                d.text(j?"闪":"杀",0,2,41,paper);
            });
            d.ring(x,y,119*charge,j?blue:gold,2,a,a+2.26);
            const b=a+2.26;
            at(x+119*charge*cos(b),y+119*charge*sin(b),b,1,()=>poly([-7,-7,0,10,7,-7],j?white:gold));
        }
        glow(x,y,92,blue,.66);star(x,y,29,white,.38);
    }else{
        // 双鱼逆游与金色枪芒分别对应获得护甲和后续加伤。
        const u=n===1?ax:mix(ax,x,fire),v=n===1?ay:mix(ay,y,fire);
        wave(d,u-35,v+53,.68*charge,1,.26);
        wave(d,u+51,v+45,.58*charge,-1,.14);
        for(let k of [-1,1]){
            const a=t*4+(k+1)*PI/2;
            koi(d,u+cos(a)*121,v+sin(a)*69,a+PI/2,1.27,k>0?cyan:gold);
        }
        at(u,v,angle-.8+(1-fire),charge,()=>{
            if(n===1){
                d.glyph("M0 -77 L72 -33 Q69 41 0 88 Q-69 41 -72 -33 Z",gradient(0,-77,0,88,"#86f6ff","#123c8e","#fefeff"),gold,4.1);
                d.glyph("M0 -68 L61 -27 Q55 31 0 75Z","#0b36787a","#fff9b6",1.05);
            }else{
                line(-191,0,64,0,deep,8);line(-191,-3,65,-3,white,1.5);
                poly([0,0,45,-19,133,0,45,19],gradient(0,-12,0,13,gold,white,"#cd7a1f"),white,1.48);
                d.glyph("M -22 0 Q 27 -8 32 -42 L42 -9 L69 0 L42 9 L32 42 Q27 8 -22 0",deep,gold,2.2);
            }
            flare(n===1?1:53,0,.68,blue);
        });
        d.shock(u,v,166,gold,tail);
    }
    d.sparks(x,y,180,blue,44,tail);d.remote(gold);
}

// 于姬、黄月英的墨圈展开后只改变位置和角度。两种方向和两档精度各留一套笔画。
const inkBands=[[],[],[],[]];
const inkWidth=q=>.46+(1-q)*2.69;
const inkStroke=(dir,i,charge)=>q=>{
    const a=dir*(i*.046+q*6.01*charge);
    const l=87+i*2.38-13*(q*q*q)+1.8*sin(18*a+i);
    return [l*cos(a),l*sin(a)];
};
function inkBand(low,dir,i){
    const lines=inkBands[(low?2:0)+(dir<0?1:0)];
    if(!lines[i]){
        const path=new Path2D();
        traceSilk(path,inkStroke(dir,i,1),inkWidth,72,low);
        lines[i]=path;
    }
    return lines[i];
}
export function* primeInk(low,pen){
    // 墨录可能在第一张锦囊时发动。先栅格化“衡”，不用等两套墨圈全部就绪。
    if(pen){
        pen.setTransform(1,0,0,1,0,0);
        const d=stage(pen,{w:960,h:560,t:.5,a:[0,0],b:[0,0]});
        d.text("衡",96,56,25,paper);
        yield;
    }
    for(let i=0;i<(low?6:11);i++){
        inkBand(low,-1,i);
        inkBand(low,1,i);
        yield;
    }
}
function inkRing(d,x,y,r,col,reverse){
    if(!r)return;
    const {c,t,charge,rand,low,at,silk,dot}=d;
    const dir=reverse?-1:1;
    const tone=tint(col,.69),drops=tint(col,.79);
    at(x,y,-.52-dir*t*.68,r/100,()=>{
        c.fillStyle=tone;
        for(let i=0;i<(low?6:11);i++){
            if(charge===1)c.fill(inkBand(low,dir,i));
            else silk(inkStroke(dir,i,charge),inkWidth,tone,72);
        }
        for(let j=0;j<38;j++){
            const a=rand(j)*TAU,l=93+rand(j+17)*39;
            dot(l*cos(a),l*sin(a),rand(j+12)*3.28+.3,drops);
        }
    });
}
function scroll(d,x,y,open,s,col,txt){
    const {at,line,poly,gradient,dot,glow}=d;
    at(x,y,-.08,s,()=>{
        const w=6+open*48;
        d.c.fillStyle=gradient(-w,0,w,0,"#ca8d56",paper,"#ebc68d",paper,"#c28643");d.c.fillRect(-w,-69,2*w,138);
        for(let sign of [-1,1]){
            line(-w,sign*64,w,sign*64,col,1.27);line(-w,sign*61,w,sign*61,col,.58);
            at(sign*w,0,0,1,()=>{
                line(0,-79,0,79,"#421f1a",8);
                line(0,-72,0,72,"#cd7f39",12);line(-2,-73,-2,73,gold,3.3);
                for(let k of [-1,1]){line(-4,k*69,4,k*69,col,3.4);dot(0,k*79,5,gold);}
            });
        }
        if(open>.6){
            for(let j=0;j<2;j++)for(let i=0;i<8;i++){
                line(-w+12,j*45+i*5-57,-w+15+d.rand(i+j*8)*10,j*45+i*5-57,tint(ink,.5),1.57);
                line(w-13,j*42+i*5-25,w-19-d.rand(i+j*4)*9,j*42+i*5-25,tint(ink,.41),1.27);
            }
            d.text(txt[0],0,-22,28,col);d.text(txt[1],0,16,28,col);
            poly([13,33,30,33,30,50,13,50],null,scarlet,1.7);d.text("印",22,42,13,scarlet);
        }
    });
}
const seals="金木水火土蛊";
// 先在离屏画布上准备中文字体。实战复用矢量轮廓，原有每一笔的透明度分别生效。
export function primeSeals(c){
    c.setTransform(1,0,0,1,0,0);
    const d=stage(c,{w:960,h:560,t:.5,a:[0,0],b:[0,0]});
    d.text(seals,96,40,15,"#a51216");
    d.text("法怨",96,114,54,paper);
}
function talisman(d,x,y,a,s,char){
    const {at,gradient,poly,glyph,line,star,glow}=d;
    at(x,y,a,s,()=>{
        poly([-20,-61,20,-61,20,62,-20,62],gradient(-20,-61,20,61,"#ffeba4","#e99b43","#fff5b8"),"#ffefc3",1.4);
        poly([-17,-58,17,-58,17,58,-17,58],null,scarlet,.8);
        for(let k=-1;k<=1;k++)poly([k*9-3,-43,k*9,-53,k*9+4,-43],null,scarlet,2.2,false);
        glyph("M -11 -37 L13 -37 L0 -32 L-6 -18 L3 -21 L-8 -10 L11 -21 L-6 4 L5 -4 L0 13 L12 4 L9 22 L-9 13 L-11 20 L4 26 L1 34 M11 -31 L13 -10 M-8 -31 L-14 -17 M-5 0 L-14 9",null,"#b6261e",2.29);
        glyph("M-9 37 L10 37 L10 54 L-9 54Z",null,scarlet,1.39);
        d.text(char,0,46,15,"#a51216");
        star(0,-52,6,white);glow(0,-11,46,"#ff6f20",.24);
    });
}
export function curseArt(d){
    const {key,t,n,ax,ay,bx,by,charge,fire,tail,impact,low,at,alpha,glow,haze,rand,ring,line,star,silk,gradient,flare}=d;
    const seal=key==="seal",x=seal?ax:bx,y=seal?ay:by,bad=!seal&&n===2,col=bad?"#ff443a":"#79dfea";
    haze(x,y,241,"#081226",.97);
    inkRing(d,x,y,131*charge,"#172238",true);
    inkRing(d,x,y,119*charge,col,false);
    for(let i=0;i<(low?4:9);i++){
        const a=t*.73+TAU*i/9,off=rand(i+7);
        silk(q=>[x+cos(a+q*1.5)*147*q+sin(15*q+t*4+i)*12,y+sin(a+q*1.5)*117*q-78*q*q],
            q=>sin(q*PI)*(8+13*off),gradient(x,y,x,y-161,tint(col,.36),"#25577598","#245f6b00"),42,tint(white,.2));
    }
    if(seal){
        for(let i=-2;i<=2;i++){
            const x1=x+i*49*charge,y1=y+12*i*i+sin(t*6+i)*8;
            talisman(d,x1,y1,.24*i,1.04-abs(i)*.11,seals[i+2]);
        }
        for(const [u,v] of d.targets){
            if(Math.hypot(x-u,y-v)<3)continue;
            talisman(d,mix(x,u,fire),mix(y,v,fire)-sin(PI*fire)*68,.3-.34*fire,.86,seals[5]);
        }
    }else{
        for(let j=0;j<8;j++){
            const a=TAU*j/8+t*1.24;
            d.star(x+99*cos(a),y+99*sin(a),9,paper,a);
        }
        at(x,y,-.16,.34+.67*charge+.42*impact,()=>{
            d.poly([-45,-47,49,-47,49,45,-45,45],bad?"#66171de8":"#183444ec",paper,3);
            d.poly([-39,-41,43,-41,43,39,-39,39],null,col,2.4);
            d.text(bad?"怨":"法",2,1,54,paper);
            if(bad){
                d.thunder(-53,0,61,-11,scarlet,9);
                for(let k=0;k<3;k++)d.line(-37+k*22,-67,-68+k*49,69,"#ffebe0",1.83);
            }
        });
        d.shock(x,y,154,col,tail);d.sparks(x,y,204,col,45,tail);
    }
    d.remote(gold);
}
export function scrollArt(d){
    const {key,n,t,ax,ay,bx,by,low,charge,fire,tail,impact,rand,at,alpha,glow,haze,gradient,star,line,poly,silk,flare,ring}=d;
    const equal=key==="equal",grotto=key==="grotto",x=equal?(ax+bx)/2:bx,y=equal?(ay+by)/2:by;
    haze(x,y,216,"#171723",1);inkRing(d,x,y,126*charge,"#143140",true);inkRing(d,x,y,131*charge,gold,false);
    if(equal){
        // 玉衡两端倾斜逐渐归零，箭头从参照者指向被调节者。
        for(let i of [-1,1]){
            const bend=i*48*(1-fire);
            silk(q=>[mix(ax,bx,q),mix(ay,by,q)+bend*sin(q*PI)],1.53,i>0?gold:cyan,40,white);
            const px=i>0?bx:ax,py=i>0?by:ay;d.ring(px,py,63*charge,i>0?gold:cyan,1.7);
        }
        at(x,y,(1-fire)*.44,charge,()=>{
            line(-132,0,132,0,gold,5);line(0,-74,0,85,paper,3);
            poly([-40,87,40,87,0,65],ink,gold,1.8);
            for(let j of [-1,1]){
                line(j*106,0,j*106-34,53,gold);line(j*106,0,j*106+34,53,gold);
                d.oval(j*106,53,33,10,j>0?"#af7536":"#2d879a",white,1.2);
                star(j*106,0,10,white);
            }
            d.dot(0,-17,28,ink);ring(0,-17,27,gold,2);d.text("衡",0,-17,25,paper);
        });
    }else if(grotto){
        for(let i=0;i<clamp(n,2,7);i++){
            const a=t*2+TAU*i/clamp(n,2,7);
            const u=mix(ax,bx,fire)+154*cos(a)*charge,v=mix(ay,by,fire)+79*sin(a)*charge;
            scroll(d,u,v,charge,.39,ink,"锦囊");
        }
        scroll(d,x,y,charge,1.08,ink,"洞天");
    }else{
        const cnt=clamp(n,2,7);
        for(let i=0;i<8;i++){
            at(x,y,t*.66+i*PI/4,charge,()=>{
                for(let j=0;j<3;j++){
                    const y1=-83-j*8;
                    if(i&(1<<j)){line(-21,y1,-4,y1,cyan,4.75);line(4,y1,21,y1,cyan,4.75);}
                    else line(-21,y1,21,y1,paper,4.75);
                }
            });
        }
        for(let i=0;i<cnt;i++){
            const a=t*2+TAU*i/cnt;
            const u=x+151*cos(a)*charge,v=y+151*sin(a)*charge;
            star(u,v,13,white);glow(u,v,38,gold,.82);
        }
        d.dot(x,y,59,ink);
        at(x,y,t*2,1,()=>d.glyph("M0 -59 A59 59 0 0 1 0 59 A29.5 29.5 0 0 1 0 0 A29.5 29.5 0 0 0 0 -59Z",paper));
        d.text("玄",x,y,48,"#ed7e32");
    }
    d.sparks(x,y,185,gold,51,tail,.9);
}
