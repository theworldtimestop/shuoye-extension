import { lib, game, ui, get, ai, _status } from "../../noname.js";
import { checkVersion, createProgress } from "../../noname/library/update.js";
import { EXTENSION_VERSION } from "./version.js";

// ============ 线上更新配置 ============
const EXTNAME = "朔夜";
// 仓库根目录（raw 地址，可被镜像前缀拼接）
const REPO = "https://raw.githubusercontent.com/theworldtimestop/shuoye-extension/refs/heads/main";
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

async function writeVerified(path, data, expected) {
	const slash = path.lastIndexOf("/");
	const dir = path.slice(0, slash), name = path.slice(slash + 1);
	const root = localStorage.getItem("noname_inited");
	if (window.resolveLocalFileSystemURL && root) {
		// Stage in the same directory so replacing a read-only file needs directory write access only.
		let stage = "打开目录", temp;
		try {
			const parent = await new Promise((ok, fail) => window.resolveLocalFileSystemURL(root + dir, ok, fail));
			stage = "创建临时文件";
			const tempName = ".shuoye-update-" + Date.now() + "-" + Math.random().toString(36).slice(2);
			temp = await new Promise((ok, fail) => parent.getFile(tempName, { create: true, exclusive: true }, ok, fail));
			stage = "写入临时文件";
			const writer = await new Promise((ok, fail) => temp.createWriter(ok, fail));
			await new Promise((ok, fail) => {
				writer.onerror = () => fail(writer.error);
				writer.onwriteend = ok;
				writer.write(data);
			});
			stage = "校验临时文件";
			if (await contentHash(await game.promises.readFile(dir + "/" + tempName)) !== expected) throw new Error("内容不符");
			stage = "替换目标文件";
			await new Promise((ok, fail) => temp.moveTo(parent, name, ok, fail));
			temp = null;
		} catch (e) {
			throw new Error(stage + "失败：" + path + "（" + (e?.message || e?.code || "未知错误") + "）");
		} finally {
			if (temp) await new Promise(resolve => temp.remove(resolve, resolve));
		}
	} else {
		await game.promises.writeFile(data, dir, name);
	}
	if (await contentHash(await game.promises.readFile(path)) !== expected) throw new Error("替换后校验失败：" + path);
}

// ============ 核心更新流程 ============
async function performUpdate(isManual, localVersion) {
	if (_status.connectMode && isManual) {
		alert("联机状态下无法更新");
		throw new Error("联机状态下无法更新");
	}
	if (!window.navigator.onLine && isManual) {
		alert("断网状态下无法检查更新，请检查网络连接");
		throw new Error("网络连接失败");
	}
	if (!isManual && sessionStorage.shuoye_check) return;

	// 获取清单：选中的源最先发，其余镜像 400ms 后并发抢跑，谁先成功用谁
	const primary = MIRRORS[Number(lib.config[`extension_${EXTNAME}_update_source`]) || 0] ?? "";
	const attempts = [primary, ...MIRRORS.filter((x) => x !== primary)].map(
		(u, i) =>
			new Promise((resolve, reject) => {
				setTimeout(async () => {
					try {
						const opt = { cache: "no-store" };
						if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) opt.signal = AbortSignal.timeout(8000);
						const r = await fetch(`${u}${REPO}/manifest.json`, opt);
						if (!r.ok) throw new Error(`HTTP ${r.status}`);
						resolve({ source: u, manifest: await r.json() });
					} catch (e) {
						reject(e);
					}
				}, i === 0 ? 0 : 400);
			}),
	);
	let picked = null;
	try {
		picked = await Promise.any(attempts);
	} catch (e) {
		console.warn("所有更新源均失败", e);
	}
	if (!picked) {
		const msg = "清单文件获取失败，请检查网络连接";
		if (isManual) alert(msg);
		throw new Error(msg);
	}
	const p = picked.source;
	const m = picked.manifest;
	console.log(`使用${p || "直连"}源获取清单成功`);

	// 本地版本更高时跳过（避免开发版被旧清单覆盖），同版本仍允许修复文件
	if (checkVersion(localVersion, m.version) > 0) {
		sessionStorage.shuoye_check = true;
		if (isManual) alert(`本地《${EXTNAME}》版本 ${localVersion} 高于仓库版本 ${m.version}，已跳过更新`);
		return;
	}

	// 逐个比对 SHA-1
	const hex = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
	const entries = Object.entries(m.files);
	const onlyCode = lib.config[`extension_${EXTNAME}_update_method`];
	const updateFiles = [];
	for (let i = 0; i < entries.length; i += 5) {
		const batch = entries.slice(i, i + 5);
		await Promise.all(
			batch.map(async ([f, h]) => {
				if (onlyCode && !f.endsWith(".js") && !f.endsWith(".css")) return;
				const path = `extension/${EXTNAME}/${f}`;
				if ((await game.promises.checkFile(path)) !== 1) {
					updateFiles.push(f);
					return;
				}
				try {
					const buf = await crypto.subtle.digest("SHA-1", await game.promises.readFile(path));
					const localHash = Array.from(new Uint8Array(buf), (x) => hex[x]).join("");
					if (localHash !== h) updateFiles.push(f);
				} catch {
					updateFiles.push(f);
				}
			}),
		);
	}

	sessionStorage.shuoye_check = true;
	if (updateFiles.length === 0) {
		if (isManual) alert("已经是最新版本，无需更新");
		return;
	}
	const okToUpdate = await askUpdate(
		`《${EXTNAME}》发现新版本 ${m.version}\n${updateFiles.length} 个文件需更新\n更新说明：\n${m.update || "无"}`,
	);
	if (!okToUpdate) return;

	let prog = createProgress(`更新 ${EXTNAME} 扩展`, updateFiles.length);
	try {
		// 带重试的下载
		async function downloadFileWithRetry(url, maxRetries = 3) {
			for (let attempt = 0; attempt <= maxRetries; attempt++) {
				try {
					const r = await fetch(url);
					if (r.ok) return r;
					if (r.status === 429) {
						if (attempt === maxRetries) throw new Error(`请求过于频繁 (429)，已重试 ${maxRetries + 1} 次仍然失败`);
						const wait = Math.pow(2, attempt) * 1000;
						console.warn(`请求过于频繁，等待 ${wait / 1000} 秒...`);
						await new Promise((resolve) => setTimeout(resolve, wait));
						continue;
					}
					throw new Error(`HTTP ${r.status}`);
				} catch (e) {
					if (attempt === maxRetries) throw e;
					await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
				}
			}
		}

		// 递归创建目录
		async function ensureDir(dirPath) {
			let current = "";
			for (const part of dirPath.split("/")) {
				current += (current ? "/" : "") + part;
				try {
					await game.promises.createDir(current);
				} catch (e) {
					/* 已存在 */
				}
			}
		}

		for (let i = 0; i < updateFiles.length; i++) {
			const f = updateFiles[i];
			prog.setProgressValue(i + 1);
			prog.setFileName(`正在下载：${f}`);
			const fileUrl = encodeURI(`${p}${REPO}/${f}`) + "?sha=" + m.files[f];
			const r = await downloadFileWithRetry(fileUrl);
			const data = await r.arrayBuffer();
			const fullPath = `extension/${EXTNAME}/${f}`;
			const dir = fullPath.split("/").slice(0, -1).join("/");
			await ensureDir(dir);
			if (await contentHash(data) !== m.files[f]) throw new Error("下载内容与清单不符：" + f);
			await writeVerified(fullPath, data, m.files[f]);
			await new Promise((resolve) => setTimeout(resolve, 200));
		}

		// 清单最后写，中途失败还能重试
		const manifestData = new TextEncoder().encode(JSON.stringify(m, null, 2)).buffer;
		await writeVerified(`extension/${EXTNAME}/manifest.json`, manifestData, await contentHash(manifestData));

		// 清理清单外的旧文件（本地开发文件除外）
		const clean = async (path, pre = "") => {
			const [dirs, files] = await game.promises.getFileList(path);
			let list = files.map((file) => (pre ? `${pre}/${file}` : file));
			for (const d of dirs) list = list.concat(await clean(`${path}/${d}`, pre ? `${pre}/${d}` : d));
			return list;
		};
		const fList = (await clean(`extension/${EXTNAME}`)).filter((file) => {
			if (file === "manifest.json") return false;
			if (m.files[file]) return false;
			if (isLocalOnly(file)) return false;
			if (onlyCode && !file.endsWith(".js") && !file.endsWith(".css")) return false;
			return true;
		});
		if (fList.length) {
			const cleanProg = createProgress("清理文件", fList.length);
			for (let i = 0; i < fList.length; i++) {
				cleanProg.setProgressValue(i + 1);
				try {
					await game.promises.removeFile(`extension/${EXTNAME}/${fList[i]}`);
				} catch (e) {
					console.warn(`清理文件失败: ${fList[i]}`, e);
				}
			}
			cleanProg.remove();
		}

		prog.remove();
		alert("更新完成！（将自动重启）");
		game.reload();
	} catch (e) {
		if (prog) prog.remove();
		alert("朔夜更新未完成：" + (e.message || e));
		throw e;
	}
}

// ============ 导出主函数 ============
export default async (b, localVersion = EXTENSION_VERSION) => {
	let autoUpdateQueue = Promise.resolve();

	if (b) {
		// 手动更新
		game.importedPack = true;
		try {
			await performUpdate(true, localVersion);
		} catch (e) {
			console.warn(e);
		} finally {
			game.importedPack = false;
		}
	} else {
		// 自动更新：排队并等待其他扩展的更新锁
		async function doAutoUpdate() {
			if (sessionStorage.shuoye_check) return;
			if (game.importedPack) {
				await new Promise((resolve) => {
					const check = () => {
						if (!game.importedPack) resolve();
						else setTimeout(check, 300);
					};
					check();
				});
			}
			game.importedPack = true;
			try {
				await performUpdate(false, localVersion);
			} finally {
				game.importedPack = false;
			}
		}
		autoUpdateQueue = autoUpdateQueue.then(() => doAutoUpdate()).catch(() => {});
		await autoUpdateQueue;
	}
};
