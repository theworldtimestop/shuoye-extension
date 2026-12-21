# 朔夜 · 离线单字识别

单机或联机主机首次处理手写时加载本目录的 index.js、features.js 和 model.js。请随扩展一起分发这三个文件、本文和 ARPHICPL.TXT。玩家无需安装模型运行库。客机只回传笔迹，主机进行本地识别并同步剪纸过程。所有人应使用同版扩展。

主机从打开界面开始计时 30 秒。停笔 1.25 秒后识别，重剪不延长时限。超时或模型不可用时返回空结果，技能跳过剪字效果。联机房间的选牌时限不参与剪纸计时。

## 调用

从 index.js 导入 recognize(paths)。paths 是笔画数组，每一笔由按时间排列的 [x, y] 坐标组成，原点在左上角。返回单个汉字、拉丁字母或低分标记“？”。后者由剪纸界面清空并提示重写。候选字不受牌堆和武将池限制。

模型使用 9,574 个汉字的笔画中线和额外的手写示例，按每个样本生成 20 份位置、倾角、弯曲变化。训练得到分区方向特征的量化类中心。识别时先按方向分布和笔画数筛选，再双向比较笔画位置与轨迹。特征匹配分数并非校准概率。高度连笔、罕见字、字形极为相似的简繁异体字（如户和戶）仍可能混淆。

## 数据和再生成

[Make Me a Hanzi](https://github.com/skishore/makemeahanzi) 的 [graphics.txt](https://github.com/skishore/makemeahanzi/blob/master/graphics.txt) 源自 Arphic PL KaitiM GB 和 Arphic PL UKai。Copyright (C) 1999 Arphic Technology Co., Ltd. 从中提取的轨迹和变换生成的 model.js 按文鼎公共许可证分发和修改，详见 [ARPHICPL.TXT](./ARPHICPL.TXT)。模型的修改日期和处理方法见文件头。附带生成脚本，可在本目录用 Node.js 24 执行以下命令重新生成。游戏运行不需要原始数据文件。

```sh
node train.mjs /path/to/graphics.txt
```

