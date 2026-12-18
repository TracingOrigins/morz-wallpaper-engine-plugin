# 壁纸引擎

全屏壁纸 + 半透明界面层，亮/暗双模式、毛玻璃弹出层、自动轮播。内置壁纸开箱即用，支持导入自定义壁纸，换库不影响。

## 功能特性

- 内置壁纸：亮/暗各 5 张，开箱即用
- 自定义壁纸：从笔记库右键导入，可分别指定浅色 / 深色；导入后保存在本地，换库不影响，每种模式最多 20 张
- 壁纸列表面板：浏览与点选切换，支持列表 / 卡片视图，带缩略图
- 命令：上一张 / 下一张 / 随机 / 清除自定义 / 打开设置
- 文件树右键：在图片上右键 →「插件」→「设为浅色壁纸 / 设为深色壁纸」即可导入
- 亮/暗主题自动切换对应壁纸；支持 jpg / jpeg / png / webp / gif / bmp / avif
- 主题兼容性：插件自动适配当前主题，亮暗模式跟随 Morz，不写死配色；字体与强调色由主题决定

## 使用方法

1. 在右侧栏打开「壁纸列表」面板：顶部为插件名、当前主题，以及上一张 / 下一张 / 随机 / 命令列表 / 设置按钮；下一行切换「内置 / 自定义」来源与列表 / 卡片视图
2. 点击缩略图切换壁纸，也可用顶部按钮或命令轮换
3. 点击状态栏壁纸文件名可打开列表；命令面板搜索「壁纸」可找到全部命令
4. 切换 Morz 主题会自动切换对应模式的壁纸

### 自定义壁纸

在文件树中右键图片 →「插件」→「设为浅色壁纸」或「设为深色壁纸」即可导入。按**图片内容**判重：内容相同的图片（即使文件名或目录不同）只保留一张，重复导入会提示并跳过；文件名相同但内容不同可同时保留。

无论当前打开的是图片附件还是笔记，都会从右键所在的库正确导入，无需先打开笔记。

导入后自动切换到「自定义」来源；在面板顶部切回「内置」可使用随插件分发的 10 张壁纸。在「自定义」列表中悬浮某项点击 × 可删除该张；命令「壁纸：清除自定义壁纸」会删除全部并恢复内置壁纸。

> 导入图片时会自动压缩以控制体积、避免过大图片影响性能；GIF 为保留动画不压缩。

## 配置

在「设置 → 插件 → 壁纸引擎」中配置，或点击壁纸列表面板右上角的齿轮：

| 设置项 | 默认值 | 说明 |
| --- | --- | --- |
| 壁纸遮罩浓度 | `35%` | 0–85 |
| 弹出层模糊程度 | `14px` | 0–30 |
| 弹出层底色浓度 | `72%` | 0–100 |
| 遮罩层模糊程度 | `10px` | 0–30 |
| 弹框背景模糊 | 开启 | 弹框的毛玻璃效果 |
| 弹出菜单出现时模糊应用背景 | 关闭 | 依赖较新的 WebView2，部分环境可能不可用 |
| 自动切换间隔 | `0` 秒 | 0 表示关闭 |
| 在控制台打印日志（高级设置） | 关闭 | 开启后输出导入失败等信息，便于排查 |

## 下载安装

需要 Morz 客户端 `0.3.16` 或更高版本。

### 通过插件市场安装（推荐）

1. 打开 设置 → 插件 → 插件市场
2. 搜索 `Wallpaper Engine` 或 `壁纸引擎`
3. 安装并启用，按提示重启 Morz

如果市场里搜不到，也可以使用「从仓库安装…」输入插件仓库地址。

### 手动安装

1. 从 GitHub Release 下载 `<manifest.id>-v<版本号>.zip`（例如 `morz.wallpaper-engine-v1.0.5.zip`）并解压
2. 把 `manifest.json`、`main.js`、`styles.css` 三个文件复制到插件目录下的 `morz.wallpaper-engine/` 文件夹
3. 重启 Morz 并启用

> 修改插件文件后需重启 Morz 才会重新加载。

## 开发指南

1. 克隆仓库：

    ```bash
    git clone https://github.com/TracingOrigins/morz-wallpaper-engine-plugin.git
    cd morz-wallpaper-engine-plugin
    ```

2. 将 `.env.example` 复制为 `.env`，并设置 `MORZ_PLUGINS_PATH` 为 Morz 插件目录：

    ```text
    MORZ_PLUGINS_PATH=C:/Users/YourName/AppData/Roaming/com.morz.editor/plugins
    ```

3. 安装依赖并构建：

    ```bash
    npm install          # 安装依赖
    npm run build        # 同步版本、构建 dist、审计、同步根目录并部署
    ```

`npm run build` 会依次执行版本同步、构建 `dist/`、审计、同步根目录和部署。若存在 `.env`，会把 `dist/main.js`、`dist/manifest.json`、`dist/styles.css` 部署到 `<MORZ_PLUGINS_PATH>/morz.wallpaper-engine/`；没有 `.env` 时会自动跳过部署。

源码按职责分层放在 `src/`：

- `src/index.js`：插件生命周期与总装配
- `src/core/`：常量、集中状态、i18n、格式化、设置 schema、计时器兼容层
- `src/services/`：存储、图片导入、壁纸切换、命令、主题、设置入口
- `src/ui/`：面板、头部、缩略图、CSS 变量、图标
- `src/data/builtin-images.js`：构建生成的内置壁纸数据模块，请勿手动编辑
- `src/styles.css`：样式源码

构建脚本按职责拆分在 `scripts/`：

- `scripts/version.mjs`：把 `manifest.json` 的 `version` 同步到 `package.json` / `package-lock.json`，不会自动升版本
- `scripts/bundle.mjs`：压缩 `assets/` 图片、生成内置壁纸模块，并用 esbuild 打包 `src/index.js` 到 `dist/main.js`
- `scripts/audit.mjs`：校验 `dist/` 文件清单、`manifest.json` 与产物安全
- `scripts/sync.mjs`：把 `dist/main.js`、`dist/styles.css` 同步回项目根目录
- `scripts/deploy.mjs`：若存在 `.env`，把 `dist/main.js`、`dist/manifest.json`、`dist/styles.css` 同步到插件目录，不部署 `icon.svg`
- `scripts/build.mjs`：依次执行版本同步、构建、审计、根目录同步和部署

根目录 `main.js`、`styles.css` 和 `dist/` 中的文件由构建生成，不要手动编辑。

内置壁纸源图放在 `assets/light/` 和 `assets/dark/` 目录，支持 jpg / jpeg / png / webp / gif / bmp / avif，实际以目录中的文件为准。构建时按最长边 2560px、JPEG 质量 0.82 压缩，GIF 保留动画。

也可以单独运行 `npm run version`、`npm run bundle`、`npm run check` 和 `npm run sync`。

## 支持与帮助

如果这个插件对您有帮助，请考虑：

- ⭐ **给仓库“点星”**
- 🐛 使用 [bug 报告模板](https://github.com/TracingOrigins/morz-wallpaper-engine-plugin/issues/new?template=bug_report.md) 提交错误报告
- 💡 使用 [功能请求模板](https://github.com/TracingOrigins/morz-wallpaper-engine-plugin/issues/new?template=feature_request.md) 提交功能建议
- ❓ 在 [讨论区](https://github.com/TracingOrigins/morz-wallpaper-engine-plugin/discussions) 提问或分享想法
- 📝 参阅 [贡献指南](https://github.com/TracingOrigins/morz-wallpaper-engine-plugin/blob/main/docs/contributing/contributing.zh.md)，为本项目贡献代码或文档
- 💰 为开发者提供[赞助](https://support.tracingorigins.top/zh)（如果可用）
