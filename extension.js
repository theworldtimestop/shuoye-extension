// game.import(name: "朔夜",用于诗笺版快捷导入识别扩展名
import { lib } from "noname";

export let type = "extension"

// 先处理上次下载的文件，再加载本次对局。安装器和旧版本号使用独立的模块地址，
// 以免它们占用新版本的模块缓存。这里不连更新源，也不调用 game.reload()。
async function prepareLaunch() {
    try {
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
