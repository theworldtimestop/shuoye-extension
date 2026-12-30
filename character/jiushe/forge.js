import { PI, TAU, sin, cos, mix, frac, smooth, tint, stage } from "./painter.js";
const gold="#ffc85c",cream="#fff1c7",blue="#8ae9ff",fire="#ff5030",white="#fffcfc";
// 助械、装备联动和集才共用齿形。只存矢量轮廓，金属渐变、旋转和缩放仍按当帧合成。
const gears=new Map();
function gearOutline(teeth){
    if(gears.has(teeth))return gears.get(teeth);
    const edge=new Path2D(),marks=new Path2D();
    edge.moveTo(87,0);
    for(let j=0;j<teeth;j++){
        for(const [s,r] of [[.12,87],[.19,99],[.55,99],[.65,87],[1,87]]){
            const a=TAU*(j+s)/teeth;
            edge.lineTo(cos(a)*r,sin(a)*r);
        }
    }
    edge.closePath();
    for(let i=0;i<teeth*2;i++){
        const a=i*PI/teeth;
        marks.moveTo(cos(a)*80,sin(a)*80);
        marks.lineTo(cos(a)*84,sin(a)*84);
    }
    const shape={edge,marks};
    gears.set(teeth,shape);
    return shape;
}
function cog(d,x,y,r,teeth,rotation,bevel=false){
    const {at,ring,gradient,glyph,line,dot,glow,star,low}=d;
    at(x,y,rotation,r/100,()=>{
        const metal=gradient(-85,-75,85,65,"#542b15",gold,cream,"#ae551d","#ffe1a2","#77401a");
        const face=gradient(0,-94,0,91,"#191c36","#365264","#1e1c31","#35262a");
        const {edge,marks}=gearOutline(teeth);
        glyph(edge,metal,"#27131d",3.8);
        glyph(edge,null,cream,1.28);
        dot(0,0,77,face);ring(0,0,78,"#5b3217",3);
        ring(0,0,73,gold,1.32);ring(0,0,65,"#4f8299",1.1);
        for(let i=0;i<6;i++){
            const a=i*PI/3;
            at(0,0,a,1,()=>{
                d.glyph("M 68 -13 L 76 -10 L 76 9 L 59 10 L 28 24 L 18 8 L 55 3 Z",metal,"#432411",1.4);
                line(61,-4,28,14,cream,1.1);dot(71,-3,3,"#1b1e33");dot(71,-3,1.4,cream);
            });
        }
        if(!low)glyph(marks,null,"#a25f27",.9);
        dot(0,0,28,metal);dot(0,0,21,"#1a2543");
        ring(0,0,15,blue,1.9);
        glow(0,0,41,blue,.83);star(0,0,14,white);
        if(bevel)for(let j=0;j<4;j++)ring(0,0,107,blue,1.6,PI*j/2,PI*j/2+.77);
    });
}
function blueprint(d,x,y,a,r){
    const {t,line,at,ring,dot,alpha,low}=d;
    at(x,y,a,r,()=>{
        for(let i=0;i<4;i++){
            const rad=100+i*9;
            ring(0,0,rad,tint(blue,.42),i%2?.7:1.1,t+i,t+i+PI*1.5);
        }
        for(let i=0;i<48;i++){
            const a=TAU*i/48,r=i%4?122:115;
            line(cos(a)*r,sin(a)*r,cos(a)*128,sin(a)*128,blue,i%4?.65:1.5);
        }
        for(let i=-2;i<=2;i++){
            line(-152,i*49,152,i*49,tint(blue,.27),.61);
            line(i*49,-152,i*49,152,tint(blue,.24),.61);
        }
        for(let i=0;i<4;i++)at(0,0,PI*i/2,1,()=>{
            d.poly([108,-109,116,-109,116,-88,109,-81],null,blue,1.32,false);
            line(74,0,165,0,blue,.95);dot(165,0,2.7,blue);
        });
    });
}
export function machineArt(d){
    const {key,ax,ay,bx,by,angle,length,n,glow,charge,fire:f,tail,impact,t,rand,at,alpha,gradient,poly,glyph,line,flare,star}=d;
    if(key==="machine"){
        // 齿轮作绞盘，弦从拉满到回弹，箭矢沿实际指定目标的方向飞行。
        const len=Math.max(186,length);
        at(ax,ay,angle,.45+.55*charge,()=>{
            for(const sign of [-1,1])at(0,0,0,1,()=>{
                glyph("M -11 -6 Q 18 -67 4 -85 L -18 -129 L -3 -118 Q 66 -53 21 -1 Z",gradient(0,-128,0,0,cream,"#bd5425",gold,"#301b22"),cream,1.3);
                glyph("M 8 -9 L 25 -50 L 3 -108 L 33 -62 L 25 -20 Z","#79ddff");
                line(-16,-126,-73+f*76,0,cream,1.7);
                cog(d,9,-68,16,9,t*5);
            },sign);
            poly([-91,-6,79,-6,111,0,70,6,-99,6],"#402334",gold,2);
            cog(d,-6,0,34,14,t*3,true);
            const x=mix(41,len,smooth(.36,.54,t));
            at(x,0,0,1,()=>{
                d.trail(0,0,-Math.max(92,x),0,blue,5.6);
                poly([12,0,-24,-8,-16,0,-24,8],cream,gold);flare(5,0,.51,blue);
            });
        });
        d.shock(bx,by,120,gold);d.sparks(bx,by,165,gold,49,tail);
        return;
    }
    const craft=key==="craft",x=craft?bx:ax,y=craft?by:ay;
    d.haze(x,y,204,"#0d1831",1);
    blueprint(d,x,y,-.12-.08*sin(t*4),.13+charge*.89);
    if(craft){
        const u=1-smooth(.16,.49,t);
        at(x,y,-.2,.77+charge*.23,()=>{
            cog(d,78+u*64,-69-35*u,44,12,t*TAU+1.6);
            cog(d,-80-u*47,57+41*u,38,11,t*6.84-2,true);
            cog(d,0,0,68,19,-4*t,true);
            glow(0,0,120,gold,.4+.33*impact);
            for(let i=0;i<3;i++){
                const a=i*TAU/3+t*2;
                star(76*cos(a),76*sin(a),8+impact*5,cream,a);
            }
        });
    }else{
        cog(d,x-52,y+39,65,19,3*t);
        cog(d,x+38,y-32,62,18,-3.16*t,true);
        for(let j=0;j<3;j++){
            const f=j-1;
            at(x+f*44*charge,y-f*f*-10+25*(1-charge)-tail*52,.25*f,.85+.18*charge,()=>{
                const ink=n===1?"#152a40":"#4e243e";
                poly([-26,-46,26,-46,26,46,-26,46],gradient(-26,-46,26,46,ink,"#413f4c",ink),gold,2);
                poly([-22,-42,22,-42,22,42,-22,42],null,cream,.63);
                d.text(["机","才","巧"][j],0,1,24,cream);
                for(let k of [-1,1]){line(-13,32*k,13,32*k,gold,.8);star(0,32*k,4,blue);}
            });
        }
    }
    d.shock(x,y,155,blue,tail);
    d.sparks(x,y,176,gold,52,tail,.91,t*.5);
}
// 刀刃坐标系以剑尖为原点，分开的截面、嵌件和剑柄随朝向一起转动。
function lambdaBlade(d,x,y,a,s,k){
    const {at,poly,line,gradient,glow,star,trail}=d;
    at(x,y,a,s,()=>{
        const gunmetal=gradient(-128,-14,-124,15,"#090f22","#66708a","#f5ffff","#293752","#090d15");
        const flash=gradient(-85,-14,-66,8,"#fffdd3","#fff04c","#e09818","#51280a");
        trail(-137,0,-235,0,k,.2+8*d.charge,false);
        poly([0,0,-39,-10,-105,-14,-127,-19,-144,0,-127,19,-105,14,-39,10],gunmetal,"#fbfff9",1.1);
        poly([0,0,-43,-4,-98,-7,-121,0,-98,7,-43,4],"#182239");
        poly([-11,0,-58,-2.3,-118,0,-58,2.3],k);
        for(let f of [-1,1]){
            at(0,0,0,1,()=>{
                poly([-60,-9,-104,-11,-131,-28,-155,-22,-128,-18,-139,-7,-115,-4],flash,cream,.75);
                poly([-145,-24,-162,-31,-154,-18,-149,-17],"#293349",white,.6);
                line(-61,-9,-105,-12,white,1);
            },f);
        }
        poly([-114,0,-134,-11,-176,0,-134,11],gunmetal,"#c1d8f1",.8);
        poly([-126,0,-137,-6,-146,0,-137,6],"#ff303f",cream,.71);
        glow(-137,0,18,"#ff1347",1);star(-137,0,5,cream);
    });
}
export function lambdaArt(d){
    const {key,ax,ay,bx,by,angle,length,charge,impact,tail,t,low,rand,at,alpha,glow,haze,ring,oval,poly,line,star,silk,flare}=d;
    const field=key==="paradise",pulse=key==="pulse",x=field?ax:bx,y=field?ay:by;
    const col=field?"#ffef76":"#ffe63c";
    haze(x,y,211,"#090d21",1);
    at(x,y,0,.42+charge*.58,()=>{
        for(let i=0;i<3;i++){
            const a=(i%2?-1:1)*t*(.95+.4*i)+i,r=47+18*i;
            for(let j=0;j<4;j++){
                const z=a+j*PI/2;
                ring(0,0,r,i%2?"#ff3854":"#ffdf4b",i%2?2:1,z,z+1.18);
                at(r*cos(z),r*sin(z),z,1,()=>poly([3,0,11,-4,11,4],col));
            }
        }
        for(let i=0;i<32;i++){
            const a=TAU*i/32,l=i%8?4:23;
            line(96*cos(a),96*sin(a),(96+l)*cos(a),(96+l)*sin(a),i%8?"#f3db85":"#ff4558",i%8?.6:1.8);
        }
        d.glyph("M -35 -1 L -9 -13 L 28 -10 L 46 1 L 5 15 L -15 12 Z","#090b18","#ff5e4b",2);
        poly([-24,-1,-7,-5,26,0,4,6],"#ff2e26");glow(0,0,55,"#ff2933",.94,26);
    });
    if(pulse){
        for(const f of [-1,1]){
            const path=q=>[mix(ax,bx,q)-(by-ay)*.2*f*sin(q*PI),mix(ay,by,q)+(bx-ax)*.2*f*sin(q*PI)];
            silk(path,6,f>0?"#da922c":"#5579ac",32,white);
            for(let i=0;i<3;i++){
                const q=frac(t*1.39+i/3),[u,v]=path(f>0?q:1-q);
                at(u,v,angle+PI*.1*f,1,()=>{
                    poly([-12,-18,12,-18,12,18,-12,18],f>0?"#502733":"#203959",cream,1);
                    star(0,0,11,f>0?gold:blue);glow(0,0,30,f>0?gold:blue,.57);
                });
            }
        }
    }else if(field){
        for(let i=0;i<7;i++){
            const a=i*TAU/7-PI/2+.5*t,r=122+(1-charge)*73+8*sin(t*8);
            lambdaBlade(d,x+r*cos(a),y+r*sin(a),a+1.18,.61,col);
        }
    }else{
        for(let i=0;i<6;i++){
            const a=TAU*i/6-.28+t*.27;
            const q=smooth(.17+i*.032,.47+i*.028,t);
            const r=(1-q)*211+19+tail*14;
            const s=sin(a)*.2+.78;
            alpha(1-.62*tail,()=>lambdaBlade(d,x+cos(a)*r,y+sin(a)*r,a+PI,s,col));
            oval(x+cos(a)*177,y+sin(a)*177,12+11*charge,47*charge,null,col,1.4,a);
        }
    }
    flare(x,y,.16+impact*.87,col,.25);d.shock(x,y,154,fire);d.sparks(x,y,187,col,62,tail,.8);d.remote(gold);
}

// 一念双相。对照立绘的深蓝剑脊、镂空金边和护手云纹。
function greatSword(d,x,y,a,s,dark){
    const {at,gradient,poly,glyph,line,glow,ring}=d;
    at(x,y,a,s,()=>{
        const edge=gradient(0,-31,0,33,cream,"#b88b45","#fff9ed","#98783a");
        const core=dark?"#221d43":"#3e4c77",inner=dark?"#ff5265":"#ffdc78";
        ring(-257,0,10,edge,5);line(-246,0,-177,0,core,12);line(-246,-4,-177,-4,edge,2);
        glyph("M-173 -27 C-132 -13 -96 -10 -19 -30 Q-5 -18 0 0 Q-4 18 -19 30 C-96 10 -132 13 -173 27 L-194 11 L-194 -11 Z",edge,cream,1);
        for(let f of [-1,1])at(0,0,0,1,()=>{
            glyph("M -179 -23 L -143 -14 L -117 -17 L -112 -12 L -46 -15 L -13 -22 L -6 -4 L -171 -3 Z",core,"#6f522d",1.1);
            glyph("M-201 2 C-229 -9 -198 -48 -177 -23 C-156 -47 -118 -35 -116 -13 Q-122 -25 -148 -20 C-130 -9 -151 -6 -153 -12 Q-177 -16 -177 0 Z",core,edge,2.7);
            glyph("M-190 -8 C-205 -16 -184 -35 -164 -31 C-180 -25 -166 -12 -152 -16 Q-178 -3 -190 -8Z",edge);
            glyph("M-141 -1 Q-127 -19 -108 -15 Q-107 -8 -121 -8 L-109 -1Z",edge);
        },f);
        line(-162,0,-9,0,inner,2.6);glow(-21,0,63,inner,.72);
    });
}
export function oathArt(d){
    const {key,t,n,ax,ay,bx,by,angle,length,at,charge,fire:f,impact,tail,glow,haze,alpha,rand,silk,star,line,poly,dot,ring,flare,gradient}=d;
    const dark=n===2&&key==="yin",col=dark?"#ff4f6c":"#ffd776";
    const x=key==="flood"?ax:bx,y=key==="flood"?ay:by;
    haze(x,y,226,"#221427",.92);
    if(key==="flood"){
        for(let i=0;i<7;i++){
            const off=(i-3)*39,rise=130+rand(i)*75,progress=smooth(i*.031,.4+i*.027,t);
            const px=x+off,py=y+74;
            alpha(progress,()=>{
                silk(q=>[px+sin(q*6-t*9+i*.3)*q*17,py-rise*q*progress],
                    q=>Math.max(0,1-q)**.65*18,gradient(px,py,px,py-rise,"#154292","#28aeeb","#c9fcff"),30,white);
                const v=px+sin(6-t*9+i*.3)*17,u=py-rise*progress;
                glow(v,u,37,blue,.91);d.thunder(v,u,x,y,"#5bccff",11,i,9);
            });
        }
        for(let i=0;i<4;i++){
            const q=frac(t+i*.25);
            d.oval(x,y+75,208*q,44*q,null,tint(blue,1-q),1.8);
        }
        greatSword(d,x,y+72,PI/2,.77,false);
        flare(x,y+73,.38+impact,blue);
        d.sparks(x,y,185,blue,48,tail);return;
    }
    const rx=length<40?x:mix(ax,x,f),ry=mix(ay,y,f);
    at(rx,ry,t*PI*(dark?-1:1),.12+charge*.81,()=>{
        dot(0,0,79,"#182138");
        d.glyph("M0 -79 A79 79 0 0 1 0 79 A39.5 39.5 0 0 1 0 0 A39.5 39.5 0 0 0 0 -79 Z",cream);
        dot(0,-39.5,11,cream);dot(0,39.5,11,"#1b2742");
        ring(0,0,79,col,2);ring(0,0,85,col,.74);
        for(let i=0;i<8;i++){
            const a=i*PI/4;
            at(0,0,a,1,()=>{
                for(let j=0;j<3;j++){
                    const v=-93-j*6;
                    if(i&(1<<j)){line(-16,v,-3,v,col,3);line(3,v,16,v,col,3);}
                    else line(-16,v,16,v,col,3);
                }
            });
        }
    });
    const swing=(dark?1:-1)*(1-f)*2.42;
    greatSword(d,rx+86*cos(swing+.85),ry+86*sin(swing+.85),swing+.85,.98,dark);
    glow(rx,ry,150,col,.31,30);
    d.sparks(x,y,173,col,45,tail,.84,t);
    if(dark){d.thunder(x-76,y-80,x+95,y+75,col,13,1);d.shock(x,y,141,col);}
    else for(const k of [-1,1]){line(x+k*126,y-38,x+k*126,y+50,gradient(x,y-38,x,y+50,"#ffe29000",gold,"#ffe29000"),1.2);star(x+k*126,y,11,cream);}
}
function cloud(d,x,y,s,a){
    d.at(x,y,a,s,()=>{
        d.glyph("M-88 11 Q-32 2 -33 -11 C-29 -30 -5 -30 0 -13 C14 -52 53 -28 48 -10 C72 -31 92 1 67 10 L-88 18 Q-39 12 -15 12Z",d.gradient(0,-20,0,16,"#ffc05c55","#f68c2c55","#8f261800"),"#ffce79",1.2);
        d.glyph("M-7 -3 C5 -15 12 2 1 3 M17 -9 C21 -23 37 -14 33 -5 Q26 2 21 -9 M54 1 Q61 -8 66 -2 M-53 8 L-23 7",null,"#ffdd9d",1);
    });
}
// 棍端花纹和六张符牌不随轨迹变化。保留矢量原稿，只在本机首次使用时栅格化一次。
let endCap, tiles;
function stamp(width,height,paint){
    const sheet=document.createElement("canvas");
    sheet.width=width*3;sheet.height=height*3;
    const c=sheet.getContext("2d");
    if(!c)return;
    c.scale(3,3);
    paint(stage(c,{w:960,h:560,t:.5,a:[0,0],b:[0,0]}));
    return sheet;
}
function cap(d){
    const {at,line,gradient,oval,glyph}=d;
    const metal=gradient(0,-19,0,19,"#65330c","#f4981d","#ffe587","#fffbd5","#efa317","#99430a","#4c220d");
    d.c.fillStyle=metal;d.c.fillRect(-72,-17,72,34);
    for(let x of [-81,-76,-66,-61,-57,-11,-6,-1]){
        d.c.fillStyle=metal;d.c.fillRect(x,-19,4,38);
        line(x,-18,x,18,"#7a3f12",1.12);line(x+2,-17,x+2,17,cream,.8);
    }
    for(let k of [0,1])at(-35,0,k*PI,.95,()=>{
        glyph("M -19 -12 L -2 -12 L -8 -5 Q-10 0 -3 1 L 14 -11 L 6 -11",null,"#855311",2.6);
        glyph("M -19 -13 L -2 -13 L -8 -6 Q-10 -1 -3 0 L 14 -12 L 6 -12",null,"#fff0b3",1.13);
    });
    oval(2,0,4,18,metal,"#ffd971",1.43);
}
function tile(d,i){
    d.poly([-20,-33,20,-33,20,33,-20,33],"#49162e",gold,1.6);
    d.poly([-16,-29,16,-29,16,29,-16,29],"#9f2118",cream,.71);
    d.text("天地水火风雷"[i],0,1,22,cream);
    d.star(0,-25,4,gold);
}
function charms(){
    return tiles??=stamp(288,74,d=>{
        for(let i=0;i<6;i++)d.at(i*48+24,37,0,1,()=>tile(d,i));
    });
}
function rod(d,x,y,a,len,r){
    const {at,line,gradient}=d;
    // 万我入手只生成一次棒身，直接画棍端，避免从孙悟空的加速贴图回读。
    if(!d.raster)endCap??=stamp(94,44,p=>p.at(84,22,0,1,()=>cap(p)));
    at(x,y,a,r,()=>{
        const body=gradient(0,-14,0,14,"#220816","#9f160e","#ff7450","#9e160d","#30071d");
        d.c.fillStyle=body;d.c.fillRect(-len,-14,len,28);
        line(-len,-14,0,-14,gold,.9);line(-len,14,0,14,gold,.86);
        if(r<.5)d.c.imageSmoothingQuality="medium";
        for(let i=0;i<2;i++)at(i?-len:0,0,i?PI:0,1,()=>{
            if(!d.raster&&endCap)d.c.drawImage(endCap,-84,-22,94,44);
            else cap(d);
        });
    });
}
// 万我把牌框和金箍棒分层合成。其余场景继续沿用同一套笔画逐帧绘制。
export function staffPlate(d){
    const {t,ring,at,fire:f,gradient}=d,vermilion="#ed4320";
    // 万我的月轮与牌框随棒一同收进手牌。
    ring(0,0,113,"#fff2bb9e",2);
    ring(0,0,108,cream,3,t*3,t*3+3.41);
    at(0,0,.11*(1-f),1,()=>{
        d.poly([-63,-107,63,-107,74,-96,74,96,63,107,-63,107,-74,96,-74,-96],
            gradient(0,-96,0,96,"#261c48ec","#863230ec","#27122af2"),gold,2);
        d.glyph("M-68 -59 V-87 L-53 -101 H-29 M68 59 V87 L53 101 H29 M-68 59 V87 L-53 101 H-29 M68 -59 V-87 L53 -101 H29",null,cream,2);
        d.poly([-34,-74,-23,-63,-34,-52,-45,-63],vermilion,cream,1.4);
    });
}
export function staffShaft(d,angle){
    const {t,at,low,silk,gradient,impact,star,flare}=d;
    const ink="#641224", vermilion="#ed4320";
    function ribbon(x,y,r,a,s){
        at(x,y,a,s,()=>{
            const path=q=>[cos(q*4.3)*(r-38*q),sin(q*4.3)*(r-38*q)*.57];
            silk(path,q=>(13*(1-q)+1)*smooth(0,.1,q),gradient(-r,0,r,0,ink,vermilion,gold),low?20:36,cream);
            star(r,0,10,cream);
        });
    }
    ribbon(0,0,155,angle+.7,1);
    if(!low)ribbon(0,0,147,angle+.7,-1);
    cloud(d,-67,-57,.68,-.12);
    at(0,0,angle,1,()=>{
        const streamer=q=>[88-147*q,-9-47*q+sin(q*6+t*8)*q*27];
        silk(streamer,q=>17*(1-q)+1,gradient(88,0,-75,-67,"#ff692a","#d6161b","#840e26"),24,gold);
        rod(d,165,0,0,330,1);
        for(const x of [75,80])d.line(x-3,-13,x+4,13,vermilion,3.2);
        for(const k of [-1,1])flare(k*144,-9,.43+.48*impact,gold,-angle-.16);
    });
    cloud(d,64,65,.81,-.12);
}
// 定海、如意与万我共用同一根棍身。棍端沿轨迹运动，分影各自落到实际座位。
function staffArt(d){
    const {key,t,ax,ay,targets,n,charge,impact,tail,fire:f,low,at,alpha,glow,star,flare,silk,gradient}=d;
    const gain=key==="staffGain",back=key==="staffReturn",split=key==="staffSplit";
    const moving=split||key==="staffFocus";
    const vermilion="#ed4320";
    if(moving){
        glow(ax,ay,109,gold,.7);
        targets.forEach(([x,y],i)=>{
            const dist=Math.hypot(x-ax,y-ay),a=dist<30?-1.07:Math.atan2(y-ay,x-ax);
            const arc=(i?-1:1)*sin(f*PI)*Math.min(72,dist*.23);
            const reach=mix(Math.min(dist*.25,62),dist,f),size=(split?.56:.81)*(.5+.5*charge);
            at(ax,ay,a,1,()=>{
                const turn=(i?-1:1)*(.58*(1-f)+.09*tail);
                const len=Math.max(267,(reach+46)/size);
                // 金线与棒尖共用一个落点。两端收锋，目标多时仍能分辨每一道。
                const count=split?1:Math.max(2,Math.min(n,8));
                const shine=gradient(0,0,reach,arc,"#c5291600",vermilion,gold,cream);
                for(let j=0;j<count;j++){
                    const off=split?(i?1:-1)*34:(j/(count-1)-.5)*(143+count*9);
                    const curve=q=>[reach*q,arc*q+off*(1-q)*sin(q*3.5+.54)+
                        sin(q*PI)*sin(q*6+t*9+j*.4)*(split?19:9)];
                    silk(curve,split?3.8:2.3,shine,22,cream);
                    if(!low){
                        const u=frac(.24+j*.37+t*1.34),pos=curve(u);
                        star(pos[0],pos[1],5+4*sin(PI*u),cream,t*2);
                    }
                }
                if(!low)cloud(d,reach*.48,arc+25*(i?-1:1),.6,-.1);
                alpha(1-tail*.79,()=>at(reach,arc,turn,size,()=>{
                    rod(d,0,0,0,len,1);
                    const shade=gradient(-178,0,-68,0,"#a90d1800",vermilion,gold);
                    silk(q=>[-77-q*122,(i?-1:1)*(10+q*24+q*sin(t*14-q*7)*21)],6,shade,19,gold);
                    if(!split){
                        d.oval(-71,0,13,27+8*impact,null,cream,1.8,.27);
                        d.oval(-86,0,10,25+5*impact,null,gold,1.6,.27);
                    }
                }));
                flare(reach,arc,.41+impact*.63,gold,-a-.14);
            });
            if(f>.69){
                d.shock(x,y,split?98:136,gold,tail,.83);
                d.sparks(x,y,split?112:166,gold,split?21:36,tail);
            }
        });
        return;
    }
    const pull=smooth(.55,.95,t),towards=back?f:gain?pull:0;
    const orbit=(1-towards)*(back?156:gain?168:0);
    const x=ax+orbit*(ax<d.w/2?1:-1),y=ay+(ay<d.h/2?1:-1)*orbit*(gain?.29:.51)-sin(towards*PI)*73;
    const scale=(back?1:gain?.56:.8)*(.52+.48*charge)*(1-.86*towards);
    const angle=-.93+(back?-1:1)*((back?1-f:1-charge)*PI*1.2+.23*tail);
    d.haze(x,y,164,"#762515",.32);
    glow(x,y,139,"#ff862a",.79);
    at(x,y,0,scale,()=>{
        if(gain)staffPlate(d);
        staffShaft(d,angle);
    });
    d.shock(ax,ay,128,gold,tail,.47);
    d.sparks(x,y,156,gold,32,back?1-f:tail,.91,t);
    if(back||gain)flare(ax,ay,towards*.74,gold);
}
export function monkeyArt(d){
    if(d.key.startsWith("staff"))return staffArt(d);
    const {key,t,n,ax,ay,bx,by,length,angle,charge,fire:f,tail,impact,haze,glow,at,rand,alpha,silk,gradient,line,star,flare,low}=d;
    const sky=key==="sky",sage=key==="sage",x=sky?bx:ax,y=sky?by:ay;
    haze(x,y,236,"#812d1a",.32);
    for(let i=0;i<5;i++){
        const s=i%2?1:-1,q=frac(t*.45+rand(i));
        alpha(sin(q*PI),()=>cloud(d,x+s*(q*240-150),y+(i-2)*57,rand(i+20)*.43+.82,s*.14));
    }
    for(let i=0;i<(low?2:5);i++){
        const k=(i%2?1:-1),q=i*.69;
        silk(u=>[x-k*(30+u*249),y+26+sin(q+u*9-t*11)*28*u+u*34-i*14],
            u=>Math.pow(1-u,.55)*(20-i*2),gradient(x,y,x-281*k,y,"#feae36","#c41312","#8c000500"),40,"#fb6323");
    }
    if(sky){
        const s=1.73-.28*Math.min(n,3),a=angle+(1-f)*-1.31;
        at(ax,ay,a,1,()=>{
            const span=Math.max(205,length),reach=118+(span-118)*f;
            glow(reach,0,155,gold,.85);
            rod(d,reach,0,0,reach/s+121,s);
            if(f>.79)flare(reach,0,.7+impact*1.15,gold,-.19);
        });
        for(let i=0;i<12;i++){
            const a=TAU*i/12+t*.23,l=61+rand(i)*212;
            d.trail(x+cos(a)*22,y+sin(a)*22,x+l*cos(a),y+l*sin(a),i%2?gold:fire,2+5*impact);
        }
        d.shock(x,y,185,gold,tail,.79);d.sparks(x,y,236,gold,77,tail);
    }else{
        const count=sage?8:6;
        for(let i=0;i<count;i++){
            const a=i*TAU/count+t*(sage?.65:2),x1=x+154*cos(a)*charge,y1=y+96*sin(a)*charge;
            at(x1,y1,a+PI/2,.65+.21*sin(a),()=>{
                if(sage){rod(d,0,38,PI/2,181,.49);}
                else{
                    if(charms())d.c.drawImage(tiles,i*144,0,144,222,-24,-37,48,74);
                    else tile(d,i);
                }
            });
        }
        // 紧箍冠与两根雉翎。
        at(x,y,0,.4+.73*charge,()=>{
            glow(0,0,140,"#ff7d16",.62);
            for(let k of [-1,1])at(0,0,0,k,()=>{
                const metal=gradient(0,-35,0,34,cream,"#f9a932",cream,"#804011");
                d.glyph("M1 7 C-8 -30 40 -26 29 0 C25 9 11 6 17 -7 C11 -5 14 15 32 9 Q49 3 43 -15 L 95 -23 L84 4 L49 6 C39 39 5 31 1 7",metal,cream,1.45);
                silk(u=>[29+u*(89+14*sin(t*5))+u*u*56,-8-126*sin(u*PI*.83)],6,gradient(0,-134,0,0,fire,"#9a091b",gold),40,cream);
            },1);
            star(0,13,16,white);flare(0,10,.48+impact*.51,gold);
            if(sage)for(let f of [-1,1])line(f*17,37,f*49,29,cream,3.1);
        });
        d.sparks(x,y,194,gold,50,tail);
    }
}
