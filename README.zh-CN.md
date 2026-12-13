<p align="center">
  <img src="build/icon.svg" alt="Transcord 图标" width="128">
</p>

<h1 align="center">Transcord</h1>

<p align="center">在 Windows 和 macOS 上为 Discord 提供本地语音听写和可选翻译。</p>

[English](README.md) · [Español](README.es.md) · **简体中文**

Transcord 让你打开一个 Discord 聊天后，切到其他应用，再用语音回复。它集成了 [Vesktop](https://github.com/Vencord/Vesktop) 和 [Vencord](https://github.com/Vendicated/Vencord)，使用 [Hex](https://github.com/anomalyco/hex) 做语音识别，并可通过 [Ollama](https://github.com/ollama/ollama) 在本地翻译。

## 1. 安装 Transcord 并登录

打开[最新版本](https://github.com/neura-neura/Transcord/releases/latest)，在 **Assets**（资源）中找到适合你电脑的文件。

| 平台 | 下载文件 | 安装方法 |
| --- | --- | --- |
| Windows x64 | `Transcord-Setup-…-x64.exe` | 运行未签名的安装程序，然后打开 Transcord。 |
| Apple 芯片 Mac，macOS 15 或更高版本 | `Transcord-macOS-arm64.dmg` | 打开 DMG，把 Transcord 拖进「应用程序」再启动。此版本使用临时签名，参见 [macOS 首次启动说明](TRANSCORD.md#macos)。 |

出现首次启动界面时，将 **Discord Branch**（Discord 分支）保留为 **stable**。第一次使用可以让 **Import Settings**（导入设置）保持未勾选。开机启动、游戏状态和关闭时最小化到托盘都可以按自己的习惯选择。点击 **Submit**（提交），然后登录 Discord。

<img src="docs/screenshots/setup-first-launch.png" alt="Transcord 首次启动界面，已选择 stable，右下角是 Submit 按钮" width="520">

## 2. 选好麦克风，试一次听写

1. 点击 Discord 用户名旁边的齿轮，打开 **语音和视频**，在 **输入设备** 中选择麦克风。如果系统询问是否允许访问麦克风，请选择允许。
2. 打开 **用户设置 → 听写和翻译**（**Dictation and translation**），选择你要说的语言。第一次试用时，可以让听写模型保持 **自动**。如果想先下载模型，请打开 **模型库 → Hex**，选择支持所用语言的模型。听写支持普通话。
3. 设置发送前的停顿时间，滚动到底部并保存。第一次可以先关闭翻译，方便单独确认麦克风和听写是否正常。
4. 打开一个可以发消息的测试聊天。说完后停顿到设定的时间，Transcord 就会发送整句话。在 Windows 上按 **Ctrl + Shift + F9**，在 macOS 上按 **Command + Shift + 9**，说一句简短的话，然后停顿。再按一次同样的快捷键即可停止听写。

![听写设置中的语言、Hex 模型和可选翻译选项](docs/screenshots/dictation-settings.png)

如果你想在使用其他应用时查看转写内容，可以在听写和翻译设置里打开 **浮动窗口** 并保存。它可以显示收件人、实时转写和翻译预览。

<img src="docs/screenshots/floating-translating.png" alt="浮动窗口显示翻译预览和当前聊天" width="350">

## 3. 按需开启本地翻译

1. 在 **听写和翻译** 里，如果看到 **Set up local translation**（设置本地翻译），就点击它。Windows 版已包含 Ollama 运行环境，macOS 版会检测 Ollama 并在需要时安装。
2. 打开 **模型库 → Ollama**，使用检测到的模型或下载新模型，例如 `kaelri/hy-mt2:1.8b-q8_0`。展开模型的 **Try**（试用）选项，可以测试翻译，同时不会向 Discord 发消息。
3. 回到 **听写和翻译**，选择目标语言和 Ollama 模型，然后保存。这里的设置适用于你听写的消息。想翻译收到的消息，可以使用下面的 Translate 插件。

![Ollama 模型库中的模型选择和本地翻译测试界面](docs/screenshots/ollama-library.png)

## 4. 导入插件仓库

1. 打开 **用户设置 → Vencord Settings → Plugins**（插件）。
2. 找到 **Repositorio de plugins**（插件仓库），粘贴以下网址。

   ```text
   https://github.com/neura-neura/transcord-plugins
   ```

3. 点击 **Importar desde GitHub**（从 GitHub 导入）。核对确认窗口中的仓库网址，再点 **Importar**（导入）。Transcord 会重启并加载你选定的版本。

![Plugins 页面显示已粘贴的仓库网址和 Importar desde GitHub 按钮](docs/screenshots/setup-import-plugins.png)

插件截图使用示例数据。当前导入界面中的按钮是西班牙语，可以按上面的按钮原文查找。

## 5. 启用并配置插件

重启后回到 **Plugins**，搜索 **TaskbarPresence** 或 **Translate**，打开想用的插件旁边的开关。齿轮可以打开插件设置。如果 Vencord 提示重新加载，请按提示操作。

![TaskbarPresence 和 Transcord 版 Translate 插件的齿轮和启用开关](docs/screenshots/setup-enable-plugins.png)

- **TaskbarPresence** 可以分别开启语音状态和新消息提醒。在 Windows 上，语音状态显示在任务栏，新消息提醒会让时钟旁边的托盘图标闪烁。图标也可能收在隐藏图标的箭头菜单里。在 macOS 上，语音状态显示在程序坞和菜单栏，新消息可以让菜单栏图标闪烁、程序坞图标跳动。
- **Translate** 与 Vencord 自带插件同名。导入后，可在描述中看到 **Transcord fork by @neura-neura**，用来辨认这个版本。打开消息输入框旁的 Translate，选 **Ollama (local)** 和模型。如果想在当前打开的聊天里自动翻译新收到的消息，开启 **Automatically translate incoming messages**。这个开关默认关闭，开启后由你选定的服务处理符合条件的消息。

想更新插件时，点击 **Buscar cambios**（检查更新）并确认。点击 **Restaurar plugins integrados**（恢复内置插件）可以回到随应用提供的插件列表。

## 构建与更多资料

- [Windows 和 macOS 的构建方法、存储路径和高级设置（英文）](TRANSCORD.md)
- [Transcord 插件仓库和插件构建说明（英文）](https://github.com/neura-neura/transcord-plugins)
- [Discord 关于自动化普通用户账号的规定](https://support.discord.com/hc/en-us/articles/115002192352-Automated-User-Accounts-Self-Bots)。Transcord 通过已登录的 Discord 客户端发送听写消息。

Transcord 沿用 Vesktop 的 [GPL-3.0-or-later 许可证](LICENSE)。随应用附带的引擎许可证及声明位于 [vendor](vendor)。
