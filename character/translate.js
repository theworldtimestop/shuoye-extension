import { get } from "noname";
const translates = {
    // =====【尼禄】所多玛之兽 =====
//#noname-kit-begin translate:shuoye_nilu
    shuoye_nilu: "尼禄",
//#noname-kit-end translate:shuoye_nilu
    // 【时罪】应变效果的卡片标记（文案与官方应变牌包一致；应变牌包未启用时本包自行结算）
    "shuoye_ht_yb_add_tag": "应变·目标+1",
    "shuoye_ht_yb_remove_tag": "应变·目标-1",
    "shuoye_ht_yb_damage_tag": "应变·伤害+1",
    "shuoye_ht_yb_draw_tag": "应变·摸一张牌",
    "shuoye_ht_yb_gain_tag": "应变·获得响应的牌",
    "shuoye_ht_yb_hit_tag": "应变·不可被响应",
    "shuoye_ht_yb_all_tag": "应变·执行所有选项",
    // 应变牌包未启用时的卡片标记兜底文案（包内已有相同文案，后加载者覆盖，内容一致）
    "yingbian_force_tag": "应变",
    "yingbian_add_tag": "(目标+)",
    "yingbian_remove_tag": "(目标-)",
    "yingbian_damage_tag": "(伤害+)",
    "yingbian_draw_tag": "(摸牌)",
    "yingbian_gain_tag": "(反甲)",
    "yingbian_hit_tag": "(强命)",
    "yingbian_all_tag": "(双项)",
//#noname-kit-begin translate:shuoye_huangjinzhibei
    shuoye_huangjinzhibei: `<span class="shs-gold" style="color:#AA0000;-webkit-text-stroke:0.4px #E8C25A;text-shadow:0 0 3px rgba(232,194,90,.8),0 0 9px rgba(150,20,20,.55);font-weight:700;">黄金之杯</span>`,
    shuoye_huangjinzhibei_info: "锁定技，游戏开始时，你从游戏外获得666张点数为6的【影】置入黄金之杯。你的回合仅有判定、出牌和弃牌阶段。出牌阶段开始时，你从黄金之杯获得6张牌；你的摸牌与判定牌改为从黄金之杯取等量牌。这些牌进入弃牌堆时销毁。黄金之杯归零时，你死亡。",
//#noname-kit-end translate:shuoye_huangjinzhibei
//#noname-kit-begin translate:shuoye_shouzhishuzi
    shuoye_shouzhishuzi: `<span class="shs-gold" style="color:#AA0000;-webkit-text-stroke:0.4px #E8C25A;text-shadow:0 0 3px rgba(232,194,90,.8),0 0 9px rgba(150,20,20,.55);font-weight:700;">兽之数字</span>`,
    shuoye_shouzhishuzi_info: "游戏开始时，你从中选择六种记录。本局游戏你可将两张手牌当做其中你本回合尚未使用过的一种牌名使用或打出。",
//#noname-kit-end translate:shuoye_shouzhishuzi
//#noname-kit-begin translate:shuoye_huangjinjuchang
    shuoye_huangjinjuchang: `<span class="shs-gold" style="color:#B00000;-webkit-text-stroke:0.25px #D4AF37;text-shadow:0 0 2px rgba(212,175,55,.65),0 0 5px rgba(160,0,0,.75),0 0 10px rgba(90,0,0,.5);font-weight:700;">怀抱溶解的黄金剧场</span>`,
    shuoye_huangjinjuchang_info: "锁定技。每名角色的回合结束时，若其判定区没有【兽之七冠】，黄金之杯将一张【影】当做【兽之七冠】对其使用。判定区有【兽之七冠】的角色不能使用或打出与其点数不同的牌。",
//#noname-kit-end translate:shuoye_huangjinjuchang
//#noname-kit-begin translate:shuoye_nilu_debug
    shuoye_nilu_debug: "调试",
    shuoye_nilu_debug_info: "黄金之杯调试：调整黄金之杯的剩余牌数。",
//#noname-kit-end translate:shuoye_nilu_debug
//#noname-kit-begin translate:shuoye_shouzhizhiguan
    shuoye_shouzhizhiguan: "兽之七冠",
    shuoye_shouzhizhiguan_info: "延时锦囊。出牌阶段对其他角色使用。目标摸一张牌（若其离开游戏或处于修整状态，则先令其回归），然后将兽冠置入其判定区。目标于判定阶段进行判定：若判定牌点数为3的倍数，其获得判定牌；否则受到1点火焰伤害。",
//#noname-kit-end translate:shuoye_shouzhizhiguan
    // =====【李信】一念神魔 =====
//#noname-kit-begin translate:shuoye_lixin
    shuoye_lixin: "李信",
//#noname-kit-end translate:shuoye_lixin
//#noname-kit-begin translate:shuoye_lx_guang
    shuoye_lx_guang: "光明神·李信",
//#noname-kit-end translate:shuoye_lx_guang
//#noname-kit-begin translate:shuoye_lx_guang_prefix
    shuoye_lx_guang_prefix: "光明神·",
//#noname-kit-end translate:shuoye_lx_guang_prefix
//#noname-kit-begin translate:shuoye_lx_an
    shuoye_lx_an: "弑杀神·李信",
//#noname-kit-end translate:shuoye_lx_an
//#noname-kit-begin translate:shuoye_lx_an_prefix
    shuoye_lx_an_prefix: "弑杀神·",
//#noname-kit-end translate:shuoye_lx_an_prefix

//#noname-kit-begin translate:shuoye_lx_xiwang
    shuoye_lx_xiwang: "希望",
    shuoye_lx_xiwang_info: "瞬发技，每轮限一次，你可与一名角色各弃任意张牌，然后均摸牌至你手牌上限。若弃置牌数＜摸牌数，你可以使用一张牌。",
//#noname-kit-end translate:shuoye_lx_xiwang
//#noname-kit-begin translate:shuoye_lx_liehua
    shuoye_lx_liehua: "烈华",
    shuoye_lx_liehua_info: "每回合限一次，你于回合外使用或打出牌后，你可观看当回合角色手牌，获得其中任意张牌名相同的牌（至少2），然后对其造成等量火焰伤害。",
//#noname-kit-end translate:shuoye_lx_liehua
//#noname-kit-begin translate:shuoye_lx_guangyi
    shuoye_lx_guangyi: "光翼",
    shuoye_lx_guangyi_info: "出牌阶段，你可以依次选择一张【杀】和一张【闪】，将其当做一张【水淹七军】使用。每回合限一次，一名角色手牌数归零或等于体力上限后，你可以使用一张牌然后手牌上限+1。",
//#noname-kit-end translate:shuoye_lx_guangyi
    // 内部技名称与主技能区分开：同名会让引擎把主技能显示成「光翼（李信）」
//#noname-kit-begin translate:shuoye_lx_guangyi_count
    shuoye_lx_guangyi_count: "光翼·计数",
//#noname-kit-end translate:shuoye_lx_guangyi_count
//#noname-kit-begin translate:shuoye_lx_guangyi_mod
    shuoye_lx_guangyi_mod: "光翼·上限",
//#noname-kit-end translate:shuoye_lx_guangyi_mod
//#noname-kit-begin translate:shuoye_lx_wuwei
    shuoye_lx_wuwei: "无畏",
    shuoye_lx_wuwei_info: "你造成或受到伤害后若你体力不满，摸两张牌，然后若手牌数大于体力上限需弃置至体力值并回复一点体力。",
//#noname-kit-end translate:shuoye_lx_wuwei
//#noname-kit-begin translate:shuoye_lx_silie
    shuoye_lx_silie: "撕裂",
    shuoye_lx_silie_info: "你使用牌指定其他目标后若你体力值大于1，可失去一点体力，将其手牌中一张同名牌无视防具，不可响应的对其使用，若无同名牌则令其重铸一张牌。",
//#noname-kit-end translate:shuoye_lx_silie
//#noname-kit-begin translate:shuoye_lx_anye
    shuoye_lx_anye: "暗影",
    shuoye_lx_anye_info: "锁定技，你体力减少后体力上限+X，（X为本回合此技能触发次数）然后减少1点体力上限令你对其他角色使用的下一张牌无次数限制且不可响应（可叠加）。此回合结束时，你恢复一点体力摸一张牌，然后体力上限-X（最多扣至1）。",
//#noname-kit-end translate:shuoye_lx_anye
//#noname-kit-begin translate:shuoye_lx_anye_buff
    shuoye_lx_anye_buff: "暗影·蓄势",
    shuoye_lx_anye_buff_info: "锁定技，你对其他角色使用的下一张牌无次数限制且不可响应（可叠加）。",
//#noname-kit-end translate:shuoye_lx_anye_buff
//#noname-kit-begin translate:shuoye_lx_huiren
    shuoye_lx_huiren: "灰刃",
    shuoye_lx_huiren_info: "出牌阶段，若本回合未有其他人体力值减少过，你可视为使用一张[决斗]然后摸一张牌，此牌不计入手牌上限，然后你可选择与上次不同一项：①摸一张牌②本回合造成伤害+1。",
//#noname-kit-end translate:shuoye_lx_huiren
//#noname-kit-begin translate:shuoye_lx_huiren_nolimit
    shuoye_lx_huiren_nolimit: "灰刃·不占上限",
    shuoye_lx_huiren_nolimit_info: "因【灰刃】摸到的牌只要在你的手牌中，就不计入你的手牌上限。",
//#noname-kit-end translate:shuoye_lx_huiren_nolimit
//#noname-kit-begin translate:shuoye_lx_huiren_dmg
    shuoye_lx_huiren_dmg: "灰刃·增伤",
    shuoye_lx_huiren_dmg_info: "本回合你造成的伤害+X。",
//#noname-kit-end translate:shuoye_lx_huiren_dmg
//#noname-kit-begin translate:shuoye_lx_yinian
    shuoye_lx_yinian: "一念",
    shuoye_lx_yinian_info: '<a class="shj-taiji-link" onclick="javascript:window.lsxTaijiIntro();">太极技</a>，0/7，你于摸牌/造成或受到伤害后增加阳/阴计数。极：体力上限+1。阳：调整体力与手牌数至上限，然后修改武将牌为[光明神·李信]。阴：体力值-1，摸牌至全场唯一最多，修改武将牌为[弑杀神·李信]。调和：选择任意形态进入，然后获得技能【神魔】。',
//#noname-kit-end translate:shuoye_lx_yinian
//#noname-kit-begin translate:shuoye_lx_yinian_yang
    shuoye_lx_yinian_yang: "一念·阳",
//#noname-kit-end translate:shuoye_lx_yinian_yang
//#noname-kit-begin translate:shuoye_lx_yinian_yin
    shuoye_lx_yinian_yin: "一念·阴",
//#noname-kit-end translate:shuoye_lx_yinian_yin
//#noname-kit-begin translate:shuoye_lx_yinian_end
    shuoye_lx_yinian_end: "一念·结算",
//#noname-kit-end translate:shuoye_lx_yinian_end
//#noname-kit-begin translate:shuoye_lx_shenmo
    shuoye_lx_shenmo: "神魔",
    shuoye_lx_shenmo_info: "回合结束时，若你任意进度条满，你可全部消耗之并切换形态。",
//#noname-kit-end translate:shuoye_lx_shenmo
//#noname-kit-begin translate:shuoye_lx_kill_line
    shuoye_lx_kill_line: "击杀",
//#noname-kit-end translate:shuoye_lx_kill_line
//#noname-kit-begin translate:shuoye_lx_shuiyan
    shuoye_lx_shuiyan: "水淹七军",
    shuoye_lx_shuiyan_info: "出牌阶段，对一至两名其他角色使用。第一个目标受到1点雷电伤害，然后弃置一张牌；第二个目标受到1点雷电伤害，然后摸一张牌。",
//#noname-kit-end translate:shuoye_lx_shuiyan
//#noname-kit-begin translate:shuoye_nutaocanglan
    shuoye_nutaocanglan: "怒涛沧岚",
//#noname-kit-end translate:shuoye_nutaocanglan
//#noname-kit-begin translate:shuoye_canghai
    shuoye_canghai: "沧海",
    shuoye_canghai_info: "出牌阶段限一次：若你的体力值不满且手牌数不小于X（X为你的已损体力值），你可以弃置X张手牌，将体力回复至满值，然后获得X点护甲。你拥有护甲时，摸牌数、出【杀】的次数上限与手牌上限均+X+1（X为你的已损体力值）。",
//#noname-kit-end translate:shuoye_canghai
//#noname-kit-begin translate:shuoye_yongshi
    shuoye_yongshi: "永蚀",
    shuoye_yongshi_info: "当你对一名角色使用牌时，若你的体力值大于1，你可以失去1点体力，令此牌不可被响应。",
//#noname-kit-end translate:shuoye_yongshi
//#noname-kit-begin translate:shuoye_qingtian
    shuoye_qingtian: "倾天",
    shuoye_qingtian_info: "当你造成伤害后，你可以失去1点护甲，令受到此伤害的角色失去1点体力。",
//#noname-kit-end translate:shuoye_qingtian
//#noname-kit-begin translate:shuoye_mou_nutaocanglan
    shuoye_mou_nutaocanglan: "谋怒涛沧岚",
//#noname-kit-end translate:shuoye_mou_nutaocanglan
//#noname-kit-begin translate:shuoye_shi_nutaocanglan
    shuoye_shi_nutaocanglan: "势怒涛沧岚",
    // 名字前缀「势」用本体兵势包的同款拆字规则，再在 main/precontent.js 里换成蓝色流光（仅本武将）
    shuoye_shi_nutaocanglan_prefix: "势",
//#noname-kit-end translate:shuoye_shi_nutaocanglan
//#noname-kit-begin translate:shuoye_mou_luozhu
    shuoye_mou_luozhu: "洛渚",
    shuoye_mou_luozhu_info:
        "游戏开始时你将随机八张伤害牌暗置于武将牌上称为[水]。你使用暗置[水]同名牌造成伤害时获得一点护甲明置其中一张。你的攻击距离，出杀数+X（明置水数）",
//#noname-kit-end translate:shuoye_mou_luozhu
//#noname-kit-begin translate:shuoye_mou_luozhu_init
    shuoye_mou_luozhu_init: "洛渚",
//#noname-kit-end translate:shuoye_mou_luozhu_init
//#noname-kit-begin translate:shuoye_mou_xieyu
    shuoye_mou_xieyu: "澥宇",
    shuoye_mou_xieyu_info:
        "你可将明置[水]如手牌般使用或打出，然后摸一张牌并暗置一张牌于[水]中（若所有水均已明置则明置）。",
//#noname-kit-end translate:shuoye_mou_xieyu
//#noname-kit-begin translate:shuoye_mou_shuiyue
    shuoye_mou_shuiyue: "水月",
    shuoye_mou_shuiyue_info:
        "一名角色受到明置[水]同名牌伤害后将一张牌置于武将牌上称为[泪]。[泪]达到其体力上限后需选择一项①弃置[泪]并交给你一点体力上限②交给你所有[泪]",
//#noname-kit-end translate:shuoye_mou_shuiyue
//#noname-kit-begin translate:shuoye_mou_leimark
    shuoye_mou_leimark: "泪",
    shuoye_mou_leimark_bg: "泪",
//#noname-kit-end translate:shuoye_mou_leimark
//#noname-kit-begin translate:shuoye_shi_shui
    // 【水】同时是标记名（武将牌上显示「水」）与牌的 gaintag 名
    shuoye_shi_shui: "水",
    shuoye_shi_shui_bg: "水",
//#noname-kit-end translate:shuoye_shi_shui
//#noname-kit-begin translate:shuoye_mou_haolu
    shuoye_mou_haolu: "浩露",
    // 【水杀】用 get.poptip 做成可点词条（渲染时解析，不依赖 lib.card 此时是否已注册）
    // 【水杀】是 rule 型词条（不是独立牌名），不会自带【】，所以保留原文的 [] 外壳
    shuoye_mou_haolu_info: `限定技，你可弃置所有明置[水]，对一名角色使用等量次[${get.poptip("shuoye_water_sha")}]`,
//#noname-kit-end translate:shuoye_mou_haolu
//#noname-kit-begin translate:shuoye_water_sha_heal
    shuoye_water_sha_heal: "水杀",
    shuoye_water_sha_heal_info:
        "水属性的【杀】造成伤害时，你可以将此伤害改为令受到伤害的角色回复1点体力。",
//#noname-kit-end translate:shuoye_water_sha_heal
//#noname-kit-begin translate:shuoye_mou_luozhu_bg
    shuoye_mou_luozhu_bg: "水",
//#noname-kit-end translate:shuoye_mou_luozhu_bg
//#noname-kit-begin translate:shuoye_huoguang
    shuoye_huoguang: "霍光",
//#noname-kit-end translate:shuoye_huoguang
//#noname-kit-begin translate:shuoyekuangren
    shuoyekuangren: "狂刃",
    shuoyekuangren_info: "你令一名角色死亡时记录此次伤害X。你下一次对其他角色使用牌前观看目标手牌，将其中至多X张置于牌堆顶，令其从牌堆底获得等量牌。",
//#noname-kit-end translate:shuoyekuangren
//#noname-kit-begin translate:shuoyejitao
    shuoyejitao: "击涛",
    shuoyejitao_info: "锁定技，你的伤害牌均视为兵临城下。结算后重铸至少1张牌。若你手牌类别数未因此改变，则下一张伤害牌造成的伤害+1且于结算后获得目标一张牌。否则本回合无法使用伤害牌。",
//#noname-kit-end translate:shuoyejitao

//#noname-kit-begin translate:shuoye_wuxinchan
    shuoye_wuxinchan: "武心婵",
//#noname-kit-end translate:shuoye_wuxinchan
//#noname-kit-begin translate:shuoyecangyin
    shuoyecangyin: "沧吟",
    shuoyecangyin_info: `每轮开始时，你若无${get.poptip("shuoyelonglin")}获得之，然后若你武将牌上【鳞】<3，你从牌堆将与已有【鳞】不同类型的牌依次置于武将牌上称为【鳞】。你失去所有【鳞】时发动${get.poptip("shouyelongxiao")}，然后移除此效果。`,
//#noname-kit-end translate:shuoyecangyin
//#noname-kit-begin translate:shuoyelonglin
    shuoyelonglin: "珑鳞",
    shuoyelonglin_info: "你拥有对应【鳞】时，触发如下效果后获得之。造成/受到基本牌的伤害，令其+1/-1。因锦囊牌获得/失去牌，摸一张牌。使用装备牌，废除一名角色一个装备栏或判定区。",
//#noname-kit-end translate:shuoyelonglin
//#noname-kit-begin translate:shouyelongxiao
    shouyelongxiao: "珑啸",
    shouyelongxiao_info: `令一名角色恢复所有装备栏和判定区，发动一次${get.poptip("shuoyecangyin")}。直到其下回合结束，其使用手牌后视为使用一张【鳞】，失去【鳞】后从牌堆补充之。`,
//#noname-kit-end translate:shouyelongxiao

//#noname-kit-begin translate:shuoye_weiyue
    shuoye_weiyue: "卫岳",
//#noname-kit-end translate:shuoye_weiyue
//#noname-kit-begin translate:shuoyexiaoxiang
    shuoyexiaoxiang: "潇湘",
    shuoyexiaoxiang_info: "一名角色于其回合内首次使用牌为伤害类（若为你则改为前两次），你获得一点护甲(至多5)，否则你摸一张牌。未出牌则回合结束同时触发。然后可令其执行第X项（X为你护甲数-1）" + [
        "①不计入次数",
        "②卫岳增加/减少一点护甲重置此技能",
        "③额外结算X次",
        "④消耗2点护甲，选择①②③中的一个效果执行",
    ].map(i => `<br>${i}`).join(""),
//#noname-kit-end translate:shuoyexiaoxiang

//#noname-kit-begin translate:shuoye_wujishengwu
    shuoye_wujishengwu: "无极圣武",
//#noname-kit-end translate:shuoye_wujishengwu
//#noname-kit-begin translate:shuoyeyingyao
    shuoyeyingyao: "英耀",
    shuoyeyingyao_info: "锁定技，游戏开始时，你重新分配手牌数，体力上限，体力值。你摸牌数、出【杀】次数+X/3（X为分配的极差，向下取整）。",
//#noname-kit-end translate:shuoyeyingyao
//#noname-kit-begin translate:shuoyewuzhu
    shuoyewuzhu: "武诛",
    shuoyewuzhu_info: "一名角色体力上限低于你，每轮首次对你的伤害-1；体力值高于你，每轮首次受到你的伤害+1。",
//#noname-kit-end translate:shuoyewuzhu
//#noname-kit-begin translate:shuoyeweiqie
    shuoyeweiqie: "威怯",
    shuoyeweiqie_info: "锁定技，你使用牌若未生效或被抵消，可令一名角色一个技能失效一回合。",
//#noname-kit-end translate:shuoyeweiqie
//#noname-kit-begin translate:shuoyetuoshi
    shuoyetuoshi: "拓世",
    shuoyetuoshi_info: `持恒技，每轮限一次，出牌阶段或被使用牌后，你可令一名角色受到无来源【决斗】（防止你因此受到的伤害），目标的所有手牌本回合均视为【杀】。若目标处于${get.poptip("shuoyeweiqie")}则其无法响应且伤害+X。`,
//#noname-kit-end translate:shuoyetuoshi

//#noname-kit-begin translate:shuoye_zhenshiqiaotelude
    shuoye_zhenshiqiaotelude: "镇世·乔特鲁德",
//#noname-kit-end translate:shuoye_zhenshiqiaotelude
//#noname-kit-begin translate:shuoyejinxuan
    shuoyejinxuan: "金玄",
    shuoyejinxuan_info: "游戏开始时，你将副将[金祖之龍][玄源之龍]置于武将牌上。你每有一张副将，出牌阶段出杀数，摸牌数，造成的伤害+1。你进入濒死时可消耗一张副将回复体力至两点。你对一名角色造成伤害或令其失去体力后若其体力值不大于二，可消耗一张副将令其体力上限-2。消耗副将后你增加两点体力上限。",
//#noname-kit-end translate:shuoyejinxuan
//#noname-kit-begin translate:shuoyekuangyan
    shuoyekuangyan: "狂宴",
    shuoyekuangyan_info: "限定技，出牌阶段，你可移除自身护甲，令体力与手牌数等于体力上限，然后令一名角色失去你回复量+消耗护甲量体力，弃置你摸牌数牌。你下一次受到伤害时免疫之，并对来源造成原先你受到的伤害。",
//#noname-kit-end translate:shuoyekuangyan
//#noname-kit-begin translate:shuoyehuanghe
    shuoyehuanghe: "荒合",
    shuoyehuanghe_info: `锁定技，你每轮首次造成或受到伤害后吸取目标或来源一点体力，溢出转为护甲。一名角色因你的技能效果死亡视为由你击杀。你击杀角色后增加一点体力上限，刷新${get.poptip("shuoyekuangyan")}。`,
//#noname-kit-end translate:shuoyehuanghe
//#noname-kit-begin translate:shuoye_jinzuzhilong
    shuoye_jinzuzhilong: "金祖之龍",
//#noname-kit-end translate:shuoye_jinzuzhilong
//#noname-kit-begin translate:shuoye_xuanyuanzhilong
    shuoye_xuanyuanzhilong: "玄源之龍",
//#noname-kit-end translate:shuoye_xuanyuanzhilong

//#noname-kit-begin translate:shuoye_miaoshitiannv
    shuoye_miaoshitiannv: "妙时天女",
//#noname-kit-end translate:shuoye_miaoshitiannv
//#noname-kit-begin translate:shuoyefushi
    shuoyefushi: "浮世",
    shuoyefushi_info: "锁定技，每轮开始时你选择获得场上其他角色的一个技能。然后若以此法获得技能数不小于三，需再选择失去一个获得的技能。",
//#noname-kit-end translate:shuoyefushi
//#noname-kit-begin translate:shuoyeweilian
    shuoyeweilian: "威怜",
    shuoyeweilian_info: `转换技，初始阳①你受到大于一的伤害后[阴]:你造成的伤害+1。可将任意牌当【酒】、【杀】使用或打出。②造成大于一伤害后[阳]:你获得牌时摸一张牌，体力上限+1，然后切换为[阴]。你每轮首次切换形态后开启一轮${get.poptip("shuoyeliangjie")}。`,
//#noname-kit-end translate:shuoyeweilian
//#noname-kit-begin translate:shuoyeliangjie
    shuoyeliangjie: "量劫",
    shuoyeliangjie_info: "你使用牌无次数限制，造成伤害后失去点体力摸一张牌。有人进入濒死时结束〖量劫〗。",
//#noname-kit-end translate:shuoyeliangjie

//#noname-kit-begin translate:shuoye_wutiaowu
    shuoye_wutiaowu: "五条悟",
//#noname-kit-end translate:shuoye_wutiaowu
//#noname-kit-begin translate:shuoyexiaxian
    shuoyexiaxian: "下限",
    shuoyexiaxian_info: "一名角色对你使用牌后本轮计算与你距离+1。",
//#noname-kit-end translate:shuoyexiaxian
//#noname-kit-begin translate:shuoyeshushi
    shuoyeshushi: "术式",
    shuoyeshushi_info: "出牌阶段限一次，你可选择一名角色并选择一项：①摸两张牌；②弃置其一张牌。背水：依次执行两项，然后你与其同时各失去1点体力。最后视为对其使用一张【火攻】。",
//#noname-kit-end translate:shuoyeshushi
//#noname-kit-begin translate:shuoyewuliang
    shuoyewuliang: "无量",
    shuoyewuliang_info: "出牌阶段限一次，你可令一名角色摸牌至体力上限，本轮内其无法使用牌且跳过弃牌阶段，直到受到伤害；该角色回合开始时，其可失去1点体力移除此效果。",
//#noname-kit-end translate:shuoyewuliang

//#noname-kit-begin translate:shuoye_ifwutiaowu
    shuoye_ifwutiaowu: "iF五条悟",
//#noname-kit-end translate:shuoye_ifwutiaowu
//#noname-kit-begin translate:shuoye_if_liuyan
    shuoye_if_liuyan: "六眼",
    shuoye_if_liuyan_info: "每回合每种花色限一次，你的牌进入弃牌堆时若你无同花色手牌，可收回之。",
//#noname-kit-end translate:shuoye_if_liuyan
    // iF 技能名：照【尼禄·怀抱溶解的黄金剧场】的做法用 span 包名字，配合 main/content.js 里注入的
    // `.skill:has(span.shs-gold){width:auto !important}`，名字不再被 70px 标签截断
//#noname-kit-begin translate:shuoye_if_canghe
    shuoye_if_canghe: `<span class="shs-gold" style="color:#1B4B9C;-webkit-text-stroke:0.3px #CFE9FF;text-shadow:0 0 3px rgba(120,200,255,.85),0 0 9px rgba(40,110,220,.55);font-weight:700;">苍/赫</span>`,
    shuoye_if_canghe_info: `出牌阶段限一次，你可将手牌中一种花色所有牌令一名角色当做任意牌对一个指定目标使用，其明置所有手牌。然后若使用者不为你且双方手牌相加后♠♣♥♦牌数相等，可发动${get.poptip("shuoye_if_xushi")}。`,
//#noname-kit-end translate:shuoye_if_canghe
//#noname-kit-begin translate:shuoye_if_wuliang
    shuoye_if_wuliang: `<span class="shs-gold" style="color:#3A2A6E;-webkit-text-stroke:0.3px #D9CCFF;text-shadow:0 0 3px rgba(160,130,255,.85),0 0 9px rgba(90,50,180,.55);font-weight:700;">无量空处</span>`,
    shuoye_if_wuliang_info: `${get.poptip("shuoye_if_domain_rule")}，其他角色使用或打出牌后失去一点体力，使用或打出牌数达到其体力上限后其弃置所有牌，然后解除领域。`,
//#noname-kit-end translate:shuoye_if_wuliang
//#noname-kit-begin translate:shuoye_if_fanzhuan
    shuoye_if_fanzhuan: `<span class="shs-gold" style="color:#8A1226;-webkit-text-stroke:0.25px #FFC9B0;text-shadow:0 0 3px rgba(255,120,90,.8),0 0 9px rgba(180,20,20,.55);font-weight:700;">反转术式</span>`,
    shuoye_if_fanzhuan_info: "你使用【桃】后可摸一张牌，或弃置一张与这张桃同花色的牌，恢复一个技能。",
//#noname-kit-end translate:shuoye_if_fanzhuan
//#noname-kit-begin translate:shuoye_if_xiangbei
    shuoye_if_xiangbei: "向北",
    shuoye_if_xiangbei_info: `觉醒技，你体力值减少前，可弃置不同花色牌各一张防止之。若防止前此次变化会令你濒死，你获得${get.poptip("shuoye_if_wuxian")}${get.poptip("shuoye_if_xushi")}`,
//#noname-kit-end translate:shuoye_if_xiangbei
//#noname-kit-begin translate:shuoye_if_wuxian
    shuoye_if_wuxian: `<span class="shs-gold" style="color:#20365E;-webkit-text-stroke:0.3px #BFE3FF;text-shadow:0 0 3px rgba(110,170,255,.8),0 0 8px rgba(30,70,150,.55);font-weight:700;">无下限</span>`,
    shuoye_if_wuxian_info: "其他角色一张牌对你生效时/你体力值减少时，你可防止之并将X+1（X为本回合技能使用次数）张不同花色牌置于武将牌上称为【界】。武将牌上花色数>3时，你分配所有【界】并失去一点体力。",
//#noname-kit-end translate:shuoye_if_wuxian
//#noname-kit-begin translate:shuoye_if_xushi
    shuoye_if_xushi: `<span class="shs-gold" style="color:#4B1E63;-webkit-text-stroke:0.25px #F0C9FF;text-shadow:0 0 3px rgba(220,130,255,.85),0 0 9px rgba(120,30,160,.55);font-weight:700;">虚式茈</span>`,
    shuoye_if_xushi_info: "出牌阶段，你可选择一名有明置牌且与你手牌花色数相等的其他角色，令你或其将你与其手牌中每种花色各一张牌当【杀】对任意名角色使用（可包括使用者）。此【杀】无视防具且不可响应，伤害基数为底牌的花色数，命中的目标同时受到伤害。",
//#noname-kit-end translate:shuoye_if_xushi
    // 【领域展开】词条：照一中杀的同款做法，用原生 poptip 链接；静态翻译即可，不依赖 lib.poptip.add
//#noname-kit-begin translate:shuoye_if_domain_rule
    shuoye_if_domain_rule: "领域展开",
    shuoye_if_domain_rule_info: "拥有此词条的技能为领域技（限定技，每局仅能成功展开一次）。<br>领域技可于出牌阶段，弃置任意张手牌发动，展开持续X个回合的领域（X为弃牌数）。<br>若展开前处于其他领域，则弃置的牌数优先抵消其他领域的剩余回合数，只有其他领域剩余回合数抵消完后，剩余的部分才能展开自己的领域。<br>也可于其他角色展开领域时发动，多名角色同时展开领域，以弃牌最多的角色的弃牌数同时抵消当前领域的剩余回合数，和其他角色的弃牌数，剩余的部分展开自己的领域。<br>处于自己的领域内时，不可展开领域。<br>成功展开领域后，该术式进入“术式熔断”：本局不可再次发动，需反转术式一类效果才能恢复；展开被对拼抵消或对拼没拼过时不算发动，不消耗次数也不熔断，但该领域技要到自己的下个回合开始时才能再次使用。<br>领域持续结束、领域中角色用牌数达到其体力上限或领域主人死亡时，领域解除。",
//#noname-kit-end translate:shuoye_if_domain_rule
//#noname-kit-begin translate:shuoye_shushi_rongduan
    shuoye_shushi_rongduan: "术式熔断",
    shuoye_shushi_rongduan_info: "成功展开领域后，该领域技进入术式熔断：本局无法再次发动，需反转术式一类效果才能恢复；被领域对拼抵消则不算发动。",
//#noname-kit-end translate:shuoye_shushi_rongduan
    // 【iF五条悟】技能短名（_ab）：引擎 get.translation(skill, "skill") / get.rawName 以及很多技能面板都会优先读它
    //（没有 _ab 时引擎会退化成「全名前 2 个字」，见 get/index.js:3933-3940）
    // 短名通道用「全名的纯文字版」：上面主翻译里包了 span，凡是读 _ab 的界面（引擎 get.translation(skill,"skill")、
    // 3D精选/REACGN/一中杀/不死者之王 的技能面板）都能拿到干净的全名，不会因为切片切到 HTML 标记
//#noname-kit-begin translate:shuoye_if_liuyan_ab
    shuoye_if_liuyan_ab: "六眼",
//#noname-kit-end translate:shuoye_if_liuyan_ab
//#noname-kit-begin translate:shuoye_if_canghe_ab
    shuoye_if_canghe_ab: "苍/赫",
//#noname-kit-end translate:shuoye_if_canghe_ab
//#noname-kit-begin translate:shuoye_if_wuliang_ab
    shuoye_if_wuliang_ab: "无量空处",
//#noname-kit-end translate:shuoye_if_wuliang_ab
//#noname-kit-begin translate:shuoye_if_fanzhuan_ab
    shuoye_if_fanzhuan_ab: "反转术式",
//#noname-kit-end translate:shuoye_if_fanzhuan_ab
//#noname-kit-begin translate:shuoye_if_xiangbei_ab
    shuoye_if_xiangbei_ab: "向北",
//#noname-kit-end translate:shuoye_if_xiangbei_ab
//#noname-kit-begin translate:shuoye_if_wuxian_ab
    shuoye_if_wuxian_ab: "无下限",
//#noname-kit-end translate:shuoye_if_wuxian_ab
//#noname-kit-begin translate:shuoye_if_xushi_ab
    shuoye_if_xushi_ab: "虚式茈",
//#noname-kit-end translate:shuoye_if_xushi_ab
    // 明置手牌的 gaintag：引擎会把 lib.translate[tag] 直接写到牌上，缺这条翻译就会显示成英文 id
//#noname-kit-begin translate:visible_shuoye_if_canghe
    visible_shuoye_if_canghe: "明置",
//#noname-kit-end translate:visible_shuoye_if_canghe

//#noname-kit-begin translate:shuoye_u_aoerjiamali
    shuoye_u_aoerjiamali: "U-奥尔加玛丽",
//#noname-kit-end translate:shuoye_u_aoerjiamali
//#noname-kit-begin translate:shuoye_xuanyan
    shuoye_xuanyan: "宣言",
    shuoye_xuanyan_info: "锁定技，每轮开始时你声明两种花色的牌，本轮其他角色使用此花色牌对你无效，你对其他角色使用牌时弃置其手中此花色的牌。",
//#noname-kit-end translate:shuoye_xuanyan
//#noname-kit-begin translate:shuoye_jingtian
    shuoye_jingtian: "惊天",
    shuoye_jingtian_info: "限定技，出牌阶段你可失去一点体力，将手牌补至体力上限，然后令一名角色失去摸牌数体力。若其未因此死亡，你的下个回合开始时刷新〖惊天〗。",
//#noname-kit-end translate:shuoye_jingtian
//#noname-kit-begin translate:shuoye_zhongji
    shuoye_zhongji: "终极",
    shuoye_zhongji_info: "持恒技，一张宣言声明花色牌被弃置时[U]标记+1。拥有此标记时，你必定可以响应其他角色的牌。你使用牌时，若U数不小于X，消耗X枚[U]，令此牌伤害或回复量+X，不计入且无次数限制，无距离限制，不可被响应，然后体力上限+X（X为牌名字数）。",
//#noname-kit-end translate:shuoye_zhongji
//#noname-kit-begin translate:shuoye_ruli
    shuoye_ruli: "人理",
    shuoye_ruli_info: "BOSS挑战或体力上限达到100时激活此技能。持恒技，你进入UO状态：单次体力变化不超过1，惊天失去体力效果改为回满体力。",
//#noname-kit-end translate:shuoye_ruli

//#noname-kit-begin translate:shuoye_tianqixinghun
    shuoye_tianqixinghun: "天启星魂",
//#noname-kit-end translate:shuoye_tianqixinghun
//#noname-kit-begin translate:shuoyexingqi
    shuoyexingqi: "星启",
    shuoyexingqi_info: "持恒技，每回合开始时，若你的判定区牌数<2，将牌堆顶一张牌随机当做【乐不思蜀】或【兵粮寸断】置入。然后你摸等同于判定区牌数的牌。你的判定阶段开始时，弃置所有判定牌。",
//#noname-kit-end translate:shuoyexingqi
//#noname-kit-begin translate:shuoyemengjue
    shuoyemengjue: "梦觉",
    shuoyemengjue_info: "每名角色的判定阶段开始时，你可令一名角色获得你判定区的一张牌。若如此做，本回合单次体力减少不超过1。",
//#noname-kit-end translate:shuoyemengjue
    shuoyezhouke: "宙刻",
//#noname-kit-begin translate:shuoye_huizhuan
    shuoye_huizhuan: "回转",
    shuoye_huizhuan_info: "每名角色回合开始时回转一刻，你摸一张牌并令体力上限-1；回转期间不可正转。转至0刻后停止回转，然后可重新正转。",
//#noname-kit-end translate:shuoye_huizhuan
    shuoyezhouke_info: `你的手牌数不得大于你的体力上限。你失去判定区牌时，星盘转动一刻。星盘转动时你体力上限+1并回复一点体力。转至12刻后开始${get.poptip("shuoye_huizhuan")}。`,
//#noname-kit-begin translate:shuoyetaixu
    shuoyetaixu: "太虚",
    shuoyetaixu_info: "你正转期间造成伤害+1，回转期间受到伤害-1。你使用【杀】的次数+X（X为你的「刻」数）。",
//#noname-kit-end translate:shuoyetaixu

//#noname-kit-begin translate:shuoye_zuguoren
    shuoye_zuguoren: "祖国人",
//#noname-kit-end translate:shuoye_zuguoren
//#noname-kit-begin translate:shuoyechaoneng
    shuoyechaoneng: "超能",
    shuoyechaoneng_info: "你受到伤害-1。你使用非本回合获得的牌无任何限制，使用牌时摸一张牌，造成的伤害或回复量+1。",
//#noname-kit-end translate:shuoyechaoneng
//#noname-kit-begin translate:shuoyeqiuxin
    shuoyeqiuxin: "求心",
    shuoyeqiuxin_info: "锁定技，你使用牌被响应后本回合非锁定技失效。此牌结算后其他角色可依次对你使用一张牌。每轮结束时，若你本轮未受到伤害，你摸一张牌。",
//#noname-kit-end translate:shuoyeqiuxin
//#noname-kit-begin translate:shuoyedengshen
    shuoyedengshen: "登神",
    shuoyedengshen_info: `使命技，回合外获得牌时手牌上限+1。成功：手牌上限达到10时，失去${get.poptip("shuoyeqiuxin")}；失败：失去所有手牌时，失去${get.poptip("shuoyechaoneng")}。`,
//#noname-kit-end translate:shuoyedengshen

//#noname-kit-begin translate:shuoye_puqishenfu
	shuoye_puqishenfu: "普奇神父",
//#noname-kit-end translate:shuoye_puqishenfu
//#noname-kit-begin translate:shuoye_xier
    shuoye_xier: "希儿",
//#noname-kit-end translate:shuoye_xier
//#noname-kit-begin translate:shuoye_shuoye
    shuoye_shuoye: "朔夜",
//#noname-kit-end translate:shuoye_shuoye
//#noname-kit-begin translate:shuoye_kongzhilvzhe
    shuoye_kongzhilvzhe: "空之律者",
//#noname-kit-end translate:shuoye_kongzhilvzhe
//#noname-kit-begin translate:shuoye_fuhua
    shuoye_fuhua: "符华",
//#noname-kit-end translate:shuoye_fuhua
//#noname-kit-begin translate:shuoye_xingti
    shuoye_xingti: "星锑",
//#noname-kit-end translate:shuoye_xingti
//#noname-kit-begin translate:shuoye_yuanlv
    shuoye_yuanlv: "远旅",
//#noname-kit-end translate:shuoye_yuanlv
//#noname-kit-begin translate:shuoye_ying
    shuoye_ying: "影",
//#noname-kit-end translate:shuoye_ying

//#noname-kit-begin translate:shuoye_diyabolo
    shuoye_diyabolo: "迪亚波罗",
//#noname-kit-end translate:shuoye_diyabolo
//#noname-kit-begin translate:shuoye_wenyang
    shuoye_wenyang: "文央",
//#noname-kit-end translate:shuoye_wenyang
//#noname-kit-begin translate:shuoye_luxi
    shuoye_luxi: "露西",
//#noname-kit-end translate:shuoye_luxi
//#noname-kit-begin translate:shuoye_zhende
    shuoye_zhende: "贞德",
//#noname-kit-end translate:shuoye_zhende
//#noname-kit-begin translate:shuoye_aertuoliya
    shuoye_aertuoliya: "阿尔托莉雅",
//#noname-kit-end translate:shuoye_aertuoliya
//#noname-kit-begin translate:shuoye_taikongyishitaer
    shuoye_taikongyishitaer:"太空伊什塔尔",
//#noname-kit-end translate:shuoye_taikongyishitaer
//#noname-kit-begin translate:shuoye_kongqirinai
    shuoye_kongqirinai:"空崎日奈",
//#noname-kit-end translate:shuoye_kongqirinai
//#noname-kit-begin translate:shuoye_weiershi
    shuoye_weiershi:"薇尔诗",
//#noname-kit-end translate:shuoye_weiershi

//#noname-kit-begin translate:shuoye_yuanchu
    shuoye_yuanchu:'原初',
    shuoye_yuanchu_info:'持恒技，当其他角色使用一张未被〖原初〗记录点数的牌指定你为目标时，你记录之并令此牌对你无效。当你造成伤害时，你可以减少一项〖原初〗记录令伤害加一。每轮开始时你增加或减少一项〖原初〗记录。',
//#noname-kit-end translate:shuoye_yuanchu
//#noname-kit-begin translate:shuoye_xinghuan
    shuoye_xinghuan:'星环',
    shuoye_xinghuan_info:`出牌阶段开始时，你可以将手牌中至多X张牌置于武将牌上，称为“环区”（X为${get.poptip("shuoye_yuanchu")}记录数且小于你的体力上限），然后失去等量的体力上限。你使用“环区”内的牌无次数限制。`,
//#noname-kit-end translate:shuoye_xinghuan
//#noname-kit-begin translate:shuoye_shenhe
    shuoye_shenhe:'神核',
    shuoye_shenhe_info:`当你发动${get.poptip("shuoye_xinghuan")}时，你需指定X种基本或普通锦囊牌名，然后直到你下次发动${get.poptip("shuoye_xinghuan")}前，你“环区”的牌只能视为这些牌名之中的牌使用或打出。以此法使用指定目标数大于一的锦囊牌后该回合内${get.poptip("shuoye_shenhe")}失效。`,
//#noname-kit-end translate:shuoye_shenhe
//#noname-kit-begin translate:shuoye_shanyao
    shuoye_shanyao:'闪耀',
    shuoye_shanyao_info:`觉醒技，场上每有人使用或打出${get.poptip("shuoye_yuanchu")}记录过点数的牌时，你摸一张牌增加1点体力上限。你的回合开始时，若你体力上限不小于10，则你失去技能〖闪耀〗获得技能${get.poptip("shuoye_huangguan")}。`,
//#noname-kit-end translate:shuoye_shanyao
//#noname-kit-begin translate:shuoye_huangguan
    shuoye_huangguan:'皇冠',
    shuoye_huangguan_info:`锁定技，你的手牌数不小于你的${get.poptip("shuoye_yuanchu")}记录数。每回合限一次，当你失去牌时，你可以使用一张牌，然后增加1点体力上限。当你体力上限减少时，你增加1点护甲。`,
//#noname-kit-end translate:shuoye_huangguan


//#noname-kit-begin translate:shuoye_xianzong
    "shuoye_xianzong": "仙踪",
    "shuoye_xianzong_info": "锁定技：你受到伤害时，你防止此伤害，然后选择一项：1.增加一点体力上限，然后失去一点体力2.失去一点体力上限。",
//#noname-kit-end translate:shuoye_xianzong
//#noname-kit-begin translate:shuoye_tianya
    "shuoye_tianya": "天涯",
    "shuoye_tianya_info": "转换技，出牌阶段限两次，你可以摸一张牌，然后失去一点体力上限。阴：你可以弃一张牌，然后将一张牌作为本轮你使用过的一张牌无次数限制的使用或打出（每回合每种牌名限一次）。阳：你可以弃一张牌，然后将一张牌改成任意点数使用或打出。",
//#noname-kit-end translate:shuoye_tianya
//#noname-kit-begin translate:shuoye_fusheng
    "shuoye_fusheng": "浮生",
    "shuoye_fusheng_info": "你使用或打出牌结算后若该牌与你武将牌上其他以该方式置于武将牌上的牌点数都不同，则你可将其置于武将牌上，称为【浮生】。之后当你使用或打出与其中某一张牌点数相同的牌，并结算完成后，你可以弃置【浮生】中记录的一张牌，然后：摸一张牌，或者获得【浮生】中的一张牌。",
//#noname-kit-end translate:shuoye_fusheng
//#noname-kit-begin translate:shuoye_duchen
    "shuoye_duchen": "渡尘",
    "shuoye_duchen_info": "限定技，出牌阶段内，你可以失去所有体力进入濒死状态，视为对一名角色使用一张无视防具的火杀，该杀无法被响应，且伤害基数加Y(Y为你本次失去的体力值），该杀指定的角色本回合非锁定技失效。若该伤害令其死亡，则你将体力恢复至两点。",
//#noname-kit-end translate:shuoye_duchen
//#noname-kit-begin translate:shuoye_benghuai
    "shuoye_benghuai": "崩坏",
    "shuoye_benghuai_info": "你的攻击距离加1。当你每受到一点伤害，或使用或打出与上一张牌不同种类的牌，你摸一张牌，获得1个[空]标记，上限为14。",
//#noname-kit-end translate:shuoye_benghuai
//#noname-kit-begin translate:shuoye_yakong
    "shuoye_yakong": "亚空",
    "shuoye_yakong_info": "当你使用基本牌或锦囊牌时，你可以消耗一个[空]标记使其额外结算一次（每回合限一次）。",
//#noname-kit-end translate:shuoye_yakong
//#noname-kit-begin translate:shuoye_zhendang
    "shuoye_zhendang": "震荡",
    "shuoye_zhendang_info": "出牌阶段限一次，当你的[空]标记大于三时，你可以消耗三个[空]标记，使你本回合使用牌无次数限制，且使用的所有[杀] 都造成雷电伤害。",
//#noname-kit-end translate:shuoye_zhendang
//#noname-kit-begin translate:shuoye_xujie
    "shuoye_xujie": "虚界",
    "shuoye_xujie_info": "限定技，出牌阶段，若你的[空]标记等于十四且你的手牌数大于体力值，你可以加两点体力上限，恢复两点体力，消耗全部标记然后翻面，对全场除自己以外所有人造成一次一点雷电伤害并令其弃置所有牌，最后你弃置所有牌。",
//#noname-kit-end translate:shuoye_xujie
//#noname-kit-begin translate:shuoye_baishe
    "shuoye_baishe": "白蛇",
    "shuoye_baishe_info": "你可以将黑色牌当做【借刀杀人】或【无懈可击】，红色牌当做【乐不思蜀】使用，发动后你从牌堆或弃牌堆获得一张黑色牌。当你发动【白蛇】十四次后，解锁【新月】和【强运】。你不能对自己的牌使用无懈可击。",
//#noname-kit-end translate:shuoye_baishe
//#noname-kit-begin translate:shuoye_kongyuanxingzhe
    shuoye_kongyuanxingzhe: "空元行者",
//#noname-kit-end translate:shuoye_kongyuanxingzhe
//#noname-kit-begin translate:shuoye_kongwang
    shuoye_kongwang: "空妄",
    shuoye_kongwang_info: "锁定技，你不能整理手牌。你使用手牌时，若此牌位于手牌第1~5位，触发对应效果：①此牌不可响应；②此牌不计入次数；③你移动场上一张牌到另一名角色的对应区域；④此牌造成的伤害或回复量+1；⑤你弃置一张牌。",
//#noname-kit-end translate:shuoye_kongwang
//#noname-kit-begin translate:shuoye_yueshi
    shuoye_yueshi: "阅世",
    shuoye_yueshi_info: "出牌阶段限一次，你令一名角色收回所有装备。若其因此手牌数大于体力上限，你摸收回数量的牌，这些牌无次数限制；否则你令其横置，对其造成一点雷电伤害。",
//#noname-kit-end translate:shuoye_yueshi
//#noname-kit-begin translate:shuoye_shenchanguyin
    shuoye_shenchanguyin: `<span style="background:linear-gradient(90deg,#4a1a8a,#7b3fd4,#b78cf0,#7b3fd4,#4a1a8a);background-size:200% 100%;background-position:0% 50%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;text-shadow:none;font-weight:700;animation:shjTitleFlow 3.2s linear infinite;">神忏福音</span>`,
    shuoye_shenchanguyin_info: "使命技，有角色死亡后你体力上限+1。失败：你进入濒死时，回复所有体力并每轮结束时体力上限-1，期间【空妄】可额外选择触发一个效果。",
//#noname-kit-end translate:shuoye_shenchanguyin
//#noname-kit-begin translate:shuoye_xinyue
    "shuoye_xinyue": "新月",
    "shuoye_xinyue_info": "对全场所有人造成一点无属性伤害，弃置除自己以外所有人的所有装备牌。自身增加一点体力上限，回复一点体力并解锁【天堂制造】",
//#noname-kit-end translate:shuoye_xinyue
//#noname-kit-begin translate:shuoye_tianzao
    "shuoye_tianzao": "天造",
    "shuoye_tianzao_info": "锁定技：你的手牌数始终不小于1。你的【杀】全部视为雷杀，需要两张【闪】响应，且伤害加一。 你的回合结束后可以执行额外一个回合。",
//#noname-kit-end translate:shuoye_tianzao
//#noname-kit-begin translate:shuoye_qiangyun
    "shuoye_qiangyun": "强运",
    "shuoye_qiangyun_info": "锁定技：当你陷入濒死时，你进行判定,若结果为红桃，将你的体力回复为一点",
//#noname-kit-end translate:shuoye_qiangyun
//#noname-kit-begin translate:shuoye_shuangsheng
    "shuoye_shuangsheng": "双生",
    "shuoye_shuangsheng_info": "转换技，出牌阶段限一次，你摸一张牌，然后使用该花色的牌无距离和次数限制。【阳】你可以弃该花色的牌，视为对他人或自己使用【桃】。场上每有一名角色恢复1点体力，你可摸一张牌；阴：该花色的牌可以造成双倍伤害。场上每有角色造成1点伤害，你摸一张牌。",
//#noname-kit-end translate:shuoye_shuangsheng
//#noname-kit-begin translate:shuoye_yongheng
    "shuoye_yongheng": "永恒",
    "shuoye_yongheng_info": "当对方对你使用的第一张伤害类牌并未对你造成伤害，则其本回合内无法对你造成任何伤害。",
//#noname-kit-end translate:shuoye_yongheng
//#noname-kit-begin translate:shuoye_laoyin
    "shuoye_laoyin": "烙印",
    "shuoye_laoyin_info": "每回合限一次，你可以失去1点体力上限，使一名角色拥有“终末”或“诞生”标记。终末：其无法响应伤害类牌，其他人也无法响应他的伤害类牌。诞生：对其造成伤害可以改为让其恢复体力，其对他人造成伤害可以改为恢复体力。若拥有标记的角色死亡，则你恢复等同于该角色标记数的体力上限。",
//#noname-kit-end translate:shuoye_laoyin
//#noname-kit-begin translate:shuoye_laoyin_zhongmo
    "shuoye_laoyin_zhongmo": "终末",
    "shuoye_laoyin_zhongmo_info": "你无法响应伤害类牌，其他人也无法响应你的伤害类牌。",
//#noname-kit-end translate:shuoye_laoyin_zhongmo
//#noname-kit-begin translate:shuoye_laoyin_dansheng
    "shuoye_laoyin_dansheng": "诞生",
    "shuoye_laoyin_dansheng_info": "你受到的伤害视为回复等量体力，你对其他角色造成的伤害回复等量体力。",
//#noname-kit-end translate:shuoye_laoyin_dansheng
//#noname-kit-begin translate:shuoye_guanxing
    "shuoye_guanxing": "观星",
    "shuoye_guanxing_info": "准备和结束阶段，你可以观看牌堆顶的七张牌，然后获得其中一个种类的牌，然后将其余牌以任意顺序放回牌堆顶或牌堆底。",
//#noname-kit-end translate:shuoye_guanxing
//#noname-kit-begin translate:shuoye_jiugong
    "shuoye_jiugong": "九宫",
    "shuoye_jiugong_info": "你使用一张牌时，你可弃置X (至多为三)张不同种类的牌，获得X个“宫”标记，。上限为九。 你的手牌上限等于你的体力上限加“宫”的数量。",
//#noname-kit-end translate:shuoye_jiugong
//#noname-kit-begin translate:shuoye_wuxing
    "shuoye_wuxing": "五行",
    "shuoye_wuxing_info": "出牌阶段限三次，你可消耗一个“宫”标记，指定一名角色执行以下效果（同种不可叠加）：【玄武】：本轮如果受到大于一的伤害，将其改为一，且你受到伤害时可摸一张牌。【朱雀】：本轮造成的伤害都改为火焰伤害，且你每造成一点伤害，可以弃置一名角色一张牌。【苍龙】：本轮使用牌点数为上一张的约数或倍数时可摸一张牌【白虎】：本轮出牌后可进行判定，为黑则不可被响应，为红则额外结算一次【麒麟】：本轮每回合限一次，你可将一张牌作为任意牌使用。",
//#noname-kit-end translate:shuoye_wuxing
//#noname-kit-begin translate:shuoye_bazhen
    "shuoye_bazhen": "八阵",
    "shuoye_bazhen_info": "限定技，出牌阶段，你可以摸一张或获得他人区域内一张牌，加两点体力上限，回复1点体力。且本轮内你每失去一张牌，可令一名角色回复1点体力。",
//#noname-kit-end translate:shuoye_bazhen
//#noname-kit-begin translate:shuoye_wuxing_xuanwu
    "shuoye_wuxing_xuanwu": "玄武",
    "shuoye_wuxing_xuanwu_info": "本轮如果受到大于一的伤害，将其改为一。",
//#noname-kit-end translate:shuoye_wuxing_xuanwu
//#noname-kit-begin translate:shuoye_wuxing_zhuque
    "shuoye_wuxing_zhuque": "朱雀",
    "shuoye_wuxing_zhuque_info": "本轮造成的伤害都改为火焰伤害。",
//#noname-kit-end translate:shuoye_wuxing_zhuque
//#noname-kit-begin translate:shuoye_wuxing_canglong
    "shuoye_wuxing_canglong": "苍龙",
    "shuoye_wuxing_canglong_info": "本轮使用牌点数为上一张的约数或倍数时可摸一张牌",
//#noname-kit-end translate:shuoye_wuxing_canglong
//#noname-kit-begin translate:shuoye_wuxing_baihu
    "shuoye_wuxing_baihu": "白虎",
    "shuoye_wuxing_baihu_info": "本轮出牌后可进行判定，为黑则不可被响应，为红则额外结算一次。",
//#noname-kit-end translate:shuoye_wuxing_baihu
//#noname-kit-begin translate:shuoye_wuxing_qilin
    "shuoye_wuxing_qilin": "麒麟",
    "shuoye_wuxing_qilin_info": "本轮每回合限一次，你可将一张牌作为任意牌使用。",
//#noname-kit-end translate:shuoye_wuxing_qilin
//#noname-kit-begin translate:shuoye_kuanghuan
    "shuoye_kuanghuan": "狂欢",
    "shuoye_kuanghuan_info": "你使用或打出与上一张牌不同类型的牌时，可以选择一项：1，摸一张牌，并令X加或减一(X初始并最少为零)；2，摸X张牌，然后本回合不可再发动此技能。",
//#noname-kit-end translate:shuoye_kuanghuan
//#noname-kit-begin translate:shuoye_lianjin
    "shuoye_lianjin": "炼金",
    "shuoye_lianjin_info": "你可以将一张牌无任何次数限制的当做字数等同于X的基本或锦囊牌使用或打出（每回合每种牌名限一次）。",
//#noname-kit-end translate:shuoye_lianjin
//#noname-kit-begin translate:shuoye_qunxing
    "shuoye_qunxing": "群星",
    "shuoye_qunxing_info": "回合开始时,你可以弃置x张牌，然后观看牌堆顶2X张牌,并将其中任意张牌置入你的手牌区,或武将牌上,称为【星】，【星】至多为七。你获得牌时,可以将任意张置入或置换【星】区。",
//#noname-kit-end translate:shuoye_qunxing
//#noname-kit-begin translate:shuoye_qinxian
    "shuoye_qinxian": "琴弦",
    "shuoye_qinxian_info": `锁定技，出牌阶段开始时，若你装备区没有${get.poptip("shuoye_xiaotiqin")}，则你获得并装备之。`,
//#noname-kit-end translate:shuoye_qinxian
//#noname-kit-begin translate:shuoye_xiaotiqin_skill1
    "shuoye_xiaotiqin_skill1": "小提琴",
    "shuoye_xiaotiqin_skill1_info": "你的虚拟杀可以多指定一个目标。若装备者是远旅，则你可以弃置两张不同花色的【星】，视为使用一张无次数限制的【雷杀】。",
//#noname-kit-end translate:shuoye_xiaotiqin_skill1
//#noname-kit-begin translate:shuoye_xiaotiqin_skill2
    "shuoye_xiaotiqin_skill2": "小提琴",
    "shuoye_xiaotiqin_skill2_info": "你可以弃置两张不同花色的【星】，视为使用一张无次数限制的雷【杀】。",
//#noname-kit-end translate:shuoye_xiaotiqin_skill2
//#noname-kit-begin translate:shuoye_shangbian
    "shuoye_shangbian": "熵变",
    "shuoye_shangbian_info": "每回合每种花色限一次,你可以弃置Y张【星】，视为对Y个目标使用一张基本或锦囊牌,或对一个目标使用Y次。",
//#noname-kit-end translate:shuoye_shangbian
//#noname-kit-begin translate:shuoye_xiezou
    "shuoye_xiezou": "协奏",
    "shuoye_xiezou_info": "锁定技，根据你弃置的【星】的花色执行下列效果:◆:弃置一名角色一张牌:令一名角色摸一张牌:获得一名角色一张牌:令一名角色进入横置状态。",
//#noname-kit-end translate:shuoye_xiezou
//#noname-kit-begin translate:shuoye_zhuyuan
    "shuoye_zhuyuan": "诸愿",
    "shuoye_zhuyuan_info": "锁定技，所有人摸牌阶段可以多摸三张牌，然后将两张牌置于武将牌上，称为【愿】。",
//#noname-kit-end translate:shuoye_zhuyuan
//#noname-kit-begin translate:shuoye_eyao
    "shuoye_eyao": "恶曜",
    "shuoye_eyao_info": "锁定技，你可以在回合外如手牌般使用或打出所有人武将牌上的【愿】。当一名有【愿】的角色使用牌时，你可以将其武将牌上的一张【愿】视为手牌无次数限制的使用。你每以此法造成了一点伤害,你增加一点【曜】标记。【曜】标记数量等同于你的体力上限时,你弃置所有标记,增加一点体力上限,恢复一点体力。",
//#noname-kit-end translate:shuoye_eyao
//#noname-kit-begin translate:shuoye_jingtu
    "shuoye_jingtu": "净土",
    "shuoye_jingtu_info": "锁定技，你的回合结束时，若你的体力上限大于3,你可以减少一点体力上限，然后离开游戏一轮（下一轮开始时移回游戏）。你的回合开始时，你可以将任意名角色武将牌上的【愿】置入你的手牌区,然后你减少X点体力上限（向上取整,X为被你收取【愿】的人数)",
//#noname-kit-end translate:shuoye_jingtu
//#noname-kit-begin translate:shuoye_yimeng
    "shuoye_yimeng": "一梦",
    "shuoye_yimeng_info": "出牌阶段开始时，若除你以外所有人都被你收取过至少X次【愿】（×为你使用此技能的次数+1），则你可以对全场所有其他人造成一点雷电伤害，弃置其所有装备牌与三张手牌，然后直到你下一个出牌阶段，你造成的伤害都视为雷电伤害且使用牌不可被响应。",
//#noname-kit-end translate:shuoye_yimeng

//#noname-kit-begin translate:dybl_shishan
    "dybl_shishan": "时删",
    "dybl_shishan_mark": "时删",
    "dybl_shishan_info": "每轮限一次，当你即将受到伤害时，你可以防止之，然后伤害来源计算与你距离+1（可叠加）。",
//#noname-kit-end translate:dybl_shishan
//#noname-kit-begin translate:dybl_muming
    "dybl_muming": "墓铭",
    "dybl_muming_info": "一名其他角色回合开始时，你可以观看其所有手牌并猜测其于出牌阶段使用的第一张牌的类型，若如此做，其于出牌阶段使用的第一张牌的类型与你猜测的相同，你摸两张牌。",
//#noname-kit-end translate:dybl_muming
//#noname-kit-begin translate:dybl_mengyan
    "dybl_mengyan": "蒙眼",
    "dybl_mengyan_info": "出牌阶段，你可以流失一点体力或者弃置一张红桃牌，然后指定一名其他角色不可响应你本回合的下一张【杀】，且你对其造成的下一次伤害+1。",
//#noname-kit-end translate:dybl_mengyan


//#noname-kit-begin translate:shuoye_quedi
    "shuoye_quedi": "却敌",
    "shuoye_quedi_info": "每回合限一次，当你用伤害类牌指定单一目标时，你可以①获得其区域内一张牌，②弃一张牌令此牌伤害加一。背水:失去一点体力上限，选择一种花色，令其本回合不可使用或打出之",
//#noname-kit-end translate:shuoye_quedi
//#noname-kit-begin translate:shuoye_zhuifeng
    "shuoye_zhuifeng": "椎坚",
    "shuoye_zhuifeng_info": "初始使用次数为二，且你的每个结束阶段次数加二。出牌阶段限一次，你可以弃置任意张装备牌，或失去任意点体力，增加等量使用次数。当你需要时，你可以视为使用或打出一张只能指定单个目标的任意伤害类锦囊牌或【酒】，【杀】。以此法使用或影响的牌造成伤害后，你可观看并选择获得其区域内的等同于伤害数的牌。",
//#noname-kit-end translate:shuoye_zhuifeng
//#noname-kit-begin translate:shuoye_chouju
    "shuoye_chouju": "仇决",
    "shuoye_chouju_info": "当你令一名角色进入濒死状态或杀死一名角色时，你增加一点体力上限或恢复一点体力，并摸一张牌。然后增加次【却敌】的使用次数。",
//#noname-kit-end translate:shuoye_chouju
//#noname-kit-begin translate:shuoye_shenganning
    shuoye_shenganning: "神柑柠",
    shuoye_shenganning_prefix: "神",
//#noname-kit-end translate:shuoye_shenganning
//#noname-kit-begin translate:shuoye_poxi
    shuoye_poxi: "魄袭",
    shuoye_poxi_info: "出牌阶段限一次，你可观看一名角色手牌并与其弃置任意张不同花色牌。若你弃置数不小于其，你摸差值数牌并可视为使用一张单目标基本或普通锦囊牌。否则你体力上限-1，摸你弃置数牌。",
//#noname-kit-end translate:shuoye_poxi
//#noname-kit-begin translate:shuoye_jieying
    shuoye_jieying: "劫营",
    shuoye_jieying_info: "你的回合开始/结束时，可令一名角色于其回合对应时机摸1张牌选择一项①令你观看并任意使用其手牌②令你可获得其区域内一种类型所有牌。",
//#noname-kit-begin translate:shuoye_jieying_mark
    shuoye_jieying_mark: "营",
    shuoye_jieying_mark_bg: "营",
//#noname-kit-end translate:shuoye_jieying_mark
//#noname-kit-end translate:shuoye_jieying
//#noname-kit-begin translate:shuoye_choujue
    "shuoye_choujue": "仇决",
    "shuoye_choujue_info": "当你令一名角色进入濒死状态或杀死一名角色时，你增加一点体力上限或恢复一点体力，并摸一张牌。然后增加一次【却敌】的使用次数。",
//#noname-kit-end translate:shuoye_choujue


//#noname-kit-begin translate:shuoye_diedai
    "shuoye_diedai": "迭代",
    "shuoye_diedai_info": `使命技，场上所有角色每累计受到五点伤害(游戏开始时场上人数不大于五，则改为三)，你摸一张牌，增加一点手牌上限与体力上限，出牌阶段出【杀】次数加一。成功:你累计迭代不小于三次，恢复一点体力，获得技能【${get.poptip("shuoye_geming")}】。 失败:成功达成使命前，进入濒死状态。`,
//#noname-kit-end translate:shuoye_diedai
//#noname-kit-begin translate:shuoye_geming
    "shuoye_geming": "革命",
    "shuoye_geming_info": `每回合限两次，你使用牌指定其他角色为目标时，你可令其中一名目标选择一项:1本回合内非锁定技失效，且受到一点火焰伤害。2:交给你一张牌。你以此法获得的牌可以当做任意同种类牌使用或打出。若为装备牌，则使用时不会占据装备栏。`,
//#noname-kit-end translate:shuoye_geming
//#noname-kit-begin translate:shuoye_shouheng
    "shuoye_shouheng": "守恒",
    "shuoye_shouheng_info": "锁定技，场上每有一名角色死亡或进入濒死，你储存一层【电能】。任意一名角色的回合结束后，你可以减少三层【电能】，摸一张牌执行一个额外回合。当你受到伤害时，你可以减少一层【电能】令伤害值减一。",
//#noname-kit-end translate:shuoye_shouheng
//#noname-kit-begin translate:shuoye_lichang
    "shuoye_lichang": "力場",
    "shuoye_lichang_info": "主公技，你令所有群势力角色每回合第一次使用牌指定其他势力角色为目标时，可以摸一张牌。每轮限一次，当其他群势力角色使用牌指定你为目标时，你可以令其对你无效。",
//#noname-kit-end translate:shuoye_lichang


//#noname-kit-begin translate:shuoye_tuji
    "shuoye_tuji": "突击",
    "shuoye_tuji_info": "锁定技，你的手牌上限固定为体力值+X。你每回合使用的前X张牌无任何限制且不可被响应，且若其未造成伤害，你可选择：1.摸两张牌；2.若为非虚拟非装备牌，获得此牌。(X为你的护甲值)",
//#noname-kit-end translate:shuoye_tuji
//#noname-kit-begin translate:shuoye_chouyan
    "shuoye_chouyan": "仇焰",
    "shuoye_chouyan_info": "你受到的火焰伤害视为失去体力。当你受到基本或锦囊牌造成的伤害时，你记录此牌名，称为【仇】(每种牌名限一次)。",
//#noname-kit-end translate:shuoye_chouyan
//#noname-kit-begin translate:shuoye_molong
    "shuoye_molong": "魔龙",
    "shuoye_molong_info": "当你需要时，若你有护甲，则你可以失去一点护甲，视为使用或打出一张【仇】记录的牌，并清除此记录。",
//#noname-kit-end translate:shuoye_molong
//#noname-kit-begin translate:shuoye_nupao
    "shuoye_nupao": "怒咆",
    "shuoye_nupao_info": "出牌阶段限一次，你可以失去任意点体力。当你失去体力时，你可选择：1选择在【仇】中记录等量未被记录的牌名，然后增加两倍护甲。2每轮限一次，你随机清除等量【仇】中已记录牌名(没有则不用)，并对一名角色造成两倍火焰伤害。",
//#noname-kit-end translate:shuoye_nupao

//#noname-kit-begin translate:shuoye_feichi
    shuoye_feichi:'飞驰',
    shuoye_feichi_info:'锁定技，每轮限X次，你使用或打出牌时，你从牌堆随机获得[1]张不同于此牌类型的牌。(x为你的体力值)',
//#noname-kit-end translate:shuoye_feichi
//#noname-kit-begin translate:shuoye_zhuangtian
    shuoye_zhuangtian:'装填',
    shuoye_zhuangtian_info:'每回合限一次，你于摸牌阶段外得到牌时，你可以将等量的手牌置于【狙】(限装备牌)【手】(限基本牌)【步】(限锦囊牌)中的任意区域，这些区域总共最多存有{3}张牌。',
//#noname-kit-end translate:shuoye_zhuangtian
//#noname-kit-begin translate:shuoye_yuedan
    shuoye_yuedan:'约弹',
    shuoye_yuedan_info:'锁定技，你的出牌阶段开始/受到伤害/造成伤害时，此技能发动次数+1。你可以弃置X张【狙】内的牌，令一名角色本回合内非锁定技失效，然后视为对其使用一张无距离限制，需要两张【闪】才可响应且基础伤害值+X的火【杀】。你可以弃置Y张【手】内的牌，视为使用一张【杀】并摸Y张牌，以此法摸的牌不计入手牌上限。你可以弃置Z张【步】内的牌，视为对目标使用一张无次数限制的雷【杀】重复该流程Z次。若中止流程，则改为用剩余的次数重复弃置场上任意一名角色区内的一张牌。当你每个区域均弃置过一轮牌后，你可以增加一点体力上限，然后选择恢复一点体力或视为使用任意普通锦囊牌。',
//#noname-kit-end translate:shuoye_yuedan
//#noname-kit-begin translate:shuoye_ranshao
    shuoye_ranshao:'燃烧',
    shuoye_ranshao_info:`锁定技，你每击杀一名角色${get.poptip("shuoye_zhuangtian")}的总牌数上限加三，${get.poptip("shuoye_feichi")}的摸牌数加一。`,
//#noname-kit-end translate:shuoye_ranshao

//#noname-kit-begin translate:shuoye_zhongzhuang
    shuoye_zhongzhuang:'重装',
    shuoye_zhongzhuang_info:'锁定技，你每获得一张锦囊牌，则你需弃置一张牌。你每失去一张基本牌，则你摸一张牌，然后获得1点蓄力值（每回合最多以此法获得3点蓄力值）。',
//#noname-kit-end translate:shuoye_zhongzhuang
//#noname-kit-begin translate:shuoye_zhongmu
    shuoye_zhongmu:'终幕',
    shuoye_zhongmu_info:'蓄力技（0/7）。出牌阶段限一次，若你的蓄力值等于7，则你可以消耗所有蓄力值并执行：你可以将一张非基本牌当做任意一张基本牌使用（无距离和次数限制）并重复此流程（至多7次）。',
//#noname-kit-end translate:shuoye_zhongmu
//#noname-kit-begin translate:shuoye_lengjing
    shuoye_lengjing:'冷静',
    shuoye_lengjing_info:'出牌阶段，你可以多使用一张【杀】。结束阶段，你可以弃置任意张牌并增加等于半数的护甲（向下取整）。',
//#noname-kit-end translate:shuoye_lengjing
//#noname-kit-begin translate:shuoye_fengji
    shuoye_fengji:'风纪',
    shuoye_fengji_info:'主公技，新的一轮开始时，你令上一轮造成过伤害的角色依次选择一项：1.弃置一张牌；2.令你摸一张牌。',
//#noname-kit-end translate:shuoye_fengji

//#noname-kit-begin translate:shuoye_huangquan
    shuoye_huangquan:'黄泉',
//#noname-kit-end translate:shuoye_huangquan
//#noname-kit-begin translate:shuoye_sixiang
    shuoye_sixiang:'四相',
    shuoye_sixiang_info:'一名其他角色非因“反渡”受到伤害时，你摸一张牌，然后若其没有“赤”，获得一枚“赤”。你攻击范围内一名角色的回合开始时，你可以使用一张牌。',
//#noname-kit-end translate:shuoye_sixiang
//#noname-kit-begin translate:shuoye_santu
    shuoye_santu:'三途',
    shuoye_santu_info:'你的出牌阶段开始时，你可以失去一点体力，增加一点体力上限，然后获得以下效果：你的【雷杀】令所有目标本回合内非锁定技失效，普通【杀】伤害加一，【火杀】不可响应且伤害视为流失体力。',
//#noname-kit-end translate:shuoye_santu
//#noname-kit-begin translate:shuoye_yuzhan
    shuoye_yuzhan:'雨斩',
    shuoye_yuzhan_info:'出牌阶段限一次，你可以将所有手牌当做一张任意类型的【杀】，对至多两名攻击范围内的其他角色无次数限制的使用。',
//#noname-kit-end translate:shuoye_yuzhan
//#noname-kit-begin translate:shuoye_fandu
    shuoye_fandu:'反渡',
    shuoye_fandu_info:'出牌阶段结束时，你可以减少一点体力上限，对所有拥有“赤”的角色造成一点雷属性伤害，然后移除所有“赤”，最后你失去“三途”效果。',
//#noname-kit-end translate:shuoye_fandu

//#noname-kit-begin translate:shuoye_feiniaomashi
    shuoye_feiniaomashi:'飞鸟马时',
//#noname-kit-end translate:shuoye_feiniaomashi
//#noname-kit-begin translate:shuoye_jijia
    shuoye_jijia:'机甲',
    shuoye_jijia_info:`初始使用次数为一，出牌阶段，若场上没有武器${get.poptip("shuoye_abishu")}，你可令一名角色获得并装备之。`,
//#noname-kit-end translate:shuoye_jijia
//#noname-kit-begin translate:shuoye_zhongzhan
    shuoye_zhongzhan:'重战',
    shuoye_zhongzhan_info:`持恒技，你击杀一名角色后，【机甲】使用次数加一。出牌阶段限一次，你令自身至下回结束前不能使用【闪】，且视为拥有${get.poptip("wushuang")}，然后下回合【重战】不可使用。`,
//#noname-kit-end translate:shuoye_zhongzhan
//#noname-kit-begin translate:shuoye_abishu
    shuoye_abishu:"阿比舒",
    shuoye_abishu_info:"此牌拥有5点耐久度，耐久度为0时销毁此牌。①当此牌进入你的装备区时，你获得1点护甲，然后重铸你装备区里的其他牌。②其他装备区进入你的装备区前，改为重铸这些牌。③你的出牌阶段使用【杀】的次数上限+1。④当你造成伤害时，可减少1点耐久度令此伤害加1。⑤当你需要时，你可以减少1点耐久度视为使用本回合未以此法使用过的一张单目标伤害类牌。⑥当你受到伤害后，若你没有护甲，则你减少1点耐久度获得1点护甲。⑦当此牌离开装备区时，减少1点此牌的耐久度并防止之。",
//#noname-kit-end translate:shuoye_abishu
    shuoye_abishu_skill:"阿比舒",
//#noname-kit-begin translate:shuoye_abishu_effect
    shuoye_abishu_effect:"阿比舒",
//#noname-kit-end translate:shuoye_abishu_effect
    shuoye_abishu_skill_info:"①当此牌进入你的装备区时，你获得1点护甲，然后重铸你装备区里的其他牌。②其他装备区进入你的装备区前，改为重铸这些牌。③你的出牌阶段使用【杀】的次数上限+1。④当你造成伤害时，可减少1点耐久度令此伤害加1。⑤当你需要时，你可以减少1点耐久度视为使用本回合未以此法使用过的一张单目标伤害类牌。⑥当你受到伤害后，若你没有护甲，则你减少1点耐久度获得1点护甲。⑦当此牌离开装备区时，减少1点此牌的耐久度并防止之。",

//#noname-kit-begin translate:shuoye_ailisi
    shuoye_ailisi:'爱丽丝',
//#noname-kit-end translate:shuoye_ailisi
//#noname-kit-begin translate:shuoye_qingsao
    shuoye_qingsao:'清扫',
    shuoye_qingsao_info:'出牌阶段限一次，你可以进行判定并获得判定牌，若不为装备牌且你有对应花色牌，你可以将与该牌花色相同的牌当做与该牌类型相同的牌无次数限制的对单目标使用。若未记录过该花色，记录之然后该技能视为未发动，否则流失1点体力。',
//#noname-kit-end translate:shuoye_qingsao
//#noname-kit-begin translate:shuoye_zhongshen
    shuoye_zhongshen:'众神',
    shuoye_zhongshen_info:'每局游戏限三次，当你进入濒死时，你可以获得四种花色牌各一张，这些牌不计入手牌上限。',
//#noname-kit-end translate:shuoye_zhongshen
//#noname-kit-begin translate:shuoye_guanga
    shuoye_guanga:'光啊',
    shuoye_guanga_info:`限定技，出牌阶段，你可以清除${get.poptip("shuoye_qingsao")}花色记录，并于本回合内去除单目标限制。`,
//#noname-kit-end translate:shuoye_guanga

//#noname-kit-begin translate:shuoye_xugouji
    shuoye_xugouji:'虚构集',
//#noname-kit-end translate:shuoye_xugouji
//#noname-kit-begin translate:shuoye_yixiang
    shuoye_yixiang:'意象',
    shuoye_yixiang_info:'锁定技，一张非虚拟牌使用结算后，若指定多目标，你加一[群像]标记，否则加一[独白]标记。',
//#noname-kit-end translate:shuoye_yixiang
//#noname-kit-begin translate:shuoye_yinyu
    shuoye_yinyu:'隐喻',
    shuoye_yinyu_info:`每回合限一次，你使用牌时可以扣置之。然后明示一项，再选择一项令其他所有人猜测：①牌名字数②种类③花色。每一名角色猜错，你从弃牌堆中获得一张${get.poptip("shuoye_xugouren")}。若无人猜对，你增加一点体力上限，摸一张牌，该技能使用次数永久加一，然后失去此效果。`,
//#noname-kit-end translate:shuoye_yinyu
//#noname-kit-begin translate:shuoye_migong
    shuoye_migong:'迷宫',
    shuoye_migong_info:`当你使用[隐喻]牌或${get.poptip("shuoye_xugouren")}时，可消耗①任意[群像]标记，增加等量目标(非装备方可选择)；②一个[独白]标记，在此牌结算后视为使用一张无任何限制且不计入次数的[酒]或[杀]。`,
//#noname-kit-end translate:shuoye_migong
//#noname-kit-begin translate:shuoye_xugou
    shuoye_xugou:'虚构',
    shuoye_xugou_info:`锁定技，游戏开始时，你将八张${get.poptip("shuoye_xugouren")}加入牌堆。${get.poptip("shuoye_xugouren")}对你无效。`,
//#noname-kit-end translate:shuoye_xugou

//#noname-kit-begin translate:shuoye_fengchuanxiangzi
    shuoye_fengchuanxiangzi: "丰川祥子",
//#noname-kit-end translate:shuoye_fengchuanxiangzi
//#noname-kit-begin translate:shuoye_yuqi
    shuoye_yuqi:'雨泣',
    shuoye_yuqi_info:'持恒技，你在以下情况获得【幸福度】(10/100)：使用一张牌[2]，受到一点伤害[-6]，获得牌[6]，造成一点伤害[8]。',
//#noname-kit-end translate:shuoye_yuqi
//#noname-kit-begin translate:shuoye_weituan
    shuoye_weituan:'卫团',
    shuoye_weituan_info:`你按照幸福度解锁以下技能：10-${get.poptip("shuoye_dinghan")}，40-${get.poptip("shuoye_shanxian")}，70-${get.poptip("shuoye_powei")}，100-${get.poptip("shuoye_dengshen")}。`,
//#noname-kit-end translate:shuoye_weituan
//#noname-kit-begin translate:shuoye_dinghan
    shuoye_dinghan:'定汉',
    shuoye_dinghan_info:'添加效果，回合开始改变牌名记录时可视为使用。',
//#noname-kit-end translate:shuoye_dinghan
//#noname-kit-begin translate:shuoye_shenxian
    shuoye_shenxian: "神现",
    shuoye_shenxian_info: `${get.poptip("shuoye_pijiji_faq")}，1，${get.poptip("fulei")}判定失效时你获得判定牌。2，一名其他角色使用[闪]后你可使用一张牌。3，一名角色受到雷电伤害时你可令其-1/+1。泰来：你获得副将[${get.poptip("shuoye_julijialuo_faq")}]。已获得则叠加体力值。`,
//#noname-kit-end translate:shuoye_shenxian
//#noname-kit-begin translate:shuoye_powei
    shuoye_powei:'破围',
    shuoye_powei_info:'其他角色的回合开始时，你可弃置一张牌对其造成一点伤害，或弃置其一张牌。',
//#noname-kit-end translate:shuoye_powei
//#noname-kit-begin translate:shuoye_dengshen
    shuoye_dengshen:'登神',
    shuoye_dengshen_info:`限定技，出牌阶段，你可移除游戏内所有防具，防御马，然后失去${get.poptip("shuoye_weituan")}，减少77【幸福度】，获得${get.poptip("shuoye_taoming")}。`,
//#noname-kit-end translate:shuoye_dengshen
//#noname-kit-begin translate:shuoye_taoming
    shuoye_taoming:'讨命',
    shuoye_taoming_info:`持恒技，你按照幸福度获得技能：10-${get.poptip("shuoye_huishi")}，40-${get.poptip("lianpo")}，70-${get.poptip("shenzhu")}，100-${get.poptip("shuoye_shenfen")}。`,
//#noname-kit-end translate:shuoye_taoming
//#noname-kit-begin translate:shuoye_renou
    shuoye_renou:'人偶',
    shuoye_renou_info:'主公技，游戏开始时，同势力角色可交给你一张牌，然后其摸两张牌。',
//#noname-kit-end translate:shuoye_renou
//#noname-kit-begin translate:shuoye_huishi
    shuoye_huishi:'慧识',
    shuoye_huishi_info:`增加效果，每回合限一次，技能结算后你可弃置两张牌，视为使用一张基本或普通锦囊牌，然后再发动一次${get.poptip("shuoye_huishi")}。`,
//#noname-kit-end translate:shuoye_huishi
//#noname-kit-begin translate:shuoye_shenfen
    shuoye_shenfen:'神愤',
    shuoye_shenfen_info:'出牌阶段限一次，你弃置等同于场上人数的牌，令所有其他角色受到一点伤害，弃置一个装备与一张手牌，然后令一名角色一个技能失效直至其下回合结束。',
//#noname-kit-end translate:shuoye_shenfen

//#noname-kit-begin translate:shuoye_chongtiansiling
    shuoye_chongtiansiling: "冲田总司",
//#noname-kit-end translate:shuoye_chongtiansiling
//#noname-kit-begin translate:shuoye_wuming
    shuoye_wuming: `无明`,
    shuoye_wuming_info: `锁定技，你使用未记录类型的牌时记录类型，满三种时清除记录并选择一项：①失去1点体力或体力上限；②视为使用X（已损体力值+1）张无视防具的杀并令此选项失效至你令一名角色进入濒死。`,
//#noname-kit-end translate:shuoye_wuming
//#noname-kit-begin translate:shuoye_suodi
    shuoye_suodi: `缩地`,
    shuoye_suodi_info: `每回合限两次，一名角色需要使用或打出基本牌响应其他角色的牌时，你可弃置一张牌（需是原先其需要使用或打出的牌）或使用一张未记录种类的牌，令其视为使用或打出之，然后你摸一张牌并令你下一次造成的伤害+1。`,
//#noname-kit-end translate:shuoye_suodi
//#noname-kit-begin translate:shuoye_juedao
    shuoye_juedao: `绝刀`,
    shuoye_juedao_info: `当你于回合外需要使用或打出基本牌时，你可使用一张未记录类型的牌以视为使用或打出之。`,
//#noname-kit-end translate:shuoye_juedao
//#noname-kit-begin translate:shuoye_wanxiang
    shuoye_wanxiang:'万象',
    shuoye_wanxiang_info: `①游戏开始时，你获得${get.poptip("shuoye_chudan")}。<br>②当其他角色死亡时，若你计算其的距离为：<br>1，你废除判定区；<br>2，你本局游戏造成伤害+1（可叠加）；<br>3，你本局游戏受到伤害时，增加1点体力上限，并摸1张牌，每回合限一次（可叠加）。`,
//#noname-kit-end translate:shuoye_wanxiang
//#noname-kit-begin translate:shuoye_qiyuan
    shuoye_qiyuan:'祈愿',
    shuoye_qiyuan_info:'限定技，出牌阶段，你令一名其他角色失去X点体力并增加X点护甲（X为此技能已发动次数，首次为1，之后递增，至多为目标体力值），然后你摸X张牌；若其未因此死亡，则你的下个回合开始时刷新此技能。',
//#noname-kit-end translate:shuoye_qiyuan
//#noname-kit-begin translate:shuoye_chudan
    shuoye_chudan:"初诞",
    shuoye_chudan_info: `你造成伤害+1，当你伤害类牌被响应后，此技能转化为${get.poptip("shuoye_mengya")}。`,
//#noname-kit-end translate:shuoye_chudan
//#noname-kit-begin translate:shuoye_mengya
    shuoye_mengya:"萌芽",
    shuoye_mengya_info:`当你受到伤害后，你令一名其他角色进行一张随机锦囊牌判定，若判定结果生效，其体力上限减少至其体力值并移除所有护甲，然后此技能转化为${get.poptip("shuoye_fenzheng")}。`,
//#noname-kit-end translate:shuoye_mengya
//#noname-kit-begin translate:shuoye_fenzheng
    shuoye_fenzheng:"纷争",
    shuoye_fenzheng_info:`你的回合开始时，弃置所有判定区的牌，增加一点体力上限，获得一点护甲，此技能转化为${get.poptip("shuoye_rongguang")}。`,
//#noname-kit-end translate:shuoye_fenzheng
//#noname-kit-begin translate:shuoye_rongguang
    shuoye_rongguang:"荣光",
    shuoye_rongguang_info:`当你进入濒死状态时，你将体力值恢复至1点，并对一名其他角色造成等同于恢复量的伤害，然后你重置技能${get.poptip("shuoye_qiyuan")}，此技能转化为${get.poptip("shuoye_chudan")}。`,
//#noname-kit-end translate:shuoye_rongguang

//#noname-kit-begin translate:shuoye_xiaotiqin
    shuoye_xiaotiqin: "小提琴",
    shuoye_xiaotiqin_info: `你的虚拟杀可以多指定一个目标。若装备者是远旅，则你可以弃置两张不同花色的【星】，视为使用一张无次数限制的雷【杀】。`,
//#noname-kit-end translate:shuoye_xiaotiqin
//#noname-kit-begin translate:shuoye_xugouren
    shuoye_xugouren: "虚构刃",
    shuoye_xugouren_info: "对距离2以内的至多两名角色使用，其选择一项：1.你获得其一张牌，然后你们各摸一张牌，2.其受到一点伤害。",
//#noname-kit-end translate:shuoye_xugouren
//#noname-kit-begin translate:shuoye_xugouren_info_append
    shuoye_xugouren_info_append: "遵从于本能的现实主义，还是投身于虚构的集合。",
//#noname-kit-end translate:shuoye_xugouren_info_append

//#noname-kit-begin translate:shuoye_yiguyoutai
    shuoye_yiguyoutai: "乙骨忧太",
//#noname-kit-end translate:shuoye_yiguyoutai
    // 里香是手动注册的隐藏武将，名字/身份翻译写在静态表里，避免联机客机没跑到 content 时显示原始 id
//#noname-kit-begin translate:shuoye_liixiang
    shuoye_liixiang: "祈本里香",
//#noname-kit-end translate:shuoye_liixiang
//#noname-kit-begin translate:shuoye_summon
    shuoye_summon: "召唤",
//#noname-kit-end translate:shuoye_summon
//#noname-kit-begin translate:shuoye_chunai
    shuoye_chunai: "纯爱",
    shuoye_chunai_info: "游戏首轮开始时，你在你的下家召唤【祈本里香】（阵营与你相同）。",
//#noname-kit-end translate:shuoye_chunai
//#noname-kit-begin translate:shuoye_mofang
    shuoye_mofang: "模仿",
    shuoye_mofang_info: "你的回合开始时，你可获得一个里香记录的技能；你发动该技能后，你与里香失去之。",
//#noname-kit-end translate:shuoye_mofang
//#noname-kit-begin translate:shuoye_juzhou
    shuoye_juzhou: "具咒",
    shuoye_juzhou_info: `你对其他角色造成伤害后，可令里香与受到伤害的角色各失去1点体力上限，然后里香对其发动【灵咒】。限定技，出牌阶段，你可与一名角色进行【${get.poptip("shuoye_juzhou_duel")}】。`,
//#noname-kit-end translate:shuoye_juzhou
//#noname-kit-begin translate:shuoye_zhenyanxiangai
    shuoye_zhenyanxiangai: `<span style="background:linear-gradient(90deg,#4a1a8a,#7b3fd4,#b78cf0,#7b3fd4,#4a1a8a);background-size:200% 100%;background-position:0% 50%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;text-shadow:none;font-weight:700;animation:shjTitleFlow 3.2s linear infinite;">真赝</span><span style="background:linear-gradient(90deg,#a3145f,#e0218a,#ff7ac0,#e0218a,#a3145f);background-size:200% 100%;background-position:0% 50%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;text-shadow:none;font-weight:700;animation:shjTitleFlow 3.2s linear infinite;">相爱</span>`,

    shuoye_zhenyanxiangai_info: `限定技，里香首次死亡后解锁。出牌阶段，你选择一项：①里香失去【成佛】然后复活；②修改【${get.poptip("shuoye_juzhou_rewritten")}】。`,
//#noname-kit-end translate:shuoye_zhenyanxiangai
    // 超链接的词条同时写进 translate，联机下即使客机没跑到 poptip 注册也能正常显示中文
//#noname-kit-begin translate:shuoye_juzhou_duel
    shuoye_juzhou_duel: "决斗",
    shuoye_juzhou_duel_info: "此决斗伤害为1+双方手牌数之和的一半（向上取整）；双方的基本牌均视为【杀】；每有一方打出一张【杀】响应，此伤害-1。",
//#noname-kit-end translate:shuoye_juzhou_duel
//#noname-kit-begin translate:shuoye_juzhou_duel2
    shuoye_juzhou_duel2: "决斗",
    shuoye_juzhou_duel2_info: "此决斗伤害固定为1点，无增伤或减伤；双方的基本牌均视为【杀】。",
//#noname-kit-end translate:shuoye_juzhou_duel2
//#noname-kit-begin translate:shuoye_juzhou_rewritten
    shuoye_juzhou_rewritten: "具咒",
    shuoye_juzhou_rewritten_info: `你的回合限一次，开始时或出牌阶段，你可选择自己或里香失去一点体力，你与一名角色【${get.poptip("shuoye_juzhou_duel2")}】，期间双方基本牌均视为【杀】。你与因此受到伤害的角色各摸一张牌，若受到伤害角色非你则使用次数+1，然后发动一次【模仿】。`,
//#noname-kit-end translate:shuoye_juzhou_rewritten
//#noname-kit-begin translate:shuoye_liixiang_chunai
    shuoye_liixiang_chunai: "纯爱",
    shuoye_liixiang_chunai_info: "锁定技，你存活时，乙骨忧太受到的伤害改为1且由你承担。",
//#noname-kit-end translate:shuoye_liixiang_chunai
//#noname-kit-begin translate:shuoye_lingzhou
    shuoye_lingzhou: "灵咒",
    shuoye_lingzhou_info: "你受到一名角色造成的伤害后，或你对一名角色造成伤害后，你可获得并记录其一个你尚未获得的技能。",
//#noname-kit-end translate:shuoye_lingzhou
//#noname-kit-begin translate:shuoye_chengfo
    shuoye_chengfo: "成佛",
    shuoye_chengfo_info: "亡灵技，乙骨忧太发动【真赝相爱】后，你以6/6复活；以此法复活后跳过回合且【灵咒】获得的技能你均无法发动。",
//#noname-kit-end translate:shuoye_chengfo

//#noname-kit-begin translate:shuoye_ruolian
    shuoye_ruolian: "若怜",
//#noname-kit-end translate:shuoye_ruolian
//#noname-kit-begin translate:shuoye_shenpan
    shuoye_shenpan: "审判",
    shuoye_shenpan_info: "每轮限一次，每名角色的回合结束时，若场上有角色本回合获得牌或造成伤害数>2，你可令其中之一本轮技能失效然后执行一个额外回合。",
//#noname-kit-end translate:shuoye_shenpan
//#noname-kit-begin translate:shuoye_buqu
    shuoye_buqu: "不屈",
    shuoye_buqu_info: "你受到大于体力值伤害时对来源造成等量伤害。若其濒死则你回复一点体力。",
//#noname-kit-end translate:shuoye_buqu

//#noname-kit-begin translate:shuoye_chengjinji
    shuoye_chengjinji: "秤金次",
//#noname-kit-end translate:shuoye_chengjinji
    // 参考 REACGN 叶瞬光称号「青滨司命」的逐字上色写法，换成金色系
//#noname-kit-begin translate:shuoye_zuosha
    shuoye_zuosha: `<span class="shs-gold"><span style="color:#FFF6C0">坐</span><span style="color:#FFE27A">杀</span><span style="color:#E0B13C">博</span><span style="color:#FFD24A">徒</span></span>`,
    shuoye_zuosha_info: "限定技，每7回合刷新，一名角色的回合开始或你濒死时，你可进行抽奖，若失败，你失去一点体力选择获得其中一张牌。否则触发对应效果。",
//#noname-kit-end translate:shuoye_zuosha

//#noname-kit-begin translate:shuoye_zuosha_fx
    shuoye_zuosha_fx: `<span style="font-size:0">&nbsp;</span>`,
    shuoye_zuosha_fx_info: "坐杀博徒当前触发的所有效果（含剩余回合），鼠标悬停或点击可查看完整列表。",
//#noname-kit-end translate:shuoye_zuosha_fx
//#noname-kit-begin translate:shuoye_zuosha_debug
    shuoye_zuosha_debug: "调试",
    shuoye_zuosha_debug_info: "调试用：指定下次抽奖三张牌的花色、点数与牌名。",
//#noname-kit-end translate:shuoye_zuosha_debug
    // 只给按钮写中文名，不写 _info：武将牌技能栏要求存在 _info 才列出，因此这两条仍保持隐藏
//#noname-kit-begin translate:shuoye_zuosha_any2
    shuoye_zuosha_any2: "同点",
//#noname-kit-end translate:shuoye_zuosha_any2
//#noname-kit-begin translate:shuoye_zuosha_any3
    shuoye_zuosha_any3: "同名",
//#noname-kit-end translate:shuoye_zuosha_any3

//#noname-kit-begin translate:shuoye_dilutianfeng
    shuoye_dilutianfeng: "帝录天锋",
//#noname-kit-end translate:shuoye_dilutianfeng
//#noname-kit-begin translate:shuoye_fazhou
    shuoye_fazhou: "法咒",
    shuoye_fazhou_info: "锁定技，你参与的伤害或体力流失事件的数值改为目标体力上限的1/4，向上取整。",
//#noname-kit-end translate:shuoye_fazhou
//#noname-kit-begin translate:shuoye_fenghao
    shuoye_fenghao: "锋毫",
    shuoye_fenghao_info: "你使用【杀】结算后，若目标体力值减少，你可与其各失去1点体力；否则你令其失去1点体力，然后其增加等量体力上限。",
//#noname-kit-end translate:shuoye_fenghao
//#noname-kit-begin translate:shuoye_cangshu
    shuoye_cangshu: "苍书",
    shuoye_cangshu_info: "你对其他角色使用牌时，你的已损体力值视为目标额外体力上限。你体力值减少后，下一次造成大于1点伤害时，你摸一张牌并回复1点体力。你使用【杀】的次数+已损体力值。",
//#noname-kit-end translate:shuoye_cangshu

//#noname-kit-begin translate:shuoye_leinhaite
    shuoye_leinhaite: "莱茵哈特",
//#noname-kit-end translate:shuoye_leinhaite
//#noname-kit-begin translate:shuoye_kuimie
    shuoye_kuimie: "溃灭",
    shuoye_kuimie_info: "锁定技，你受到伤害+1。拥有护甲的角色恢复体力时需摸一张牌并交给你两张牌。",
//#noname-kit-end translate:shuoye_kuimie
//#noname-kit-begin translate:shuoye_mingfu
    shuoye_mingfu: "冥府",
    shuoye_mingfu_info: "你受伤后若无护甲，获得一点护甲，回复一点体力获得伤害来源一张牌，然后此技能本回合失效。",
//#noname-kit-end translate:shuoye_mingfu
//#noname-kit-begin translate:shuoye_luli
    shuoye_luli: "陆离",
    shuoye_luli_info: "你造成伤害时，可令此伤害+1，然后你与目标各获得1点护甲。",
//#noname-kit-end translate:shuoye_luli
//#noname-kit-begin translate:shuoye_longyan
    shuoye_longyan: "龙琰",
//#noname-kit-end translate:shuoye_longyan
//#noname-kit-begin translate:shuoye_longqi
    shuoye_longqi: "龙契",
    shuoye_longqi_info: "转换技，初始阴。你的红色牌均视为阴【万箭齐发】/阳【桃】，黑色牌均视为阴【闪】/阳【南蛮入侵】；使用或打出后摸一张牌（此牌本回合无法使用），然后切换形态。你的牌无视防具且只能指定单目标。",
//#noname-kit-end translate:shuoye_longqi
//#noname-kit-begin translate:shuoye_shengyuxieyan
    shuoye_shengyuxieyan: "圣谕邪魇",
//#noname-kit-end translate:shuoye_shengyuxieyan
//#noname-kit-begin translate:shuoye_xukong
    shuoye_xukong: "墟埪",
    shuoye_xukong_info: "锁定技，你的牌不可被响应，无距离限制且伤害-1。对其他角色使用时，你选择其中一名目标随机弃置一张牌。",
//#noname-kit-end translate:shuoye_xukong
//#noname-kit-begin translate:shuoye_jingshi
    shuoye_jingshi: "净世",
    shuoye_jingshi_info: "出牌阶段限一次，你可弃置任意名其他角色区域内至多共X（你的手牌数）张牌，然后交给这些角色等量牌。",
//#noname-kit-end translate:shuoye_jingshi
//#noname-kit-begin translate:shuoye_shengxie
    shuoye_shengxie: "圣邪",
    shuoye_shengxie_info: "你弃置其他角色牌时，其中每有一张：基本，你摸一张牌；锦囊，该角色失去一点体力；装备，该角色本回合一个随机技能失效并弃置一张牌。",
//#noname-kit-end translate:shuoye_shengxie
//#noname-kit-begin translate:shuoye_cishenjiwujian
    shuoye_cishenjiwujian: `<span class="shs-gold"><span style="color:#241830">此</span><span style="color:#33224a">身</span><span style="color:#503a6e">即</span><span style="color:#33224a">无</span><span style="color:#241830">间</span></span>`,
    shuoye_cishenjiwujian_info: "每回合首次有三种类型牌进入弃牌堆时，你令一名角色获得其中不同种类各一张，然后令其受到手牌种类增加量（至多2）的无来源伤害，若其未因此受伤则体力上限-1。一名角色因此死亡你体力上限+1并恢复一点体力。",
//#noname-kit-end translate:shuoye_cishenjiwujian
//#noname-kit-begin translate:shuoye_majunke
    shuoye_majunke: "蟆郡苛",
//#noname-kit-end translate:shuoye_majunke
//#noname-kit-begin translate:shuoye_yuantoushanwo
    shuoye_yuantoushanwo: "猿投山涡",
//#noname-kit-end translate:shuoye_yuantoushanwo
//#noname-kit-begin translate:shuoye_shebengnainyin
    shuoye_shebengnainyin: "蛇崩乃音",
//#noname-kit-end translate:shuoye_shebengnainyin
//#noname-kit-begin translate:shuoye_quanmoutianbaohuo
    shuoye_quanmoutianbaohuo: "犬牟田宝火",
//#noname-kit-end translate:shuoye_quanmoutianbaohuo
//#noname-kit-begin translate:shuoye_mankanshizhenzi
    shuoye_mankanshizhenzi: "满舰饰真子",
//#noname-kit-end translate:shuoye_mankanshizhenzi
//#noname-kit-begin translate:shuoye_luotong
    shuoye_luotong: "萝统",
//#noname-kit-end translate:shuoye_luotong
//#noname-kit-begin translate:shuoye_yizhisilang
    shuoye_yizhisilang: "伊织糸郎",
//#noname-kit-end translate:shuoye_yizhisilang
//#noname-kit-begin translate:shuoye_richekuanjian
    shuoye_richekuanjian: "日车宽见",
//#noname-kit-end translate:shuoye_richekuanjian
//#noname-kit-begin translate:shuoye_sifu
    shuoye_sifu: "死缚",
    shuoye_sifu_info: "一名角色受到牌造成的伤害时，你可摸一张牌，然后若不为则你将伤害转移至你，记录牌名。你仅有摸牌和出牌阶段。",
//#noname-kit-end translate:shuoye_sifu
//#noname-kit-begin translate:shuoye_woxin
    shuoye_woxin: "我心",
    shuoye_woxin_info: "你非因此法对其他角色使用牌时若有记录，可清除最后一项视为对同一目标使用之，然后[死缚]失效至记录归零。一名角色的回合结束时，若你本回合未受到伤害，可视为使用[火攻]。",
//#noname-kit-end translate:shuoye_woxin
//#noname-kit-begin translate:shuoye_tianxin
    shuoye_tianxin: "天心",
    shuoye_tianxin_info: "其他角色对你使用牌时，或其他角色在你的回合内首次使用牌时，你可摸一张牌。<br>· 一级：转换技，阴：弃1张牌，若与被使用的牌同名则令此牌无效。阳：弃对方一张牌，若此牌与被使用的牌不同类型则对其造成一点伤害。<br>· 二级：获得对方一张牌并弃一张牌，若与被使用的牌类型不同则令此牌无效并对其造成一点伤害。",
//#noname-kit-end translate:shuoye_tianxin
//#noname-kit-begin translate:shuoye_kaiyan
    shuoye_kaiyan: "开眼",
    shuoye_kaiyan_info: "觉醒技，你发动过[天心]的回合脱离濒死后升级[天心]。",
//#noname-kit-end translate:shuoye_kaiyan
//#noname-kit-begin translate:shuoye_hezou
    shuoye_hezou: "合奏",
    shuoye_hezou_info: "每名角色的装备区首次非因你的技能置入装备时，你获得之并将其置于武将牌上称为[音]，你每有一张[音]摸牌数+1，其他人计算与你距离+1，出杀数+1。",
//#noname-kit-end translate:shuoye_hezou
//#noname-kit-begin translate:shuoye_yuyin
    shuoye_yuyin: "余音",
    shuoye_yuyin_info: "你受到伤害后若进入濒死，恢复一点体力令一名角色获得并装备一张[音]，其使用与之同花色牌时摸一张牌，否则弃一张牌或受到你一点伤害。",
//#noname-kit-end translate:shuoye_yuyin
//#noname-kit-begin translate:shuoye_tanzhuang
    shuoye_tanzhuang: "探装",
    shuoye_tanzhuang_info: "一张未记录过牌对你生效后你记录之。一名角色使用同名牌时你可移去此记录令此牌无效或额外结算一次。",
//#noname-kit-end translate:shuoye_tanzhuang
//#noname-kit-begin translate:shuoye_jiuli
    shuoye_jiuli: "究理",
    shuoye_jiuli_info: "【探装】记录牌因使用进入弃牌堆时，若【究】无同名牌你获得之并置于武将牌上称为[究]。你非因此法使用或被使用牌时可用其与来源/目标拼点，若胜你视为使用该牌。",
//#noname-kit-end translate:shuoye_jiuli
//#noname-kit-begin translate:shuoye_zongyu
    shuoye_zongyu: "纵欲",
    shuoye_zongyu_info: "游戏开始时你选择一名角色，其造成伤害后你摸一张牌称为[金]。你使用[金]造成伤害-1，使用其他牌造成伤害+1。",
//#noname-kit-end translate:shuoye_zongyu
//#noname-kit-begin translate:shuoye_zongyu_mark
    shuoye_zongyu_mark: "友",
    shuoye_zongyu_mark_info: "被满舰饰真子的【纵欲】选择：其造成伤害后，满舰饰真子摸一张牌并称为[金]。",
//#noname-kit-end translate:shuoye_zongyu_mark
//#noname-kit-begin translate:shuoye_youji
    shuoye_youji: "友击",
    shuoye_youji_info: "你手牌中[金] ① > 其他牌时，你使用牌随机额外指定一个目标。② < 其他牌时，[纵欲]选择角色视为对同目标使用同名牌。",
//#noname-kit-end translate:shuoye_youji
//#noname-kit-begin translate:shuoye_qinzheng
    shuoye_qinzheng: "勤政",
    shuoye_qinzheng_info: "蓄力技0/16。你使用或打出实体牌为3/5/8倍数时，蓄力点+1。当你需要时可消耗相应蓄力点视为使用或打出②闪/杀③桃/酒④决斗/无中生有。",
//#noname-kit-end translate:shuoye_qinzheng
//#noname-kit-begin translate:shuoye_renkang
    shuoye_renkang: "仁抗",
    shuoye_renkang_info: "你使用或打出的牌类别与上一张相同时，可无次数限制使用一张牌并弃置一张牌；不同，则摸一张牌。",
//#noname-kit-end translate:shuoye_renkang
//#noname-kit-begin translate:shuoye_zhiyi
    shuoye_zhiyi: "织衣",
    shuoye_zhiyi_info: "出牌阶段限一次，你可令一名角色随机获得并装备一件防具，此防具额外拥有随机1~5个其他装备的效果，每有一种该角色弃置两张手牌，不足改为失去一点体力。此装备离开装备区时防止之，改为失去一项装备效果。",
//#noname-kit-end translate:shuoye_zhiyi
//#noname-kit-begin translate:shuoye_caiyan
    shuoye_caiyan: "裁研",
    shuoye_caiyan_info: "一名角色触发装备效果后，若未记录你记录之，否则你摸一张牌。",
//#noname-kit-end translate:shuoye_caiyan
    "#ext:朔夜/audio/skill/shuoye_qinzheng1": "夫国之有民，犹水之有舟，停则以安，扰则以危。",
    "#ext:朔夜/audio/skill/shuoye_qinzheng2": "治疾及其未笃，除患贵其莫深。",
//#noname-kit-begin translate:shuoye_zonglan
    shuoye_zonglan: "纵览",
    shuoye_zonglan_info: "每回合各限一次，一名角色令其他角色失去牌/造成伤害时，若未记录至2则记录之，总数为X。",
//#noname-kit-end translate:shuoye_zonglan
//#noname-kit-begin translate:shuoye_fuzhu
    shuoye_fuzhu: "伏诛",
    shuoye_fuzhu_info: "每轮结束时，所有角色可依次选择一名角色令其摸一张牌，然后你可发动[赐死]，否则被选择次数最多者失去X点体力并进入濒死结算。然后清除其记录。若其死亡你刷新[赐死]。",
//#noname-kit-end translate:shuoye_fuzhu
//#noname-kit-begin translate:shuoye_cisi
    shuoye_cisi: "赐死",
    shuoye_cisi_info: "限定技，你可选择一名角色，你从弃牌堆获得两张牌并展示两张牌，若牌面信息均与其记录有关，被选择角色可失去X点体力令你重新展示未展示过的牌，否则其执行[伏诛]后半效果。",
//#noname-kit-end translate:shuoye_cisi
    shuoye_zonglan_record: "纵览",
//#noname-kit-begin translate:shuoye_jiu
    shuoye_jiu: "究",
//#noname-kit-end translate:shuoye_jiu
//#noname-kit-begin translate:shuoye_yin
    shuoye_yin: "音",
//#noname-kit-end translate:shuoye_yin
//#noname-kit-begin translate:shuoye_jin
    shuoye_jin: "金",
//#noname-kit-end translate:shuoye_jin
//#noname-kit-begin translate:shuoye_zhiyi_guard
    shuoye_zhiyi_guard: "织衣",
    shuoye_zhiyi_guard_info: "此装备离开装备区时防止之，改为失去一项装备效果。",
//#noname-kit-end translate:shuoye_zhiyi_guard
    shuoye_zonglan_record_info: "纵览记录：造成伤害和令其他角色失去牌的次数。",

    // =====【跛脚羊】困兽之笼 =====
//#noname-kit-begin translate:shuoye_bojiaoyang
    shuoye_bojiaoyang: "跛脚羊",
//#noname-kit-end translate:shuoye_bojiaoyang
    // 称号走 characterTitle.js，名字不加前缀（_prefix 仅用于从显示名中剥离前缀）
    // 未列入 characterSort 的武将自动归入 shuoye_sort_shuoye，补上分页名
//#noname-kit-begin translate:shuoye_sort_shuoye
    shuoye_sort_shuoye: "其他",
//#noname-kit-end translate:shuoye_sort_shuoye
//#noname-kit-begin translate:shuoye_zhigu
    shuoye_zhigu: "桎梏",
    shuoye_zhigu_info: "锁定技，当你不处于【围笼】状态时，你造成的伤害-1；当你处于【围笼】状态时，你受到的伤害-1。",
//#noname-kit-end translate:shuoye_zhigu
//#noname-kit-begin translate:shuoye_weilong
    shuoye_weilong: "围笼",
    shuoye_weilong_info: "蓄力技（4/10），出牌阶段限一次，你可消耗4点蓄力点，令场上至少两名角色进入【围笼】状态。此技能发动后，你下一次发动此技能的消耗改为2；若本次消耗已为2，则改为4。你的回合开始时，解除场上所有【围笼】状态。<br>【围笼】状态：只能对同样处于【围笼】状态的角色使用牌，也只能成为这些角色使用牌的目标。",
//#noname-kit-end translate:shuoye_weilong
//#noname-kit-begin translate:shuoye_polong
    shuoye_polong: "破笼",
    shuoye_polong_info: "出牌阶段限一次，你可解除你自身的【围笼】状态。其他角色于其出牌阶段，可弃置一张【杀】，解除其自身的【围笼】状态。",
//#noname-kit-end translate:shuoye_polong
//#noname-kit-begin translate:shuoye_polong_other
    shuoye_polong_other: "破笼",
    shuoye_polong_other_info: "出牌阶段，你可弃置一张【杀】，解除自身的【围笼】状态。",
//#noname-kit-end translate:shuoye_polong_other
//#noname-kit-begin translate:shuoye_yuanhun
    shuoye_yuanhun: "怨魂",
    shuoye_yuanhun_info: "每名角色每回合限一次，当一名角色使用伤害牌结算结束后，你可摸一张牌，并选择一项：①获得X+1点蓄力点（X为本次使用此牌实际造成的伤害总和）；②获得此伤害牌。你以此法获得的伤害牌不计入手牌上限。",
//#noname-kit-end translate:shuoye_yuanhun
//#noname-kit-begin translate:shuoye_weilong_effect
    shuoye_weilong_effect: "围笼",
//#noname-kit-end translate:shuoye_weilong_effect
//#noname-kit-begin translate:shuoye_weilong_effect_bg
    shuoye_weilong_effect_bg: "笼",
//#noname-kit-end translate:shuoye_weilong_effect_bg
//#noname-kit-begin translate:shuoye_weilong_mark
    shuoye_weilong_mark: "围笼",
//#noname-kit-end translate:shuoye_weilong_mark
//#noname-kit-begin translate:shuoye_weilong_mark_bg
    shuoye_weilong_mark_bg: "笼",
//#noname-kit-end translate:shuoye_weilong_mark_bg
//#noname-kit-begin translate:shuoye_yuanhun_tag
    shuoye_yuanhun_tag: "怨魂",
//#noname-kit-end translate:shuoye_yuanhun_tag
//#noname-kit-begin translate:shuoye_yuelong
    shuoye_yuelong: "跃笼",
    shuoye_yuelong_info: "出牌阶段限一次，你可令你的下一张【杀】无距离限制且无法被闪避。若此【杀】结算时你处于【围笼】状态，你摸一张牌。此效果可跨回合累积，每使用一张【杀】消耗一次。",
    shuoye_yuelong_bg: "跃",
//#noname-kit-end translate:shuoye_yuelong
//#noname-kit-begin translate:shuoye_weiyan
shuoye_weiyan: "胃炎",
//#noname-kit-end translate:shuoye_weiyan
//#noname-kit-begin translate:shuoye_zhuangshi
shuoye_zhuangshi: "壮誓",
    shuoye_zhuangshi_info: "出牌阶段限一次，你可令一名角色失去X（任意，小于其体力值）体力弃置等量牌，其接下来对其他角色使用X张牌无任何限制且不可响应。本回合受到伤害-X。下次摸牌+X张。",
//#noname-kit-end translate:shuoye_zhuangshi
//#noname-kit-begin translate:shuoye_yinzhan
shuoye_yinzhan: "饮战",
    shuoye_yinzhan_info: "你造成伤害时若体力值不大于其，此伤害+1。手牌数不大于其，其弃置一张牌。乘势：你回复一点体力并获得弃置牌，然后可以失去一点体力增加一点体力上限摸一张牌。",
//#noname-kit-end translate:shuoye_yinzhan
//#noname-kit-begin translate:shuoye_zhongao
shuoye_zhongao: "忠傲",
    shuoye_zhongao_info: "使命技：游戏开始时，你获得[狂骨]。成功：你击杀一名角色，修改【狂骨】。失败：失救，恢复体力至1，失去[壮誓]，狂骨添加" + get.poptip("rule_beishui") + "：失去一点体力摸两张牌。",
//#noname-kit-end translate:shuoye_zhongao
//#noname-kit-begin translate:shuoye_kuanggu
shuoye_kuanggu: "狂骨",
    shuoye_kuanggu_info: "当你对距离1以内角色造成伤害时，你可摸一张牌或回复一点体力。",
//#noname-kit-end translate:shuoye_kuanggu
//#noname-kit-begin translate:shuoye_leidianyayi
    shuoye_leidianyayi: "雷电芽衣",
//#noname-kit-end translate:shuoye_leidianyayi
//#noname-kit-begin translate:shuoye_yulei
    shuoye_yulei: "御雷",
    shuoye_yulei_info: `游戏开始时你装备${get.poptip("shuoye_tianjizhijing")}。`,
//#noname-kit-end translate:shuoye_yulei
//#noname-kit-begin translate:shuoye_huangshan
    shuoye_huangshan: "荒闪",
    shuoye_huangshan_info: `你的黑色牌均可视为[闪]。每回合限一次，你可直接对一名角色使用[闪]，目标可打出[杀]无效之。你使用或打出[闪]生效时令一名角色进行${get.poptip("fulei")}判定。`,
//#noname-kit-end translate:shuoye_huangshan
//#noname-kit-begin translate:shuoye_huangshan_zhi
    shuoye_huangshan_zhi: "荒闪",
    shuoye_huangshan_zhi_info: "你的黑色牌均可视为[闪]。",
//#noname-kit-end translate:shuoye_huangshan_zhi
//#noname-kit-begin translate:shuoye_huangshan_used
    shuoye_huangshan_used: "荒闪",
    shuoye_huangshan_used_info: `你使用或打出[闪]生效时令一名角色进行${get.poptip("fulei")}判定。`,
//#noname-kit-end translate:shuoye_huangshan_used
//#noname-kit-begin translate:shuoye_shenxian_2
    shuoye_shenxian_2: "神现",
    shuoye_shenxian_2_info: "一名其他角色使用[闪]后你可使用一张牌。",
//#noname-kit-end translate:shuoye_shenxian_2
//#noname-kit-begin translate:shuoye_shenxian_3
    shuoye_shenxian_3: "神现",
    shuoye_shenxian_3_info: "一名角色受到雷电伤害时你可令其-1/+1。",
//#noname-kit-end translate:shuoye_shenxian_3
//#noname-kit-begin translate:shuoye_huoying
    shuoye_huoying: "祸影",
    shuoye_huoying_info: "你每回合首次受到或造成伤害后可弃置任意张牌获得等量不计入手牌上限的随机花色点数[影]，然后令一名角色获得其中的红色[影]。每回合限一次，这些牌可视为任意非伤害基本牌或普通锦囊牌使用或打出。",
//#noname-kit-end translate:shuoye_huoying
//#noname-kit-begin translate:shuoye_huoying_ying
    shuoye_huoying_ying: "祸影",
    shuoye_huoying_ying_info: "每回合限一次，你可将一张【影】视为任意非伤害基本牌或普通锦囊牌使用或打出。",
//#noname-kit-end translate:shuoye_huoying_ying
//#noname-kit-begin translate:shuoye_huoying_guest
    shuoye_huoying_guest: "祸影",
    shuoye_huoying_guest_info: "每回合限一次，你可将获得的红色【影】视为任意非伤害基本牌或普通锦囊牌使用。",
//#noname-kit-end translate:shuoye_huoying_guest
//#noname-kit-begin translate:shuoye_huoying_guest_keep
    shuoye_huoying_guest_keep: "祸影",
    shuoye_huoying_guest_keep_info: "失去全部红色【影】后移除此效果。",
//#noname-kit-end translate:shuoye_huoying_guest_keep
//#noname-kit-begin translate:shuoye_julijialuo
    shuoye_julijialuo: "俱利伽罗",
    shuoye_julijialuo_info: "体力1，优先承担体流与伤害且不会溢出，一张黑色牌非因使用进入弃牌堆时获得之置于武将牌上称为[鸣]。芽衣受到/造成伤害后将一张[鸣]当做[闪]对来源/目标使用。",
//#noname-kit-end translate:shuoye_julijialuo
//#noname-kit-begin translate:shuoye_julijialuo_take
    shuoye_julijialuo_take: "俱利伽罗",
    shuoye_julijialuo_take_info: "优先承担雷电芽衣受到的伤害与体力流失，且不会溢出。",
//#noname-kit-end translate:shuoye_julijialuo_take
//#noname-kit-begin translate:shuoye_julijialuo_ming
    shuoye_julijialuo_ming: "俱利伽罗",
    shuoye_julijialuo_ming_info: "一张黑色牌非因使用进入弃牌堆时获得之置于武将牌上称为[鸣]。",
//#noname-kit-end translate:shuoye_julijialuo_ming
//#noname-kit-begin translate:shuoye_julijialuo_dealt
    shuoye_julijialuo_dealt: "俱利伽罗",
    shuoye_julijialuo_dealt_info: "雷电芽衣造成伤害后将一张[鸣]当做[闪]对目标使用。",
//#noname-kit-end translate:shuoye_julijialuo_dealt
//#noname-kit-begin translate:shuoye_tianjizhijing
    shuoye_tianjizhijing: "天殛之境",
    shuoye_tianjizhijing_info: "使用黑色牌可额外结算一次。其他武器进入装备区时改为重铸之。",
//#noname-kit-end translate:shuoye_tianjizhijing
//#noname-kit-begin translate:shuoye_tianjizhijing_skill
    shuoye_tianjizhijing_skill: "天殛之境",
    shuoye_tianjizhijing_skill_info: "使用黑色牌可额外结算一次。其他武器进入装备区时改为重铸之。",
//#noname-kit-end translate:shuoye_tianjizhijing_skill
//#noname-kit-begin translate:shuoye_tianjizhijing_extra
    shuoye_tianjizhijing_extra: "天殛之境",
    shuoye_tianjizhijing_extra_info: "你使用黑色牌可令其额外结算一次。",
//#noname-kit-end translate:shuoye_tianjizhijing_extra
//#noname-kit-begin translate:shuoye_tianjizhijing_recast
    shuoye_tianjizhijing_recast: "天殛之境",
    shuoye_tianjizhijing_recast_info: "其他武器进入你的装备区时改为重铸之。",
//#noname-kit-end translate:shuoye_tianjizhijing_recast
//#noname-kit-begin translate:shuoye_julijialuo_hurt
    shuoye_julijialuo_hurt: "俱利伽罗",
    shuoye_julijialuo_hurt_info: "雷电芽衣受到的伤害被俱利伽罗承担后，将一张[鸣]当做[闪]对来源使用。",
//#noname-kit-end translate:shuoye_julijialuo_hurt
//#noname-kit-begin translate:shuoye_pijiji_faq
    shuoye_pijiji_faq: "否极技",
    shuoye_pijiji_faq_info: "否极技是一种技能标签（封装），该技能有至少两个选项分支，每个分支每局游戏限一次，若所有分支都被选择过后，则重置此技能所有选项的选择次数，然后若该技能有『泰来』，则执行之。",
//#noname-kit-end translate:shuoye_pijiji_faq
//#noname-kit-begin translate:shuoye_julijialuo_faq
    shuoye_julijialuo_faq: "俱利伽罗",
    shuoye_julijialuo_faq_info: "雷电芽衣的副将。体力1，优先承担雷电芽衣受到的伤害与体力流失且不会溢出；一张黑色牌非因使用进入弃牌堆时，获得之置于武将牌上称为【鸣】；雷电芽衣受到或造成伤害后，将一张【鸣】当做【闪】对来源或目标使用。",
//#noname-kit-end translate:shuoye_julijialuo_faq
//#noname-kit-begin translate:shuoye_zhuifeng_use
    "shuoye_zhuifeng_use": "椎坚【次数】",
    "shuoye_zhuifeng_use_info": "出牌阶段限一次，你可以弃置任意张装备牌，或失去任意点体力，增加等量使用次数。",
//#noname-kit-end translate:shuoye_zhuifeng_use
//#noname-kit-begin translate:shuoye_sanlunxia
    shuoye_sanlunxia: "三轮霞",
//#noname-kit-end translate:shuoye_sanlunxia
//#noname-kit-begin translate:shuoye_sanlun
    shuoye_sanlun: "三轮",
    shuoye_sanlun_info: `你可${get.poptip("shuoye_sanlun_adapt")}三类效果。`,
//#noname-kit-end translate:shuoye_sanlun
//#noname-kit-begin translate:shuoye_yinliu
    shuoye_yinliu: "阴流",
    shuoye_yinliu_info: "出牌阶段限一次，你可令一名角色本回合技能失效，然后你对其使用牌无任何限制且牌伤害-1。",
//#noname-kit-end translate:shuoye_yinliu
//#noname-kit-begin translate:shuoye_shufu
    shuoye_shufu: "束缚",
    shuoye_shufu_info: "牌堆底一张牌对你可见。你可如手牌般使用或打出之，每以此法使用牌时下次获得牌需弃一张牌。",
//#noname-kit-end translate:shuoye_shufu
//#noname-kit-begin translate:shuoye_sanlun_adapt
    shuoye_sanlun_adapt: "适应",
    shuoye_sanlun_adapt_info: "以下效果各只需适应一次，最多适应 3 种。<br>牌（按牌名，普通杀/火杀/雷杀等属性【杀】分开计算）：该牌对你无效，且不能用于响应你的牌。<br>技能（按技能名）：其指定你时整体取消。<br>技能造成的伤害、失去体力、失去体力上限、翻面：你不会被翻至背面。<br>造成伤害：你造成的伤害 +1。<br>弃牌：弃牌阶段的弃牌数 -1，此后你每弃一次牌再 -1。<br>摸牌：每次摸牌 +1（至多 +3），此后你每摸一次牌再 +1。",
//#noname-kit-end translate:shuoye_sanlun_adapt
    // ===== 【无敌少侠】全局侠 / Invincible =====
//#noname-kit-begin translate:shuoye_nuolan
    shuoye_nuolan: "诺兰",
//#noname-kit-end translate:shuoye_nuolan
//#noname-kit-begin translate:shuoye_make
    shuoye_make: "马克",
//#noname-kit-end translate:shuoye_make
//#noname-kit-begin translate:shuoye_zhengfu
    shuoye_zhengfu: "征服",
    shuoye_zhengfu_ab: "【征服】",
    shuoye_zhengfu_info: `使命技，出牌阶段限一次，你可摸两张牌，然后可令一名角色观看并获得你的一张手牌，这些牌无任何限制且不计入次数限制，伤害与回复量+1。成功：其使用这些牌击杀角色，你获得${get.poptip("shuoye_weitelumu_chongji")}。失败：这些牌对你造成伤害或令你回复体力，你获得${get.poptip("shuoye_weitelumu_zitai")}${get.poptip("shuoye_weitelumu_zhouji")}${get.poptip("shuoye_weitelumu_baoQuan")}。`,
//#noname-kit-end translate:shuoye_zhengfu
//#noname-kit-begin translate:shuoye_weitelumu_feixing
    shuoye_weitelumu_feixing: "维特鲁姆飞行",
    shuoye_weitelumu_feixing_ab: "【维特鲁姆飞行】",
    shuoye_weitelumu_feixing_info: "出牌阶段结束时，你可与一名其他角色交换座位，然后你与其各可使用一张牌。",
//#noname-kit-end translate:shuoye_weitelumu_feixing
//#noname-kit-begin translate:shuoye_weitelumu_shoudao
    shuoye_weitelumu_shoudao: "维特鲁姆手刀",
    shuoye_weitelumu_shoudao_ab: "【维特鲁姆手刀】",
    shuoye_weitelumu_shoudao_info: "锁定技，你对一名角色造成伤害后，若其体力值颜色发生变化，其失去1点体力。",
//#noname-kit-end translate:shuoye_weitelumu_shoudao
//#noname-kit-begin translate:shuoye_weitelumu_zitai
    shuoye_weitelumu_zitai: "维特鲁姆姿态",
    shuoye_weitelumu_zitai_ab: "【维特鲁姆姿态】",
    shuoye_weitelumu_zitai_info: "锁定技，你的摸牌阶段摸牌数、出【杀】次数上限、攻击距离均改为你的体力上限。",
//#noname-kit-end translate:shuoye_weitelumu_zitai
//#noname-kit-begin translate:shuoye_weitelumu_zhouji
    shuoye_weitelumu_zhouji: "维特鲁姆肘击",
    shuoye_weitelumu_zhouji_ab: "【维特鲁姆肘击】",
    shuoye_weitelumu_zhouji_info: "当你造成或受到伤害时，你可摸一张牌令此伤害+1或-1；然后受到/造成此伤害的角色可弃置一张牌令此伤害不变。",
//#noname-kit-end translate:shuoye_weitelumu_zhouji
//#noname-kit-begin translate:shuoye_weitelumu_baoQuan
    shuoye_weitelumu_baoQuan: "维特鲁姆抱拳",
    shuoye_weitelumu_baoQuan_ab: "【维特鲁姆抱拳】",
    shuoye_weitelumu_baoQuan_info: "你可将两张同名牌当一张牌使用，其伤害/回复基数+1。若此牌未造成伤害也未回复体力，结算后你摸一张牌。",
//#noname-kit-end translate:shuoye_weitelumu_baoQuan
//#noname-kit-begin translate:shuoye_weitelumu_chongji
    shuoye_weitelumu_chongji: "维特鲁姆冲击",
    shuoye_weitelumu_chongji_ab: "【维特鲁姆冲击】",
    shuoye_weitelumu_chongji_info: "出牌阶段限一次，你可将至少两张手牌当【兵临城下】使用，此牌的展示数+底牌的花色种类数。",
//#noname-kit-end translate:shuoye_weitelumu_chongji
//#noname-kit-begin translate:shuoye_weitelumu_binglin
    shuoye_weitelumu_binglin: "兵临城下",
    shuoye_weitelumu_binglin_info: "出牌阶段，对一名其他角色使用。展示牌堆顶的四张牌外加底牌花色种类数张牌，其中每张【杀】依次对该角色使用，其余牌置回牌堆顶。",
//#noname-kit-end translate:shuoye_weitelumu_binglin
//#noname-kit-begin translate:shuoye_zhaoyun
    shuoye_zhaoyun: "赵云",
//#noname-kit-end translate:shuoye_zhaoyun
//#noname-kit-begin translate:shuoye_longhun
    shuoye_longhun: "龙魂",
    shuoye_longhun_info: "你可将如下花色视为对应牌使用或打出♥桃♠无懈可击♣闪♦火杀。以此法使用牌后你可弃置一张牌视为使用弃置花色对应牌。若为同花色则可弃置一名角色一张牌。",
//#noname-kit-end translate:shuoye_longhun
//#noname-kit-begin translate:shuoye_longhun_use
    shuoye_longhun_use: "龙魂",
//#noname-kit-end translate:shuoye_longhun_use
//#noname-kit-begin translate:shuoye_juejing
    shuoye_juejing: "绝境",
    shuoye_juejing_info: "你进入或脱离濒死可摸一张牌。",
//#noname-kit-end translate:shuoye_juejing
//#noname-kit-begin translate:shuoye_chidan
    shuoye_chidan: "赤胆",
    shuoye_chidan_info: "锁定技，你的手牌上限为体力上限。你体力值变化一点后可交给一名其他角色1张牌，你摸1张牌。",
//#noname-kit-end translate:shuoye_chidan
//#noname-kit-begin translate:shuoye_qinggang
    shuoye_qinggang: "青釭",
    shuoye_qinggang_info: "你的【杀】造成伤害时获得对方武器。你对一名角色使用【杀】时若其无武器可令其从游戏外获得并装备随机花色点数【青釭剑】。",
//#noname-kit-end translate:shuoye_qinggang
//#noname-kit-begin translate:shuoye_longhun_wuxie
    shuoye_longhun_wuxie: "龙魂",
//#noname-kit-end translate:shuoye_longhun_wuxie
//#noname-kit-begin translate:shuoye_shanxian
    shuoye_shanxian:'甚贤',
    shuoye_shanxian_info:'锁定技，当其他角色因弃置而失去基本牌时，你摸一张牌。',
//#noname-kit-end translate:shuoye_shanxian
//#noname-kit-begin translate:shuoye_cuige
    shuoye_cuige: "崔格",
//#noname-kit-end translate:shuoye_cuige
//#noname-kit-begin translate:shuoye_tiewan
    shuoye_tiewan: "铁腕",
    shuoye_tiewan_ab: "【铁腕】",
    shuoye_tiewan_info: "主公技，游戏开始时，与你阵营不同角色可选择是否调整至与你阵营相同。与你阵营相同角色击杀不同角色后，你可令一名角色失去一个阶段/技能。若均投降，则最后一名死亡。",
//#noname-kit-end translate:shuoye_tiewan
//#noname-kit-begin translate:shuoye_feixing
    shuoye_feixing: "维特鲁姆飞行",
    shuoye_feixing_ab: "【维特鲁姆飞行】",
    shuoye_feixing_info: "每轮限一次，一名角色的回合结束时，你可令其与一名角色交换位置，然后双方各可使用一张牌。",
//#noname-kit-end translate:shuoye_feixing
//#noname-kit-begin translate:shuoye_zitai
    shuoye_zitai: "维特鲁姆姿态",
    shuoye_zitai_ab: "【维特鲁姆姿态】",
    shuoye_zitai_info: "你的摸牌/出杀/攻击距离数改为体力上限。",
//#noname-kit-end translate:shuoye_zitai
//#noname-kit-begin translate:shuoye_zhili
    shuoye_zhili: "维特鲁姆之力",
    shuoye_zhili_ab: "【维特鲁姆之力】",
    shuoye_zhili_info: "持恒技，你体力值/体力上限减少时，若不小于2，你免疫之，摸等量牌。你使用伤害牌造成伤害时若<2，令伤害改为2，你摸一张牌。",
//#noname-kit-end translate:shuoye_zhili
//#noname-kit-begin translate:shuoye_silie
    shuoye_silie: "维特鲁姆撕裂",
    shuoye_silie_ab: "【维特鲁姆撕裂】",
    shuoye_silie_info: "持恒技，一名角色非因此法对/受到你造成伤害时，若其体力上限/手牌数不小于你，调整至与你相同。否则你可令其本回合无法使用或打出牌，然后你对其使用一张牌，此牌不可响应无任何限制且不计入次数。此牌若为伤害牌且结算后其体力值未减少，你可令其本回合技能失效，然后额外结算直到其体力减少（至多你体力上限次）。",
//#noname-kit-end translate:shuoye_silie
//#noname-kit-begin translate:shuoye_tiewan_phase
    shuoye_tiewan_phase: "铁腕·失阶",
    shuoye_tiewan_phase_info: "该角色本局游戏永久失去了部分阶段，回合内将跳过这些阶段。",
//#noname-kit-end translate:shuoye_tiewan_phase
//#noname-kit-begin translate:shuoye_silie_nouse
    shuoye_silie_nouse: "撕裂·禁牌",
    shuoye_silie_nouse_info: "本回合无法使用或打出牌。",
//#noname-kit-end translate:shuoye_silie_nouse
//#noname-kit-begin translate:shuoye_silie_ban
    shuoye_silie_ban: "撕裂·技能失效",
    shuoye_silie_ban_info: "该角色本回合技能失效，武将面板中失效的技能会变灰。",
//#noname-kit-end translate:shuoye_silie_ban
//#noname-kit-begin translate:shuoye_cuige_boss
    shuoye_cuige_boss: "最终的摄政王-崔格",
//#noname-kit-end translate:shuoye_cuige_boss
//#noname-kit-begin translate:shuoye_dihuangzhirong
    shuoye_dihuangzhirong: "帝皇之戎",
//#noname-kit-end translate:shuoye_dihuangzhirong
//#noname-kit-begin translate:shuoye_wanhuang
    shuoye_wanhuang: "万煌",
    shuoye_wanhuang_info: `转换技，初始阳，造成或受到你伤害的其他角色获得【讨】直到脱离濒死，拥有【讨】角色造成或受到你伤害后，你摸一张牌，阳：${get.poptip("shuoye_dihuang_zhiyue")}；阴：${get.poptip("shuoye_dihuang_zhiyu")}。`,
//#noname-kit-end translate:shuoye_wanhuang
//#noname-kit-begin translate:shuoye_poye
    shuoye_poye: "破夜",
    shuoye_poye_info: "出牌阶段限一次，你可对一名满体力角色造成一点伤害，然后与其将手牌调整至体力上限。若其手牌数变化，你视为对其使用“决斗”，你恢复此决斗伤害数体力。",
//#noname-kit-end translate:shuoye_poye
//#noname-kit-begin translate:shuoye_xinghuo
    shuoye_xinghuo: "星火",
    shuoye_xinghuo_info: "锁定技，拥有【讨】角色无法使用或打出非伤害牌，且受到你的伤害+1。",
//#noname-kit-end translate:shuoye_xinghuo
//#noname-kit-begin translate:shuoye_huanyu
    shuoye_huanyu: "幻羽",
    shuoye_huanyu_info: `你对一名角色使用牌时随机弃置其一张与此牌花色相同的牌，若无则对其造成一点【${get.poptip("shuoye_juehui")}】。`,
//#noname-kit-end translate:shuoye_huanyu
//#noname-kit-begin translate:shuoye_lieqing
    shuoye_lieqing: "列卿",
    shuoye_lieqing_info: `锁定技，对你造成伤害角色受到等量无来源【${get.poptip("shuoye_juehui")}】。`,
//#noname-kit-end translate:shuoye_lieqing
//#noname-kit-begin translate:shuoye_dihuang_tao
    shuoye_dihuang_tao: "讨",
    shuoye_dihuang_tao_info: "拥有【讨】的角色无法使用或打出非伤害牌，受到【万煌】拥有者的伤害+1；该角色脱离濒死状态后移除【讨】。",
//#noname-kit-end translate:shuoye_dihuang_tao
//#noname-kit-begin translate:shuoye_shenguojia
    shuoye_shenguojia: "神郭嘉",
//#noname-kit-end translate:shuoye_shenguojia
//#noname-kit-begin translate:shuoye_shenguojia_prefix
    // 武将前缀：引擎会把「神」从名字里拆出来走 lib.namePrefix，
    // 在 skill.js 里改写 getSpan 后只有神郭嘉显示蓝色流光
    shuoye_shenguojia_prefix: "神",
//#noname-kit-end translate:shuoye_shenguojia_prefix
//#noname-kit-begin translate:shuoye_shenmu
    shuoye_shenmu: "神牧",
    shuoye_shenmu_info: `每轮首个回合开始时令1名角色获得你一点体力上限（若为你则仅失去体力上限），并获得一点护甲。其直到其下个回合结束时获得技能【${get.poptip("shuoye_link_shuoye_huizuo")}】。`,
    // 超链接词条名兜底：即使还没跑到 main/content.js 的 lib.poptip.add，链接也显示「慧佐」而不是 id
    shuoye_link_shuoye_huizuo: "慧佐",
//#noname-kit-end translate:shuoye_shenmu
//#noname-kit-begin translate:shuoye_jimou
    shuoye_jimou: "极谋",
    shuoye_jimou_info: "锁定技，每轮开始后你记录X（游戏轮数）个未记录牌名，这些牌每回合首次进入弃牌堆时你进行判定（每回合至多X+1次），若判定牌与已记录牌名之一相同，你增加一点体力上限摸一张牌（最多10）。",
//#noname-kit-end translate:shuoye_jimou
//#noname-kit-begin translate:shuoye_lantian
    shuoye_lantian: "揽天",
    shuoye_lantian_info: "牌堆顶X张牌对你可见。有护甲角色受到伤害时，或一名角色非因此法获得大于2张牌时，你可交给其其中任意张牌令其失去此次护甲承伤效果/取消此次获得牌。",
//#noname-kit-end translate:shuoye_lantian
//#noname-kit-begin translate:shuoye_huangtian
    shuoye_huangtian: "黄天",
//#noname-kit-end translate:shuoye_huangtian
//#noname-kit-begin translate:shuoye_shizhu
    shuoye_shizhu: "噬主",
    shuoye_shizhu_info: `每轮开始时你随机观看一名角色的身份，若与你阵营相同，你视为对其使用一张伤害为其体力上限的[杀]。若①命中，其本轮获得${get.poptip("yiji")}。②未命中，其回复一点体力摸一张牌。`,
//#noname-kit-end translate:shuoye_shizhu
//#noname-kit-begin translate:shuoye_zhouyou
    shuoye_zhouyou: "肘友",
    shuoye_zhouyou_info: `你对与你阵营相同角色使用牌无任何限制，且造成伤害后与其各摸一张牌，若此伤害令其濒死额外摸一张，且本轮其获得${get.poptip("longhun")}。`,
//#noname-kit-end translate:shuoye_zhouyou
//#noname-kit-begin translate:shuoye_busheng
    shuoye_busheng: "不胜",
    shuoye_busheng_info: "限定技，出牌阶段，你可进行一次指定点数/牌名/花色的坐杀博徒抽奖。若如此做，本回合你获得牌后弃置两张牌，本回合你令一名角色进入濒死后你失去所有手牌与体力且翻面。",
//#noname-kit-end translate:shuoye_busheng
//#noname-kit-begin translate:shuoye_busheng_used
    // 内部技中文名：引擎/UI 会把技能名当作提示前缀显示，没有翻译就会露出 id
    shuoye_busheng_used: "不胜",
//#noname-kit-end translate:shuoye_busheng_used
//#noname-kit-begin translate:shuoye_busheng_cost
    shuoye_busheng_cost: "不胜",
//#noname-kit-end translate:shuoye_busheng_cost
//#noname-kit-begin translate:shuoye_busheng_fx
    shuoye_busheng_fx: "不胜",
//#noname-kit-end translate:shuoye_busheng_fx
//#noname-kit-begin translate:shuoye_shizhu_hit
    shuoye_shizhu_hit: "噬主",
//#noname-kit-end translate:shuoye_shizhu_hit
//#noname-kit-begin translate:shuoye_sp_nutaocanglan
    shuoye_sp_nutaocanglan: "SP怒涛·沧岚",
//#noname-kit-end translate:shuoye_sp_nutaocanglan
//#noname-kit-begin translate:shuoye_sp_lingbo
    shuoye_sp_lingbo: "凌波",
    shuoye_sp_lingbo_info: "有来源伤害无视你的护盾承伤效果。你体力变化1点时随机记录一个未记录的点数。你使用/被用此点数牌造成伤害视为无来源伤害。",
//#noname-kit-end translate:shuoye_sp_lingbo
//#noname-kit-begin translate:shuoye_sp_lingbo_bg
    shuoye_sp_lingbo_bg: "点",
//#noname-kit-end translate:shuoye_sp_lingbo_bg
//#noname-kit-begin translate:shuoye_sp_fulan
    shuoye_sp_fulan: "浮岚",
    shuoye_sp_fulan_info: "场上有角色受到一点无来源伤害时你可选择一项摸一张牌：①你下个回合开始时获得一点护甲（至多5）②你使用下一张牌无任何限制且伤害/回复量+1。",
//#noname-kit-end translate:shuoye_sp_fulan
//#noname-kit-begin translate:shuoye_sp_fulan_armor_bg
    shuoye_sp_fulan_armor_bg: "甲",
//#noname-kit-end translate:shuoye_sp_fulan_armor_bg
//#noname-kit-begin translate:shuoye_sp_fulan_power_bg
    shuoye_sp_fulan_power_bg: "限",
//#noname-kit-end translate:shuoye_sp_fulan_power_bg
//#noname-kit-begin translate:shuoye_sp_youming
    shuoye_sp_youming: "幽溟",
    shuoye_sp_youming_info: "每名角色的回合结束时，若你本回合未受到过其他角色伤害，你可选择一项：①失去一点体力获得一点护甲。②若你有护甲，回复一点体力失去一护甲。",
//#noname-kit-end translate:shuoye_sp_youming
//#noname-kit-begin translate:shuoye_chanliuzi
    shuoye_chanliuzi: "缠流子",
    // 技能立绘（换肤）与背景：皮肤/立绘列表按 lib.translate[图片ID] 显示名称，未注册就会露英文文件名
    shuoye_chanliuzi_skin_yiti: "一体",
    shuoye_chanliuzi_skin_shanren: "闪刃",
    shuoye_chanliuzi_skin_jifeng: "疾风",
    shuoye_chanliuzi_skin_wupaizi: "无拍子",
    shuoye_chanliuzi_skin_gengyi: "更衣",
    shuoye_chanliuzi_skin_kuangbao: "狂暴",
    shuoye_chanliuzi_bg: "缠流子·背景",
    // 【神衣】「无次数限制」的卡牌标记（卡面上的 gainttag 文字）
    shuoye_chanliuzi_free: "无次数",
//#noname-kit-end translate:shuoye_chanliuzi
//#noname-kit-begin translate:shuoye_chanliuzi_shenyi
    shuoye_chanliuzi_shenyi: "神衣",
    shuoye_chanliuzi_shenyi_info: "昂扬技，持恒技，出牌阶段限一次，你可受到一点无来源伤害摸两张牌，然后本回合你获得的牌无次数限制。激昂：若存在未获得的技能，进入濒死时，增加一点体力上限回复1点体力，依次获得[一体][闪刃][疾风][无拍子][更衣]其中之一。均获得则修改【激昂】。",
//#noname-kit-end translate:shuoye_chanliuzi_shenyi
//#noname-kit-begin translate:shuoye_chanliuzi_yiti
    shuoye_chanliuzi_yiti: "一体",
    shuoye_chanliuzi_yiti_info: "持恒技，你的手牌上限为体力上限，你受伤改为失去1点体力。你失去体力时摸等量牌，然后你可弃置X（任意）张牌回复X/2点体力。限定技，失救：恢复体力至1获得【狂暴】，所有角色获得【不屈】。",
//#noname-kit-end translate:shuoye_chanliuzi_yiti
//#noname-kit-begin translate:shuoye_chanliuzi_shanren
    shuoye_chanliuzi_shanren: "闪刃",
    shuoye_chanliuzi_shanren_info: "出牌阶段限一次，你可重铸至多两张手牌，本回合同花色手牌均视为无视防具的【杀】。",
//#noname-kit-end translate:shuoye_chanliuzi_shanren
//#noname-kit-begin translate:shuoye_chanliuzi_jifeng
    shuoye_chanliuzi_jifeng: "疾风",
    shuoye_chanliuzi_jifeng_info: "锁定技，你计算其他人距离均为1。你对距离1角色造成伤害时可弃一张牌令伤害+1。",
//#noname-kit-end translate:shuoye_chanliuzi_jifeng
//#noname-kit-begin translate:shuoye_chanliuzi_wupaizi
    shuoye_chanliuzi_wupaizi: "无拍子",
    // 技能名超过两个字：引擎在武将技能页会截前两字，这里用 _ab 给完整名（同【维特鲁姆手刀】写法）
    shuoye_chanliuzi_wupaizi_ab: "【无拍子】",
    shuoye_chanliuzi_wupaizi_info: "韵律技，你每回合首次体力值减少时弃置一名角色一张牌，平：你弃一张牌恢复一点体力。仄：你摸1张牌。平仄：对一名角色造成一点伤害。转韵：你每回合首次恢复体力。",
//#noname-kit-end translate:shuoye_chanliuzi_wupaizi
//#noname-kit-begin translate:shuoye_chanliuzi_gengyi
    shuoye_chanliuzi_gengyi: "更衣",
    shuoye_chanliuzi_gengyi_info: "持恒技，你对其他角色造成的所有伤害改为无属性【绝毁伤害】。无装备角色不可响应你的牌，有装备角色受到你的伤害后你获得其一件装备。每轮开始时你调整手牌数至体力上限。",
//#noname-kit-end translate:shuoye_chanliuzi_gengyi
//#noname-kit-begin translate:shuoye_chanliuzi_kuangbao
    shuoye_chanliuzi_kuangbao: "狂暴",
    shuoye_chanliuzi_kuangbao_info: "其他角色于一轮内第二次使用【杀】起，其本轮每使用一张牌摸一张牌并受到一点无来源【绝毁伤害】。你因【不屈】失败进入濒死时，若其他角色对你使用桃，你失去【狂暴】。否则你回复体力至1并失去【不屈】。",
//#noname-kit-end translate:shuoye_chanliuzi_kuangbao
//#noname-kit-begin translate:shuoye_chanliuzi_buqu
    shuoye_chanliuzi_buqu: "不屈",
    shuoye_chanliuzi_buqu_info: "锁定技，当你扣减体力后体力值不大于0时，你亮出等同于负体力点数的牌置于你的武将牌上，称为「创」。若所有「创」的点数均不相同，则本次不进入濒死流程；否则照常进入濒死流程。当你回复1点体力后，若「创」数与你的体力之和大于1，你将一张「创」置入弃牌堆。",
//#noname-kit-end translate:shuoye_chanliuzi_buqu
//#noname-kit-begin translate:shuoye_chanliuzi_shenyi_free
    shuoye_chanliuzi_shenyi_free: "神衣",
//#noname-kit-end translate:shuoye_chanliuzi_shenyi_free
//#noname-kit-begin translate:shuoye_chanliuzi_shanren_use
    shuoye_chanliuzi_shanren_use: "闪刃",
//#noname-kit-end translate:shuoye_chanliuzi_shanren_use
//#noname-kit-begin translate:shuoye_chanliuzi_shanren_armor
    shuoye_chanliuzi_shanren_armor: "闪刃",
//#noname-kit-end translate:shuoye_chanliuzi_shanren_armor
//#noname-kit-begin translate:shuoye_chanliuzi_shenyi_jiang
    shuoye_chanliuzi_shenyi_jiang: "激昂",
    shuoye_chanliuzi_shenyi_jiang_info: "每轮限一次，体力值变动后不大于0，回复1点体力。",
//#noname-kit-end translate:shuoye_chanliuzi_shenyi_jiang
//#noname-kit-begin translate:shuoye_sp_chanliuzi
    shuoye_sp_chanliuzi: "SP缠流子",
//#noname-kit-end translate:shuoye_sp_chanliuzi
//#noname-kit-begin translate:shuoye_sp_chanliuzi_jian
    shuoye_sp_chanliuzi_jian: "青釭剑·双剪",
    shuoye_sp_chanliuzi_jian_info: "锁定技，当你使用【杀】指定一名目标角色后，你令其防具技能无效直到此【杀】被抵消或造成伤害。此牌离开你的装备区时，取消之。",
//#noname-kit-end translate:shuoye_sp_chanliuzi_jian
//#noname-kit-begin translate:shuoye_sp_chanliuzi_jian_guard
    shuoye_sp_chanliuzi_jian_guard: "青釭剑·双剪",
    shuoye_sp_chanliuzi_jian_guard_info: "锁定技，此牌不能离开你的装备区，你的武器栏不能被废除，其他武器也无法替换此牌。",
//#noname-kit-end translate:shuoye_sp_chanliuzi_jian_guard
//#noname-kit-begin translate:shuoye_sp_chanliuzi_shuangjian
    shuoye_sp_chanliuzi_shuangjian: "双剪",
    shuoye_sp_chanliuzi_shuangjian_info: "游戏开始时，你复制并装备一张【青釭剑】此牌离开你装备区时取消之。",
//#noname-kit-end translate:shuoye_sp_chanliuzi_shuangjian
//#noname-kit-begin translate:shuoye_sp_chanliuzi_chousi
    shuoye_sp_chanliuzi_chousi: "抽丝",
    shuoye_sp_chanliuzi_chousi_info: "你的伤害牌均可触发【青釭剑】。你造成伤害后，若其有装备，你摸一张牌并选择复制其一张装备。你累计获得五张不同装备后切换武将牌为【缠流子】",
//#noname-kit-end translate:shuoye_sp_chanliuzi_chousi
//#noname-kit-begin translate:shuoye_sp_chanliuzi_qixue
    shuoye_sp_chanliuzi_qixue: "气血",
    shuoye_sp_chanliuzi_qixue_info: "出牌阶段限一次，你可以将一张牌当做任意同类型伤害牌对单目标无任何限制使用，此牌未造成伤害你失去一点体力，否则你恢复一点体力。",
//#noname-kit-end translate:shuoye_sp_chanliuzi_qixue
//#noname-kit-begin translate:shuoye_huizuo
    shuoye_huizuo: "慧佐",
    shuoye_huizuo_info: "锁定技，你非因此法使用伤害牌时选择：①受到一点无来源伤害令此牌不可被响应②失去一点体力上限，结算后视为对其中一个目标使用一张无任何限制任意基本或普通锦囊牌。",
// 展示用：只为了让「慧佐」在武将技能界面里以衍生技能的形式出现（nopop 才会内联）
//#noname-kit-begin translate:shuoye_huizuo_show
    shuoye_huizuo_show: "慧佐",
    shuoye_huizuo_show_info: "锁定技，你非因此法使用伤害牌时选择：①受到一点无来源伤害令此牌不可被响应②失去一点体力上限，结算后视为对其中一个目标使用一张无任何限制任意基本或普通锦囊牌。",
//#noname-kit-end translate:shuoye_huizuo_show
// 展示用（单独条目）：角色卡技能栏里的金色「慧佐」条目，文案与慧佐本体一致
    shuoye_huizuo_view: "慧佐",
    shuoye_huizuo_view_info: "锁定技，你非因此法使用伤害牌时选择：①受到一点无来源伤害令此牌不可被响应②失去一点体力上限，结算后视为对其中一个目标使用一张无任何限制任意基本或普通锦囊牌。",
//#noname-kit-end translate:shuoye_huizuo
//#noname-kit-begin translate:shuoye_wudi
    shuoye_wudi: "无敌",
    shuoye_wudi_ab: "【无敌】",
    shuoye_wudi_info: "锁定技，你体力值减少一点后，体力上限+1、下一次摸牌数+1、下一次回复量+1/2（向下取整）；你每次脱离濒死状态后，本局游戏你造成的伤害+1。",
//#noname-kit-end translate:shuoye_wudi
//#noname-kit-begin translate:shuoye_weitelumu_bainian
    shuoye_weitelumu_bainian: "维特鲁姆拜年",
    shuoye_weitelumu_bainian_ab: "【维特鲁姆拜年】",
    shuoye_weitelumu_bainian_info: "你每回合首次受到或造成伤害后，可与其同时失去1点体力，然后你可令体力低者回复1点体力。",
//#noname-kit-end translate:shuoye_weitelumu_bainian
//#noname-kit-begin translate:shuoye_weitelumu_suohou
    shuoye_weitelumu_suohou: "维特鲁姆锁喉",
    shuoye_weitelumu_suohou_ab: "【维特鲁姆锁喉】",
    shuoye_weitelumu_suohou_info: "出牌阶段限一次，你可选择一张手牌，直到你失去此牌，手中有同名牌的其他角色不能使用或打出该牌名的牌。",
//#noname-kit-end translate:shuoye_weitelumu_suohou
//#noname-kit-begin translate:shuoye_leiyi
    shuoye_leiyi: "雷伊",
//#noname-kit-end translate:shuoye_leiyi
//#noname-kit-begin translate:shuoye_tianmingshan
    shuoye_tianmingshan: "雷神·天明闪",
    shuoye_tianmingshan_ab: "【雷神·天明闪】",
    shuoye_tianmingshan_info: `连招技（使用或打出4张牌），每使用或打出一张未记录花色牌摸X（X为当前记录花色数-1）张牌。可令X个武将横置，并令其中一个目标进行一次判定范围为当前记录花色，伤害为X的${get.poptip("fulei")}。`,
//#noname-kit-end translate:shuoye_tianmingshan
//#noname-kit-begin translate:shuoye_leishen_tianmingshan
    shuoye_leishen_tianmingshan: "雷·神天明闪",
    shuoye_leishen_tianmingshan_ab: "【雷·神天明闪】",
    shuoye_leishen_tianmingshan_info: "你响应一名角色牌后若与被响应牌花色相同，你获得一张未记录花色的牌。",
//#noname-kit-end translate:shuoye_leishen_tianmingshan
//#noname-kit-begin translate:shuoye_liangyishi
    shuoye_liangyishi: "两仪式",
//#noname-kit-end translate:shuoye_liangyishi
//#noname-kit-begin translate:shuoye_canhua
    shuoye_canhua: "残花",
    shuoye_canhua_info: "一名角色弃置牌后，你可交给其一张牌，并获得弃置牌中同花色的牌。",
//#noname-kit-end translate:shuoye_canhua
//#noname-kit-begin translate:shuoye_moyan
    shuoye_moyan: "魔眼",
    shuoye_moyan_info: "你使用牌造成伤害后，若其手牌中有同花色牌，则其流失1点体力，然后你可以使用其中/你手牌中一张同花色牌。",
//#noname-kit-end translate:shuoye_moyan
//#noname-kit-begin translate:shuoye_sunhanhua
    shuoye_sunhanhua: "孙寒华",
//#noname-kit-end translate:shuoye_sunhanhua
//#noname-kit-begin translate:shuoye_chongxu
    shuoye_chongxu: "冲虚",
    // 【水杀】用 get.poptip 做成可点词条（与【浩露】同一写法，rule 型词条不自带【】，保留 [] 外壳）
    shuoye_chongxu_info: `你的回合开始时，可与一名其他角色互相视为使用一张不可响应的[${get.poptip("shuoye_water_sha")}]。若均造成伤害/恢复体力，你升级妙剑/莲华，均升级则摸两张牌。否则受伤角色回复一点体力摸一张牌。`,
//#noname-kit-end translate:shuoye_chongxu
//#noname-kit-begin translate:shuoye_miaojian
    shuoye_miaojian: "妙剑",
    shuoye_miaojian_info: "一级：你造成伤害时可弃置目标一张牌。<br>二级：你造成伤害时可摸一张牌，与其同时弃置任意张牌，此次伤害+X。（双方弃置花色数差）<br>三级：你对其他角色使用伤害牌时可摸一张牌，弃置一个目标任意张牌（至多为你牌数），然后你弃置等量牌。此牌伤害+X。",
//#noname-kit-end translate:shuoye_miaojian
//#noname-kit-begin translate:shuoye_lianhua
    shuoye_lianhua: "莲华",
    shuoye_lianhua_info: "一级：你受到伤害时摸一张牌。<br>二级：你被伤害牌指定时来源选择一项①令你摸一张牌②弃置一张牌。<br>三级：你被其他人牌指定时摸一张牌，然后来源可与你同时弃置一张牌。",
//#noname-kit-end translate:shuoye_lianhua
//#noname-kit-begin translate:shuoye_sunhanhua_kill
    shuoye_sunhanhua_kill: "孙寒华击杀台词",
//#noname-kit-end translate:shuoye_sunhanhua_kill
//#noname-kit-begin translate:shuoye_tianxundao
    shuoye_tianxundao: "天循道",
//#noname-kit-end translate:shuoye_tianxundao
//#noname-kit-begin translate:shuoye_ninglun
    shuoye_ninglun: "宁论",
    shuoye_ninglun_info: "你的回合开始时，可令任意其他角色下回合至多共两项-1①体力②体力上限③摸牌数④造成的伤害⑤出杀次数（每名角色每项限一次）。然后你本回合获得对应加成。",
//#noname-kit-end translate:shuoye_ninglun
//#noname-kit-begin translate:shuoye_zhihai
    shuoye_zhihai: "支骸",
    shuoye_zhihai_info: "一名角色每项均被【宁论】减少过时，你召唤一个各项数值固定为1的同名武将，令其夺取该角色一个技能。",
//#noname-kit-end translate:shuoye_zhihai
//#noname-kit-begin translate:shuoye_zhihai_skeleton
    shuoye_zhihai_skeleton: "支骸·骸骨",
//#noname-kit-end translate:shuoye_zhihai_skeleton
//#noname-kit-begin translate:shuoye_ninglun_victim
    shuoye_ninglun_victim: "宁论·减益",
//#noname-kit-end translate:shuoye_ninglun_victim
//#noname-kit-begin translate:shuoye_ninglun_mod_draw
    shuoye_ninglun_mod_draw: "宁论·摸牌数",
//#noname-kit-end translate:shuoye_ninglun_mod_draw
//#noname-kit-begin translate:shuoye_ninglun_mod_damage
    shuoye_ninglun_mod_damage: "宁论·造成的伤害",
//#noname-kit-end translate:shuoye_ninglun_mod_damage
//#noname-kit-begin translate:shuoye_ninglun_mod_sha
    shuoye_ninglun_mod_sha: "宁论·出杀次数",
//#noname-kit-end translate:shuoye_ninglun_mod_sha
//#noname-kit-begin translate:shuoye_huan_tianjiangshi
    shuoye_huan_tianjiangshi: "幻·天将士",
    // 原版幻系列（huan_*）写法：名字前缀交给 lib.namePrefix 上色
    // （「幻」= color #ffff99 + nature firemm，即金色字 + 红色激光），点保持普通
    shuoye_huan_tianjiangshi_prefix: "幻·",
    // 【源】牌的 gaintag 标签（引擎用 get.translation(tag) 显示，不补会直接印出 shuoye_ht_yuan 这种英文 id）
    shuoye_ht_yuan: "源",
    // 每人点数记录标记的名称（marktext 为「记」）
    shuoye_ht_jilu: "点数记录",
//#noname-kit-end translate:shuoye_huan_tianjiangshi
//#noname-kit-begin translate:shuoye_ht_kehun
    shuoye_ht_kehun: "刻魂",
    shuoye_ht_kehun_info: "游戏开始时你将牌堆中一个点数所有牌暗置于武将牌上称为【源】，每名角色记录获得过的点数。一名角色记录12个点数后或你每回合首次濒死时，可恢复一点体力从中选择获得一张并清除记录。",
//#noname-kit-end translate:shuoye_ht_kehun
//#noname-kit-begin translate:shuoye_ht_liaotian
    shuoye_ht_liaotian: "掠天",
    shuoye_ht_liaotian_info: "每轮限三次，你获得未记录点数牌时可移动场上一张牌。被你获得牌角色进行判定，若为♥其失去一点体力♠其直到你下个回合结束时无法响应你的牌♣其弃置任意张牌令你弃置等量牌♦其摸一张牌交给你一张牌。你获得【源】时回复一点体力摸两张牌入幻。",
//#noname-kit-end translate:shuoye_ht_liaotian
//#noname-kit-begin translate:shuoye_ht_chaoshen
    shuoye_ht_chaoshen: "超神",
    shuoye_ht_chaoshen_info: "你入幻时或每轮开始时，随机展示X（你武将牌上【源】数）名武将，你可选择本轮获得其中两个技能。",
//#noname-kit-end translate:shuoye_ht_chaoshen
//#noname-kit-begin translate:shuoye_ht_duwang
    shuoye_ht_duwang: "独往",
    shuoye_ht_duwang_info: "出牌阶段，若你锦囊牌数不小于2，可与一名角色各重铸两张锦囊牌。以此法获得的牌无任何限制且不可被响应。",
//#noname-kit-end translate:shuoye_ht_duwang
//#noname-kit-begin translate:shuoye_ht_ruomeng
    shuoye_ht_ruomeng: "若梦",
    shuoye_ht_ruomeng_info: "你每回合首次受到伤害时，可令来源本回合非锁定技失效，然后你可使用一张牌，若此牌造成伤害，你回复1点体力。每轮结束时，若你本轮未获得【源】，你失去1点体力上限退幻。",
//#noname-kit-end translate:shuoye_ht_ruomeng
//#noname-kit-begin translate:shuoye_ht_shihui
    shuoye_ht_shihui: "噬辉",
    shuoye_ht_shihui_info: "你每回合首次成为非装备牌目标时，记录牌名，每轮结束时依次使用之。",
//#noname-kit-end translate:shuoye_ht_shihui
//#noname-kit-begin translate:shuoye_ht_shizui
    shuoye_ht_shizui: "时罪",
    shuoye_ht_shizui_info: "出牌阶段，你可弃置点数之和不大于13的两张牌，从牌堆或弃牌堆获得一张和或差点数牌。以此法获得的牌随机获得一项应变效果。",
//#noname-kit-end translate:shuoye_ht_shizui
//#noname-kit-begin translate:shuoye_ht_kill
    shuoye_ht_kill: "击杀",
    shuoye_ht_kill_info: "你击杀一名其他角色后，说出击杀台词。",
//#noname-kit-end translate:shuoye_ht_kill
//#noname-kit-begin translate:shuoye_shangshan
    shuoye_shangshan: "上善",
    shuoye_shangshan_info: "你使用过牌或失去过护甲的回合结束时选择一项：①摸两张牌将一张牌置于武将牌上称为[水]（至多8）②获得一点护甲。",
//#noname-kit-end translate:shuoye_shangshan
//#noname-kit-begin translate:shuoye_hainu
    shuoye_hainu: "海怒",
    shuoye_hainu_info: "锁定技，你的摸牌数，出杀数，攻击距离+X（[水]数）。你的回合开始时，你将手牌与任意【水】交换。",
//#noname-kit-end translate:shuoye_hainu
//#noname-kit-begin translate:shuoye_kuangsha
    shuoye_kuangsha: "狂鲨",
    shuoye_kuangsha_info: "你非因此法受到/造成伤害后可使用一张[水]。若使用前[水]为8，可执行一次[上善]。",
//#noname-kit-end translate:shuoye_kuangsha
//#noname-kit-begin translate:shuoye_hzyr_zhanji
    shuoye_hzyr_zhanji: "斩击",
    shuoye_hzyr_zhanji_info: "出牌阶段，你可重铸至少两张同名牌对至多等量角色造成一点伤害。",
//#noname-kit-end translate:shuoye_hzyr_zhanji
//#noname-kit-begin translate:shuoye_hzyr_rongqi
    shuoye_hzyr_rongqi: "容器",
    shuoye_hzyr_rongqi_info: `你摸牌时额外获得一张${get.poptip("shuoye_hzyr_fumopai")}，你使用非附魔牌造成伤害时令其手牌上限-1。`,
//#noname-kit-end translate:shuoye_hzyr_rongqi
//#noname-kit-begin translate:shuoye_hzyr_qikuo
    shuoye_hzyr_qikuo: "契阔",
    shuoye_hzyr_qikuo_info: `限定技，出牌阶段你可令一名角色将手牌替换成随机20张[${get.poptip("shuoye_hzyr_fumopai")}]，其失去这些牌前不可再获得牌。你获得[${get.poptip("shuoye_hzyr_plk_heishan")}]【${get.poptip("shuoye_hzyr_plk_shenminongjiale")}】【${get.poptip("shuoye_hzyr_plk_sihaijiexiongdi")}】。其死亡时你回满体力，失去【${get.poptip("shuoye_hzyr_plk_rongqi")}】获得【${get.poptip("shuoye_hzyr_plk_fanzhuan")}】[${get.poptip("shuoye_hzyr_plk_zhanji")}]。`,
//#noname-kit-end translate:shuoye_hzyr_qikuo
//#noname-kit-begin translate:shuoye_hzyr_heishan
    shuoye_hzyr_heishan: "黑闪",
    shuoye_hzyr_heishan_info: "出牌阶段，你可将任意张手牌当做一张[杀]使用或打出，若与目标手牌花色数相同则伤害+1，花色相同则不计入次数，结算后摸一张牌。",
//#noname-kit-end translate:shuoye_hzyr_heishan
//#noname-kit-begin translate:shuoye_hzyr_shenminongjiale
    shuoye_hzyr_shenminongjiale: `<span class='shs-gold' style='color:#2B1B4E;-webkit-text-stroke:0.3px #E6D9FF;text-shadow:0 0 3px rgba(170,120,255,.85),0 0 9px rgba(70,20,140,.55);font-weight:700;'>神秘农家乐</span>`,
    shuoye_hzyr_shenminongjiale_info: `${get.poptip("shuoye_if_domain_rule")}，所有角色手牌对你可见，你对一名角色使用牌时可获取其一种花色所有牌，若其结算后未死亡你交给其等量牌。`,
//#noname-kit-end translate:shuoye_hzyr_shenminongjiale
//#noname-kit-begin translate:shuoye_hzyr_sihaijiexiongdi
    shuoye_hzyr_sihaijiexiongdi: `<span class='shs-gold' style='color:#123B2E;-webkit-text-stroke:0.3px #CFF0E2;text-shadow:0 0 3px rgba(90,220,160,.85),0 0 9px rgba(10,90,60,.55);font-weight:700;'>四海皆兄弟</span>`,
    shuoye_hzyr_sihaijiexiongdi_info: "每名角色每轮限一次，受到/造成牌伤害时其可重铸一张同名牌令此伤害-1/+1",
//#noname-kit-end translate:shuoye_hzyr_sihaijiexiongdi
    // ===== 【虎杖悠仁】（咒术回战 · 黑闪王）=====
    shuoye_huzhangyuren: "虎杖悠仁",
    // 多字技能名不带【】：_ab 给纯文字全名，避免引擎退化成「全名前 2 字」
    shuoye_hzyr_shenminongjiale_ab: "神秘农家乐",
    shuoye_hzyr_sihaijiexiongdi_ab: "四海皆兄弟",
    // 附魔牌：卡片上的标记名 + 描述词条（容器/契阔里的超链接都指向它）
    shuoye_hzyr_fumo: "附魔",
    shuoye_hzyr_fumopai: "附魔牌",
    shuoye_hzyr_fumopai_info: "每回合仅能使用一张，不计入手牌上限，无次数限制不可被响应且造成的伤害+1，若令一名角色进入濒死使用者本局游戏不可使用同名牌。",
    // 契阔的锁定标记：只在代码里做判定，卡片上不显示文字
    shuoye_hzyr_qikuo_tag: "invisible",
    // 标记技 / 隐藏状态技的中文名：不加的话点开标记会直接显示内部 id（如 shuoye_hzyr_shouxian_dn）
    // shouxian_dn = 容器「使用非附魔牌造成伤害→其手牌上限-1」挂的状态；
    // domain_cd = 领域对拼失败的冷却（神秘农家乐 / 无量空处 共用）
    shuoye_hzyr_shouxian_dn: "手牌上限-X",
    shuoye_domain_cd: "领域·冷却",
    // =====【战英卡洛斯 / 光英卡洛斯 / 圣光莫妮卡】赛尔号 =====
//#noname-kit-begin translate:shuoye_zhanyingkaluosi
    shuoye_zhanyingkaluosi: "战英卡洛斯",
    // 名字前缀：引擎会把「战」从名字里拆出来走 lib.namePrefix（红字＋金描边，只对本人生效）
    shuoye_zhanyingkaluosi_prefix: "战",
//#noname-kit-end translate:shuoye_zhanyingkaluosi
//#noname-kit-begin translate:shuoye_guangyingkaluosi
    shuoye_guangyingkaluosi: "光英卡洛斯",
    shuoye_guangyingkaluosi_prefix: "光",
//#noname-kit-end translate:shuoye_guangyingkaluosi
//#noname-kit-begin translate:shuoye_shengguangmonika
    shuoye_shengguangmonika: "圣光莫妮卡",
    // 前缀可以是多字：「圣光」整段拆出后单独上色
    shuoye_shengguangmonika_prefix: "圣光",
//#noname-kit-end translate:shuoye_shengguangmonika
//#noname-kit-begin translate:shuoye_nuetao
    shuoye_nuetao: "虐饕",
    shuoye_nuetao_info: "你非因此法体力值变化后若不小于1，可视为使用一张无距离限制[杀]，指定目标时令其体力调整至与你相同，若相同弃置其一张牌。",
//#noname-kit-end translate:shuoye_nuetao
//#noname-kit-begin translate:shuoye_shengzhan
    shuoye_shengzhan: "圣战",
    shuoye_shengzhan_info: "每回合限一次，你造成伤害时可令目标失去一点体力，若其因此死亡，你下次濒死时回复一点体力。否则你失去一点体力。",
//#noname-kit-end translate:shuoye_shengzhan
//#noname-kit-begin translate:shuoye_shengzhan_dying
    // 内部触发技：濒死时回复（不给玩家直接看到，charlotte）
    shuoye_shengzhan_dying: "圣战",
//#noname-kit-end translate:shuoye_shengzhan_dying
//#noname-kit-begin translate:shuoye_tianheshengmangzhan
    shuoye_tianheshengmangzhan: "天河圣芒斩",
    shuoye_tianheshengmangzhan_info: "出牌阶段限一次，你可将手牌数与体力值调整至体力上限。本回合你使用前X（摸牌数）张牌无任何限制且伤害+Y（回复量）。你的下两回合开始时失去一点体力将一张红色手牌当作乐不思蜀对自己使用。",
//#noname-kit-end translate:shuoye_tianheshengmangzhan
//#noname-kit-begin translate:shuoye_thsmz_buff
    shuoye_thsmz_buff: "天河圣芒斩",
//#noname-kit-end translate:shuoye_thsmz_buff
//#noname-kit-begin translate:shuoye_thsmz_punish
    shuoye_thsmz_punish: "天河圣芒斩",
//#noname-kit-end translate:shuoye_thsmz_punish
//#noname-kit-begin translate:shuoye_shengyukongxin
    shuoye_shengyukongxin: "王·圣语空心",
    shuoye_shengyukongxin_info: "每轮开始时，你声明一种类型的牌，所有角色明置之。每名角色出牌阶段限一次，其可重复此流程至多体力上限次：失去一点体力①无明置牌，摸两张牌②有明置牌，重铸任意张牌。",
//#noname-kit-end translate:shuoye_shengyukongxin
//#noname-kit-begin translate:shuoye_sykx_use
    // 全体角色可用的主动技（莫妮卡存活时挂全局技），按钮上显示的名字与主技能一致
    shuoye_sykx_use: "王·圣语空心",
//#noname-kit-end translate:shuoye_sykx_use
//#noname-kit-begin translate:shuoye_sykx_keep
    // 内部触发技：本轮内新获得的该类牌立刻明置
    shuoye_sykx_keep: "王·圣语空心",
//#noname-kit-end translate:shuoye_sykx_keep
//#noname-kit-begin translate:shuoye_sykx_clear
    // 内部全局触发技（王·圣语空心的残留明置收尾），不靠它显示，只防内部 id 意外露出
    shuoye_sykx_clear: "王·圣语空心",
//#noname-kit-end translate:shuoye_sykx_clear
//#noname-kit-begin translate:visible_shuoye_shengyukongxin
    // 明置手牌的角标：引擎的 Card.addGaintag 用 get.translation(gaintag) 渲染牌面角标，
    // 不写这条就会把 visible_shuoye_shengyukongxin 整串内部 id 直接印在牌上
    visible_shuoye_shengyukongxin: "明置",
//#noname-kit-end translate:visible_shuoye_shengyukongxin
//#noname-kit-begin translate:shuoye_zaijian_taohuayuan
    shuoye_zaijian_taohuayuan: "王·再见桃花源",
    shuoye_zaijian_taohuayuan_info: "每轮限一次，一名角色进入濒死时，你可令其本轮免疫死亡且体力不大于0时技能失效。下一轮开始时若其体力值不大于0，其死亡。",
//#noname-kit-end translate:shuoye_zaijian_taohuayuan
//#noname-kit-begin translate:shuoye_taohua_state
    shuoye_taohua_state: "王·再见桃花源",
//#noname-kit-end translate:shuoye_taohua_state
//#noname-kit-begin translate:shuoye_sp_weiershi
    shuoye_sp_weiershi: "SP薇尔诗",
//#noname-kit-end translate:shuoye_sp_weiershi
//#noname-kit-begin translate:shuoye_sp_leyuan
    shuoye_sp_leyuan: "乐园",
    shuoye_sp_leyuan_info: "受伤角色的摸牌阶段结束时选择一项：①恢复一点体力，扣置所有牌至下回合开始时；②失去一点体力将手牌数调整至体力上限。",
//#noname-kit-end translate:shuoye_sp_leyuan
//#noname-kit-begin translate:shuoye_sp_leyuan_return
    shuoye_sp_leyuan_return: "乐园",
    shuoye_sp_leyuan_return_info: "被【乐园】扣置的牌会在你下回合开始时全部收回手牌。",
//#noname-kit-end translate:shuoye_sp_leyuan_return
//#noname-kit-begin translate:shuoye_sp_qiyuan
    shuoye_sp_qiyuan: "祈愿",
    shuoye_sp_qiyuan_info: "锁定技，你的手牌数不小于场上其他受伤角色中手牌数最少者。每轮开始时你令一名角色体力上限+1。",
//#noname-kit-end translate:shuoye_sp_qiyuan
//#noname-kit-begin translate:shuoye_chunyeying
    shuoye_chunyeying: "春野樱",
//#noname-kit-end translate:shuoye_chunyeying
//#noname-kit-begin translate:shuoye_yongchenquan
    shuoye_yongchenquan: "拥辰拳",
    shuoye_yongchenquan_ab: "【拥辰拳】",
    shuoye_yongchenquan_info: "每回合每种类型限一次，你可将两张同名牌当做任意同类型牌无任何限制使用或打出。以此法使用牌若造成伤害获得一名受伤者所有同类型牌。否则可复制一张牌。",
//#noname-kit-end translate:shuoye_yongchenquan
//#noname-kit-begin translate:shuoye_jiyiyinghualuo
    shuoye_jiyiyinghualuo: "極意樱花落",
    shuoye_jiyiyinghualuo_ab: "【極意樱花落】",
    shuoye_jiyiyinghualuo_info: "每回合限一次，你造成或受到伤害时，可摸一张牌令此伤害-1，然后你下一次造成或受到的伤害+1。",
//#noname-kit-end translate:shuoye_jiyiyinghualuo
};
// 【虎杖悠仁】描述里的技能名超链接：用独立的词条 id（skill 类词条会被引擎自动加上〖〗，
// 与原文的【】写法不一致），名字与解释直接复用技能自身的 translate，不重复维护文案。
for (const key of ["rongqi", "qikuo", "heishan", "shenminongjiale", "sihaijiexiongdi", "zhanji"]) {
    translates[`shuoye_hzyr_plk_${key}`] = translates[`shuoye_hzyr_${key}`];
    translates[`shuoye_hzyr_plk_${key}_info`] = translates[`shuoye_hzyr_${key}_info`];
}
// 【反转术式】与五条悟共用同一个技能，词条直接指向它（不另建一份文案）
translates["shuoye_hzyr_plk_fanzhuan"] = translates["shuoye_if_fanzhuan"];
translates["shuoye_hzyr_plk_fanzhuan_info"] = translates["shuoye_if_fanzhuan_info"];
export default translates;
