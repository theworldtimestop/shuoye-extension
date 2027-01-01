// 技能正文沿用原卡用字和标点。图鉴和游戏内弹窗共用一份文本。
export const rules = {
    limit: ["下限", "锁定技，与你距离＞1的角色对你使用牌或造成伤害时无效之，然后其本轮计算与你距离-1。"],
    reverse: ["反转", "你对一名角色使用牌时，可令其随机[获得/交给]其距离为1角色各一张牌，这些牌获得[苍]/[赫]标记，进入弃牌堆时清除标记。"],
    violet: ["虚式", "一张牌同时拥有[苍][赫]标记时称为[茈]，你获得之。[茈]均视为无距离限制的[杀]，需X张[闪]响应且结算伤害翻X倍。（X为你使用前拥有的[茈]数+1）"],
    void: ["无量", "出牌阶段限一次，你可令一名角色摸牌至体力上限并失去摸牌数体力，其本回合无法使用牌。"],
    infinity: ["下限", "一名角色对你使用牌时，本回合计算与你的距离+1，然后与你距离若大于其攻击距离，此牌无效。"],
    blue: ["苍", "每回合限一次，你使用锦囊牌生效时令任意目标各摸一张牌并获得一枚[苍]标记。"],
    red: ["赫", "锁定技，你的【杀】伤害+1，且命中后弃置目标一张牌。  然后若与目标逆时针路径上(包括你与其)存在拥有[苍]的角色，则依次引爆   (造成2*其拥有[苍]数的伤害然后移除所有[苍])。你因此受到的伤害不超过1且对相邻目标造成原本你的引爆伤害。"],
    harvest: ["无量", "出牌阶段限一次，你可指定任意名目标使用【五谷丰登】，然后除你以外这些角色本回合无法使用牌。"],
    swap: ["拥君", "你可将杀当闪，闪当杀使用或打出。"],
    river: ["潇湘", "你使用或打出转化牌后，若目标响应，你获得一点护甲，否则你摸一张牌，本回合造成的伤害+1，然后可以使用一张牌。"],
    yin: ["一念", "转换技，阳:你受到伤害后，令一名角色摸一张牌。阴，你获得牌后，对一名角色造成一点伤害。"],
    flood: ["神魔", "你的回合开始时从游戏外或牌堆获得一张[水淹七军]。"],
    trust: ["辩阴", "每回合开始时你失去以此法获得的技能，然后随机获得场上一个技能，然后你可选择是否托管一回合。若选择【是】，你摸一张牌。"],
    morph: ["离鸡", "若你选择【是】次数不小于场上人数，你将名称改为【诺】，性别改为女，然后失去【辩阴】，获得【难出】"],
    block: ["难出", "你无法整理手牌，仅能使用第一张手牌，跳过弃牌阶段。"],
    octet: ["八方", "游戏开始时，所有角色获得一点护甲。你造成与受到伤害+1，结算后双方获得一点护甲（至多5）。"],
    return: ["还虚", "你的回合开始/结束时可失去一点护甲令本局游戏你的摸牌数，出[杀]数，造成伤害+1。"],
    craft: ["助械", "手牌中有装备的角色手牌对你可见。出牌阶段，你可令一名角色获得并使用一件装备并重铸一张手牌，此装备进入弃牌堆前额外获得该牌效果。"],
    genius: ["集才", "每轮每种牌名限一次，基本/锦囊牌效果触发后你摸一张牌/从游戏外获得同名牌。"],
    before: ["前有", "你上家使用牌时，若牌名你未记录过，其可令你：记录之，摸一张牌并交给其一张牌。然后其可对你造成一点伤害额外获得你一张牌。"],
    after: ["后有", "你下家可在你使用非转化实体牌时令你将其转化为任意已记录牌名的牌。"],
    u: ["兽终", "其他角色对你/你对其他角色造成伤害时，或你使用转化牌时，你获得一枚[U]标记。每回合限一次，你可以消耗X（至多4）枚[U]视为使用牌名字数为X的非装备牌并增加等量体力上限。你的体力上限达到10时修改武将牌为【U-奥尔加玛丽】"],
    summon: ["唤剑", "你使用[杀]指定目标时可令目标视为对自己使用[杀]。一名角色对自己造成伤害后本回合不可响应你的牌。"],
    paradise: ["极乐", "锁定技，你攻击范围外的角色不可指定你为牌的目标。"],
    pulse: ["脉动", "你的回合开始时需令一名其他角色，若双方至少一人对应区域有牌，选择与你交换①装备区的牌②手牌。然后若对应区域牌数大于你，其将对应区域牌依次当做随机伤害牌对自己使用直到数量与你相同。"],
    equal: ["墨录", "你使用或成为锦囊牌目标时，可调整其中一个目标/使用者手牌与体力值与使用者/其中一个目标相同。"],
    grotto: ["洞天", "你一次性失去或获得至少两张牌之后，可视为对一名与你手牌数相同角色使用获得/失去量次的随机锦囊牌。"],
    adapt: ["观玄", "你响应牌时可使用或打出至少2张同名牌响应，令你使用的下一张牌获得等量随机应变效果。"],
    seal: ["符蛊", "出牌阶段限一次，你可摸一张牌，声明并记录一个基本或普通锦囊牌名，扣置并交给任意角色各一张牌，其可在需要时①将此牌当声明牌使用或打出②重铸此牌。扣置牌进入弃牌堆时失去者展示之。"],
    grudge: ["法怨", "锁定技，一张牌被展示时，若与你记录过的牌名相同或为红桃，你可摸一张牌扣置一张牌，否则展示者失去一点体力，若为你则需清除一个记录。你可将扣置牌当任意记录牌名使用或打出。"],
    dream: ["浮生若梦", "游戏开始时你将牌堆顶八张牌暗置于武将牌上称为【水】，令全场获得技能【扶摇】：每轮限一次，当你需要时，你可将一张牌当做任意基本或普通锦囊牌对单目标使用，或当做【闪】或【无懈可击】响应。你的体力上限不小于明置[水]数。一张【水】牌名以转化或虚拟牌形式被使用时，你明置之。每回合每种牌名限X次（【水】中此牌名明置牌数），一张牌对/被你或响应你使用时，你可令其对一个目标:额外结算一次或无效。"],
    wind: ["扶摇", "每轮限一次，当你需要时，你可将一张牌当做任意基本或普通锦囊牌对单目标使用，或当做【闪】或【无懈可击】响应"],
    tears: ["碧海潮生", "一名角色受到/使用【水】同名牌造成一点伤害时，其摸一张牌将一张牌置于武将牌上称为【泪】。拥有【泪】的其他角色无法恢复体力，造成体流或伤害改为1。【泪】变动后不小于其体力上限时，其需选择①弃置所有【泪】，交给沧岚一点体力上限。②令沧岚获得你所有【泪】。"],
    luo: ["洛水惊鸿", "你明置【水】获得【泪】时获得一点护盾。出牌阶段开始时，你可失去一点体力上限令一名角色获得[不屈]并将体力上限调整至与你相同，其不可响应你的牌，受到你的伤害改为【绝毁伤害】。"],
    tide: ["浩露倾天", "出牌阶段限一次，你可弃置任意张明置【水】令一名角色获得等量【泪】并受到你的等量伤害。若其未因此死亡，你将牌堆顶等量牌暗置【水】中。"],
    petal: ["末那识·十六夜残花", "每回合限一次，你使用牌时可令之不可被响应，然后选择一个目标令其进行一次[兽之七冠]判定。"],
    eye: ["唯识·直死之魔眼", "每回合限一次，一名角色判定生效时可令其选择一项①失去一个技能回复所有体力②失去所有体力获得场上其他角色一个技能。"],
    border: ["无垢识·空之境界", "限定技，你的回合开始时，可将场上与牌堆，弃牌堆所有延时锦囊置于任意角色武将牌上（每名角色至少一张）。你对这些角色使用牌时，其对自己使用武将牌上的延时锦囊。"],
    nine: ["九陨", "锁定技，每轮开始时你体力上限/体力值/出杀数/摸牌数/护甲值/攻击距离/防御距离/使用牌造成的伤害/手牌上限+1。你的回合开始时将一项置零并删除，然后可对一名角色造成减少量的伤害，期间其无法恢复体力。"],
    transform: ["煞变", "每名角色的回合开始时，你记录一项牌堆或弃牌堆中未记录的非装备牌名。每回合限[1]次，你可将任意一张牌当任意已记录牌名的牌使用或打出，击杀角色后[]内数字+1。"],
    sky: ["破天", "你使用非转化牌不可被响应。你使用牌造成伤害时获得总伤害数的护盾(上限5点，溢出值改为摸溢出量的牌）；未造成伤害，你下次造成的伤害+1。"],
    jingubang: ["金箍棒", "你的多目标牌可改为对单目标结算等量次，单目标牌可额外选择一个目标，此武器离开你装备区时改为进入手牌。"],
    sage: ["大圣", "牌堆或弃牌堆没有未记录非装备牌名时，你使用【酒】无次数限制，使用【杀】无距离限制。"],
    together: ["偕行", "游戏开始时，你将牌堆顶三张牌置于武将牌上，所有角色每轮使用的第一张牌只能视为这些牌中的首张。你的回合开始时可用手牌任意替换之。你濒死时，获得其中一张并将体力回复至1。"],
    winter: ["隆冬", "你使用牌若结算不为底牌，视为使用所有底牌。你被使用转化/虚拟牌时，摸一张牌并可无任何限制使用一张牌。"],
};
export const skyYang="你使用非转化牌不可被响应。你使用牌结算后，若造成伤害，你获得1点护甲（至多5点），摸伤害数-1张牌。若未造成伤害，你下次造成的伤害+1。";
const extra = {
    // 实际挂到角色身上的计数、后续结算只留日志名，不能再次列出主技能全文。
    equal_count:"墨录", grotto_count:"洞天", border_use:"空之境界",
    jingubang_start:"金箍棒", jingubang_return:"金箍棒",
    nuo:"诺", auto:"托管", last:"辩阴", silence:"无量", azure:"苍", scarlet:"赫", purple:"茈", azure_mark:"苍", approach:"下限", far:"下限",
    river_boost:"潇湘", selfhit:"唤剑", cover:"扣置", machine:"助械", kills:"煞变", changes:"煞变", delay:"空之境界", drop:"泪", bound:"洛水惊鸿", scorch:"九陨",
};
const aliases = {
    jingubang_skill:"jingubang",
    as_sha:"swap", as_shan:"swap", summon_ban:"summon", summon_track:"summon", violet_hit:"violet", red_path:"red", red_cap:"red", colors:"reverse",
    octet_armor:"octet", return_buff:"return", motor:"craft", rust:"craft", adapt_save:"adapt", adapt_fire:"adapt",
    u_gain:"u", u_change:"u", change:"transform", nine_caps:"nine", nine_stats:"nine", nine_last:"nine", reflect:"dream", floor:"dream", tear_limit:"tears",
    first:"together", reorder:"together", rescue:"together", round_reset:"together", trace:"seal", uncover:"seal",
};
// 在加载武将包时才生成原生词条。卡面原文和离线图鉴仍可直接读 rules。
// 单独的词条类型保留【】、[] 或无括号的原样，也不把同名标记加入全局规则列表。
export function createLinks(lib,get) {
    const tips=lib.poptip;
    if(!tips?.addType)return {
        learned:s=>get.translation(s),
        summon:"【唤剑】", markU:"【U】"
    };
    const cache=new Map();
    const type=tips.addType("syjs");
    function link(key,label,info,dialog){
        const id="syjs_link_"+key;
        if(cache.has(id))return cache.get(id);
        tips.add({id,type,name:label,info,dialog(popup){
            popup.classList.add("syjs-tip");
            if(dialog)return dialog(popup);
            popup._place_text=popup.add('<div class="text">'+info+'</div>');
            return popup;
        }});
        // 选将提示挂载前也要能读到原文，挂载后由本体填入同一段文字。
        const html='<noname-poptip poptip="'+id+'">'+label+'</noname-poptip>';
        cache.set(id,html);
        return html;
    }
    function openSkill(key,label,id,name,body){
        return link(key,label,body,dialog=>{
            dialog.add('<div class="text center">【'+name+'】</div>');
            dialog._place_text=dialog.add('<div class="text">'+(lib.translate[id+"_info"]||body)+'</div>');
            return dialog;
        });
    }
    function skill(key,label="【"+definitions[key][0]+"】"){
        const [name,body]=definitions[key];
        return openSkill(key,label,"syjs_"+key,name,body);
    }
    // 按牌的内部名打开本体卡牌详情，避免同名牌混用。
    function cardLink(key,label,id,note=""){
        return link(key,label,note,dialog=>{
            if(note)dialog.add('<div class="text">'+note+'</div>');
            const showCard=tips.createDialog.get("cardDialog");
            if(showCard && lib.card[id]){
                showCard(dialog,id);
                // nodeintro 会改写弹窗 id，还原后才能沿用朔夜的词条层级。
                dialog.id="poptip";
            }else dialog.add('<div class="text">'+(lib.translate[id+"_info"]||label)+'</div>');
            return dialog;
        });
    }
    const water="【浮生若梦】置于武将牌上的牌。同名转化牌或虚拟牌被使用时，明置所有同名【水】，本次只获得1点护甲。从下一张同名牌起才可用新明置的【水】追加结算或令其无效。";
    const armor=lib.translate.rule_hujia_info||"每点护甲可抵挡1点伤害，不影响手牌上限。";
    const blue=link("blue","[苍]","魏·旧五条悟用【苍】放在角色身上的标记。发动【赫】时，逆时针路径上有标记的角色同时引爆，每枚造成2点伤害，随后移去标记。五条悟本人因此至多受1点伤害，上下家各受他原本的引爆伤害。");
    const trust=skill("trust"), block=skill("block"), unyield=skill("unyield","[不屈]");
    const markInfo="【兽终】的标记。消耗的枚数等于所选牌的牌名字数，至多4枚。变身后，剩余标记交由【终极】使用。";
    const tokens={
        "【辩阴】":trust,
        "【难出】":block,
        "【诺】":link("nuo","【诺】","诺鸡发动【离鸡】后的名字。性别改为女，保留最后随机获得的技能，失去"+trust+"，获得"+block+"。"),
        "【是】":link("yes","【是】","选择接受【辩阴】的托管。你摸一张牌，由系统代为操作至当前回合结束，期间不能手动取消。只有你会被托管。"),
        "【法怨】":skill("grudge"),
        "【扶摇】":skill("wind"),
        "[不屈]":unyield,
        "[U]":link("u","[U]",markInfo),
        "[水淹七军]":cardLink("flood","[水淹七军]","shuoye_lx_shuiyan"),
        "[兽之七冠]":cardLink("crown","[兽之七冠]","shuoye_shouzhizhiguan","【末那识·十六夜残花】只进行一次即时判定，不摸牌，也不把牌置入判定区。"),
        "[获得/交给]":link("direction","[获得/交给]","五条悟选择统一的收牌或给牌方向。每人从手牌和装备区中随机转移一张。给牌不足时，随机选出等量收牌人。"),
        "[苍]":link("azure","[苍]","群·旧五条悟发动【反转】时，所选角色收到的牌获得此标记。兼有[赫]的牌成为[茈]。标记在牌进入弃牌堆时清除。"),
        "[赫]":link("scarlet","[赫]","群·旧五条悟发动【反转】时，所选角色给出的牌获得此标记。兼有[苍]的牌成为[茈]。标记在牌进入弃牌堆时清除。"),
        "[茈]":link("violet","[茈]","同时带有[苍]和[赫]的牌。按使用前的[茈]数加1确定需要的闪数和伤害翻倍次数。例如有两张[茈]时使用其中一张，需3张闪，基础1点伤害翻至8点。"),
        "【水】":link("water","【水】",water),
        "[水]":link("square_water","[水]",water),
        "【泪】":link("tears","【泪】","由【碧海潮生】或【浩露倾天】置于武将牌上的牌。除沧岚外，持有者不能回复体力，对其他角色造成伤害或令其失去体力时至多为1点。"),
        "【绝毁伤害】":link("absolute","【绝毁伤害】","无法被免疫、转移或减少。按朔夜的绝毁规则，结算后体力低于0的角色死亡。体力恰为0时仍可依靠"+unyield+"存活。"),
        "护甲":link("armor","护甲",armor),
        "护盾":link("shield","护盾",armor),
        "重铸":link("recast","重铸","将指定的牌置入弃牌堆，然后摸等量的牌。"),
        "扣置牌":link("sealed","扣置牌","【符蛊】扣置的牌计入手牌数。收牌人看不到原牌，可按声明的牌名使用、打出或重铸。进入弃牌堆时展示原牌。"),
        "应变效果":link("adapt","应变效果","【观玄】按响应所用的牌数，为下一张牌随机选取不同且适用的应变效果，例如摸牌、增伤或增减目标。无需满足应变条件。"),
        "底牌":link("original","底牌","本次用牌所用的实体牌。转化结果与实体牌不同时，结算后另视为依次使用各张底牌，不移动原来的实体牌。能使用的必须重新选择合法目标使用，不能使用的跳过。"),
    };
    function describe(key,text){
        return text.replace(/【[^【】：]+】|\[[^\]]+\]|护甲|护盾|重铸|扣置牌|应变效果|底牌/g,s=>
            s==="[苍]"&&(key==="blue"||key==="red") ? blue : tokens[s]||s);
    }
    // 【辩阴】会随机获得技能，同一项在本机只注册一次。
    function learned(id){
        const name=get.plainText(get.translation(id)), info=lib.translate[id+"_info"];
        if(!info)return name;
        return openSkill("learned_"+encodeURIComponent(id),name,id,name,info);
    }
    return {describe,learned,summon:skill("summon"),markU:link("mark_u","【U】",markInfo)};
}
const definitions={
    ...rules,
    playseal:["用符","直接点选有声明的扣置牌，即可按牌背上的牌名使用或打出。拥有【法怨】时，也可通过此技能改用自己记录的任一牌名。"],
    reseal:["重铸","出牌阶段，你可重铸一张扣置牌。"],
    unyield:["不屈","当你的体力值低于1时，每差1点翻开一张牌置于武将牌上。若这些牌的点数各不相同，你不会进入濒死状态。回复体力时移去对应数量的牌。"],
};
export function translations(describe=(_,text)=>text){
    const entries = {};
    for (const [id, [name, desc]] of Object.entries(definitions)) {
        entries["syjs_"+id]=name;
        entries["syjs_"+id+"_info"]=describe(id,desc);
    }
    for (const [id,name] of Object.entries(extra)) entries["syjs_"+id]=name;
    for (const [id,source] of Object.entries(aliases)){
        entries["syjs_"+id]=rules[source][0];
        entries["syjs_"+id+"_info"]=entries["syjs_"+source+"_info"];
    }
    Object.assign(entries,{
        syjs_cover_info:describe("cover","此牌已被扣置。可按声明牌名使用、打出或重铸，进入弃牌堆时展示原牌。"),syjs_cover_bg:"符",
        syjs_as_sha:"拥君·杀",syjs_as_shan:"拥君·闪",syjs_yin_bg:"念",syjs_azure_mark_bg:"苍",
        syjs_before_bg:"前",syjs_adapt_fire_bg:"玄",syjs_sky_bg:"破",syjs_transform_bg:"变",syjs_together_bg:"偕",syjs_dream_bg:"水",
        syjs_delay_bg:"境",syjs_drop_bg:"泪",syjs_morph_bg:"离",syjs_nine_bg:"陨",syjs_seal_bg:"符",syjs_genius_bg:"才",
    });
    // 原版武将详情与技能简称缺少 _ab 时只取前两字。等别名覆盖完再取全名，
    // 让「拥君·杀」与「拥君·闪」也能区分，保留水、境等独立的 _bg 标记。
    for (const [id,name] of Object.entries(entries)) {
        if (name.length>2 && !id.endsWith("_info") && !id.endsWith("_bg")) entries[id+"_ab"]=name;
    }
    return entries;
}
