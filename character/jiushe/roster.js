// 名称、技能、画像均与现版分离，竖框取景见 framing.js。
export const roster = [
    // id, 名字, 称号, 性别, 势力, 体力, 技能, 图片
    ["gojo", "旧五条悟", "现代最强", "male", "qun", 4, "limit reverse violet void", "webp"],
    ["satoru", "旧五条悟", "会赢的", "male", "wei", 4, "infinity blue red harvest", "jpeg"],
    ["weiyue", "旧卫岳", "南荒", "female", "wei", 3, "swap river", "character/shuoye_weiyue.jpg"],
    ["laoxin", "牢信", "绷", "female", "shen", 4, "yin flood", "png"],
    ["nuoji", "诺鸡", "绷", "male", "qun", 4, "trust morph", "jpg"],
    ["hunling", "混灵·莱茵哈特", "混灵", "male", "jin", 4, "octet return", "jpg"],
    ["moon", "神黄月英", "翩若惊鸿", "female", "shen", 3, "craft genius", "jpeg"],
    ["frog", "蛙尔加玛丽", "奶", "none", "shen", 1, "before after u", "png"],
    ["lambda", "Λ-11", "剑仙", "female", "qun", 4, "summon paradise pulse", "jpg"],
    ["ink", "黄月英", "集智于心", "female", "shu", 3, "equal grotto adapt", "png"],
    ["yuji", "于姬", "势", "female", "qun", 3, "seal grudge", "jpg"],
    ["ocean", "王怒涛沧岚", "王", "female", "wei", 3, "dream tears luo tide", "jpg"],
    ["shiki", "旧两仪式", "心眼", "female", "qun", 3, "petal eye border", "shuoye_liangyishi.jpg"],
    ["glory", "格劳瑞", "暴乱", "male", "shen", 1, "nine", "png"],
    ["wukong", "孙悟空", "齐天大圣", "male", "shen", 5, "transform sky sage", "webp"],
    ["aio", "艾欧丽娅", "星光", "female", "wei", 3, "together winter", "png"],
];
export const idOf = id => "syjs_" + id;
// 已有作品分组的武将从「旧设」移出，两个入口共用这份名单。
export const rosterGroups = {
    shuoye_sort_qunyou: ["nuoji"],
    shuoye_sort_sai: ["ink", "glory", "hunling", "ocean", "aio"],
    shuoye_sort_tongsu: ["moon", "yuji"],
};
const grouped = new Set(Object.values(rosterGroups).flat());
export const archive = roster.map(([id]) => id).filter(id => !grouped.has(id)).map(idOf);
export function portrait(id, file) {
    return "extension/朔夜/image/" + (file.includes(".") ? file : idOf(id) + "." + file);
}
