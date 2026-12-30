import {lib,game,get,_status} from "noname";
import {roster,idOf,portrait} from "./roster.js";
import {createLinks,translations,rules,skyYang} from "./texts.js";
import {gojo,setHue} from "./gojo.js";
import {warriors} from "./warriors.js";
import {identity,trustee,renameNuo} from "./identity.js";
import {myths} from "./myths.js";
import {staff,staffSkills} from "./staff.js";
import {stars} from "./stars.js";
import {moon,setCraft} from "./moon.js";
import {talisman,setFace} from "./talisman.js";
import {ocean} from "./ocean.js";
import {emit,play,stop,replay,primeStaff} from "./effects.js";
import {restore,track} from "./state.js";
import {dispatchImpact} from "./impact.js";
import {installFrames} from "./framing.js";

const light = new Set(["laoxin","nuoji","lambda","aio","wukong","weiyue","ink","yuji"]);
function refreshSky(table=lib.translate){
    const yang=lib.shuoyeIf.qumoshi();
    table.syjs_sky_info=lib.syjs.links.describe("sky",yang?skyYang:rules.sky[1]);
}
export function installArchive(pack){
    lib.syjs={restore,track,play,stop,dispatchImpact,fx:emit,primeStaff,trustee,setFace,setHue,setCraft,renameNuo,refreshSky,links:createLinks(lib,get)};
    game.videoContent.syjsFilm=replay;
    installFrames(get);
    Object.assign(pack.skill,gojo,warriors,identity,myths,staffSkills,stars,moon,talisman,ocean);
    Object.assign(pack.translate,translations(lib.syjs.links.describe),{syjs_gear:"助械"});
    refreshSky(pack.translate);
    // 武将页按技能查找衍生项，锦囊用内嵌说明，直接复用李信版的牌名和牌文。
    pack.translate.syjs_flood_faq=pack.translate.shuoye_lx_shuiyan;
    pack.translate.syjs_flood_faq_info=pack.translate.shuoye_lx_shuiyan_info;
    pack.card.syjs_jingubang=staff;
    // 只用于手牌的扣置状态，不进入任何牌堆和衍生牌目录。
    pack.card.syjs_cover={type:"special",enable:false,vanish:false,ai:{value:4,useful:4}};
    for(const [id,name,title,sex,group,hp,keys,file] of roster){
        const key=idOf(id);
        pack.character[key]={
            sex,group,hp,maxHp:hp,hujia:id==="glory"?1:0,
            skills:keys.split(" ").map(idOf),img:portrait(id,file),trashBin:[],
        };
        pack.characterTitle[key]=title;
        pack.translate[key]=name;
        pack.characterFilter[key]=light.has(id)?()=>true:
            ()=>!(_status.shuoyeQumoshi??lib.config.extension_朔夜_qumoshi);
    }
    pack.dynamicTranslate.syjs_yin=p=>{
        const yin=!!p.storage.syjs_yin;
        const text=pack.translate.syjs_yin_info;
        const i=text.indexOf("阳"),j=text.indexOf("阴");
        const active=s=>'<span class="bluetext">'+s+'</span>';
        return text.slice(0,i)+(yin?text.slice(i,j):active(text.slice(i,j)))+(yin?active(text.slice(j)):text.slice(j));
    };
}
