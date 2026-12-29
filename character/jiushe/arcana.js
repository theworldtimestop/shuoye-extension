import { PI, TAU, sin, cos, abs, clamp, mix, frac, smooth, tint } from "./painter.js";

export const purpleImpact=.5;
const blue="#41caff",red="#ff284e",violet="#c373ff",white="#fffaff";
// 无下限术式：盘面被球体前后两半遮挡，吸入与喷出的碎屑走方向相反的螺线。
function lens(d,x,y,k,col,dir=1,voidCore=false){
    const {at,t,low,gradient,radial,glow,oval,dot,line,poly,rand,ring,alpha,star}=d;
    at(x,y,-.29+dir*.18*sin(t*4),k,()=>{
        glow(0,0,160,col,.58);
        const stream=front=>{
            for(let j=0;j<(low?8:16);j++){
                const r=45+j*3.13, q=t*dir*(1.6+j*.09)+j*.84;
                const a=frac(q/PI)*PI+(front?0:PI);
                oval(0,0,r,r*(.19+j*.005),null,tint(j%4?col:white,.22+.78*rand(j)),j%5?.86:2.4,0,a,Math.min(a+1.1,front?PI:TAU));
            }
        };
        stream(false);
        dot(0,0,42,radial(8,-8,48,"#02000b","#050019","#0d0627",col));
        ring(0,0,42.2,white,1.7);
        ring(0,0,46,tint(col,.55),1);
        if(!voidCore){
            glow(0,0,44,col,.94);glow(-5,0,24,white,.9);
            for(let i=0;i<7;i++){
                const s=i*2.4+t*8*dir;
                ring(0,0,17+i*2.8,i%2?white:col,.86,s,s+1.47);
            }
        }else{
            for(let i=0;i<(low?12:35);i++){
                const s=i*2.7+t*3,j=rand(i+3)*36;
                dot(cos(s)*j,sin(s)*j,rand(i+82)*.95+.12,i%2?white:col);
            }
        }
        stream(true);
        const g=gradient(-130,0,126,0,tint(col,0),col,white,col,tint(col,0));
        line(-130,1,130,1,g,1.2);
        for(let i=0;i<(low?16:43);i++){
            const v=frac(rand(i)*2+t*(.5+rand(i+83)*.91)),r=46+88*(dir>0?1-v:v);
            const s=rand(i+2)*TAU+t*dir*(2+rand(i)*4);
            const x=cos(s)*r,y=sin(s)*r*.72;
            alpha(sin(v*PI),()=>{
                if(i%7===0)star(x,y,5.7,col,s);
                else if(i%3===0)at(x,y,s+v,rand(i+6)*.9+.4,()=>poly([-5,-1,1,-4,5,2,-1,4],"#140d29",col,.6));
                else line(x,y,x+sin(s)*8,y-cos(s)*8,i%2?col:white,.54+i%4*.23);
            });
        }
    });
}
function annihilate(d,small=false){
    const {t,n,key,ax,ay,bx,by,angle,length,at,glow,charge,impact,tail,alpha,haze,gradient,rand,thunder,low,flare,sparks,shock,trail,oval,line,star}=d;
    const merge=smooth(.09,.38,t),f=smooth(.365,.525,t),r=1-.62*smooth(.48,.78,t);
    const hit=key==="violet",gap=(1-merge)*(.37*length+43),power=(1+Math.min(n,6)*.065)*(small ? .72 : 1);
    at(ax,ay,angle,1,()=>{
        const offset=hit?Math.min(45,length*.1):length*merge;
        haze(offset,0,245,"#130427",.85);
        alpha(1-smooth(.33,.5,t),()=>{
            lens(d,offset,-gap,.25+.45*charge,red,-1);
            lens(d,offset,gap,.25+.45*charge,blue);
            if(gap>10)thunder(offset,-gap,offset,gap,violet,13,52);
        });
        if(hit){
            const x=f*length;
            alpha(smooth(.26,.37,t)*(1-smooth(.56,.85,t)),()=>{
                for(let i=0;i<(low?20:46);i++){
                    const tx=x*rand(i+16),q=(rand(i+2)-.5)*(105+80*impact);
                    trail(tx,q,tx-25-80*rand(i),q*1.28,i%3?violet:white,.65+rand(i)*2.2,false);
                }
                for(let i=0;i<3;i++){
                    const a=TAU/3*i+t*7;
                    d.silk(q=>[q*x,18*sin(a+q*13)*sin(q*PI)],5,i===0?blue:i===1?red:violet,42,white);
                }
                for(let i=0;i<4;i++)thunder(0,0,x,0,i%2?blue:violet,20+i*5,i,23);
                const g=gradient(0,0,x+1,0,"#7940ff44","#d18aff",white);
                line(0,0,x,0,g,14*r);line(0,0,x,0,white,3);
                for(let i=0;i<5;i++){
                    const q=frac(t*2.2+i*.2);
                    oval(q*x,0,8+7*q,32+25*q,null,i%2?white:violet,1.3,.08);
                }
            });
        }
        const x=hit?f*length:offset;
        if(t>.24)at(x,0,-angle,.05+smooth(.235,.405,t)*power*(.74+impact*.54),()=>{
            const s=hit?1:.83;
            glow(0,0,180,violet,.92);glow(0,0,113,"#7200ff",1);
            lens(d,0,0,s*(1-tail*.49),violet);
            for(let i=0;i<7;i++){
                const a=TAU*i/7+t*1.8,rr=57+rand(i+42)*54;
                thunder(0,0,rr*cos(a),rr*sin(a),i%3?"#ae41ff":"#ff4be5",9,i,10);
            }
            flare(0,0,.57+impact*.53,violet,-.18);
        });
    });
    if(hit){
        haze(bx,by,164,"#4f0a80",.13*impact);
        glow(bx,by,260,violet,impact*.54,136);
    }
    shock(bx,by,small?148:206,violet,tail,.76);
    sparks(bx,by,small?170:240,violet,small?44:70,tail,.85);d.remote(violet);
}
function domain(d){
    const {w,h,t,ax,ay,bx,by,key,rand,dot,star,impact,tail,charge,at,alpha,silk,glow,oval,haze,line,low,remote}=d;
    const harvest=key==="harvest",r=clamp(Math.min(w,h)*.35,110,212),cx=mix(bx,w*.5,.42),cy=mix(by,h*.48,.4);
    const col=harvest?"#ffca69":"#90beff";
    haze(cx,cy,r*3,"#020417",1,r*2.5);
    at(cx,cy,-.22,r/175*(.31+.7*charge),()=>{
        haze(0,0,361,"#01000b",1);
        for(let i=0;i<(low?75:219);i++){
            const a=rand(i+34)*TAU,q=frac(rand(i)+t*(.46+.4*rand(i+9))),v=(1-q*1.47+q*q*.53);
            const x=cos(a)*(48+q*415),y=sin(a)*(45+q*241);
            alpha(4*q*(1-q),()=>{
                line(x,y,x*(.96-v*.1),y*(.96-v*.1),tint(i%4?col:white,.32+.65*rand(i+12)),.26+rand(i+7)*1.24);
                if(i%9===0)star(x,y,3+4*q,white,a);
            });
        }
        for(let i=0;i<9;i++){
            const z=frac(i/9-t*.55);
            oval(0,0,54+293*z,28+88*z,null,tint(i%3?"#9871ff":col,.33*(1-z)),.86,z*.4);
        }
        lens(d,0,0,1.42,col,1,true);
        glow(0,0,240,col,.67,8);
        if(harvest){
            for(let i=0;i<5;i++){
                const a=i*TAU/5-PI/2+t-.4,x=cos(a)*117,y=sin(a)*108;
                at(x,y,a+PI/2,charge*.95,()=>{
                    glow(0,0,55,col,.84);
                    d.glyph("M 0 -20 Q 16 0 0 20 Q -16 0 0 -20",d.gradient(-8,0,8,0,"#c5802a",white,col),white,.8);
                    line(0,-12,0,16,"#ad6726",.94);star(0,-20,6,white);
                });
            }
        }
    });
    for(const [x,y] of d.targets){
        alpha(charge,()=>{
            for(let i=-1;i<2;i++){
                silk(q=>[mix(cx,x,q),mix(cy,y,q)+i*36*sin(q*PI)+sin(q*11-8*t)*6],2.1,col,29,white);
            }
            d.shock(x,y,75,col,tail);
        });
    }
    remote(col);
}
// 魏·五条悟的茈没有射线。术式顺转「苍」在空中维持，反转「赫」升入苍，
// 两者汇合成茈，先增大球体，达到峰值时所有引爆点一起受击。
function crossing(d,x,y){
    const {ax,ay,w,h,low,at,alpha,glow,gradient,rand,silk,thunder,star}=d;
    const t=d.t*1.45;
    const approach=smooth(.085,.386,t),contact=smooth(.291,.393,t);
    const side=ax<x?-1:1;
    const startX=clamp(ax,40,w-40),startY=clamp(ay,48,h-48);
    const arc=q=>[
        mix(startX,x,q)+side*Math.min(73,w*.088)*sin(PI*q),
        mix(startY,y,q)+(startY>y+74?-.83:-.31)*Math.min(72,h*.15)*sin(PI*q)
    ];
    const [rx,ry]=arc(approach),pull=1-smooth(.35,.425,t);
    alpha(pull,()=>{
        // 苍的引力向内扭曲。蓝核留在原处，只有赫和被牵动的碎片在靠近。
        const power=.73+.29*smooth(.09,.305,t)-.46*contact;
        lens(d,x,y,power,blue,1,true);
        glow(x,y,99,"#107bff",.67);
        for(let i=0;i<(low?3:7);i++){
            const a=i*2.399-t*6;
            silk(q=>{
                const r=power*(52+q*(105+45*rand(i+543))),u=a+q*(1.32+rand(i+802));
                return [x+cos(u)*r,y+sin(u)*r*.84];
            },1.22+i%3*.5,tint(i%2?"#369aff":blue,.64),24);
        }
        alpha(smooth(.032,.115,t),()=>{
            for(let i=0;i<(low?2:4);i++){
                const a=i*PI*.5+t*14;
                silk(q=>{
                    const v=approach-q*Math.min(approach,.66);
                    const [u,r]=arc(v),s=sin(q*PI)*(13+q*14);
                    return [u+s*sin(a-q*7),r+s*cos(a-q*7)];
                },i?3.2:6.5,gradient(rx,ry,startX,startY,"#ffe2d9",red,"#d9003c55","#ee032300"),37,i===1?white:null);
            }
            lens(d,rx,ry,.49+.18*approach-.29*contact,red,-1);
            glow(rx,ry,76,"#ff0924",.92);
            star(rx,ry,15,white,PI*.25-t*4);
        });
        alpha(smooth(.20,.32,t)*(1-contact),()=>{
            for(let i=0;i<(low?1:3);i++)thunder(rx,ry,x,y,i===1?red:blue,9+i*6,i*23,13);
        });
    });
}
// 不规则的球形冲击波。明暗相间的锋面与弧形地面波前分别扩散。
function purpleShell(d,x,y,r,k,phase,weight=1){
    const {rand,alpha,poly,ring,oval,low,glow}=d;
    if(k<.01||r<1)return;
    alpha(k,()=>{
        const pts=[],m=low?58:116;
        for(let i=0;i<m;i++){
            const a=TAU*i/m,f=sin(5*a+phase)*.018+cos(11*a-phase*.77)*.008;
            const u=r*(1+f+(.5-rand(i+1247))*.026);
            pts.push(x+cos(a)*u,y+sin(a)*u);
        }
        poly(pts,null,"#9339ef3d",16*weight);
        poly(pts,null,"#e2a0ffab",5*weight);
        poly(pts,null,white,1.4*weight);
        const inner=r*.923;
        ring(x,y,inner,"#a9a0ff99",1);
        for(let i=0;i<(low?6:13);i++){
            const a=i*2.38+phase*.14,dist=r*(.81+rand(i+249)*.47);
            ring(x,y,dist,i%2?"#eed5ff":"#8c6aff",(.72+i%4*.37)*weight,a,a+.18+rand(i+87)*.52);
        }
        oval(x,y,r*1.48,r*.32,null,"#d68dffbf",3*weight,-.086);
        oval(x,y,r*1.5,r*.32,null,"#ffefff",1.1*weight,-.086);
        if(!low)for(const i of [-1,1])glow(x+i*r*.98,y-i*r*.08,55,"#cb68ff",.76,8);
    });
}
function purpleSeats(d,pulses,wide){
    const {targets,ax,ay,n,t,low,alpha,at,ring,oval,glow,flare,sparks,star}=d;
    for(const [i,[x,y]] of targets.entries()){
        const {strength=n,echo=false,overlap=false}=pulses?.[i]||{};
        const start=purpleImpact;
        const marks=clamp(Math.round(strength/2),1,8);
        if(wide&&t<start){
            // iF 只标出所选座位，不显示魏版的「苍」计数。
            const k=smooth(.13,start,t);
            const r=72-47*k;
            for(let j=0;j<4;j++){
                const a=j*PI*.5+t*2.6;
                ring(x,y,r,"#ce98ff",1.6,a,a+.58);
                star(x+cos(a)*r,y+sin(a)*r,4+k*3,white,a);
            }
        }else if(!echo&&t<start){
            // 每枚苍各一粒蓝色引力点，命中时向内收拢，随紫色冲击一起消散。
            const near=smooth(start-.12,start,t);
            alpha(.92*(1-near),()=>at(x,y,0,1,()=>{
                const r=46*(1-near*.86);
                for(let j=0;j<marks;j++){
                    const a=TAU*j/marks-PI*.5+.57*sin(t*5);
                    const u=cos(a)*r,v=sin(a)*r;
                    glow(u,v,34,"#057eff",.82);ring(u,v,6,blue,1.3);
                    star(u,v,6,white,a);
                    ring(0,0,r,tint(blue,.86),1.35,a-.47,a+.47);
                }
            }));
        }
        const q=clamp((t-start)/.237);
        if(t<start||q>=1)continue;
        const self=Math.hypot(x-ax,y-ay)<4;
        const size=echo ? .92 : self ? .78 : 1;
        const spread=1-(1-q)**3,power=size*(1+marks*.043);
        alpha((1-q*q)*(echo ? .77 : 1),()=>at(x,y,0,power,()=>{
            const hue=echo?"#d38aff":"#9956ff";
            glow(0,0,125,hue,.76,110);
            flare(0,0,.68*(1-q),hue,-.16);
            ring(0,0,20+spread*69,"#f2caff",2.4-q*1.7);
            oval(0,5,17+spread*110,13+spread*31,null,hue,2,-.1);
            if(overlap)oval(0,-6,17+spread*93,17+spread*34,null,"#ebaeff",1.6,.48);
            if(!low)sparks(0,0,112,hue,targets.length>5?9:16,spread,1.14);
        }));
    }
}
// 把固定的白炽中心、紫色电离层和辐射纹预绘到一张小贴图，逐帧只变换投影。
// 动态的碰撞、球面波、分叉电弧、受击者不烘进去，按当前牌桌的位置求值。
let plasma;
export function purpleStamp(){
    if(plasma)return plasma;
    const img=document.createElement("canvas");
    img.width=img.height=512;
    const c=img.getContext("2d");
    if(!c)return;
    c.translate(256,256);
    const gradient=c.createRadialGradient(0,0,0,0,0,252);
    for(const [k,v] of [[0,"#fffaff"],[.16,"#fffdff"],[.31,"#ffccff"],[.39,"#f999ff"],
        [.46,"#cf5fff"],[.51,"#ac28ff"],[.54,"#e2a9ff"],[.558,"#ffffff"],
        [.584,"#bb67ff"],[.63,"#7821efb8"],[.79,"#5b27ee5a"],[1,"#6114fd00"]])gradient.addColorStop(k,v);
    c.fillStyle=gradient;c.fillRect(-256,-256,512,512);
    for(let i=0;i<128;i++){
        const a=i*2.3999632297,u=1.7+sin(i*53.38)*1.23,r=156+abs(cos(i*7.19))*91;
        c.save();c.rotate(a);
        c.beginPath();c.moveTo(66,0);c.lineTo(137,-u);c.lineTo(r,0);c.lineTo(128,+u);c.closePath();
        c.fillStyle=i%3?"#fff1ff44":"#dc73ff99";c.fill();c.restore();
    }
    return plasma=img;
}
// 聚成茈以后保持一段可读的球体。前后两半轨道分层，电弧只从球面延伸到外圈。
function growingPurple(d,x,y,size){
    const {t,low,at,alpha,glow,ring,oval,dot,star,radial,rand,thunder,line}=d;
    const grow=smooth(.267,purpleImpact-.012,t),r=size*(12+117*grow);
    alpha(smooth(.245,.286,t),()=>at(x,y,0,1,()=>{
        const spin=t*5.6;
        glow(0,0,3.1*r,"#7b18ff",.85);
        const orbit=front=>{
            for(let i=0;i<3;i++){
                const tilt=-.38+.49*i+.16*sin(spin+2*i);
                const col=i===0?"#fc92ff":i===1?"#daa3ff":"#988aff";
                const a=front?0:PI;
                oval(0,0,r*1.46,r*(.25+.13*i),null,col,1.4,tilt,a,a+PI);
                const start=a+PI*frac(2.4*t+i*.31);
                oval(0,0,r*1.46,r*(.25+.13*i),null,white,2.5,tilt,start,Math.min(start+.52,a+PI));
            }
        };
        orbit(false);
        // 光核、深紫暗带与带电的轮廓。球体变大期间有清晰边缘，炸开时才变白。
        dot(0,0,r,radial(0,0,r,"#fff5ff","#efa1ff","#b341f7","#7914d8","#3a036d","#1b0045","#720dcc","#e494ff"));
        ring(0,0,r,"#df80ff",5*size);ring(0,0,r+.6,white,1.75);
        ring(0,0,r*.92,"#b247ffd9",1);
        for(let i=0;i<(low?4:8);i++){
            const a=TAU*i/(low?4:8)+spin*.63,dx=cos(a),dy=sin(a);
            const far=r*(1.15+.58*rand(i+536));
            thunder(dx*r*.92,dy*r*.92,dx*far,dy*far,i%2?"#de61ff":"#9a48ff",r*.115,i,8);
            if(!low)star(dx*r,dy*r,5+rand(i)*10,white,a);
        }
        // 碎屑在引爆之前向心加速，与爆炸后的抛射方向相反。
        if(!low)for(let i=0;i<32;i++){
            const q=frac(rand(301+i)+t*2.13),a=i*2.39996+t*.65;
            const dist=r+14+177*(1-q*q),len=4+q*q*24;
            line(cos(a)*dist,sin(a)*dist,cos(a)*(dist+len),sin(a)*(dist+len),tint("#f1bcff",q),1.1);
        }
        orbit(true);
        glow(0,0,r*.82,"#ff92ff",.6);
        glow(0,0,r*2.17,"#de8aff",.86,r*.09);
        star(0,0,r*.61,"#fffaff",-.05,.78);
    }));
}
function unlimited(d,pulses,wide){
    const {c,w,h,t,low,ax,ay,bx,by,n,rand,alpha,at,poly,glow,haze,star,flare,thunder,ring,oval}=d;
    // 碰撞点在两座之间的空中。引爆自己时也给赫留下上升空间。
    const self=Math.hypot(bx-ax,by-ay)<4;
    const x=clamp(w*.5+(bx-w*.5)*(self ? .12 : .27),w*.25,w*.75);
    const y=clamp(h*.414+((by+ay)/2-h*.5)*.12,h*.32,h*.51);
    const field=Math.min(1.18,Math.min(w/760,h/468));
    const size=field*(1+.027*clamp(n/2,1,6));
    const age=clamp((t-purpleImpact)/(1-purpleImpact));
    const pop=1-(1-clamp(age/.93))**2;
    const hot=1-smooth(.12,.45,age),drift=smooth(.38,.99,age);
    const reach=Math.hypot(Math.max(x,w-x),Math.max(y,h-y));
    // 明灭只集中在术式本身，不给整张牌桌加白屏。
    const ss=low ? .83 : 1;
    haze(x,y,435*size,"#120326",.72*ss*(1-drift));
    if(t<purpleImpact){
        if(t<.295)crossing(d,x,y);
        if(t>.245)growingPurple(d,x,y,size);
    }else{
        const r=(131+95*pop+34*smooth(0,.12,age))*size;
        const blast=purpleStamp();
        alpha(1-smooth(.19,.76,age),()=>{
            const q=r*1.75;
            glow(x,y,350*size,"#6d0dfc",.83);
            if(blast)at(x,y,.31*t,1,()=>c.drawImage(blast,-q,-q,q*2,q*2));
            if(!low)glow(x,y,405*size,"#af5cfa",.72,38*size);
            for(let i=0;i<(low?6:11);i++){
                const a=TAU*(i/11)+t*.3+(low?i*.47:0);
                const px=cos(a),py=sin(a);
                const u=(1.15+rand(304+i)*.64)*r;
                const v=(.65+rand(516+i)*.28)*r;
                thunder(x+px*v,y+py*v,x+px*u,y+py*u,i%2?"#7739ff":"#f96dff",r*.155,i+37,12);
            }
            for(let i=0;i<6;i++){
                const a=t*3+i*TAU/6;
                ring(x,y,r*(1.02+.06*sin(7*i+t*6)),white,i%2?1.4:2.6,a,a+.55);
            }
            if(hot>.01){
                star(x,y,hot*212*size,"#fff8ff",-.1,.61);
                star(x,y,hot*180*size,"#fffaff",PI*.23,.54);
            }
        });
        if(pop>0){
            purpleShell(d,x,y,131*size+reach*pop*1.03,1-smooth(.38,1,pop),t*5.1,1.16);
            if(!low)purpleShell(d,x,y,125*size+reach*pop*.62,.77*(1-drift),t*2,.67);
            // 径向碎屑有不同的初速度、角速度及重力回落。
            for(let i=0;i<(low?32:85);i++){
                const a=i*2.39996+rand(i+131)*.18;
                const v=.31+rand(i+532)*.84;
                const travel=pop*v*reach,s=1.75+rand(i+172)*5.7;
                const px=x+cos(a)*travel,py=y+sin(a)*travel+age*age*75/v;
                if(px<-30||px>w+30||py<-30||py>h+30)continue;
                const tone=i%3?"#cc8eff":white;
                if(i%4===0&&!low){
                    at(px,py,a+age*(5+v*11),s*(1-drift*.64),()=>{
                        poly([-1,.2,-.4,-.6,1.2,-.2,.35,.64],"#20113f",tone,.12);
                        poly([-1,.2,-.4,-.6,1.2,-.2,.04,-.11],"#a064ec");
                    });
                }else{
                    const len=s*(1+hot*7+3*(1-age));
                    d.line(px,py,px-cos(a)*len,py-sin(a)*len,tint(tone,.48+rand(i+377)*.51),.54+s*.12);
                }
            }
            if(!low)d.sparks(x,y,343*size,"#c673ff",41,pop,1);
        }
    }
    purpleSeats(d,pulses,wide);
}

// 背水的两端各保留一道术式轨迹，中央合成一颗小茈，命中帧两端同时崩开。
function pairedPurple(d){
    const {ax,ay,bx,by,t,angle,length,at,glow,ring,star,flare,shock,sparks,alpha,line,gradient,thunder,low}=d;
    const gather=smooth(.045,.446,t),pop=smooth(.5,.9,t),cx=(ax+bx)/2,cy=(ay+by)/2;
    at(cx,cy,angle,1,()=>{
        const width=length*.5;
        alpha(1-smooth(.37,.482,t),()=>{
            for(const side of [-1,1]){
                const col=side<0?blue:red,x=side*(width||72)*(1-gather),y=side*34*sin(gather*PI);
                line(side*width,0,x,y,gradient(side*width,0,x+1,y,tint(col,.07),col,white),3.5);
                lens(d,x,y,.42+.13*gather,col,side);
            }
        });
        alpha(smooth(.325,.467,t)*(1-smooth(.62,.93,t)),()=>{
            lens(d,0,0,.63+.2*sin(t*PI),violet);
            glow(0,0,155,"#a054ff",.73);flare(0,0,.8,"#e2a8ff",-.22);
            if(t<.5)return;
            for(const sign of [-1,1]){
                line(0,0,sign*width,0,violet,4*(1-pop)+.5);
                thunder(0,0,sign*width,0,"#ba72ff",12,sign,low?7:15);
            }
        });
    });
    if(t>=.5)for(const [x,y] of (length<1?[[ax,ay]]:[[ax,ay],[bx,by]])){
        alpha(1-pop,()=>{
            ring(x,y,19+94*pop,"#f8d6ff",2.1);
            glow(x,y,120,"#c462ff",.85);
            star(x,y,34,white,.2);
            sparks(x,y,117,violet,22,pop);
        });
    }
}
// 普通五条悟。摸牌时两张卡迹向苍的中心收束，火攻实际命中时从目标身上向外放出赫。
function technique(d){
    const {ax,ay,bx,by,t,key,at,low,alpha,glow,ring,star,shock,sparks,poly,line,thunder,rand}=d;
    const draw=key==="blue",x=draw?ax:bx,y=draw?ay:by,col=draw?blue:red;
    const pop=1-(1-clamp(t*1.07))**3,force=draw?smooth(.06,.6,t):pop;
    lens(d,x,y,(draw ? .5+.5*force : 1.19-.37*force)*(1-.55*smooth(.63,1,t)),col,draw?1:-1,draw);
    if(draw){
        alpha(1-smooth(.5,.76,t),()=>{
            for(const s of [-1,1]){
                const q=smooth(s<0 ? .05 : .14,.75,t),dx=s*132*(1-q),dy=(-90+sin(PI*q)*120)*(1-q);
                at(x+dx,y+dy,-s*(.72+q*1.25),.9*(1-.7*q),()=>{
                    poly([-15,-22,15,-22,15,22,-15,22],"#082857d8","#b4e8ff",1.7);
                    poly([0,-15,9,0,0,15,-9,0],null,blue,1.3);
                    glow(0,0,37,col,.73);
                    star(0,0,7,white);
                });
            }
        });
    }else{
        alpha(1-smooth(.41,.9,t),()=>{
            for(let i=0;i<(low?6:10);i++){
                const a=i*2.4,r=80+rand(i)*90*force;
                thunder(x,y,x+r*cos(a),y+r*sin(a),red,14,i,9);
            }
            glow(x,y,138,"#ff384c",.93);
            line(x-140*pop,y,x+140*pop,y,"#ffe4df",2*(1-t));
            ring(x,y,40+98*pop,"#ff949e",1.7);
        });
        shock(x,y,193,col,pop);sparks(x,y,184,col,37,pop);
    }
}
export function gojoArt(d,pulses,style){
    const {key,t,ax,ay,bx,by,n,angle,length,at,silk,glow,line,oval,alpha,impact,charge,fire,tail,flare,rand,low}=d;
    if(style==="technique")return technique(d);
    if(style==="paired")return pairedPurple(d);
    if(key==="violet"||key==="fusion")return annihilate(d,style==="bolt");
    if(key==="void"||key==="harvest")return domain(d);
    if(key==="limit"||key==="infinity"){
        // 越靠近屏障，弹道在视觉上被分成越密的间隔。
        const r=92+10*charge+6*impact,clr=key==="limit"?blue:"#7b91ff";
        d.haze(ax,ay,162,"#071942",.95);
        at(ax,ay,angle,1,()=>{
            for(let i=0;i<6;i++){
                const a=.055+.1*i+.06*sin(8*t+i);
                oval(0,0,r*(.91+i*.028),r*1.22,null,tint(clr,.86-i*.1),1.55-i*.1,0,-1.62*charge+a,1.58*charge-a);
            }
            for(let i=0;i<15;i++){
                const u=frac(rand(i)+t),x=mix(Math.min(length,350),r,(1-(1-u)**3)),y=(rand(i+2)-.5)*144;
                d.trail(x,y,x+46*(1-u),y,clr,1.5);
                if(u>.6)glow(x,y,16,blue,.7);
            }
            flare(r,0,.55+impact*.5,clr,PI*.5);
        });
        if(key==="infinity"){
            for(let k=0;k<4;k++){
                const q=frac(t*1.24+k*.25);
                alpha(1-q,()=>oval(ax,ay,106+64*q,32+58*q,null,clr,1.26,-.49+q*.6));
            }
        }
        at(ax,ay,0,charge,()=>{
            for(let i=0;i<4;i++){
                silk(q=>{
                    const a=TAU*q+t*3+i*.2;return [71*cos(a),67*sin(a)*cos(a)+i*2-3];
                },2.6-i*.4,i===0?white:clr,78,tint(white,.75));
            }
            glow(0,0,66,blue,.86,33);d.star(0,0,23,white);
        });return;
    }
    if(key==="burst")return unlimited(d,pulses,style==="wide");
    const attract=key==="blue"||key==="reverse"&&n===1;
    const col=attract?blue:red,reverse=key==="reverse";
    for(const [x,y] of (d.targets.length?d.targets:[[bx,by]])){
        for(let i=0;i<(low?2:4);i++){
            const v=frac(t*1.3+rand(i));
            const bend=(i%2?1:-1)*(.23+.1*i);
            const pos=q=>[mix(ax,x,q)-(y-ay)*bend*sin(q*PI),mix(ay,y,q)+(x-ax)*bend*sin(q*PI)];
            silk(pos,2.6-i*.4,tint(col,.5),28,tint(white,.75));
            const [px,py]=pos(attract?1-v:v);
            glow(px,py,23,col,.65);d.star(px,py,4,white);
        }
    }
    const u=reverse&&attract?1-fire:fire;
    const x=mix(ax,bx,u),y=mix(ay,by,u);
    d.haze(x,y,155,attract?"#020c34":"#300512",.94);
    lens(d,x,y,(.2+.82*charge+.29*impact)*(1-tail*.3),col,attract?1:-1);
    if(!attract)for(let i=0;i<6;i++){
        const a=i*PI/3+t*3;
        d.thunder(x,y,x+cos(a)*94,y+sin(a)*94,col,10,i,8);
    }
    d.shock(x,y,172,col,tail,.86);d.sparks(x,y,183,col,44,attract?1-t*.84:tail,.9,t*2);d.remote(col);
}

// 直死线沿刀刃留下错开的断面。诺的虹膜则在蓝焰和锁链后展开。
function eye(d,x,y,size,flame){
    const {at,t,charge,impact,rand,radial,poly,dot,glyph,ring,glow,line,alpha,star}=d;
    const rim=flame?"#45edff":"#cb2b77",inner=flame?"#1f61f7":"#34daff";
    at(x,y,-.1,size,()=>{
        const eyeShape="M -102 7 Q -59 -46 5 -39 Q 57 -37 102 -8 Q 49 46 -9 39 Q -63 35 -102 7 Z";
        glyph(eyeShape,radial(0,0,100,"#dee9ff","#8cbaf4","#202946"),rim,1.2);
        dot(0,0,40,"#0b1030");dot(0,0,37,radial(-3,1,41,"#070925",inner,"#14254b"));
        for(let i=0;i<70;i++){
            const a=i*TAU/70+t*.25,k=15+rand(i+6)*9,r=26+rand(i+7)*11;
            line(cos(a)*k,sin(a)*k,cos(a)*r,sin(a)*r,i%3?inner:tint(white,.9),i%5?.6:1.52);
        }
        ring(0,0,36,rim,1.8);ring(0,0,18,white,.63);
        dot(0,0,12+6*impact,"#060616");ring(0,0,12+6*impact,rim,2);
        glyph("M-118 -18 Q -15 -57 59 -33 L 114 -21 L 96 -6 Q 28 -42 -16 -36 Q -63 -32 -102 8 L -89 -8 Z","#08091a");
        glyph("M-88 15 Q -9 71 96 -1 Q 30 63 -47 34 Z","#0c0a20");
        glow(-17,-15,27,inner,.88);dot(-14,-16,6,"#ffffff");dot(-22,-9,2.6,white);
        star(15,17,10,white,.22);glow(0,0,142,rim,.4,10);
        if(!flame){
            for(let i=0;i<3;i++){
                const a=t*1.5+i*TAU/3;
                at(0,0,a,1,()=>glyph("M 14 -3 Q 32 -12 39 -2 Q 26 -8 17 7 Z",rim));
            }
        }
    },size*(.1+.9*smooth(.03,.3,t))*(1-.75*smooth(.83,.97,t)));
}
export function nightArt(d){
    const {key,ax,ay,bx,by,w,h,n,charge,fire,tail,impact,glow,haze,alpha,silk,at,rand,t,low,flare,poly,line,gradient,star}=d;
    const bind=key==="block",morph=key==="morph",trust=key==="trust";
    if(bind||morph||trust){
        const x=ax,y=ay;
        haze(x,y,201,"#020813",1);
        // 蓝色焰心和外焰分层卷动。
        for(let i=0;i<(low?8:16);i++){
            const r=rand(i),sx=x+(r-.5)*159,sy=y+46-47*rand(i+3),rise=75+rand(200+i)*140;
            const u=frac(t*1.7+r);
            const curve=q=>[sx+(26+47*r)*q+sin(9*q-15*t+i)*18*q,sy-rise*q*(.59+.52*u)];
            alpha(.42+.4*sin(u*PI),()=>{
                silk(curve,q=>sin(q*PI)*(23-15*q),gradient(sx,sy,sx,sy-rise,"#070d3b","#1535d3","#23dcff","#71caff00"),25);
                silk(curve,4,"#71faff",18);
            });
        }
        glow(x,y-37,156,blue,.58);
        if(!bind)eye(d,x,y,1.02,true);
        for(let row=0;row<2;row++){
            const split=morph?fire*117:0;
            at(x,y,(row?1:-1)*(bind?.64:.42),1,()=>{
                for(let i=-10;i<=10;i++){
                    if(!bind&&abs(i)<4)continue;
                    const x=i*15+Math.sign(i)*split,y=bind?0:12*sin(i*.73+t*5);
                    d.oval(x,y,11,i%2?3:6,null,"#030822",5);
                    d.oval(x,y,11,i%2?3:6,null,i%2?"#67c5ed":"#c1f7ff",1.58);
                }
            });
        }
        if(bind)at(x,y,0,charge,()=>{
            d.oval(0,-12,19,25,null,"#cbf0ff",5.5);
            poly([-27,-6,27,-6,27,31,-27,31],gradient(-27,0,27,0,"#11235d","#3f91fc","#1c2989"),blue,2);
            d.dot(0,7,5,white);line(0,10,0,20,white,3.1);
        });
        if(morph){d.shock(x,y,173,blue);d.sparks(x,y,220,blue,68,tail);flare(x,y,.4+impact,blue,-.35);}
        for(let i=0;i<10;i++){
            const q=frac(rand(i)+t),x0=x+(rand(i+1)-.5)*232,y0=y+50-q*194;
            star(x0,y0,2+rand(i+4)*7,white,t);
        }
        return;
    }
    const x=bx,y=by;
    haze(x,y,290,"#100919",1);
    if(key==="eye"){
        for(let i=0;i<17;i++){
            const a=TAU*i/17+rand(i)*.17,r=92+rand(i)*121,pts=[x,y];
            for(let j=1;j<=5;j++){
                const q=a+(rand(i*5+j)-.5)*.13;
                pts.push(x+cos(q)*r*j/5*charge,y+sin(q)*r*j/5*charge);
            }
            poly(pts,null,i%3?"#ff4166":"#4a9fff",1.1,false);
        }
        eye(d,x,y,1.24,false);d.shock(x,y,165,red);return;
    }
    const center=key==="border",cx=center?ax:x,cy=center?ay:y,r=center?174:121;
    if(center){
        d.ring(cx,cy,r*charge,"#a3d6ff",.93);
        for(let i=0;i<10;i++){
            const a=i*TAU/10+t*-1;
            at(cx+r*cos(a)*charge,cy+r*.59*sin(a)*charge,a+.42,.8+sin(a)*.22,()=>{
                poly([-14,-23,14,-23,14,23,-14,23],"#090d22","#c2f0ff",1.3);
                d.glyph("M-9 -18 L9 18 M-8 8 L0 -12 L8 8 L-8 8",null,red,1.5);
            });
        }
    }
    for(let i=0;i<(low?18:40);i++){
        const f=frac(rand(i)+t*.75),a=i+t*.93,v=r*(1.4-f*.7);
        at(cx+v*cos(a),cy+v*.8*sin(a)+f*68-31,a+f*7,.18+rand(i+5)*.52,()=>{
            d.glyph("M0 -11 C-12 -16 -14 4 0 14 C12 4 13 -16 3 -11 L1 -6Z",i%3?"#ff7493":white);
        },.14+rand(i+1)*.51);
    }
    for(let i=0;i<(center?7:3);i++){
        const a=-.55+(i?rand(i+19)*2.4-1.1:0),shift=i?(rand(i+3)-.5)*107:0,reach=250+rand(i)*98;
        const progress=smooth(.1+i*.035,.47+i*.024,t);
        at(cx,cy,a,1,()=>{
            const u=mix(-reach,reach,progress);
            const g=gradient(-reach,0,reach,0,"#ea163000","#ff0949","#ffdeef","#ed0a35","#ff2e5400");
            const y=shift+tail*(i%2?7:-7);
            line(-reach,y,u,y,g,2.5);
            line(-reach,y+1.8,u,y+1.8,"#140720",2.2);
            if(!i){
                glow(0,y,287,"#ff174f",.88,12);
                const tip=mix(-145,121,smooth(.16,.67,t));
                at(tip,y,-.025,1,()=>{
                    poly([-98,0,10,0,-14,-14,-94,-12],gradient(0,-14,0,1,"#6375a1","#f2ffff","#bfceda","#ffffff"),white,.86);
                    poly([-98,0,10,0,-66,-5,-98,-5],"#435064");line(-101,-16,-101,6,"#d8c29e",4);
                    poly([-145,-12,-102,-13,-101,-1,-143,-2],"#370e14","#ff4166");
                    for(let j=0;j<6;j++)line(-143+j*6,-11,-137+j*6,-3,"#af4a48",1);
                    flare(5,-1,.71,red,.19);
                });
            }
        });
    }
    d.sparks(cx,cy,224,"#ff487e",51,tail,.92);d.remote(red);
}
