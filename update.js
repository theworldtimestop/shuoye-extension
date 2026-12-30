import { lib, game, _status } from "../../noname.js";
import { checkVersion, createProgress } from "../../noname/library/update.js";

// ============ 线上更新配置 ============
const EXTNAME = "朔夜";
// 仓库根目录（raw 地址，可被镜像前缀拼接）
const REPO = "theworldtimestop/shuoye-extension";
const RAW = "https://raw.githubusercontent.com/" + REPO;
const API = "https://api.github.com/repos/" + REPO;
const ROOT = "extension/" + EXTNAME;
// backup 目录不会被 genManifest.js 发布。只复用下载完整且重新校验通过的文件。
const CACHE = ROOT + "/backup/shuoye-update";
const JOURNAL = CACHE + "/sy-install.json";
const INSTALLING = CACHE + "/sy-install.ready";
const START_FILES = [
	"extension.js", "update.js", "version.js", "main/precontent.js", "main/content.js",
	"main/package.js", "main/config.js", "character/index.js",
];
const isHash = value => typeof value === "string" && /^[a-f0-9]{40}$/.test(value);
// 镜像源，顺序与 main/config.js 的 update_source 选项一致
const MIRRORS = ["", "https://gh-proxy.com/", "https://hk.gh-proxy.com/", "https://tvv.tw/"];
// 本地开发文件禁止在线写入或清理。
const LOCAL_ONLY = [
	/(^|\/)backup(\/|$)/i,
	/\.bak$/i,
	/(^|\/)assets(\/|$)/i,
	/^genManifest\.js$/i,
	/^noname-kit\.history\.json$/i,
];
const isLocalOnly = (rel) => LOCAL_ONLY.some((re) => re.test(rel));

// 本模块也用作启动安装器。不要静态导入 version.js 或任何朔夜业务模块。
const CHECK_INTERVAL = 10 * 60 * 1000;
const MOBILE_CHUNK = 256 * 1024;
const onMobile = () => lib.device === "android" || typeof window.resolveLocalFileSystemURL === "function" ||
	/Android/i.test(window.navigator.userAgent || "");
// 给绘制、输入和联机消息留出时间。繁忙时也能继续下载，不等到对局结束。
function yieldToGame() {
	return new Promise(resolve => {
		if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(resolve, { timeout: 250 });
		else setTimeout(resolve, 16);
	});
}
export let pendingVersion;
export let updateStatus = "本次启动尚未检查更新。";
let inFlight, autoTimer, autoVersion, lastCheck, checkedRelease;
let startupScan;

// 进入正式替换阶段后必须走完安装或回退，不响应中途取消。
export function cancelUpdate(autoOnly = false) {
	if (!inFlight || inFlight.installing || (autoOnly && inFlight.manual)) return false;
	inFlight.cancelled = true;
	inFlight.controller.abort();
	return true;
}

async function contentHash(data) {
	const hash = await crypto.subtle.digest("SHA-1", data);
	return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
}

const isCode = file => /\.(js|css)$/i.test(file);
const isMedia = file => /\.(png|jpe?g|gif|webp|mp3|mp4|wav|ogg|webm)$/i.test(file);
function normalizeCode(data) {
	const text = new TextDecoder("utf-8", { ignoreBOM: true, fatal: true }).decode(data);
	return new TextEncoder().encode(text.replace(/\r\n?/g, "\n")).buffer;
}
const pathKey = file => file.normalize("NFC").toLowerCase();
const validPath = file => !/[\\:%?#<>"|*\x00-\x1f]/.test(file) &&
	file.split("/").every(part => part && !/[. ]$/.test(part) &&
		!/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part));
function validManifest(m) {
	const names = new Set(["manifest.json"]);
	return typeof m?.version === "string" && /^\d+(\.\d+)*$/.test(m.version) && m.files && typeof m.files === "object" &&
		START_FILES.every(f => isHash(m.files[f])) &&
		Object.entries(m.files).every(([f, hash]) => {
			const key = pathKey(f);
			if (names.has(key) || !validPath(f) || isLocalOnly(f)) return false;
			names.add(key);
			return isHash(hash);
		});
}

// 十周年 UI 的 Eruda 还会异步读取 fetch 响应的副本。慢源传到一半时被取消，
// 副本的读取也会失败，更新器接不到那个 Promise。仅在有 Eruda 时改用 XHR。
async function requestWithXHR(url, type, ms, headers, signal, limit) {
	const xhr = new window.XMLHttpRequest();
	// XHR 没有 cache: "no-store"，保留原查询参数并避免复用旧的分支清单和提交号。
	xhr.open("GET", url + (url.includes("?") ? "&" : "?") + "_sy=" + Date.now(), true);
	xhr.timeout = ms;
	xhr.responseType = type === "arrayBuffer" ? "arraybuffer" : "text";
	for (const [name, value] of Object.entries(headers ?? {})) xhr.setRequestHeader(name, value);
	const abort = () => xhr.abort();
	signal?.addEventListener("abort", abort);
	try {
		await new Promise((resolve, reject) => {
			xhr.onload = resolve;
			xhr.onabort = () => reject(new Error("请求已停止"));
			xhr.ontimeout = () => reject(new Error("请求超时"));
			xhr.onerror = () => reject(new Error("网络请求失败"));
			if (limit) xhr.onprogress = event => {
				if (event.loaded > limit) {
					reject(new Error("更新检查响应过大"));
					xhr.abort();
				}
			};
			xhr.send();
		});
		if (xhr.status < 200 || xhr.status >= 300) throw new Error("HTTP " + xhr.status);
		if (limit && xhr.response.length > limit) throw new Error("更新检查响应过大");
		return xhr.response;
	} finally {
		signal?.removeEventListener("abort", abort);
	}
}

// 提交号通常只有 40 字节。代理若返回整份提交差异或异常页面，读取时就截断，避免在局中解析大对象。
async function limitedText(response, limit) {
	if (Number(response.headers?.get?.("content-length")) > limit) throw new Error("更新检查响应过大");
	if (!response.body?.getReader) {
		const text = await response.text();
		if (text.length > limit) throw new Error("更新检查响应过大");
		return text;
	}
	const reader = response.body.getReader(), decoder = new TextDecoder();
	let size = 0, text = "";
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) return text + decoder.decode();
			size += value.byteLength;
			if (size > limit) throw new Error("更新检查响应过大");
			text += decoder.decode(value, { stream: true });
		}
	} finally {
		reader.releaseLock();
	}
}

// 超时覆盖响应体读取。老 WebView 没有 AbortSignal.timeout，也不能一直等一个坏源。
async function request(url, type, ms, headers, signal, limit) {
	if (signal?.aborted) throw new Error("请求已停止");
	if (window.eruda && typeof window.XMLHttpRequest === "function") return requestWithXHR(url, type, ms, headers, signal, limit);
	const controller = new AbortController();
	const abort = () => controller.abort();
	const timer = setTimeout(abort, ms);
	signal?.addEventListener("abort", abort);
	try {
		const response = await fetch(url, { cache: "no-store", signal: controller.signal, headers });
		if (!response.ok) throw new Error("HTTP " + response.status);
		if (limit) return await limitedText(response, limit);
		return await response[type]();
	} catch (error) {
		controller.abort();
		throw error;
	} finally {
		clearTimeout(timer);
		signal?.removeEventListener("abort", abort);
	}
}

// 首选源有一段独占时间，失败立即放行备选；只让通过校验的响应胜出，随即终止其余请求。
async function firstValid(tasks, delay, signal) {
	// 手机不能让同一个大文件同时从两个源进入 WebView。失败或超时后再换源。
	if (onMobile()) {
		let failure;
		for (const task of tasks) {
			if (signal?.aborted || !isOnline()) break;
			try { return await task(signal); }
			catch (error) { failure = error; }
		}
		throw failure || new Error("请求已停止");
	}
	const group = new AbortController();
	let startOthers;
	const wait = new Promise(resolve => { startOthers = resolve; });
	const timer = setTimeout(startOthers, delay);
	const stop = () => { group.abort(); startOthers(); };
	signal?.addEventListener("abort", stop);
	try {
		if (signal?.aborted) throw new Error("请求已停止");
		return await Promise.any(tasks.map(async (task, i) => {
			if (i) await wait;
			try {
				return await task(group.signal);
			} catch (error) {
				startOthers();
				throw error;
			}
		}));
	} finally {
		clearTimeout(timer);
		signal?.removeEventListener("abort", stop);
		stop();
	}
}

// 同一版本可发布多次。定时检查先取提交号，接口不可用时仍可直接查分支清单。
async function getCommit(signal) {
	try {
		const result = await request(API + "/commits/main", "text", 3500,
			{ Accept: "application/vnd.github.sha" }, signal, 16 * 1024);
		const sha = result.trim().startsWith("{") ? JSON.parse(result).sha : result.trim();
		if (/^[0-9a-f]{40}$/.test(sha)) return sha;
	} catch (error) {
		if (signal?.aborted || !isOnline()) throw error;
		console.info("朔夜无法取得提交号，改用分支清单", error);
	}
}

async function getRelease(primary, automatic, signal, commit, cachedText) {
	// 分支名下的清单和单个文件可能来自不同的缓存。尽量把两者固定到同一次提交。
	let incomplete = false;
	for (const ref of commit ? [commit, "refs/heads/main"] : ["refs/heads/main"]) {
		const suffix = ref === commit ? "" : "?t=" + Date.now();
		const rawUrl = RAW + "/" + ref + "/manifest.json" + suffix;
		// 无人确认时只用 GitHub 官方清单校验脚本。文件仍可走设置里的镜像，手动检查保留多源兜底。
		const sources = automatic ? [
			{ source: primary, url: rawUrl },
			{ source: primary, url: API + "/contents/manifest.json?ref=" + (commit === ref ? ref : "main"),
				headers: { Accept: "application/vnd.github.raw+json" } },
		] : [primary, ...MIRRORS.filter(source => source !== primary)].map(source => ({ source, url: source + rawUrl }));
		const attempts = sources.map(({ source, url, headers }) => async requestSignal => {
			const text = await request(url, "text", 8000, headers, requestSignal, 1024 * 1024);
			// 分支名不是版本标识。仅在正文逐字相同、上次已核对完成时复用结果。
			if (cachedText && text === cachedText) return { source, ref, text };
			const manifest = JSON.parse(text);
			if (!validManifest(manifest)) {
				incomplete = true;
				throw new Error("清单不完整");
			}
			return { source, ref, manifest, text };
		});
		try {
			return await firstValid(attempts, 400, signal);
		} catch (error) {
			if (signal?.aborted) throw error;
			console.warn("朔夜更新清单读取失败", ref, error);
		}
	}
	throw new Error(incomplete ? "清单不完整，已停止更新，未删除本地文件" : "清单文件获取失败，请检查网络连接");
}
async function downloadVerifiedFile(file, expected, release, signal) {
	const sourceOrder = [release.source, ...MIRRORS.filter(source => source !== release.source)];
	const encoded = file.split("/").map(encodeURIComponent).join("/");
	const errors = [];
	const pinned = !release.ref.includes("/");
	// 首选固定提交。代理不支持提交路径时可读分支，但仍按原清单逐字节验证。
	for (const ref of [release.ref, "main"]) {
		const requests = sourceOrder.map(source => async requestSignal => {
			const suffix = pinned && ref === release.ref ? "" : "?sha=" + expected + "&t=" + Date.now();
			try {
				const data = await request(source + RAW + "/" + ref + "/" + encoded + suffix, "arrayBuffer",
					isCode(file) ? 12000 : 30000, undefined, requestSignal);
				if (await contentHash(data) === expected) {
					return { source, data };
				}
				// 与 genManifest.js 的行尾处理一致，转换后也必须严格匹配。
				if (isCode(file) && new Uint8Array(data).includes(13)) {
					const lf = normalizeCode(data);
					if (await contentHash(lf) === expected) {
						return { source, data: lf };
					}
				}
				throw new Error("内容与清单不符");
			} catch (error) {
				errors.push([source || "直连", ref, error.message]);
				throw error;
			}
		});
		// 桌面最多同时试两个源，手机在 firstValid 内依次尝试。
		for (let i = 0; i < requests.length; i += 2) {
			try {
				const result = await firstValid(requests.slice(i, i + 2), isMedia(file) ? 6000 : 1500, signal);
				release.source = result.source;
				return result.data;
			} catch (error) {
				if (signal?.aborted || window.navigator.onLine === false) throw error;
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
function readMobilePart(path, file) {
	// 部分本体只接了 FileReader.onload，读缓存时报错或被系统中断会让启动一直等待。
	return new Promise((ok, fail) => {
		const reader = new window.FileReader();
		reader.onload = event => ok(event.target.result);
		reader.onerror = reader.onabort = () => fail(new Error("手机读取文件中断 " + path));
		reader.readAsArrayBuffer(file);
	});
}
const byteView = data => data instanceof ArrayBuffer ? new Uint8Array(data) :
	new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
async function readBytes(path, entry, original) {
	const root = mobileRoot();
	if (!root || !window.FileReader) return game.promises.readFile(path);
	entry ??= await mobileEntry(root, path);
	if (!entry.file) return game.promises.readFile(path);
	const file = await new Promise((ok, fail) => entry.file(ok, fail));
	if (typeof file.slice !== "function" || !Number.isSafeInteger(file.size) || file.size <= MOBILE_CHUNK) {
		return readMobilePart(path, file);
	}
	// 限制每次经过 Cordova 桥的数据量。写后校验逐块和原数据精确比较，不再保留第二份大文件。
	if (original && original.byteLength !== file.size) throw new Error("文件写入后校验失败，文件长度不符");
	const data = original || new ArrayBuffer(file.size);
	const bytes = byteView(data);
	for (let offset = 0; offset < file.size; offset += MOBILE_CHUNK) {
		const end = Math.min(offset + MOBILE_CHUNK, file.size);
		const part = byteView(await readMobilePart(path, file.slice(offset, end)));
		if (part.byteLength !== end - offset) throw new Error("手机读取文件不完整 " + path);
		if (original) {
			for (let i = 0; i < part.length; i++) {
				if (bytes[offset + i] !== part[i]) throw new Error("文件写入后校验失败，文件内容不符");
			}
		} else bytes.set(part, offset);
	}
	return data;
}
async function localFile(path) {
	// 不同平台缺失文件分别可能返回 -1、抛出 NOT_FOUND 或在 readFile 才报告。
	let entry;
	try {
		// Cordova 的 checkFile 会把不可读和不存在都当作 -1。先直接查文件，避免丢掉原文件备份。
		const root = mobileRoot();
		if (root) entry = await mobileEntry(root, path);
		else if (await game.promises.checkFile(path) !== 1) return null;
	} catch (error) {
		if (error?.code === 1 || /ENOENT|NOT.?FOUND|不存在/i.test(error?.code + " " + error?.message)) return null;
		// 有的文件系统不支持 checkFile，仍尝试直接读取。
	}
	try {
		return await readBytes(path, entry);
	} catch (error) {
		if (error?.code === 1 || /ENOENT|NOT.?FOUND|不存在/i.test(error?.code + " " + error?.message)) return null;
		throw new Error("无法读取本地文件 " + path + "，请检查存储权限");
	}
}
// 旧版 Cordova 把 onwriteend 当成成功回调，写入失败时也可能触发它。
// 分块串行写入，避免大文件一次跨过 WebView 桥，每一块都要等原生写入完成。
async function writeMobile(root, dir, name, data) {
	const parent = await mobileEntry(root, dir);
	if (!parent.getFile) return false;
	const entry = await new Promise((ok, fail) => parent.getFile(name, { create: true }, ok, fail));
	if (!entry.createWriter) return false;
	const writer = await new Promise((ok, fail) => entry.createWriter(ok, fail));
	function writeStep(start) {
		return new Promise((ok, fail) => {
			writer.onerror = writer.onabort = () => fail(writer.error || new Error("手机写入中断"));
			writer.onwriteend = () => writer.error ? fail(writer.error) : ok();
			start();
		});
	}
	const bytes = byteView(data);
	if (writer.length) await writeStep(() => writer.truncate(0));
	for (let offset = 0; offset < bytes.byteLength; offset += MOBILE_CHUNK) {
		if (offset) writer.seek(offset);
		await writeStep(() => writer.write(bytes.slice(offset, offset + MOBILE_CHUNK).buffer));
	}
	return true;
}
async function verify(path, expected, original) {
	// 部分手机刚完成写入或移动时会读到旧内容。只重读一次，不能跳过整文件校验。
	const attempts = mobileRoot() ? 2 : 1;
	for (let attempt = 1; attempt <= attempts; attempt++) {
		try {
			const saved = await readBytes(path, undefined, original);
			if (await contentHash(saved) === expected) return;
			const detail = !original ? "" : "（应写入 " + original.byteLength + " 字节，读回 " + saved.byteLength + " 字节）";
			throw new Error("文件写入后校验失败" + detail);
		} catch (error) {
			if (attempt === attempts) throw error;
			await new Promise(resolve => setTimeout(resolve, 80));
		}
	}
}
async function writeVerified(path, data, expected, label) {
	const slash = path.lastIndexOf("/");
	const dir = path.slice(0, slash), name = path.slice(slash + 1);
	const root = mobileRoot();
	try {
		if (!root || !await writeMobile(root, dir, name, data)) {
			const result = await game.promises.writeFile(data, dir, name);
			if (result?.target?.error || result?.code) throw result.target?.error || result;
		}
		await verify(path, expected, data);
	} catch (error) {
		throw new Error(label + "：" + (error?.message || "写入失败，错误码 " + (error?.code ?? error)));
	}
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
		// 同一存储区内直接移入。绝不先删入口，拒绝覆盖的设备也不能把入口截断重写。
		try {
			await new Promise((ok, fail) => temp.moveTo(parent, name, ok, fail));
		} catch (error) {
			const data = await localFile(source);
			if (data !== null) {
				if (row.file === "extension.js" && await localFile(row.path) !== null) {
					throw new Error("手机不支持安全替换 extension.js，已保留原入口，请用完整包更新");
				}
				return writeVerified(row.path, data, hash, row.file);
			}
			// 原生移动成功后回调也可能报错，以下面的目标校验为准。
		}
	} else if (lib.node?.fs?.promises?.rename && lib.node.path?.join && window.__dirname) {
		const path = lib.node.path;
		await lib.node.fs.promises.rename(path.join(window.__dirname, source), path.join(window.__dirname, row.path));
	} else {
		return writeVerified(row.path, await game.promises.readFile(source), hash, row.file);
	}
	if (source === row.temp) row.temp = null;
	try { await verify(row.path, hash); }
	catch (error) { throw new Error(row.file + "：" + (error.message || error.code || error)); }
}

async function removeJournal() {
	await removeFile(INSTALLING);
	if (await localFile(INSTALLING) !== null) throw new Error("安装标记未能清除");
	await forget(JOURNAL);
}

async function readBackup(row) {
	const before = await localFile(row.backup);
	if (before === null || await contentHash(before) !== row.oldHash) throw new Error("备份校验失败：" + row.file);
	return before;
}

async function restoreRow(row, current) {
	const hash = current === null ? null : await contentHash(current);
	if (hash === row.oldHash) return;
	if (!row.backup) {
		await removeFile(row.path);
		if (await localFile(row.path) !== null) throw new Error("未能移除新增文件 " + row.file);
		return;
	}
	const before = await readBackup(row);
	// 回退也可能被打断。始终保留原始备份，移动的是另一份经过校验的副本。
	const copy = row.backup + ".restore";
	try {
		await writeVerified(copy, before, row.oldHash, "准备恢复 " + row.file);
		await replaceFile(row, copy, row.oldHash);
	} finally {
		if (await localFile(copy) !== null) await forget(copy);
	}
}

async function rollbackFiles(rows) {
	const failed = [];
	for (const row of rows.slice().reverse()) {
		try {
			await restoreRow(row, await localFile(row.path));
		} catch (error) {
			failed.push(row.file);
			console.warn("朔夜回退失败", row.file, row.backup, error);
		}
	}
	if (failed.length) throw new Error("这些文件未能恢复，已保留安装记录和备份：" + failed.join("、"));
	await removeJournal();
}
async function installFiles(rows, progress, job) {
	const changed = [];
	const id = "sy-backup-" + Date.now() + "-" + Math.random().toString(36).slice(2);
	const dirs = new Set();
	let recorded = false;
	if (await localFile(INSTALLING) !== null) throw new Error("上次安装尚未恢复，请重启游戏");
	try {
		// 联机下载和安装可能跨越多次启动。先确认原文件没变、所有备份都写好，再开始替换。
		for (const [i, row] of rows.entries()) {
			if (!canInstall(job)) throw new Error("已进入对局，暂停安装");
			progress?.setFileName("正在备份 " + row.file);
			const dir = row.path.slice(0, row.path.lastIndexOf("/"));
			if (!dirs.has(dir)) {
				await ensureUpdateDir(dir);
				dirs.add(dir);
			}
			const before = await localFile(row.path);
			const hash = before === null ? null : await contentHash(before);
			if (hash !== row.oldHash) throw new Error(row.file + " 在下载后有变化，已保留本地文件，请重新检查");
			if (before !== null) {
				row.backup = CACHE + "/" + id + "-" + i + ".bak";
				await writeVerified(row.backup, before, row.oldHash, "备份 " + row.file);
			}
		}
		// 记录落盘并读回成功之前，不触碰任何正式文件。只有清除记录后才能清理旧文件和备份。
		const data = new TextEncoder().encode(JSON.stringify({
			format: 1, id, rows: rows.map(({ file, oldHash, hash }) => ({ file, oldHash, hash })),
		})).buffer;
		try {
			await writeVerified(JOURNAL, data, await contentHash(data), "保存安装记录");
			// 即使系统在写 JSON 的半途结束游戏，未标记的残片也不会触发恢复或阻塞下次更新。
			const ready = new Uint8Array([1]).buffer;
			await writeVerified(INSTALLING, ready, await contentHash(ready), "保存安装标记");
			recorded = true;
		} catch (error) {
			if (await localFile(INSTALLING) !== null) await removeJournal();
			else await forget(JOURNAL);
			throw error;
		}
		for (const [i, row] of rows.entries()) {
			if (!canInstall(job)) throw new Error("已进入对局，暂停安装");
			updateStatus = `正在安装 ${i + 1}/${rows.length}`;
			progress?.setFileName("正在安装 " + row.file);
			changed.push(row);
			await replaceFile(row, row.temp, row.hash);
			progress?.setProgressValue(i + 1);
		}
		await removeJournal();
	} catch (error) {
		if (!recorded) throw error;
		try {
			await rollbackFiles(changed);
		} catch (restoreError) {
			job.keepRecovery = true;
			throw restoreError;
		}
		throw new Error("写入失败，已回退本次更新。" + (error.message || error.code || error));
	}
}

const PLAN_KEY = "shuoye_pending_update";
const isConnected = () => _status.connectMode || lib.config.mode === "connect" || game.online === true;
const isOnline = () => window.navigator.onLine !== false;
const playing = () => isConnected() || (_status.gameStarted && !_status.over);

function canInstall(job) {
	// 入口执行时尚未建立房间，配置中保留的 connect 模式不影响本次启动安装。
	if (job.startup) return !_status.gameStarted && !game.online;
	return job.direct && !playing();
}

function checkJob(job) {
	if (job.cancelled || _status.reloading) throw new Error("更新已停止");
	if (!job.manual && !job.approved && lib.config.extension_朔夜_auto_update === false) throw new Error("已关闭自动更新");
}

// 待安装记录只保存清单、相对文件名及下载前的哈希，不信任记录里的磁盘路径。
function planText() {
	try { return localStorage.getItem(PLAN_KEY); } catch { return undefined; }
}
function readPlan(localVersion) {
	try {
		const plan = JSON.parse(planText() || "null");
		if (!plan || plan.base !== localVersion || !validManifest(plan.manifest) ||
			checkVersion(localVersion, plan.manifest.version) > 0 || !Array.isArray(plan.changes) ||
			(!plan.changes.length && (plan.manifestOnly !== true || !plan.hash || checkVersion(localVersion, plan.manifest.version) !== 0)) ||
			new Set(plan.changes.map(item => item.file)).size !== plan.changes.length ||
			!plan.changes.every(({ file, oldHash }) => typeof file === "string" &&
				(oldHash === null || isHash(oldHash)) &&
				Object.prototype.hasOwnProperty.call(plan.manifest.files, file) && (!plan.onlyCode || isCode(file)))) return;
		return plan;
	} catch { /* 存储不可用时仍允许正常联网检查 */ }
}
function clearPlan() {
	checkedRelease = undefined;
	pendingVersion = undefined;
	try { localStorage.removeItem(PLAN_KEY); } catch {}
}
function planMessage(plan) {
	const paused = !plan.approved && lib.config.extension_朔夜_auto_update === false;
	const next = paused ? "自动安装已暂停，可重新开启自动更新或手动确认。" : "重启游戏或联机重开时生效。";
	const action = plan.changes.length ? `${plan.changes.length} 个文件已下载并校验` : "文件清单待同步";
	return `v${plan.manifest.version} 的${checkVersion(plan.base, plan.manifest.version) === 0 ? "同版本修复" : "更新"}，${action}。${next}`;
}

function parseManifest(data) {
	try {
		const manifest = JSON.parse(new TextDecoder().decode(data));
		if (validManifest(manifest)) return manifest;
	} catch { /* 清单不可用时不能据此清理本地文件 */ }
}
async function readPrevious() {
	if (await localFile(INSTALLING) !== null) throw new Error("上次安装尚未恢复，请重启游戏");
	const data = await localFile(ROOT + "/manifest.json");
	if (data === null) return { hash: null };
	return { previous: parseManifest(data), hash: await contentHash(data) };
}

// 只比较发布范围内的路径和内容。更新说明、排列顺序、极速模式跳过的素材都不触发更新。
function sameFiles(a, b, onlyCode) {
	const matches = (from, to) => Object.keys(from).every(file =>
		(onlyCode && !isCode(file)) || from[file] === to[file]);
	return matches(a.files, b.files) && matches(b.files, a.files);
}

// 每次启动按目录核对一次。目录缺失、列表不全或接口不可用时，交给下面的分批检查逐个确认。
async function missingCandidates(job, files) {
	const candidates = new Set(startupScan?.missing);
	const folders = new Map();
	for (const file of files) {
		if (startupScan?.onlyCode && isCode(file)) continue; // 关闭极速更新后只补查素材
		const prefix = file.slice(0, file.lastIndexOf("/") + 1);
		if (!folders.has(prefix)) folders.set(prefix, []);
		folders.get(prefix).push(file);
	}
	const mobile = onMobile();
	let listed = 0;
	for (const [prefix, paths] of folders) {
		if (mobile && listed && listed % 4 === 0) await yieldToGame();
		listed++;
		checkJob(job);
		const dir = prefix ? ROOT + "/" + prefix.slice(0, -1) : ROOT;
		let names;
		try {
			if (lib.node?.fs?.promises?.readdir && lib.node.path?.join && window.__dirname) {
				// 桌面本体的 getFileList 会对每项同步 stat，改用一次异步目录读取。
				const entries = await lib.node.fs.promises.readdir(lib.node.path.join(window.__dirname, dir), { withFileTypes: true });
				names = new Set(entries.filter(entry => entry.isFile()).map(entry => entry.name));
			} else if (game.promises.getFileList) {
				const [, entries] = await game.promises.getFileList(dir);
				if (Array.isArray(entries)) names = new Set(entries);
			}
		} catch { /* 不把列目录失败当作整目录文件丢失 */ }
		for (const file of paths) if (!names?.has(file.slice(prefix.length))) candidates.add(file);
	}
	return candidates;
}

async function scanRelease(job, manifest, previous, onlyCode, manual) {
	// 有本机已安装版本的清单时，跨版本也只核对改动和启动缺项。手动检查仍逐项核对。
	const incremental = !manual && !!previous;
	const scanMissing = incremental && (!startupScan || startupScan.onlyCode && !onlyCode);
	let entries = Object.keys(manifest.files).filter(file => !onlyCode || isCode(file));
	if (incremental) {
		const missing = scanMissing ? await missingCandidates(job, entries) : startupScan.missing;
		entries = entries.filter(file => previous.files[file] !== manifest.files[file] || missing.has(file));
	}
	const changes = [], conflicts = [];
	const mobile = onMobile();
	const batchSize = mobile ? 1 : playing() ? 2 : 5;
	let sliceStart = Date.now();
	for (let i = 0; i < entries.length; i += batchSize) {
		// 部分文件接口会连续同步回调。在下一批之前留时间给输入、绘制和联机消息。
		if (i && (!manual || playing()) && (Date.now() - sliceStart >= 8 || mobile && i % 4 === 0)) {
			if (mobile) await yieldToGame();
			else await new Promise(resolve => setTimeout(resolve, 0));
			sliceStart = Date.now();
		}
		checkJob(job);
		const batch = entries.slice(i, i + batchSize);
		updateStatus = `正在核对 v${manifest.version} 的文件 ${i + batch.length}/${entries.length}`;
		const results = await Promise.all(batch.map(async file => {
			const path = ROOT + "/" + file;
			const expected = manifest.files[file];
			const known = previous?.files[file];
			// 只确认疑似缺项是否真的不存在，不读取已有文件，也保留玩家自行替换的素材。
			if (incremental && known === expected) {
				try { if (await game.promises.checkFile(path) === 1) return; } catch {}
			}
			const data = await localFile(path);
			const oldHash = data === null ? null : await contentHash(data);
			if (oldHash === expected) return;
			let comparable = oldHash;
			if (data && isCode(file) && oldHash !== known && new Uint8Array(data).includes(13)) {
				try { comparable = await contentHash(normalizeCode(data)); } catch { /* 文件损坏，按原字节检查 */ }
				if (comparable === expected) return;
			}
			// 缺少可用基准时，手动修复也要提示哪些已有文件会被覆盖。
			if (oldHash && (previous ? comparable !== known : manual)) {
				if (!manual && known === expected) return; // 远端未改此文件，保留本地编辑。
				conflicts.push(file);
			}
			return { file, oldHash };
		}));
		changes.push(...results.filter(Boolean));
	}
	if (scanMissing) {
		checkJob(job);
		// 仅记住确实缺失的路径。下载失败或同版再次发布时可继续补齐，不重复遍历目录。
		startupScan = { onlyCode, missing: new Set(changes.filter(row => row.oldHash === null).map(row => row.file)) };
	}
	// 先尝试替换入口，不支持覆盖的手机可以在改动其他文件前停止。版本号和清单最后生效。
	const order = file => file === "extension.js" ? -1 : file === "version.js" ? 1 : 0;
	changes.sort((a, b) => order(a.file) - order(b.file));
	return { changes, conflicts };
}

async function planRelease(job, localVersion, release, previous, hash, onlyCode) {
	const manifest = release.manifest;
	let manual = job.manual;
	let result = await scanRelease(job, manifest, previous, onlyCode, manual);
	if (!manual && job.manual) {
		// 手动检查加入了快速扫描，补做完整校验。
		manual = true;
		result = await scanRelease(job, manifest, previous, onlyCode, true);
	}
	checkJob(job);
	const { changes, conflicts } = result;
	const sameVersion = checkVersion(localVersion, manifest.version) === 0;
	// 同版只撤下旧文件或本地已经有目标内容，也需要在重启时同步清单。
	const manifestOnly = !changes.length && sameVersion && !!previous && !sameFiles(previous, manifest, onlyCode);
	if (!changes.length && !manifestOnly) {
		updateStatus = "已经是最新版本，无需更新";
		if (manual) alert(updateStatus);
		return;
	}
	const names = conflicts.slice(0, 4).join("、") + (conflicts.length > 4 ? " 等" : "");
	if (!manual && conflicts.length) {
		updateStatus = `有 ${conflicts.length} 个本地改动与仓库更新冲突，已暂停自动更新。请先备份再手动检查。\n${names}`;
		return;
	}
	if (manual) {
		const title = sameVersion ? "修复当前版本" : "发现新版本";
		const action = canInstall(job) ? "安装完成后将重启游戏。" : "本次只下载，重启游戏或联机重开时生效。";
		const warning = conflicts.length ? `\n注意，继续将覆盖 ${conflicts.length} 个本地改动：${names}\n` : "";
		const details = changes.length ? `${changes.length} 个文件需更新。` : "同步清单并清理未修改的旧文件。";
		if (!confirm(`《朔夜》${title} v${manifest.version}\n${details}${action}${warning}\n更新说明：${manifest.update || "无"}\n是否继续？`)) {
			updateStatus = "本次更新已取消。";
			return;
		}
	}
	return { base: localVersion, manifest, changes, hash, onlyCode, manifestOnly, approved: manual };
}

// 只在安装时检查将要加载的脚本。按更新后的相对路径解析静态导入、再导出和字面量动态导入，
// 不执行下载的代码。未改动的模块也要检查，防止清单漏掉它们仍在使用的依赖。
async function checkStartupFiles(manifest, rows, previous) {
	const staged = new Map(rows.map(row => [row.file, row.temp]));
	const queue = new Set(START_FILES);
	const base = "https://localhost/extension/";
	const decoder = new TextDecoder("utf-8", { fatal: true });
	for (const file of queue) {
		const temp = staged.get(file);
		const bytes = await localFile(temp || ROOT + "/" + file);
		if (!bytes?.byteLength) throw new Error("启动脚本缺失或为空：" + file);
		const expected = manifest.files[file];
		// 不能用漏项的待安装记录把旧脚本登记为新版。仓库未改动的本地编辑仍保留。
		if ((temp || previous?.files[file] !== expected) && await contentHash(bytes) !== expected &&
			(temp || await contentHash(normalizeCode(bytes)) !== expected)) {
			throw new Error("启动脚本与清单不符：" + file);
		}
		const code = decoder.decode(bytes);
		if (!code.trim() || /^\s*<(?:!doctype|html)\b/i.test(code)) throw new Error("启动脚本无效：" + file);
		const imports = /(?:^\s*(?:import|export)\s*(?:[^;'"()]*?\bfrom\s*)?|\bimport\s*\(\s*)["'](\.{1,2}\/[^"'\s]+?\.js)(?:[?#][^"']*)?["']/gm;
		for (const [, specifier] of code.matchAll(imports)) {
			const url = new URL(specifier, base + file);
			if (!url.href.startsWith(base)) continue; // 本体模块由游戏提供。
			const dep = decodeURIComponent(url.href.slice(base.length));
			if (!isHash(manifest.files[dep])) throw new Error("更新清单缺少启动依赖：" + file + " → " + dep);
			queue.add(dep);
		}
	}
}

// 以文件名和内容的摘要定位暂存文件，跨启动续下。重名、同内容文件也各有独立路径。
async function cachePath(file, hash) {
	const key = await contentHash(new TextEncoder().encode(file));
	return CACHE + "/sy-" + hash + "-" + key + ".part";
}
async function buildRows(plan) {
	const rows = [];
	for (const { file, oldHash } of plan.changes) {
		const hash = plan.manifest.files[file];
		rows.push({ file, path: ROOT + "/" + file, oldHash, hash, temp: await cachePath(file, hash) });
	}
	return rows;
}

async function pruneCache(rows) {
	if (!game.promises.getFileList) return;
	const keep = new Set(rows.map(row => row.temp));
	try {
		const [, files] = await game.promises.getFileList(CACHE);
		for (const file of files) {
			const path = CACHE + "/" + file;
			if (/^sy-[a-f0-9]{40}-[a-f0-9]{40}\.part$/.test(file) && !keep.has(path)) await forget(path);
		}
	} catch (error) { console.warn("朔夜未能清理过期下载缓存", error); }
}

async function reuseDownload(row) {
	const cached = await localFile(row.temp);
	if (cached === null) return false;
	if (await contentHash(cached) === row.hash) return true;
	await removeFile(row.temp);
	return false;
}

async function stageFiles(rows, release, job, progress) {
	await ensureUpdateDir(CACHE);
	const mobile = onMobile();
	let next = 0, done = 0, reused = 0, failure;
	async function worker() {
		while (!failure && next < rows.length) {
			const row = rows[next++];
			try {
				if (mobile && done && !job.startup) await yieldToGame();
				checkJob(job);
				progress?.setFileName("正在校验 " + row.file);
				if (await reuseDownload(row)) {
					reused++;
				} else {
					checkJob(job);
					if (!release) throw new Error("待安装缓存缺失或损坏，需要重新检查");
					if (!isOnline()) throw new Error("网络已断开，已保留下载进度");
					const data = await downloadVerifiedFile(row.file, row.hash, release, job.controller.signal);
					checkJob(job);
					try {
						await writeVerified(row.temp, data, row.hash, "暂存 " + row.file);
					} catch (error) {
						await forget(row.temp);
						throw error;
					}
				}
				done++;
				progress?.setProgressValue(done);
				updateStatus = `已校验 ${done}/${rows.length} 个文件，复用缓存 ${reused} 个。`;
			} catch (error) {
				failure ??= error;
				job.controller.abort();
			}
		}
	}
	// 对局和自动下载都限制为单文件，避免启动检查延续到对局后仍在并行下载。
	const limit = canInstall(job) && !mobile ? 3 : 1;
	await Promise.all(Array.from({ length: Math.min(limit, rows.length) }, worker));
	if (failure) throw failure;
	return reused;
}

// 极速更新只记录已安装的脚本，保存上次完整更新的素材哈希，避免误判素材已是新版。
function installedManifest(plan, previous) {
	if (!plan.onlyCode) return plan.manifest;
	const files = {};
	for (const [file, hash] of Object.entries(previous?.files || {})) if (!isCode(file)) files[file] = hash;
	for (const [file, hash] of Object.entries(plan.manifest.files)) if (isCode(file)) files[file] = hash;
	return { ...plan.manifest, files };
}

const mediaOnly = rows => rows.length > 0 && rows.every(row => typeof row?.file === "string" && isMedia(row.file));
const additionsOnly = rows => rows.every(row => row.oldHash === null);

async function applyPlan(plan, rows, previous, job, progress) {
	const manifest = installedManifest(plan, previous);
	// 同版仅更新影音和图片，且两份清单的代码完全相同时，不额外读取整套启动脚本。
	// 仅补回同一清单里缺失的文件时也保留原清单。缓存、目标和写入结果仍须校验，保留中断回退。
	const mediaUpdate = previous?.version === manifest.version && mediaOnly(rows) && sameFiles(previous, manifest, true);
	const fillOnly = mediaUpdate && additionsOnly(rows) && sameFiles(previous, manifest, false);
	const canDeferReload = typeof lib.status?.reload === "number" && typeof game.reload2 === "function";
	let locked = false;
	try {
		if (!fillOnly) {
			const data = new TextEncoder().encode(JSON.stringify(manifest, null, 2)).buffer;
			const hash = await contentHash(data);
			const temp = await cachePath("manifest.json", hash);
			rows.push({ file: "manifest.json", path: ROOT + "/manifest.json", oldHash: plan.hash, temp, hash });
			await writeVerified(temp, data, hash, "暂存 manifest.json");
		}
		for (let i = 0; !job.startup && game.importedPack && i < 50; i++) {
			checkJob(job);
			await new Promise(resolve => setTimeout(resolve, 300));
		}
		checkJob(job);
		if (!canInstall(job)) return false;
		if (game.importedPack) throw new Error("其他扩展正在安装，请稍后重试");
		job.installing = locked = game.importedPack = true;
		if (canDeferReload) lib.status.reload++;
		if (!mediaUpdate) await checkStartupFiles(manifest, rows, previous);
		progress?.setProgressMax?.(rows.length);
		progress?.setProgressValue(0);
		await installFiles(rows, progress, job);
		if (fillOnly) return true;
		// 仅清理仍与上版清单一致的旧文件，不误删大小写改名的目标和本地专用音频。
		const retained = new Set(Object.keys(manifest.files).map(pathKey));
		for (const [file, oldHash] of Object.entries(previous?.files || {})) {
			if (retained.has(pathKey(file)) || /^audio\/nilu_(bgm|cheer)/i.test(file) || plan.onlyCode && !isCode(file)) continue;
			const path = ROOT + "/" + file;
			try {
				const old = await localFile(path);
				if (old !== null && await contentHash(old) === oldHash) await forget(path);
			} catch (error) { console.warn("朔夜跳过旧文件清理", file, error); }
		}
		return true;
	} finally {
		if (!job.keepRecovery) {
			for (const row of rows) {
				if (row.temp && (locked || row.file === "manifest.json")) await forget(row.temp);
				if (row.backup) await forget(row.backup);
			}
		}
		if (locked) {
			if (game.importedPack === true) game.importedPack = false;
			if (canDeferReload) game.reload2();
		}
	}
}

// 只接受安装器生成的相对文件名。目标、缓存和备份路径均重新构造，不能由记录指定。
async function readJournal(data) {
	const { format, id, rows } = JSON.parse(new TextDecoder().decode(data));
	const invalid = () => { throw new Error("朔夜安装记录损坏，已保留备份"); };
	if (format !== 1 || typeof id !== "string" || !/^sy-backup-\d{10,16}-[a-z0-9]{1,16}$/.test(id) ||
		!Array.isArray(rows)) invalid();
	if (rows[rows.length - 1]?.file !== "manifest.json") {
		// 纯补缺没有替换清单。回退前必须确认每个路径、内容都在原清单中，不能误删其他图片。
		if (!mediaOnly(rows) || !additionsOnly(rows)) invalid();
		const manifest = parseManifest(await localFile(ROOT + "/manifest.json"));
		if (!manifest || rows.some(row => manifest.files[row.file] !== row.hash)) invalid();
	}
	const result = [], seen = new Set();
	for (const [i, { file, oldHash, hash }] of rows.entries()) {
		if (typeof file !== "string" || !validPath(file) || isLocalOnly(file) || seen.has(pathKey(file)) ||
			!isHash(hash) || oldHash !== null && !isHash(oldHash)) invalid();
		seen.add(pathKey(file));
		const backup = oldHash === null ? null : CACHE + "/" + id + "-" + i + ".bak";
		result.push({ file, path: ROOT + "/" + file, backup, oldHash, hash, temp: await cachePath(file, hash) });
	}
	return result;
}

// 仅将能证明是本次写入中途留下的短文件视作残片。退出后用户手工换过的文件不能静默覆盖。
async function isPartialWrite(row, data) {
	if (!data.byteLength) return true;
	const bytes = new Uint8Array(data);
	for (const [path, expected] of [[row.temp, row.hash], [row.backup, row.oldHash]]) {
		if (!path) continue;
		const full = await localFile(path);
		if (!full || full.byteLength <= bytes.length || await contentHash(full) !== expected) continue;
		const source = new Uint8Array(full);
		if (bytes.every((value, i) => value === source[i])) return true;
	}
	return false;
}

// 入口在加载 version.js 和所有业务脚本前调用。恢复不依赖网络、待下载计划或自动更新开关。
export async function recoverInterruptedUpdate() {
	if (await localFile(INSTALLING) === null) return;
	const data = await localFile(JOURNAL);
	if (data === null) throw new Error("安装记录丢失，已保留备份");
	if (_status.gameStarted || game.online || game.importedPack || inFlight) throw new Error("当前不能恢复上次安装");
	game.importedPack = true;
	const defer = typeof lib.status?.reload === "number" && typeof game.reload2 === "function";
	if (defer) lib.status.reload++;
	try {
		const rows = await readJournal(data);
		const changed = [];
		let complete = true;
		for (const row of rows) {
			const current = await localFile(row.path);
			const hash = current === null ? null : await contentHash(current);
			if (hash !== row.hash) complete = false;
			if (hash === row.oldHash) continue;
			if (current !== null && hash !== row.hash && !await isPartialWrite(row, current)) {
				throw new Error(row.file + " 在安装中断后有其他改动，已保留文件和备份");
			}
			changed.push(row);
		}
		// 所有目标（包括本次需要写入的清单）都校验通过才收尾，否则恢复到安装前的状态。
		if (complete) await removeJournal();
		else {
			// 跨启动时备份可能已被清理。先逐个确认仍可用，避免只恢复一半。
			for (const row of changed) if (row.backup) await readBackup(row);
			await rollbackFiles(changed);
		}
		clearPlan();
		for (const row of rows) {
			if (row.backup) await forget(row.backup);
			if (await localFile(row.temp) !== null) await forget(row.temp);
		}
		if (!complete && changed.some(row => row.file === "extension.js")) return "restored-" + Date.now();
	} finally {
		if (game.importedPack === true) game.importedPack = false;
		if (defer) game.reload2();
	}
}

// 只由 extension.js 在导入业务模块之前调用。不请求网络，断网和直接进入联机均可安装。
export async function installPendingUpdate(localVersion) {
	const plan = readPlan(localVersion);
	if (!plan || inFlight || _status.reloading || game.importedPack) return;
	const job = { startup: true, approved: plan.approved === true, controller: new AbortController() };
	if (!canInstall(job) || !job.approved && lib.config.extension_朔夜_auto_update === false) return;
	try {
		const { previous, hash } = await readPrevious();
		if (plan.hash !== hash || previous && checkVersion(previous.version, plan.manifest.version) > 0) {
			throw new Error("本地清单已变化，已停止安装旧缓存");
		}
		const rows = await buildRows(plan);
		await stageFiles(rows, null, job);
		checkJob(job);
		if (!await applyPlan(plan, rows, previous, job)) return;
		clearPlan();
		// 只有入口本身改变时才需要再次导入入口。
		if (plan.changes.some(item => item.file === "extension.js")) return plan.manifest.version;
	} catch (error) {
		if (!_status.reloading && !game.importedPack) clearPlan();
		updateStatus = "更新未完成：" + (error.message || error.code || error);
		console.warn("朔夜未能安装预下载的更新", error);
	}
}

async function performUpdate(localVersion, job) {
	if (!job.manual && !job.periodic && lastCheck !== undefined && Date.now() - lastCheck < CHECK_INTERVAL) return;
	if (!job.manual && onMobile()) await yieldToGame();
	checkJob(job);
	const onlyCode = !!lib.config.extension_朔夜_update_method;
	let pending = job.manual ? readPlan(localVersion) : undefined;
	let plan, release;
	// 只记住已完成核对的提交。失败、取消或本地冲突后下轮仍然重试。
	function rememberRelease() {
		if (!job.manual) checkedRelease = {
			ref: release.ref, text: release.text, onlyCode, localVersion, plan: planText(), status: updateStatus,
		};
	}
	if (!pending) {
		if (!isOnline()) throw new Error("网络未连接，恢复网络后可继续检查");
		updateStatus = "正在检查仓库更新…";
		const commit = await getCommit(job.controller.signal);
		checkJob(job);
		// 常规轮询连待安装清单也不重新解析。范围改变、暂存记录改变或手动检查均需重新核对。
		const last = job.periodic && !job.manual && checkedRelease?.localVersion === localVersion &&
			checkedRelease.onlyCode === onlyCode && checkedRelease.plan === planText() ? checkedRelease : null;
		if (commit && last?.ref === commit) {
			updateStatus = last.status;
			return;
		}
		checkedRelease = undefined;
		const primary = MIRRORS[Number(lib.config.extension_朔夜_update_source)] ?? "";
		release = await getRelease(primary, !job.manual, job.controller.signal, commit, last?.text);
		checkJob(job);
		if (!release.manifest) {
			if (!job.manual && last.plan === planText()) {
				checkedRelease = { ...last, ref: release.ref };
				updateStatus = last.status;
				return;
			}
			// 读取期间加入手动检查或暂存记录变化，继续使用上次已验证过的相同正文。
			release.manifest = JSON.parse(release.text);
		}
		pending = readPlan(localVersion);
	}
	pendingVersion = pending?.manifest.version;
	const current = pendingVersion || localVersion;
	if (!release) {
		if (!canInstall(job)) {
			if (!pending.approved && lib.config.extension_朔夜_auto_update === false &&
				confirm("已下载 v" + pendingVersion + "，是否在下次重启时安装？")) {
				pending.approved = true;
				localStorage.setItem(PLAN_KEY, JSON.stringify(pending));
			}
			updateStatus = planMessage(pending);
			alert(updateStatus);
			return;
		}
		if (!confirm("已下载 v" + pendingVersion + "，是否安装并重启游戏？")) {
			updateStatus = "已保留下载文件，本次未安装。";
			return;
		}
		plan = pending;
	} else {
		const version = release.manifest.version;
		if (checkVersion(current, version) > 0) {
			updateStatus = pending ? planMessage(pending) : "本地版本 " + localVersion + " 高于仓库版本 " + version + "，已跳过更新";
			rememberRelease();
			if (job.manual) alert(updateStatus);
			return;
		}
	}

	const { previous, hash } = await readPrevious();
	checkJob(job);
	if (pending && pending.hash !== hash) {
		clearPlan();
		throw new Error("本地清单已变更，已停止安装旧缓存，请重新检查");
	}
	if (!plan) {
		const { manifest } = release;
		if (previous && checkVersion(previous.version, manifest.version) > 0) {
			throw new Error("本地清单版本 v" + previous.version + " 高于仓库版本，已停止更新以免降级");
		}
		// 未重启又有同版发布时，先和待安装清单比较。重新规划必须以磁盘上实际安装的版本为基准。
		// 手动确认过的修复按确认时的范围保留，切换极速模式不能撤销这些修复。
		if (pending && checkVersion(current, manifest.version) === 0 && (pending.approved || !pending.onlyCode || onlyCode) &&
			sameFiles(pending.manifest, manifest, pending.onlyCode)) {
			updateStatus = planMessage(pending);
			rememberRelease();
			if (job.manual) alert(updateStatus);
			return;
		}
		const base = previous && checkVersion(previous.version, localVersion) === 0 ? previous : null;
		const sameVersion = checkVersion(localVersion, manifest.version) === 0;
		// 手机缺少可信的本地基准时，不能在后台退回到通读整包影音并覆盖未知改动。
		if (!job.manual && !base && (sameVersion || onMobile())) {
			updateStatus = "缺少当前版本的有效清单，无法区分本地改动。已保留原文件，请手动检查更新。";
			return;
		}
		let identical = false;
		if (!job.manual && sameVersion) {
			identical = sameFiles(base, manifest, onlyCode);
			// 仓库撤回同版修复时取消旧计划，仍可复用其中已校验的补缺文件。
			if (identical && pending) clearPlan();
		}
		plan = await planRelease(job, localVersion, release, base, hash, onlyCode);
		if (!plan) {
			if (identical) {
				rememberRelease();
				if (pending) await pruneCache([]);
			}
			return;
		}
	}
	checkJob(job);
	const rows = await buildRows(plan);
	const progress = job.manual ? createProgress("更新 " + EXTNAME + " 扩展", Math.max(1, rows.length)) : null;
	let installed = false;
	try {
		updateStatus = "准备校验 v" + plan.manifest.version + " 的 " + rows.length + " 个文件…";
		const reused = await stageFiles(rows, release, job, progress);
		checkJob(job);
		if (canInstall(job) && await applyPlan(plan, rows, previous, job, progress)) {
			installed = true;
			clearPlan();
			updateStatus = "已安装 " + plan.changes.length + " 个文件，复用缓存 " + reused + " 个。";
		} else {
			// 新版全部校验并保存成功后再清理上版。下载被取消或失败时，上版仍可重启安装。
			localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
			pendingVersion = plan.manifest.version;
			updateStatus = planMessage(plan);
			rememberRelease();
			await pruneCache(rows);
		}
	} catch (error) {
		if (!release && !job.cancelled) clearPlan();
		throw error;
	} finally {
		progress?.remove();
	}
	if (installed) {
		alert("更新完成！（将自动重启）");
		game.reload();
	} else if (job.manual) alert(updateStatus);
}

// 手动检查可以加入后台任务，但不会把后台下载升级为当前页面的安装或重启。
export default function update(manual = false, localVersion, periodic = false) {
	if (inFlight) {
		if (manual) inFlight.manual = true;
		return inFlight.work;
	}
	const job = inFlight = { manual, periodic, direct: manual && !playing(), controller: new AbortController() };
	job.work = (async () => {
		try {
			await performUpdate(localVersion || (await import("./version.js")).EXTENSION_VERSION, job);
			if (!job.cancelled) lastCheck = Date.now();
		} catch (error) {
			if (job.cancelled) {
				updateStatus = "更新已取消，已校验的下载可在下次检查时复用。";
				return;
			}
			updateStatus = "更新未完成：" + (error.message || error.code || error);
			console.warn("朔夜更新未完成", error);
			if (autoVersion && !isOnline()) waitForNetwork();
			if (job.manual) {
				alert("朔夜" + updateStatus);
				throw error;
			}
		} finally {
			inFlight = null;
		}
	})();
	return job.work;
}

function waitForNetwork() {
	updateStatus = "等待网络连接，联网后自动检查。";
	window.addEventListener?.("online", pollUpdate, { once: true });
}

function pollUpdate() {
	window.clearTimeout(autoTimer);
	window.removeEventListener?.("online", pollUpdate);
	if (!autoVersion || _status.reloading || lib.config.extension_朔夜_auto_update === false) return;
	const periodic = lastCheck !== undefined;
	autoTimer = window.setTimeout(pollUpdate, CHECK_INTERVAL);
	if (!isOnline()) return waitForNetwork();
	return update(false, autoVersion, periodic).catch(() => {});
}

export function startAutoUpdate(localVersion) {
	if (autoVersion || _status.reloading) return;
	if (!localVersion) return import("./version.js").then(m => startAutoUpdate(m.EXTENSION_VERSION));
	const pending = readPlan(localVersion);
	if (pending) {
		pendingVersion = pending.manifest.version;
		updateStatus = planMessage(pending);
	}
	if (lib.config.extension_朔夜_auto_update === false) return;
	autoVersion = localVersion;
	return pollUpdate();
}

export function stopAutoUpdate() {
	const pending = readPlan(autoVersion);
	autoVersion = undefined;
	window.clearTimeout(autoTimer);
	window.removeEventListener?.("online", pollUpdate);
	cancelUpdate(true);
	if (pending) updateStatus = planMessage(pending);
}
