// game.import(name: "朔夜",用于诗笺版快捷导入识别扩展名
import { lib, game, _status } from "noname";

export let type = "extension"

const cache = "extension/朔夜/backup/shuoye-update/";
const journal = cache + "sy-install.json";

// 安装器自身也可能是上次更新的目标。入口只负责救回缺失或被截断的安装器，
// 其余文件由安装器统一核对，不能先 import 已损坏的版本模块。
async function ensureInstaller() {
    const { format, id, rows } = JSON.parse(new TextDecoder().decode(await game.promises.readFile(journal)));
    if (format !== 1 || typeof id !== "string" || !/^sy-backup-\d{10,16}-[a-z0-9]{1,16}$/.test(id) || !Array.isArray(rows)) {
        throw new Error("朔夜安装记录损坏，已保留备份");
    }
    const i = rows.findIndex(row => row.file === "update.js");
    if (i < 0) return;
    const path = "extension/朔夜/update.js";
    const digest = async data => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-1", data)),
        byte => byte.toString(16).padStart(2, "0")).join("");
    const { oldHash, hash } = rows[i];
    let current;
    if (await game.promises.checkFile(path) === 1) {
        current = await game.promises.readFile(path);
        const actual = await digest(current);
        if (actual === oldHash || actual === hash) return;
    }
    const before = await game.promises.readFile(cache + id + "-" + i + ".bak");
    if (await digest(before) !== oldHash) throw new Error("旧安装器备份校验失败");
    if (current?.byteLength) {
        const partial = new Uint8Array(current);
        function isPrefixOf(data) {
            const full = new Uint8Array(data);
            return partial.length < full.length && partial.every((byte, index) => byte === full[index]);
        }
        // 写入新版和恢复旧版的过程都有可能被打断。
        if (!isPrefixOf(before)) {
            if (typeof hash !== "string" || !/^[a-f0-9]{40}$/.test(hash)) throw new Error("安装器记录无效");
            const key = await digest(new TextEncoder().encode("update.js"));
            const staged = await game.promises.readFile(cache + "sy-" + hash + "-" + key + ".part");
            if (await digest(staged) !== hash || !isPrefixOf(staged)) {
                throw new Error("安装器已有其他改动，已保留文件和备份");
            }
        }
    }
    if (_status.gameStarted || game.online || game.importedPack) throw new Error("当前不能恢复安装器");
    const defer = typeof lib.status?.reload === "number" && typeof game.reload2 === "function";
    game.importedPack = true;
    if (defer) lib.status.reload++;
    try {
        await game.promises.writeFile(before, "extension/朔夜", "update.js");
        if (await digest(await game.promises.readFile(path)) !== oldHash) throw new Error("旧安装器恢复失败");
    } finally {
        if (game.importedPack === true) game.importedPack = false;
        if (defer) game.reload2();
    }
}

// 先处理上次下载的文件，再加载本次对局。安装器和旧版本号使用独立的模块地址，
// 以免它们占用新版本的模块缓存。这里不连更新源，也不调用 game.reload()。
async function prepareLaunch() {
    try {
        if (typeof game.checkFile === "function" && await game.promises.checkFile(cache + "sy-install.ready") === 1) {
            await ensureInstaller();
            const { recoverInterruptedUpdate } = await import("./update.js?shuoye-recovery");
            return await recoverInterruptedUpdate();
        }
        if (lib.config.extension_朔夜_enable === false || !localStorage.getItem("shuoye_pending_update")) return;
        const [{ installPendingUpdate }, { EXTENSION_VERSION }] = await Promise.all([
            import("./update.js?shuoye-startup"), import("./version.js?shuoye-startup"),
        ]);
        return await installPendingUpdate(EXTENSION_VERSION);
    } catch (error) {
        console.warn("[朔夜] 未能安装预下载的更新", error);
    }
}

export default async function (...args) {
    const entryVersion = await prepareLaunch();
    if (entryVersion) {
        // 入口自身也更新了，本次重开直接交给新入口，避免再重启一次。
        const entry = await import("./extension.js?shuoye=" + entryVersion);
        return entry.default(...args);
    }
    const [{ precontent }, { content }, { Package }, { config, help, files }] = await Promise.all([
        import("./main/precontent.js"), import("./main/content.js"),
        import("./main/package.js"), import("./main/config.js"),
    ]);
    let extension = {
        name: "朔夜",
        // 联机标记：不加的话引擎在 connect 模式会整份跳过 content（init/loading.js），
        // 白蛇无懈、桃 selectTarget 保护、get.attitude 兜底、get.infoFuncOL 容错、
        // 里香 characterFilter、评级/词条都会在联机里失效。precontent 不受此限制。
        connect: true,
        editable: false,
        content: content,
        precontent: precontent,
        config: config,
        help: help,
        package: Package,
        files: files
    }
    return extension
}
