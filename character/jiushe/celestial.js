import { PI, TAU, sin, cos, abs, clamp, mix, frac, smooth, tint, out, stage } from "./painter.js";
const ice="#6deaff",lilac="#a38cff",gold="#ffbb38",plum="#9852ff",pink="#fc589c",white="#fffbff";

function crystal(d,x,y,k,a,col){
    const {at,poly,gradient,line,star,glow}=d;
    at(x,y,a,k,()=>{
        const core=gradient(-14,-18,10,25,white,col,"#1e387f",col);
        poly([0,-31,-14,-4,-10,14,0,27,12,5,9,-12],core,white,1.2);
        poly([0,-31,-3,-5,0,27,9,-12],tint(white,.51),white,.6);
        line(-14,-4,12,5,tint(white,.71));
        star(-5,-19,8,white);glow(-3,-9,31,col,.53);
    });
}
function plume(d,u,v,a,l,w,col,light,goldTip){
    const {at,glyph,gradient,line,star,poly}=d;
    at(u,v,a,l/120,()=>{
        glyph("M-9 0 Q 7 -19 46 -14 Q89 -14 124 -31 Q110 -2 86 4 L91 -2 L78 6 Q64 12 50 12 L59 7 L44 12 Q8 14 -9 0Z",
            gradient(0,0,115,-4,col,light,light,col,"#20185c"),tint(light,.8),.79);
        glyph("M-6 0 Q53 2 120 -27 Q 101 -6 86 2 L90 -4 L78 4 Q64 11 52 10 L56 6 L42 10 Q5 13 -6 0Z",tint("#476ac0",.32));
        glyph("M -4 0 Q 70 2 119 -26 M 38 -2 L 69 -8 M 65 -6 L 87 -17",null,white,.72);
        if(goldTip)glyph("M96 -14 L123 -30 L112 -15 L115 -22 Z",gold);
    },w/29);
}
function wing(d,x,y,k,angle,dir,light,col){
    const {at,t,low,charge,glow,rand,alpha}=d;
    at(x,y,angle*dir,k*dir,()=>{
        const openness=.52+.48*charge+.04*sin(7*t);
        at(0,0,-.55*(1-charge),1,()=>{
            for(let row=0;row<3;row++){
                const m=row===0?11:row===1?9:6;
                for(let i=m-1;i>=0;i--){
                    const q=i/(m-1),s=1-row*.23;
                    const a=(-.92+1.54*q)*openness+.035*sin(i*.5+t*9);
                    const l=(171-48*q+31*sin(q*PI)+20*rand(i+5))*s;
                    plume(d,(56-27*q)*s,(-52+71*q)*s,a,l,(row?20:23)+6*rand(i+16),row===1?col:"#36539d",light,row===2);
                }
                if(low&&row===1)break;
            }
            d.glyph("M 3 1 Q41 -82 118 -110 Q 49 -72 39 -14 L59 -22 L23 8 Z",d.gradient(5,-10,95,-93,col,white,col),light,1.07);
            glow(23,-15,57,col,.7);
        });
    },k);
}
function snow(d,x,y,k,a,detailed){
    d.at(x,y,a,k,()=>{
        for(let i=0;i<6;i++)d.at(0,0,i*PI/3,1,()=>{
            d.line(0,0,0,-78,"#bbfaff",detailed?2:4.2);
            for(let j=0;j<3;j++){
                const u=-32-j*14,v=20-j*4;
                d.poly([-v,u-v,0,u,v,u-v],null,j%2?ice:white,detailed?1.7:3.6,false);
            }
            if(detailed){
                d.poly([0,-74,-5,-85,0,-104,5,-85],tint(ice,.54),white);
                d.star(0,-82,9,white);
                d.poly([0,-18,-16,-28,0,-37,16,-28],null,ice,1.2);
            }
        });
    });
}
export function starArt(d){
    const {key,t,n,ax,ay,bx,by,w,h,charge,tail,impact,at,alpha,rand,low,glow,haze,ring,poly,star,line,flare,silk,gradient}=d;
    const winter=key==="winter",rise=key==="restore",x=(!winter||n===2)?ax:bx,y=(!winter||n===2)?ay:by;
    haze(x,y,323,"#0a1037",1,273);
    for(let j=0;j<3;j++){
        const v=j*21;
        silk(q=>[x-321+q*642,y+32+sin(q*7+t*4+j*.4)*66-v],
            q=>sin(q*PI)*(j*12+11),gradient(x-310,y,x+312,y,"#4e68ff00","#453bb469","#5190e881","#733acc5b","#8b7aff00"),68,tint(ice,.22));
    }
    for(let i=0;i<(low?22:61);i++){
        const q=frac(t*.65+rand(i)),u=x+(rand(i+7)-.5)*583+sin(t*3+i)*37,v=y+(q-.5)*(winter?425:-396);
        alpha(4*q*(1-q),()=>{
            if(i%10===0&&winter)snow(d,u,v,rand(i+25)*.12+.04,t+i,false);
            else if(i%12===0)plume(d,u,v,t*3+i,33,8,lilac,white,false);
            else star(u,v,1+rand(i+13)*5.6,i%2?ice:white,.19*t+i);
        });
    }
    if(winter){
        for(let j=0;j<2;j++)wing(d,x,y+3,.82*charge,-.02,j?1:-1,"#e6f9ff",lilac);
        for(let i=0;i<12;i++){
            const a=TAU*i/12+t*.45,r=136+rand(i)*76;
            crystal(d,x+r*cos(a)*charge,y+r*sin(a)*charge,.35+.32*rand(i+2),a+PI*.5,ice);
        }
        glow(x,y,145,ice,.62);
        snow(d,x,y,1.15*charge,t*.9,true);
        ring(x,y,86*charge,ice,1.5);ring(x,y,108*charge,white,.65);
        d.shock(x,y,195,ice,tail,.87);d.sparks(x,y,230,ice,55,tail,.89,t);
    }else{
        for(let side of [-1,1]){
            wing(d,x,y-3,.89*charge,-.07-.09*sin(t*6),side,"#e8fbff",lilac);
            wing(d,x,y+32,.57*charge,.84,side,"#f4efff",ice);
        }
        const y1=y-120-13*sin(t*4);
        for(let i=0;i<3;i++)d.oval(x,y1,charge*(68+i*8),charge*(12+i*4),null,i%2?lilac:white,i?1:2.5,-.14);
        const r=123*charge;
        ring(x,y,r,tint(ice,.62),.75);
        for(let i=0;i<8;i++){
            const a=i*PI*.25-t*.62;
            star(x+cos(a)*r,y+sin(a)*r,i%2?6:11,white,a);
        }
        if(rise){
            for(let i=-2;i<=2;i++){
                const u=x+i*30;
                line(u,y+135,u,y-199,gradient(u,y+148,u,y-196,"#73e5ff00",white,"#82a2ff00"),i===0?4:1.2);
            }
            glow(x,y,103,lilac,.9,235);d.shock(x,y+97,186,lilac,tail,.25);
            crystal(d,x,y-41*tail,2.59,0,ice);
        }else{
            for(let j of [-1,1,0]){
                const x1=x+57*j*charge,dy=y+14*abs(j);
                at(x1,dy,.23*j,j===0?1.13:.88,()=>{
                    poly([-30,-51,30,-51,30,51,-30,51],gradient(-30,-51,30,51,"#263b85","#6a50aa","#131943"),white,1.7);
                    poly([-26,-46,26,-46,26,46,-26,46],null,ice);
                    poly([0,-40,24,0,0,40,-24,0],null,lilac,1.7);
                    if(!j)star(0,-54,18,white);
                    crystal(d,0,0,.89,0,j?lilac:ice);
                });
            }
        }
    }
    flare(x,y,.28+impact*.41,ice,.05);d.remote(ice);
}
// 莱茵哈特的两侧兽首由装甲片层组成，收回时朝中心晶核合拢。
function beast(d,x,y,k,a,side){
    const {at,gradient,glyph,poly,line,glow,star,tail,t,flare}=d;
    at(x,y,a*side,k*side,()=>{
        const plate=gradient(-22,-79,41,40,"#100d22","#6642ba","#110d27","#455399","#07081e"),light="#d3c2ff";
        glyph("M-58 19 L-86 -81 L-22 -47 L-16 -87 L15 -55 L7 -113 L46 -72 L54 -32 L69 -38 L86 -1 L111 23 L89 47 L77 29 L46 24 L20 40 L-14 37 L-9 62 L-65 32 L-93 39Z",plate,"#8366ed",1.48);
        glyph("M-57 -70 L-14 -31 L-15 -64 L36 -23 L17 -78 L43 -36 L44 -55 L64 -10 L100 18 L58 2 L28 14 L15 -4 L-31 12 L-16 -10 Z",gradient(0,-59,0,27,"#6949cb",light,"#6276d8","#191628"),"#c9b5ff",1.08);
        glyph("M-24 -48 L24 -19 L9 -38 L41 -18 L22 -56 L52 -17 L18 0 L-20 11 L-9 -9Z","#0d0b25");
        glyph("M-39 -17 L-73 -55 L-36 -4 L-61 -3 L-18 27 L-44 32 L-15 42 L7 23 Z","#373756","#686cc3",.96);
        poly([30,-4,48,-14,72,1,48,5],"#15071e");
        poly([37,-5,51,-10,66,0,47,0],"#ff243f");glow(50,-6,24,"#ff134a",1);star(48,-6,5,white);
        at(39,29,.06+.25*tail,1,()=>{
            poly([-12,-6,46,21,62,25,69,17,38,34,-9,14],plate,"#7977dd",1.2);
            for(let i=0;i<4;i++)poly([17+i*10,-7+i*2,20+i*10,5+i*2,25+i*10,-6+i*2],light);
        });
        line(74,7,103,19,"#e0dbff",.88);
        for(let i=0;i<3;i++){
            const a=-2.5+i*.48;
            poly([-25,5,-30+cos(a)*99,-10+sin(a)*88,-58,10],plate,"#7064c9",1);
        }
    },k);
}
export function phantomArt(d){
    const {key,t,n,ax:x,ay:y,charge,fire,tail,impact,low,at,haze,glow,alpha,rand,ring,poly,star,flare}=d;
    const merge=key==="return",sep=(merge?173-68*fire:119+30*charge);
    haze(x,y,288,"#10052d",1);
    for(let i=0;i<(low?7:13);i++){
        const a=TAU*i/(low?7:13)+t*.45,r=(merge?1-fire*.44:charge)*(146+rand(i)*66);
        const x1=x+r*cos(a),y1=y+r*.8*sin(a);
        d.silk(q=>[mix(x1,x,q)+sin(11*q+t*8+i)*22*q,mix(y1,y,q)+cos(9*q+t*11+i)*19*q],
            q=>18*q*(1-q),d.gradient(x1,y1,x,y,"#522cbe00","#754be7","#a99bff"),32,tint(ice,.48));
        crystal(d,x1,y1,.25+rand(i+10)*.47,a+PI/2,plum);
    }
    for(let k of [-1,1])beast(d,x+sep*k,y-32+7*sin(6*t),(.41+charge*.48),merge?.23:-.14,merge?-k:k);
    at(x,y,.02,.23+charge*.86,()=>{
        for(let j=0;j<8;j++){
            const a=j*PI/4+t*.64;
            at(0,0,a,1,()=>{
                poly([0,-50,-28,-94,0,-123,25,-83],d.gradient(0,-117,10,-48,"#05071c","#4435a4","#191231"),"#b19aff",1.09);
                poly([0,-57,0,-118,13,-85],lilac);star(0,-107,5,white);
            });
        }
        ring(0,0,62,ice,.9);glow(0,0,96,plum,.98);
        crystal(d,0,0,1.63,0,plum);flare(0,0,.21+.79*impact,lilac);
    });
    if(merge)for(let i=0;i<3;i++){
        const a=PI*2/3*i+t*3;
        d.thunder(x+144*cos(a),y+144*sin(a),x,y,lilac,17,i);
    }
    d.shock(x,y,188,plum,tail);d.sparks(x,y,215,lilac,61,merge?1-fire*.83:tail);d.remote(lilac);
}

// 九陨的九个位置固定对应九项属性，陨击从本次被删掉的属性发出。
const runes=["限","体","杀","摸","甲","攻","御","伤","手"];
export const meteorImpact=.55;
// 飞行中备好一枚小光核，扣血回调只需在上一帧的落点贴一次。
let flash;
export function primeMeteor(){
    if(flash)return;
    const node=document.createElement("canvas");
    node.width=node.height=128;
    const c=node.getContext("2d");
    if(!c)return;
    const g=c.createRadialGradient(64,64,0,64,64,64);
    for(const [at,color] of [[0,white],[.12,"#fffac9"],[.29,"#ffbf48eb"],[.61,"#ff630858"],[1,"#ff4f1700"]])g.addColorStop(at,color);
    c.fillStyle=g;c.fillRect(0,0,128,128);
    flash=node;
}
export function flashMeteor(c,[x,y],w,h){
    if(!flash)return;
    const r=104*clamp(Math.min(w/960,h/560),.48,1.8);
    c.save();
    try{
        c.globalCompositeOperation="lighter";
        c.drawImage(flash,x-r,y-r,2*r,2*r);
    }finally{c.restore();}
}
function eruption(d,x,y,after){
    const spread=out(after);
    d.glow(x,y,214,"#ff561c",.9*(1-smooth(0,.42,after)));
    d.shock(x,y,217,gold,spread,.51);
    d.sparks(x,y,247,gold,77,spread);
}
// 与宝石落点相同，飞行期间每帧最多准备一张小图，覆盖命中后的前约 80ms。
// 仅缓存本地火花和扩散环。缺帧时直接画当前进度，不追帧、不等缓存。
const openings=new WeakMap();
const sample=.02;
export function warmMeteor(surface,shot){
    if(shot.t<.06||shot.t>.44)return;
    let images=openings.get(surface);
    if(!images)openings.set(surface,images=[]);
    if(images.length>=5||shot.t<.06+images.length*.065)return;
    const node=document.createElement("canvas"),size=shot.low?224:336;
    node.width=node.height=size;
    const c=node.getContext("2d");
    if(!c)return;
    const after=(images.length+.5)*sample;
    c.setTransform(size/448,0,0,size/448,size/2,size/2);
    const d=stage(c,{...shot,w:960,h:560,t:meteorImpact+after*(1-meteorImpact)});
    eruption(d,0,0,after);
    images.push(node);
}
function phoenix(d,x,y,k){
    const {at,t,poly,line,glyph,gradient,glow,star}=d;
    at(x,y,-.08,k,()=>{
        for(const side of [-1,1])at(0,0,0,side,()=>{
            for(let j=0;j<7;j++){
                const a=-.68+j*.22-.21*sin(t*4);
                at(11,0,a,1-j*.059,()=>{
                    poly([0,0,41,-20,52,-7,136,-37,65,-2,46,12,34,-6],
                      gradient(21,0,116,-34,"#7b1004","#ff5f13","#ffe059",white),gold,.87);
                    line(41,-10,92,-23,white,.93);
                });
            }
            poly([-6,-11,-36,-58,-13,-40,4,-26],gold,white);
        },1);
        glyph("M -3 -67 L25 -24 L11 -27 L28 0 L15 -2 L23 17 L7 14 L0 60 L-10 21 L-25 9 L-18 -22 Z",
            gradient(0,-65,0,51,white,gold,"#fa2e0a"),"#fee785",1.28);
        glyph("M 3 -5 L 34 -13 L 54 -1 L 30 5 Z","#7e2910",gold);
        glow(0,0,86,gold,.94);star(5,-11,8,white);
    });
}
export function meteorArt(d){
    const {key,t,n,ax,ay,bx,by,w,h,charge,tail,rand,low,at,alpha,glow,haze,ring,poly,line,flare,silk}=d;
    const attack=key==="nine",r=131*charge,base=attack?clamp(n-1,0,8):-1;
    const scale=attack?.83:1,dx=clamp(ax,126,w-126),dy=clamp(ay,115,h-115);
    haze(dx,dy,266,"#390916",.94);
    let x=dx,y=dy-r;
    at(dx,dy,0,scale,()=>{
        for(let i=0;i<3;i++)ring(0,0,r+19+i*7,i%2?gold:"#ff6c24",i===1?1.48:.75,t*3+i,t*3+i+PI*1.63);
        for(let i=0;i<9;i++){
            const a=i*TAU/9-PI*.5,x1=r*cos(a),y1=r*sin(a);
            if(i===base){x=dx+x1*scale;y=dy+y1*scale;}
            const off=i===base&&t>.43,bright=i===base;
            line(0,0,x1,y1,tint(gold,.44),1);
            const j=(i+4)*TAU/9-PI*.5;line(x1,y1,r*cos(j),r*sin(j),tint(gold,.41),1.06);
            at(x1,y1,0,charge*(bright?1.29:1),()=>{
                glow(0,0,45,off?"#bc2504":gold,.86);
                poly([0,-25,-22,-8,-17,17,0,23,18,17,21,-8],off?"#260f16":"#882709",gold,1.7);
                ring(0,0,17,gold,1);d.text(runes[i],0,1,21,off?"#c57245":white);
                if(off)line(-21,19,21,-19,white,2);
            });
        }
        phoenix(d,0,0,charge*.68);
    });
    if(!attack){
        for(let i=0;i<9;i++){
            const a=i*TAU/9+t*.8;
            d.trail(dx+171*cos(a),dy+171*sin(a),dx+232*cos(a),dy+232*sin(a),gold,4.4);
        }
        d.sparks(dx,dy,222,gold,58,tail,.91);return;
    }
    // 末段仍向前飞，抵达、落雷和冲击环共用同一时点。信号到来前不在目标处预爆。
    const flight=clamp((t-.17)/(meteorImpact-.17));
    const q=flight*flight*(2.2-1.2*flight),fall=v=>[mix(x,bx,v),mix(y,by,v)-144*sin(v*PI)];
    const after=clamp((t-meteorImpact)/(1-meteorImpact)),spread=out(after);
    const [u,v]=fall(q);
    alpha(smooth(.1,.23,t)*(1-spread*.87),()=>{
        for(let i=0;i<(low?4:9);i++){
            const a=rand(i)*PI*2,co=[cos(a)*20,sin(a)*23];
            silk(k=>{
                const [px,py]=fall(q*clamp(k));return [px+co[0]*sin(k*11)*(1-k),py+co[1]*sin(k*15)*(1-k)];
            },(i+1)*1.2,i%2?gold:"#fd4718",42,tint(white,.55));
        }
        glow(u,v,145,gold,.94);glow(u,v,64,"#ff4f17",.97);
        d.dot(u,v,21,white);flare(u,v,1,gold,.15);
        for(let i=0;i<4;i++){
            const ang=i*PI/2+t;
            d.thunder(u+124*cos(ang),v+120*sin(ang),u,v,gold,21,i);
        }
    });
    if(t<meteorImpact)return;
    d.thunder(bx-65,-15,bx,by,gold,23,8,24);
    const image=openings.get(d.c)?.[Math.floor(after/sample)];
    if(!image)return eruption(d,bx,by,after);
    d.c.save();
    try{
        d.c.globalCompositeOperation="lighter";
        d.c.drawImage(image,bx-224,by-224,448,448);
    }finally{d.c.restore();}
}
const prism=["#60ccff","#6cf5c8","#fcdd62","#ff8b5e","#fa5495","#b58fff"];
function headdress(d,x,y,k,a){
    const {at,glyph,poly,gradient,line,star,glow}=d;
    at(x,y,a,k,()=>{
        const metal=gradient(-54,-82,72,79,"#88551c","#ffe587","#bb732f","#f9d781","#9a5221");
        for(let sign of [-1,1])at(0,0,0,sign,()=>{
            glyph("M 0 -21 Q 35 -92 85 -45 Q125 -18 165 0 L85 14 L51 5 L79 72 L50 53 L18 19 Z",metal,"#fbe59d",2);
            for(let j=0;j<4;j++){
                const x=47+j*25;
                const a=x*.0048;
                const w=12;
                poly([x-8,-39+j*10,x+4,-39+j*10,x+15,8,x,8],"#192039","#402d31",.86);
            }
            poly([10,-28,29,-99,36,-46,53,-88,52,-22],metal,white);
            poly([16,-18,48,-32,59,4,27,9],"#0f7a8e",gold,1.2);
            line(40,5,62,60,gold,4.8);line(46,5,68,65,ice,2);
            star(61,60,7,white);
        },1);
        poly([0,-103,-15,-52,0,-17,15,-52],metal,white);
        d.oval(0,0,39,43,"#11284d",gold,3.4);
        d.ring(0,0,33,ice,.9);
        d.text("U",0,2,53,"#fbe799","Georgia,serif");glow(0,0,69,"#ffbf5c",.52);
        crystal(d,0,-50,.64,0,ice);
    });
}
export function crownArt(d){
    const {key,ax,ay,bx,by,n,t,low,charge,fire,tail,impact,haze,glow,line,ring,rand,gradient,at,alpha,star,silk,flare}=d;
    const big=key==="ascend",coin=key==="u",after=key==="after",x=big||coin?ax:bx,y=big||coin?ay:by;
    haze(x,y,245,"#211334",.92);
    const r=(big?161:94)*charge;
    for(let i=0;i<6;i++){
        const a=i*PI/3+t*(after?-1:1),col=prism[i];
        ring(x,y,r,col,2.25,a,a+PI/3-.12);
        const k=clamp(i===0?n:.4,.36,1);
        star(x+r*cos(a),y+r*sin(a),8*k,col);
        if(big||coin){
            const u=x+r*cos(a),v=y+r*sin(a);
            crystal(d,u,v,big?.84:.32,a,col);
            if(big)line(u,v,x,y,tint(col,.67),1);
        }
    }
    if(big||coin){
        if(big)for(let j=0;j<6;j++){
            const a=j*TAU/6+t*.37;
            for(let k=0;k<3;k++){
                const b=a+(k-1)*.21;
                d.trail(x+r*.56*cos(b),y+r*.56*sin(b),x+cos(b)*278,y+sin(b)*278,prism[j],14-k*2);
            }
        }
        headdress(d,x,y,.14+charge*(big?1.08:.57),.07*sin(t*7));
        flare(x,y+41,.4+.62*impact,ice,.13);
    }else{
        // 前有从上家纳入，后有由下家翻转。卡片翻到侧面时先隐藏旧面再画新面。
        const u=after?1-fire:fire,px=mix(ax,bx,u),py=mix(ay,by,u)-81*sin(u*PI);
        silk(q=>[mix(ax,bx,q),mix(ay,by,q)-81*sin(q*PI)],2.4,after?pink:gold,38,white);
        at(px,py,-.15,Math.max(.045,abs(cos(u*PI))),()=>{
            d.poly([-40,-60,40,-60,40,60,-40,60],gradient(-40,-60,40,60,"#4c2252","#14273e","#286c86"),gold,2.1);
            d.poly([-35,-55,35,-55,35,55,-35,55],null,white,.7);
            headdress(d,0,-2,.23,0);d.text(after?"后":"前",1,31,17,white);
        },1);
        glow(px,py,98,after?pink:gold,.45);
    }
    d.shock(x,y,big?211:131,gold,tail);
    d.sparks(x,y,big?289:139,coin?gold:ice,big?72:30,tail);
}
