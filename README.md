# Noël · 圣诞树下的心愿

**岁岁落雪，岁岁有你。** 四颗流星循着铃声落在冰湖上，一棵圣诞树在星光里慢慢长出来。

[![极光下的星光树和烟花，使用项目的序幕镜头与粒子数据渲染](docs/starlight.jpg)](https://github.com/Stephen2974/noel-christmas-tree/releases/latest/download/Starlight.mp4)

[下载单文件贺卡](https://github.com/Stephen2974/noel-christmas-tree/releases/latest/download/Noel.html) · [下载 1080p 配乐预览](https://github.com/Stephen2974/noel-christmas-tree/releases/latest/download/Starlight.mp4) · [下载静态网站](https://github.com/Stephen2974/noel-christmas-tree/releases/latest/download/Noel-site.zip) · [查看发布记录](https://github.com/Stephen2974/noel-christmas-tree/releases)

下载 `Noel.html` 后用新版桌面浏览器打开，音乐、插画和字体都在文件里。你也可以直接把这个文件送给喜欢的人。想部署到自己的服务器时，解压 `Noel-site.zip`，将其中的文件放在网站根目录。

## 星光序幕

点「点亮圣诞树」播放 24 秒的序幕和原创曲《Starlight》。可以暂停、拖动进度、静音或跳过。进入村庄后，音乐会在左下角 Jukebox 接着播放。想直接拆礼物，点右上角「直接看树」。

| 时间 | 镜头与音乐 |
| --- | --- |
| 0 ～ 4 秒 | 四声清脆的铃音各接住一颗流星，冰面浮现树的轮廓 |
| 4 ～ 9 秒 | 96 BPM 的节奏进入，镜头加速掠过冰面，旋转仰望三次星爆 |
| 9 ～ 16.5 秒 | 绕树的金色光带点亮树顶，镜头拉远，烟花在湖的两岸展开 |
| 16.5 ～ 21.5 秒 | 同一批星尘旋成银河，冰晶和金星随乐句浮现 |
| 21.5 ～ 24 秒 | 银河向内收拢，树顶的星星落到雪夜村庄的圣诞树上 |

镜头和粒子都按音频播放位置采样。暂停后可以逐帧观察，切到其他标签页时序幕会暂停。点左上角 Noël 可以从头重播。点右上角「化作星河」可以随时进入银河，左右拖动改变旋转角度，轻点交替唤出雪花和星星。

![星光树化成银河，冰晶从星云中浮现](docs/galaxy.jpg)

## 体验

![使用内置 Canvas 渲染器绘制的雪夜村庄和礼物树](docs/noel.jpg)

- 左右拖动旋转树，或点右下角的自动旋转。右侧也能开关飘雪和全屏。浏览器不支持全屏时，页面会收起界面，保留退出按钮。
- 树上的金色光球和小礼盒对应 12 份礼物。树下的包裹也能打开。部分礼物附有明信片，可以保存为 1320 × 1480 像素的 PNG。
- 打开右上角的「我的礼物」，点「待发现」会把目标转到面前并用金圈标出。进度只存在当前浏览器和站点的本地存储中。浏览器禁用存储时，本次打开页面期间仍能收集。
- 左下角的唱片和曲名可以展开 Jukebox。歌单支持选曲、拖进度、调音量和静音。播放时黑胶旋转，树灯随音频跳动。
- 轻轻摇醒初雪水晶球、听旋转木马的圆舞曲，最后点一下树顶的星星。
- 键盘操作时，按 Tab 选择控件，回车键确认。序幕播放时可按空格暂停或继续。聚焦圣诞树后，用左右方向键旋转，按回车键或空格键打开正面的礼物。用 Tab 可依次选择树上的礼物和星星。按 Esc 能跳过序幕、退出银河、关闭弹窗或收起歌单。

## 运行与构建

使用 Node.js 24 和 npm。所有页面素材都在项目内，运行时无需第三方字体或音乐服务。

```sh
npm ci
npm run dev
```

| 命令 | 作用 |
| --- | --- |
| `npm test` | 测试镜头、节拍、粒子复现、树顶对齐、三维布局、触控选取、转动手感、礼物定位、素材和进度恢复 |
| `npm run build` | 进行 TypeScript 类型检查并构建到 `dist/` |
| `npm run preview` | 在本地预览已构建的正式版本 |
| `npm run offline` | 将字体、图片、音乐和脚本封装到 `outputs/Noel.html`，检查脚本语法并比对文件内容 |

将 `dist/` 的内容放在静态站点根目录即能运行。单文件版可独立复制，建议使用新版桌面浏览器打开。不同的站点地址和本地文件有各自的进度。系统启用「减少动态效果」时会直接进入礼物树，仍可手动点 Noël 重播。未启用 WebGL 2 的设备会用 Canvas 绘制同一套三维坐标。

调试时，在本地开发地址后加 `?renderer=canvas` 预览兼容模式，加 `?frame=12.9` 或 `?frame=18.5` 可以静止查看烟花或银河。这些参数仅在开发模式可用。

## 定制

| 想调整的内容 | 位置 |
| --- | --- |
| 首页题字和祝福 | [index.html](index.html) 的 `.cover-type` 和 `.greeting` |
| 序幕镜头与节拍 | [src/cinema/timing.ts](src/cinema/timing.ts) 和 [tools/music/starlight.py](tools/music/starlight.py) |
| 星光树与银河、流星、烟花 | [src/cinema/stardust.ts](src/cinema/stardust.ts)、[comet.ts](src/cinema/comet.ts) 和 [fireworks.ts](src/cinema/fireworks.ts) |
| 12 件礼物、文案和 6 张明信片 | [src/keepsakes.ts](src/keepsakes.ts)，`public/keepsakes/` 和 `public/postcards/` |
| 树顶信件、明信片排版和导出 | [src/presents.ts](src/presents.ts) |
| 播放顺序、曲名、秒数和音频 | [src/player.ts](src/player.ts) 的 `tracks` 和 `public/music/` |
| 圣诞树的枝条、挂饰、灯串和礼物位置 | [src/scene/model.ts](src/scene/model.ts) |
| 明暗、灯光和材质 | [src/scene/foliage.ts](src/scene/foliage.ts)、[src/scene/trim.ts](src/scene/trim.ts)、[src/scene/lighting.ts](src/scene/lighting.ts) |

保留礼物编号可以延续已有收藏记录。修改明信片时建议使用三行短句，配合打印画布上的排版。修改内容后重新构建所需版本。

## 声音和画面

六首器乐曲包括原创曲《Starlight》《Noël Waltz》和四首传统圣诞旋律的新编曲。乐谱及声音合成程序放在 [tools/music](tools/music) 中。仓库已提供成品 MP3，日常构建无需 Python。要重新渲染序幕曲，可以使用 `uv run tools/music/starlight.py`。其余五首使用 `uv run tools/music/arrange.py`。

插画、纹理和生成提示词请见 [ARTWORK.md](ARTWORK.md)，依赖及字体许可请见 [public/credits.txt](public/credits.txt)。

三维场景使用 Three.js、着色器和程序化建模。技术思路参考了 [Timo8848 的交互圣诞树](https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo) 和 [Xiaowei-Fang 的圣诞树项目](https://github.com/Xiaowei-Fang/christmas_trees)。
