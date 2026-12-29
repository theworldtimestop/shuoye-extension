// 每行是一个选将位，行内顺序即「切换」顺序。只收录可独立选用的版本。
const groups = [
	["shuoye_weiyue", "syjs_weiyue"],
	["shuoye_ifwutiaowu", "shuoye_wutiaowu", "syjs_gojo", "syjs_satoru"],
	["shuoye_liangyishi", "syjs_shiki"],
	["shuoye_leinhaite", "syjs_hunling"],
	["shuoye_nutaocanglan", "shuoye_sp_nutaocanglan", "shuoye_mou_nutaocanglan", "shuoye_shi_nutaocanglan", "syjs_ocean"],
	["syjs_ink", "syjs_moon"],
	["shuoye_sp_shuoye", "shuoye_shuoye"],
	["shuoye_sp_diyabolo", "shuoye_diyabolo"],
	["shuoye_zhanyingkaluosi", "shuoye_guangyingkaluosi"],
	["shuoye_mieba", "shuoye_mieba_boss"],
	["shuoye_weiershi", "shuoye_sp_weiershi"],
	["shuoye_sp_chanliuzi", "shuoye_chanliuzi"],
];

export default function createCharacterReplaces(registry) {
	const entries = {};
	for (const [first, ...others] of groups) {
		// 本体按可枚举的键发放候选位，并就地删去禁将。联机时客机按房主的名单做同样的删减。
		const versions = [first, ...others];
		entries[first] = versions;
		// 从任一版本直接创建切换按钮时，读取同一份名单，不额外占用候选位。
		for (const id of others) {
			if (id in registry) continue;
			Object.defineProperty(registry, id, {
				value: versions, enumerable: false, configurable: true, writable: true,
			});
		}
	}
	return entries;
}
