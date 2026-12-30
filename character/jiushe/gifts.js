import {PI,TAU,sin,cos,smooth,out,tint,stage} from "./painter.js";
import {staffPlate,staffShaft} from "./forge.js";

// 按实际发出的牌名选图。owner 供回放检索，绝不参与万我的武将抽取。
function gift(label,owner,color,theme,scene,scale=.67){
    return {label,owner,color,theme,scene,scale};
}
export const cardGifts={
    shuoye_xiaotiqin:gift("小提琴","shuoye_yuanlv","#94dfff","星轨奏鸣","sy:shuoye_xiaotiqin_skill1",.77),
    shuoye_abishu:gift("阿比舒","shuoye_feiniaomashi","#ff9959","机甲锁定","sy:shuoye_jijia",.65),
    shuoye_xugouren:gift("虚构刃","shuoye_xugouji","#f6a3ff","书页化刃","sy:shuoye_xugou",.7),
    shuoye_lx_shuiyan:gift("水淹七军","shuoye_lixin","#48dfff","阴阳涌潮","balance",.55),
    shuoye_shouzhizhiguan:gift("兽之七冠","shuoye_nilu","#ffbc5c","七冠环杯","sy:shuoye_shouzhishuzi",.59),
    shuoye_tianjizhijing:gift("天殛之境","shuoye_leidianyayi","#c283ff","雷光交斩","sy:shuoye_tianjizhijing_skill",.76),
    shuoye_weitelumu_binglin:gift("兵临城下","shuoye_nuolan","#ff7964","赤轨压城","orbitred",.59),
    shuoye_sp_chanliuzi_jian:gift("青釭剑·双剪","shuoye_sp_chanliuzi","#ff7094","双剪合锋","sy:shuoye_sp_chanliuzi_shuangjian",.66),
    shuoye_wj_yanmodao:gift("阎魔刀","shuoye_weijier","#6adaff","拔刀裂隙","sy:shuoye_wj_ym_ciyuan",.62),
    shuoye_wj_beiaowufu:gift("贝奥武夫","shuoye_weijier","#becfff","银拳升龙","sy:shuoye_wj_bw_shenglong",.63),
    shuoye_wj_meiyingren:gift("魅影刃","shuoye_weijier","#80ffde","回旋剑轮","sy:shuoye_wj_my_xuanren",.61),
    shuoye_wj_huanjingjian:gift("幻影剑","shuoye_weijier","#7fb9ff","幻刃列阵","sy:shuoye_wj_hj_jianzhen",.73),
    shuoye_feidao_card:gift("飞刀","shuoye_izayoi","#9cedff","停时飞刀","sy:shuoye_izayoi_dmgbuff",.56),
    sy_alt_saber:gift("军刀","shuoye_altair","#adebff","十二刀列","saber"),
    shuoye_mb_blade:gift("暴君双刃刀","shuoye_mieba","#c68aff","双刃回斩","blade"),
    shuoye_mb_armor:gift("泰坦战甲","shuoye_mieba","#87baff","金甲合拢","armor"),
    shuoye_mb_glove:gift("无限手套","shuoye_mieba","#f7ac56","宝石镶嵌","glove"),
    shuoye_mb_boss_blade:gift("终局·暴君双刃刀","shuoye_mieba_boss","#ff814a","六色刃环","blade"),
    shuoye_mb_boss_armor:gift("终局·泰坦战甲","shuoye_mieba_boss","#ffcf67","六石护盾","armor"),
    shuoye_mb_boss_glove:gift("终局·无限手套","shuoye_mieba_boss","#ffe682","六石齐鸣","glove"),
    syjs_jingubang:gift("金箍棒","syjs_wukong","#ffc75f","定海归掌","staff"),
};

const ivory="#fff6cf",gold="#ffcf76",dark="#10142b";
const stones=["#bd71ff","#48beff","#ff4e4e","#49f59a","#ffef58","#ff903d"];
function jewel(d,x,y,r,color){
    d.at(x,y,0,r,()=>{
        d.glyph("M0 -1.3 L.96 -.5 .87 .59 0 1.32 -.87 .59 -.96 -.5Z",dark,ivory,.18);
        d.glyph("M0 -1.09 L.78 -.42 .67 .46 0 1.05 -.67 .46 -.78 -.42Z",color);
        d.glyph("M0 -1.05 L.72 -.44 -.58 -.19Z","#ffffffcc");
        d.glyph("M.7 -.35 L.64 .43 0 1 -.32 .15Z","#27094673");
    });
}
// 军刀先以十二柄短刀展开扇阵，再由主刀从阵心拔出。
function saber(d,color){
    const {at,ring,gradient,glyph,line,glow,t}=d;
    const fan=out((t-.055)/.39),rise=smooth(.09,.36,t);
    ring(0,0,48,color,1.5);
    for(let i=0;i<12;i++){
        const a=(i-5.5)*TAU/12*fan+.82*t;
        at(0,0,a,1,()=>at(0,-35-9*fan,.25+.5*(1-fan),.87,()=>{
            glyph("M-2 0Q0 -19 -1 -34L3 -42Q5 -22 2 0Z","#eaffff","#477ba7",1);
            glyph("M0 -1L2 -35 2 0Z","#68bade");
            glyph("M-8 -1H8V2H2V12H-2V2H-8Z",gold,dark,1);
        }));
    }
    at(0,16*(1-rise),.64+(1-rise)*.92,rise,()=>{
        glow(0,-12,30,color,.88,90);
        glyph("M-6 31Q2 -9 -4 -56L0 -76Q15 -29 5 31Z",gradient(-3,0,9,0,"#ffffff","#96dbff","#4b6c95"),ivory,1.8);
        glyph("M-3 29Q5 -22 0 -60",null,"#446797",1.8);
        glyph("M-4 28H4V62H-4Z","#342754",ivory,1.8);
        for(let i=0;i<5;i++)line(-3,32+i*5,3,36+i*5,gold,1.5);
        glyph("M-16 28Q-5 22 12 28C28 49 11 60 0 63L-1 58C13 54 18 46 10 33L-16 32Z",gradient(-2,22,17,60,ivory,"#bf7032",gold),ivory,1.3);
        jewel(d,0,29,5,color);d.star(1,-56,12,"#ffffff",t*3);
    });
}
function titanBlade(d,color,boss,lock,metal){
    const {at,glyph,gradient,line,ring,star,t}=d;
    const theta=-.78-(1-lock)*PI*(boss?2.2:1.4)+.44*(t-.43);
    for(let j=0;j<2;j++){
        const start=theta+PI*j;
        ring(0,0,80,tint(color,.33),7,start-1.72,start);
        ring(0,0,80,ivory,1.5,start-1.33,start);
        ring(0,0,86,color,1,start-.95,start+.14);
    }
    at(0,0,theta,1,()=>{
        glyph("M-24 -4H24V4H-24Z","#522767",gold,1.7);
        for(let i=-12;i<=12;i+=6)line(i-2,3,i+2,-3,"#e2b0ff",1.5);
        for(let j=0;j<2;j++)at(0,0,PI*j,1,()=>{
            glyph("M12 -5L18 -14 79 -10 85 2 35 13 19 13 13 5Z",gradient(20,-12,21,12,ivory,"#687095","#1b1934","#aaa7d8","#ffffff"),ivory,1.6);
            glyph("M18 -12L78 -9 26 -4 18 5Z",metal);
            glyph("M16 4L72 -6 39 5 20 10Z","#292642");
            glyph("M12 -6L20 -14 28 -10 19 -6 22 11 17 11 11 6Z",metal,ivory,1);
            line(31,9,83,0,"#ffffff",2.2);
            star(44+35*lock,0,8+6*d.impact,"#ffffff",.12);
        });
    });
}
function titanArmor(d,color,boss,lock,metal){
    const {at,glyph,line,gradient,glow}=d;
    if(boss)for(let i=0;i<2;i++)at(0,0,0,1+(1-lock)*.52+i*.12,()=>{
        glyph("M0 -70L69 -40 62 19Q59 52 0 81Q-59 52 -62 19L-69 -40Z","#ff964512",tint(gold,.76-i*.39),2);
    });
    glyph("M-49 -35L0 -25 49 -35 33 45 0 62 -33 45Z",gradient(-36,0,33,0,"#181633","#646492","#232336","#74779a","#1d1c33"),gold,1.5);
    for(const side of [-1,1])at(side*33*(1-lock),-18*(1-lock),0,side,()=>{
        glyph("M0 -38L22 -59 43 -52 16 -27 0 -20Z",metal,ivory,1.5);
        glyph("M35 -54L55 -50 76 -23 47 -12 25 -33Z",metal,ivory,1.4);
        glyph("M44 -48L68 -25 50 -36 42 -20 34 -27Z","#7c471e");
        glyph("M0 -13L41 -35 47 -7 0 13Z",metal,ivory,1.6);
        glyph("M0 -8L35 -24 44 -16 0 3Z","#373556");
        for(let j=0;j<3;j++)at(0,10*j,0,1,()=>{
            glyph("M0 16L39 0 35 10 0 27Z",gradient(0,8,30,20,"#83829d","#272749","#bfcbda"),"#f4efff",1.15);
        });
        glyph("M0 45L33 30 32 45 0 64Z",metal,ivory,1.5);
        line(0,52,32,37,"#744235",1.2);
    },1);
    glow(0,-3,34,color,.82);jewel(d,0,-3,9,boss?gold:"#5feaff");
    d.star(0,-4,12+16*d.impact,"#ffffff",0,.49);
}

function titanGlove(d,color,boss,lock,metal){
    const {at,glyph,gradient,line,glow,t}=d;
    at(-5,8*(1-lock),-.1-.28*(1-lock),1,()=>{
        // 先张开手指，宝石依次点亮。拇指和腕甲独立转动。
        const finger=(x,y,a,h)=>at(x,y,a,1,()=>{
            at(0,0,0,1,()=>{
                glyph("M-8 3V-36Q-7 -47 0 -46Q8 -46 8 -36V3Z",metal,"#512e23",2);
                for(let k=-33;k<-6;k+=12){
                    line(-7,k,7,k,"#663619",2.2);line(-6,k-2,6,k-2,ivory,1.4);
                }
                line(-4,-39,-4,-33,ivory,1.6);
            },h);
        });
        for(let i=0;i<4;i++)finger(-28+i*19,-20,-.13+.089*i+(i-1.5)*.17*lock,[.77,1,1.13,.96][i]);
        finger(33,17,.44+.34*lock,.95);
        glyph("M-38 -27L26 -30 36 -9 46 -9 57 2 35 31 29 46H-30L-39 13Z",metal,ivory,1.4);
        glyph("M-35 -3L-14 3 0 30 20 1 31 -7 24 30 0 45 -25 30Z","#703f25",gold,1.4);
        glyph("M-31 30L0 42 30 30 37 64 0 76 -36 64Z",metal,ivory,1.8);
        for(let k=0;k<3;k++)at(0,k*9,0,1,()=>glyph("M-31 38L0 50 31 38",null,"#59301f",2.7));
        const sockets=[[-28,-19],[-9,-20],[10,-21],[27,-18],[44,0],[0,13]];
        for(let i=0;i<6;i++){
            const [x,y]=sockets[i],r=i===5?12:6.7,col=stones[i];
            const u=smooth(.11+i*.046,.29+i*.053,t);
            d.dot(x,y,r*1.32,"#482114");d.ring(x,y,r*1.3,ivory,1);
            if(u>0){
                glow(x,y,2.6*r,col,.76*u);
                jewel(d,x,y,r*u,col);
                if(boss)d.star(x,y,r*(1+d.impact),ivory,t*3);
            }
        }
        if(boss)d.flare(0,13,.57*d.impact,color,-.31);
    });
}
function titan(d,f){
    const {t,at,gradient,glow,ring}=d,{scene,color}=f;
    const boss=f.owner==="shuoye_mieba_boss",lock=out((t-.04)/.38);
    const metal=gradient(-39,-29,42,17,"#673721","#ffc564","#fff7c6","#ba6725","#ffdb85","#70381e");
    if(boss){
        const r=85+22*(1-lock);
        for(let i=0;i<6;i++){
            const a=i*TAU/6+(.68-t)*(scene==="blade"?2.8:1.1);
            ring(0,0,r,stones[i],1.85,a-.41,a+.41);
            at(cos(a)*r,sin(a)*r,a+PI/2,1,()=>{
                glow(0,0,21,stones[i],.88);
                jewel(d,0,0,6.4,stones[i]);
            });
        }
    }
    at(0,0,0,boss ? .81 : .94,()=>{
        if(scene==="blade")titanBlade(d,color,boss,lock,metal);
        if(scene==="armor")titanArmor(d,color,boss,lock,metal);
        if(scene==="glove")titanGlove(d,color,boss,lock,metal);
    });
}
function inlay(d,f,paint){
    const {t,at,gradient,glow,line,glyph,star,poly}=d,{color,scene}=f;
    if(scene==="saber")return saber(d,color);
    if(scene==="blade"||scene==="armor"||scene==="glove")return titan(d,f);
    const q=smooth(.1,.41,t),u=Math.min(.84,t*1.08);
    const flood=scene==="balance",siege=scene==="orbitred";
    at(0,flood||siege?-11:0,0,f.scale,()=>paint?.(d.c,scene,u,{inline:true,raster:d.raster,light:d.low,lean:d.low,angle:-.55}));
    // 专属牌补上原技能画面中没有的实物。借用图案不会触发技能、音效或结算。
    if(flood){
        for(let i=0;i<2;i++)at(0,53-q*21+i*11,i ? .08 : -.09,i?-1:1,()=>{
            glyph("M-76 24Q-47 21 -31 1Q-16 -17 14 -6Q-17 -5 -8 6Q5 20 44 -4Q58 -14 75 -11Q53 13 28 25L-22 31Z",gradient(0,-8,0,29,"#d9ffff","#27c9ff","#143180"),"#b9f6ff",1.6);
            line(-50+q*27,14,-25+q*27,6,"#b7faff",1.8);
        },1);
    }else if(siege){
        at(0,73-q*34,0,1,()=>{
            for(let i=-3;i<=3;i++)at(i*17,0,0,1,()=>{
                poly([-9,22,-9,-5,-2,-5,-2,0,3,0,3,-5,9,-5,9,22],gradient(0,-5,0,22,"#e3a06c","#2e2037"),"#ffca88",1.3);
            });
            for(const x of [-44,44]){
                line(x,0,x,-53,gold,2.6);
                poly([x,-51,x+28,-47+sin(t*12)*5,x+21,-39,x+28,-32,x,-32],"#e53139",gold,1.3);
            }
            glyph("M-9 22V10Q0 -4 9 10V22",dark,gold,1.3);
        });
    }else if(scene==="sy:shuoye_jijia"){
        for(let i=0;i<4;i++)at(0,0,i*PI/2,1.08+(1-q)*.35,()=>{
            glyph("M37 -54H49L56 -47V-29",null,color,3);
            line(0,-57,0,-49,"#9af5ff",2);
        });
        d.alpha(1-smooth(.46,.65,t),()=>glow(0,-48+100*smooth(.06,.61,t),80,"#95f6ff",.89,5));
    }else if(scene==="sy:shuoye_xugou"||scene==="sy:shuoye_wj_ym_ciyuan"){
        const book=scene==="sy:shuoye_xugou";
        at(book?10:25*(1-q),book?14-33*q:6,book ? .74 : -.73,.32+.68*q,()=>{
            glow(0,-6,18,color,.86,87);
            glyph("M-3 29Q-2 -37 9 -71L7 -57Q3 -19 3 29Z",gradient(-3,0,5,0,"#86759e","#fafbff",color),ivory,1);
            glyph("M-12 26L-3 25 0 21 3 25 12 26 12 29 3 31 3 60H-3V31L-12 29Z",dark,gold,1.6);
            for(let i=0;i<5;i++)line(-2,32+i*5,2,35+i*5,ivory,1);
            star(6,-54,12,color,t*3);
        });
    }
}
function rim(d,color,a){
    const {ring,star}=d;
    for(let j=0;j<2;j++){
        const start=a+PI*j;
        ring(0,0,105,color,1.4,start,start+1.65);
        ring(0,0,110,"#ffe4a685",1,start+.42,start+2.3);
        star(105*cos(start),105*sin(start),7,ivory,a);
    }
}
function edging(d,color){
    return d.gradient(-54,-98,55,98,ivory,"#a47343",ivory,color,gold);
}
function frame(d,color){
    const {at,poly,gradient,line,glyph,star}=d,edge=edging(d,color);
    glyph("M-55 -102H55L72 -85V85L55 102H-55L-72 85V-85Z",gradient(0,-98,0,98,"#17172efa","#0c1027f9","#21203dfa"),edge,2.6);
    glyph("M-52 -96H52L66 -82V82L52 96H-52L-66 82V-82Z",d.radial(0,-10,94,tint(color,.37),tint(color,.01)),tint(color,.55),1);
    for(const sign of [-1,1])at(0,0,0,sign,()=>{
        glyph("M21 -92H49L63 -78V-56M-1 -84L49 -89 60 -77",null,edge,1.6);
        poly([57,-87,63,-80,57,-73,51,-80],color,ivory,1);
        line(67,-56,67,53,tint(color,.57),1.5);
    },1);
    glyph("M-14 -94Q0 -82 14 -94Q0 -71 -14 -94Z",gold);
    star(0,-93,6,ivory);
}
function title(d,{color,label}){
    const {glyph,gradient,star}=d,edge=edging(d,color);
    glyph("M-76 77L-56 62H56L76 77 56 92H-56Z",gradient(-68,0,68,0,"#403245","#101124","#131328","#423245"),edge,1.7);
    for(const j of [-1,1])star(j*62,77,5,color);
    if(!d.raster)d.text(label,0,78,Math.min(21,109/label.length),ivory);
}
function pose(t,side,vertical,staff){
    const pull=smooth(staff?.55:.61,.95,t),reveal=out((t-.01)/.32);
    const x=side*168*(1-pull),y=vertical*(staff?168*.29:42)*(1-pull)-sin(pull*PI)*(staff?73:68);
    const size=staff?.56*(.52+.48*smooth(.03,.38,t))*(1-.86*pull):(.48+.47*reveal)*(1-.87*pull);
    const angle=staff?0:-side*(.38*(1-reveal)+.19*pull);
    return {t,x,y,size,angle,pull};
}
export function giftArt(d,_pulses,card,paint){
    const f=cardGifts[card];
    if(!f)return;
    const {ax,ay,t,at}=d,side=ax<d.w/2?1:-1;
    const p=pose(t,side,ay<d.h/2?1:-1,false),x=ax+p.x,y=ay+p.y;
    d.haze(x,y,155,"#17132e",.94);
    d.glow(x,y,147,f.color,.57,163);
    at(x,y,p.angle,p.size,()=>{
        rim(d,f.color,t*3.6);
        frame(d,f.color);
        at(0,-10,0,.92,()=>inlay(d,f,paint));
        title(d,f);
        d.sparks(0,0,149,f.color,24,out((t-.14)/.7),.94,t*3.6);
    });
    if(p.pull>0)d.trail(x,y,ax+side*166,ay-38,f.color,5*(1-p.pull));
}

// 实战只给抽中的牌建立小图层。位移、翻转、星环和淡出交给合成器，
// 选择框打开或发牌占用主线程时，已经启动的飞行仍按原轨迹继续。
export function composeGift(root,{style,ms,side,vertical,density,low,seed,paint}){
    const f=cardGifts[style],staff=f.scene==="staff",key=staff?"staffGain":"wanwoCard";
    const {color}=f,origin=[0,0],options={duration:ms,fill:"both"};
    const path=Array.from({length:41},(_,i)=>pose(i/40,side,vertical,staff));
    const css="position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;transition:none;transform-origin:0 0;";
    const group=parent=>{
        const el=document.createElement("div");
        el.style.cssText=css;
        parent.appendChild(el);
        return el;
    };
    const animations=[];
    const animate=(el,fn)=>{
        const animation=el.animate(typeof fn==="function"?path.map(fn):fn,options);
        animations.push(animation);
        return animation;
    };
    // 每块画布只覆盖自己的图案，不按视口大小分配。避免首次创建加速画布时同步提交所有笔画。
    function tile(parent,w,h,draw,cy=0,rate=density,start=.46){
        const el=document.createElement("canvas");
        el.width=Math.ceil(w*rate);el.height=Math.ceil(h*rate);
        el.style.cssText=css+"transform-origin:center;width:"+w+"px;height:"+h+"px;left:"+(-w/2)+"px;top:"+(cy-h/2)+"px;";
        const c=el.getContext("2d",{alpha:true,willReadFrequently:true});
        const redraw=t=>{
            c.setTransform(1,0,0,1,0,0);
            c.clearRect(0,0,el.width,el.height);
            c.setTransform(el.width/w,0,0,el.height/h,el.width/2,el.height*(.5-cy/h));
            const d=stage(c,{w:960,h:560,key,t,seed,low,raster:true,a:origin,b:origin});
            c.globalAlpha=1; // 整体透明度由外层动画统一处理
            draw(d);
        };
        redraw(start);
        parent.appendChild(el);
        return {el,redraw};
    }
    const move=group(root);
    const flight=animate(move,({x,y,t})=>({
        transform:"translate3d("+x+"px,"+y+"px,0)",
        opacity:smooth(0,.145,t)*(1-smooth(.76,.95,t)),
    }));
    const soft=Math.min(1,density);
    tile(move,332,332,d=>{
        if(staff){
            d.haze(0,0,164,"#762515",.32);
            d.glow(0,0,139,"#ff862a",.79);
        }else{
            d.haze(0,0,155,"#17132e",.94);
            d.glow(0,0,147,color,.57,163);
        }
    },0,soft);
    const body=group(move);
    animate(body,({size,angle})=>({transform:"rotate("+angle+"rad) scale("+size+")"}));
    let update;
    if(staff){
        tile(body,232,232,staffPlate);
        const shaft=tile(body,426,360,d=>staffShaft(d,0),0,Math.min(density,1.14));
        animate(shaft.el,({t})=>({transform:"rotate("+(-.93+(1-smooth(.03,.38,t))*PI*1.2+.23*out((t-.49)/.5))+"rad)"}));
        const pulse=tile(root,268,158,d=>{d.shock(0,0,128,"#ffc85c",.93,.47);d.flare(0,0,.74,"#ffc85c");},0,soft);
        animate(pulse.el,({t,pull})=>({opacity:smooth(.49,.71,t)*(1-smooth(.76,.95,t)),transform:"scale("+(.22+.78*pull)+")"}));
    }else{
        const ring=tile(body,232,232,d=>rim(d,color,0));
        animate(ring.el,[{transform:"rotate(0rad)"},{transform:"rotate(3.6rad)"}]);
        tile(body,154,208,d=>frame(d,color));
        const icon=tile(body,252,252,d=>d.at(0,-10,0,.92,()=>inlay(d,f,paint)),-10,density,.055);
        update=icon.redraw;
        tile(body,160,38,d=>title(d,f),77);
        // 使用桌面已经加载的字体，首张牌不在画布中同步解析中文字体。
        const name=group(body);
        name.style.cssText+="left:-65px;top:63px;width:130px;height:30px;text-align:center;white-space:nowrap;"+
            "font:bold "+Math.min(21,109/f.label.length)+"px/30px xinwei,KaiTi,serif;color:"+ivory;
        name.textContent=f.label;
        const streak=tile(move,188,14,d=>d.trail(-94,0,94,0,color,5),0,soft);
        streak.el.style.left="0";streak.el.style.transformOrigin="0 50%";
        animate(streak.el,({t,x,y,pull})=>{
            const dx=166-side*x,dy=-38-y;
            return {opacity:smooth(.61,.68,t),transform:"scaleX("+side+") rotate("+Math.atan2(dy,dx)+"rad) scale("+Math.hypot(dx,dy)/188+","+(1-pull)+")"};
        });
    }
    const grit=tile(staff?move:body,340,340,d=>d.sparks(0,0,staff?156:149,color,staff?32:24,1,.94,1.5),0,soft);
    animate(grit.el,({t})=>{
        const q=staff?out((t-.49)/.5):out((t-.14)/.7);
        return {opacity:smooth(0,.38,q),transform:"rotate("+((t-.46)*(staff?1:2.4))+"rad) scale("+q+")"};
    });
    return {flight,update,cancel(){
        flight.onfinish=null;
        for(const animation of animations)animation.cancel();
    }};
}
