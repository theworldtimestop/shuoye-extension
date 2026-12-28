import { lib, game, _status } from "../../noname.js";
import { checkVersion, createProgress } from "../../noname/library/update.js";
import { EXTENSION_VERSION } from "./version.js";

// ============ 线上更新配置 ============
const EXTNAME = "朔夜";
// 仓库根目录（raw 地址，可被镜像前缀拼接）
const REPO = "theworldtimestop/shuoye-extension";
const RAW = "https://raw.githubusercontent.com/" + REPO;
const ROOT = "extension/" + EXTNAME;
// 镜像源，顺序与 main/config.js 的 update_source 选项一致
const MIRRORS = ["", "https://gh-proxy.com/", "https://hk.gh-proxy.com/", "https://tvv.tw/"];
// 只属于本地开发的文件：不发布、也不被清理逻辑误删
const LOCAL_ONLY = [
	/(^|\/)backup(\/|$)/i,
	/\.bak$/i,
	/(^|\/)assets(\/|$)/i,
	/(^|\/)audio\/nilu_(bgm|cheer)/i,
	/^genManifest\.js$/,
	/^noname-kit\.history\.json$/,
];
const isLocalOnly = (rel) => LOCAL_ONLY.some((re) => re.test(rel));

// 询问是否更新：用系统 confirm，不碰游戏内 UI；点取消只是本次不更，下次启动会再问
function askUpdate(text) {
	return confirm(text);
}

async function contentHash(data) {
	const hash = await crypto.subtle.digest("SHA-1", data);
	return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

const isCode = file => /\.(js|css)$/i.test(file);
const validPath = file => !/[\\:%?#\x00-\x1f]/.test(file) &&
	file.split("/").every(part => part && part !== "." && part !== ".." && !/[. ]$/.test(part));
function validManifest(m) {
	return /^\d+(\.\d+)*$/.test(m?.version) && m.files && typeof m.files === "object" &&
		["extension.js", "character/index.js", "main/config.js"].every(f => m.files[f]) &&
		Object.entries(m.files).every(([f, hash]) => f !== "manifest.json" && validPath(f) && /^[a-f0-9]{40}$/.test(hash));
}

// 超时覆盖响应体读取。老 WebView 没有 AbortSignal.timeout，也不能一直等一个坏源。
async function request(url, type, ms, headers) {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), ms);
	try {
		const response = await fetch(url, { cache: "no-store", signal: controller.signal, headers });
		if (!response.ok) throw new Error("HTTP " + response.status);
		return await response[type]();
	} finally {
		clearTimeout(timer);
	}
}
async function getRelease(primary) {
	// 分支名下的清单和单个文件可能来自不同的缓存。尽量把两者固定到同一次提交。
	let commit;
	try {
		const result = await request("https://api.github.com/repos/" + REPO + "/commits/main", "text", 3500,
			{ Accept: "application/vnd.github.sha" });
		const sha = result.trim().startsWith("{") ? JSON.parse(result).sha : result.trim();
		if (/^[0-9a-f]{40}$/.test(sha)) commit = sha;
	} catch (error) {
		console.info("朔夜无法取得提交号，改用分支清单", error);
	}
	const sources = [primary, ...MIRRORS.filter(source => source !== primary)];
	let incomplete = false;
	for (const ref of commit ? [commit, "refs/heads/main"] : ["refs/heads/main"]) {
		let received = false;
		const suffix = ref === commit ? "" : "?t=" + Date.now();
		const attempts = sources.map(async (source, i) => {
			if (i) await new Promise(resolve => setTimeout(resolve, 400));
			if (received) return;
			const manifest = await request(source + RAW + "/" + ref + "/manifest.json" + suffix, "json", 8000);
			if (!validManifest(manifest)) {
				incomplete = true;
				throw new Error("清单不完整");
			}
			received = true;
			return { source, ref, manifest };
		});
		try {
			return await Promise.any(attempts);
		} catch (error) {
			console.warn("朔夜更新清单读取失败", ref, error);
		}
	}
	throw new Error(incomplete ? "清单不完整，已停止更新，未删除本地文件" : "清单文件获取失败，请检查网络连接");
}
async function downloadVerifiedFile(file, expected, release) {
	const sourceOrder = [release.source, ...MIRRORS.filter(source => source !== release.source)];
	const encoded = file.split("/").map(encodeURIComponent).join("/");
	const errors = [];
	const pinned = !release.ref.includes("/");
	// 首选固定提交。代理不支持提交路径时可读分支，但仍按原清单逐字节验证。
	for (const ref of [release.ref, "main"]) {
		for (const source of sourceOrder) {
			const suffix = pinned && ref === release.ref ? "" : "?sha=" + expected + "&t=" + Date.now();
			try {
				const data = await request(source + RAW + "/" + ref + "/" + encoded + suffix, "arrayBuffer", isCode(file) ? 12000 : 30000);
				if (await contentHash(data) === expected) {
					// 连续下载时沿用刚刚通过校验的源，避免每个文件都等同一坏源超时。
					release.source = source;
					return data;
				}
				// 与 genManifest.js 的行尾处理一致，转换后也必须严格匹配。
				if (isCode(file) && new Uint8Array(data).includes(13)) {
					const text = new TextDecoder("utf-8", { ignoreBOM: true, fatal: true }).decode(data);
					const lf = new TextEncoder().encode(text.replace(/\r\n?/g, "\n")).buffer;
					if (await contentHash(lf) === expected) {
						release.source = source;
						return lf;
					}
				}
				throw new Error("内容与清单不符");
			} catch (error) {
				errors.push([source || "直连", ref, error.message]);
			}
		}
	}
	console.warn("朔夜文件下载失败", file, errors);
	throw new Error(file + " 在所有更新源均未通过下载或校验，请稍后重试");
}

function mobileRoot() {
	const root = window.resolveLocalFileSystemURL && localStorage.getItem("noname_inited");
	return root && root.replace(/\/?$/, "/");
}
function mobileEntry(root, path) {
	return new Promise((ok, fail) => window.resolveLocalFileSystemURL(root + path, ok, fail));
}
async function ensureUpdateDir(dir) {
	const root = mobileRoot();
	if (root) {
		// 部分本体版本只向调用方报告根目录失败，子目录创建失败会一直挂起。
		let parent = await mobileEntry(root, ROOT);
		for (const name of dir.slice(ROOT.length).split("/").filter(Boolean)) {
			parent = await new Promise((ok, fail) => parent.getDirectory(name, { create: true }, ok, fail));
		}
		return;
	}
	try {
		await game.promises.createDir(dir);
	} catch (error) {
		if (await game.promises.checkDir(dir) !== 1) throw error;
	}
}
async function localFile(path) {
	// 不同平台缺失文件分别可能返回 -1、抛出 NOT_FOUND 或在 readFile 才报告。
	try {
		// Cordova 的 checkFile 会把不可读和不存在都当作 -1。先直接查文件，避免丢掉原文件备份。
		const root = mobileRoot();
		if (root) await mobileEntry(root, path);
		else if (await game.promises.checkFile(path) !== 1) return null;
	} catch (error) {
		if (error?.code === 1 || /ENOENT|NOT.?FOUND|不存在/i.test(error?.code + " " + error?.message)) return null;
		// 有的文件系统不支持 checkFile，仍尝试直接读取。
	}
	try {
		return await game.promises.readFile(path);
	} catch (error) {
		if (error?.code === 1 || /ENOENT|NOT.?FOUND|不存在/i.test(error?.code + " " + error?.message)) return null;
		throw new Error("无法读取本地文件 " + path + "，请检查存储权限");
	}
}
async function verify(path, expected) {
	if (await contentHash(await game.promises.readFile(path)) !== expected) throw new Error("文件写入后校验失败 " + path);
}
async function writeVerified(path, data, expected) {
	const slash = path.lastIndexOf("/");
	await game.promises.writeFile(data, path.slice(0, slash), path.slice(slash + 1));
	await verify(path, expected);
}
async function removeFile(path) {
	const root = mobileRoot();
	if (root) {
		// 旧版 game.removeFile 在系统真正删完前就回调，紧接着写同名文件会被误删。
		const entry = await mobileEntry(root, path);
		await new Promise((ok, fail) => entry.remove(ok, fail));
	} else await game.promises.removeFile(path);
}
async function forget(path) {
	try { await removeFile(path); } catch (error) { console.warn("朔夜未能清理", path, error); }
}
async function replaceFile(row, source, hash) {
	const root = mobileRoot();
	if (root) {
		const dir = row.path.slice(0, row.path.lastIndexOf("/"));
		const name = row.path.slice(dir.length + 1);
		const parent = await mobileEntry(root, dir);
		const temp = await mobileEntry(root, source);
		// 只在新文件和原文件备份都已校验后移走旧目标。新建文件不需要删除。
		if (await localFile(row.path) !== null) await removeFile(row.path);
		if (source === row.temp) {
			try {
				await new Promise((ok, fail) => temp.moveTo(parent, name, ok, fail));
				row.temp = null;
			} catch (error) {
				if (await localFile(source) === null) throw error;
				// 部分 WebView 不支持 moveTo，直接写到刚腾出的路径。
			}
			if (!row.temp) return verify(row.path, hash);
		}
	}
	await writeVerified(row.path, await game.promises.readFile(source), hash);
}
async function installFiles(rows, progress) {
	const changed = [];
	try {
		for (const row of rows) {
			progress.setFileName("正在安装 " + row.file);
			const before = await localFile(row.path);
			if (before !== null) {
				row.backup = row.temp + ".bak";
				row.oldHash = await contentHash(before);
				await writeVerified(row.backup, before, row.oldHash);
			}
			changed.push(row);
			await replaceFile(row, row.temp, row.hash);
		}
	} catch (error) {
		const failed = [];
		for (const row of changed.reverse()) {
			try {
				const current = await localFile(row.path);
				if (row.backup) {
					if (current === null || await contentHash(current) !== row.oldHash) await replaceFile(row, row.backup, row.oldHash);
				} else if (current !== null) await removeFile(row.path);
			} catch (restoreError) {
				failed.push(row.file);
				console.warn("朔夜回退失败", row.file, row.backup, restoreError);
				row.keepBackup = true;
			}
		}
		if (failed.length) throw new Error("这些文件未能恢复，已保留可用备份：" + failed.join("、"));
		throw new Error("写入失败，已回退本次更新。" + (error.message || error.code || error));
	}
}

// ============ 核心更新流程 ============
async function performUpdate(localVersion, job) {
	if (_status.connectMode) {
		throw new Error("联机状态下无法更新");
	}
	if (window.navigator.onLine === false) throw new Error("断网状态下无法检查更新，请检查网络连接");
	if (!job.manual && sessionStorage.shuoye_check) return;

	const primary = MIRRORS[Number(lib.config[`extension_${EXTNAME}_update_source`])] ?? "";
	const release = await getRelease(primary);
	const m = release.manifest;
	if (checkVersion(localVersion, m.version) > 0) {
		sessionStorage.shuoye_check = true;
		if (job.manual) alert(`本地《${EXTNAME}》版本 ${localVersion} 高于仓库版本 ${m.version}，已跳过更新`);
		return;
	}

	const onlyCode = lib.config[`extension_${EXTNAME}_update_method`];
	const entries = Object.keys(m.files).filter(file => !onlyCode || isCode(file));
	const updateFiles = [];
	for (let i = 0; i < entries.length; i += 5) {
		const batch = entries.slice(i, i + 5);
		const needed = await Promise.all(batch.map(async file => {
			const data = await localFile(ROOT + "/" + file);
			return data === null || await contentHash(data) !== m.files[file];
		}));
		updateFiles.push(...batch.filter((_, j) => needed[j]));
	}
	if (!updateFiles.length) {
		sessionStorage.shuoye_check = true;
		if (job.manual) alert("已经是最新版本，无需更新");
		return;
	}
	if (!askUpdate(`《${EXTNAME}》发现新版本 ${m.version}\n${updateFiles.length} 个文件需更新\n更新说明：\n${m.update || "无"}`)) {
		sessionStorage.shuoye_check = true;
		return;
	}

	job.accepted = true;
	let previous;
	try {
		const data = await localFile(ROOT + "/manifest.json");
		if (data) previous = JSON.parse(new TextDecoder().decode(data));
	} catch (error) {
		console.warn("本地清单不可用，跳过旧文件清理", error);
	}
	const progress = createProgress("更新 " + EXTNAME + " 扩展", updateFiles.length);
	const rows = [], dirs = new Set();
	const id = ".shuoye-update-" + Date.now() + "-" + Math.random().toString(36).slice(2);
	try {
		// 逐份暂存，避免把整包资源同时放进内存。下载中断不触碰正在使用的版本。
		for (const file of [...updateFiles, "manifest.json"]) {
			const manifest = file === "manifest.json";
			progress.setFileName("正在校验 " + file);
			const data = manifest ? new TextEncoder().encode(JSON.stringify(m, null, 2)).buffer :
				await downloadVerifiedFile(file, m.files[file], release);
			const path = ROOT + "/" + file;
			const dir = path.slice(0, path.lastIndexOf("/"));
			if (!dirs.has(dir)) {
				await ensureUpdateDir(dir);
				dirs.add(dir);
			}
			const hash = manifest ? await contentHash(data) : m.files[file];
			const temp = dir + "/" + id + "-" + rows.length;
			rows.push({ file, path, temp, hash });
			await writeVerified(temp, data, hash);
			if (!manifest) progress.setProgressValue(rows.length);
		}
		if (_status.connectMode) throw new Error("已进入联机对局，未安装更新");
		await installFiles(rows, progress);
		// 只清理上版清单里仍保持原样的废弃文件，保留用户自行加入或修改的文件。
		if (validManifest(previous)) {
			for (const [file, hash] of Object.entries(previous.files)) {
				if (m.files[file] || isLocalOnly(file) || onlyCode && !isCode(file)) continue;
				const path = ROOT + "/" + file;
				const data = await localFile(path).catch(() => null);
				if (data !== null && await contentHash(data) === hash) await forget(path);
			}
		}
	} finally {
		for (const row of rows) {
			if (row.temp) await forget(row.temp);
			if (row.backup && !row.keepBackup) await forget(row.backup);
		}
		progress.remove();
	}
	sessionStorage.shuoye_check = true;
	alert("更新完成！（将自动重启）");
	game.reload();
}

// 启动检查与手动检查共用一次更新，避免两次下载相互覆盖。
let inFlight;
export default function update(manual, localVersion = EXTENSION_VERSION) {
	if (inFlight) {
		if (manual) inFlight.manual = true;
		return inFlight.work;
	}
	const job = inFlight = { accepted: false, manual };
	job.work = (async () => {
		let locked = false;
		try {
			for (let i = 0; game.importedPack && i < 50; i++) await new Promise(resolve => setTimeout(resolve, 300));
			if (game.importedPack) throw new Error("其他扩展正在安装，请稍后重试");
			locked = game.importedPack = true;
			await performUpdate(localVersion, job);
		} catch (error) {
			console.warn("朔夜更新未完成", error);
			if (job.manual || job.accepted) alert("朔夜更新未完成：" + (error.message || error.code || error));
			if (job.manual) throw error;
		} finally {
			if (locked && game.importedPack === true) game.importedPack = false;
			inFlight = null;
		}
	})();
	return job.work;
}
