# 声芽 · ShengYa

**Windows x64 中文音乐制作学习软件**　·　1.23.0　·　[下载桌面版](https://github.com/BaizhiSaku/ShengYa/releases/latest)　·　[使用说明](使用说明.txt)

声芽把三类九节共 248 课和复习题库放在了一起。除了按顺序听课，你还可以把一段音频导进「我的素材库」，在本地分轨、扒谱，再把选好的声部送到钢琴跟弹。瀑布流会等你按对再继续。

![声芽的学习地图](docs/map.jpg)

[课程参考与致谢](#课程参考与致谢)

## 第一次使用

在 [Releases](https://github.com/BaizhiSaku/ShengYa/releases/latest) 下载 **ShengYa-1.23.0-Windows-x64.zip**，完整解压到非系统盘的可写目录，双击 `声芽.exe`。普通用户只需这个压缩包。学习进度和作品保存在程序旁的「公开版数据」目录，升级前请先备份。

刚打开软件不知道从哪下手？先按 **F1** 看使用指南，再从学习地图的「音高和音量」开始。想直接练琴，可以试试这段[四拍钢琴练习 WAV](app/配套练习/01%20第一次四拍.wav)。

1. 按 **Ctrl+O** 导入音频，在「创作 → 我的素材库」找到它。点「歌曲拆解」切换 A、B 两段波形。
2. 回到素材库，点「只转参考谱」或「AI 分离四声部并扒谱」。分轨会估算人声、鼓、贝斯和其他伴奏，结果可能有漏音或串音。先听原曲，再到「看谱与修正」核对音高。
3. 点「钢琴跟弹」选声部，或在工作台点「选段跟弹」「整轨跟弹」。按 **A 到 K** 弹白键，**Z / X** 换八度。一次最多练习两万个钢琴音域内的音符，鼓点不转成琴键。

![参考谱与钢琴跟弹](docs/piano.jpg)

## 素材和练习

音频支持 WAV、MP3、FLAC、M4A、OGG，最长 15 分钟，最大 512 MB。也可以直接导入 MIDI。导入后在本机保存副本，重启后可以继续练习。归档的素材可从「项目」中恢复。

连接手机或平板后，点「发送到已连接的琴键」可将音高、起点、时长和速度发到设备。原录音、文件名和笔记不会随谱面发送。


## 可选服务

部分功能需要自行接入 API。课堂、自查、本地素材播放和本地分析可独立使用。在工具设置的模型管理中心添加服务，按需分配课堂、谱面、音频和图片任务。语音转文字另行配置。发送前检查服务地址、选段与附件，模型列表和连接测试也会访问所选服务。详见[使用说明](使用说明.txt)。

## 开发构建

目标平台为 Windows x64，使用 Node 24。app 为完整桌面应用目录，包含随应用分发的运行依赖。构建工具由 package-lock.json 锁定。源码包将大体积分析运行环境独立存放。把配套的「ShengYa-1.23.0-Analysis.zip」解压到仓库根目录，使本地分析下包含 models、packages 和 runtime 三个目录。也可以从同版桌面包的本地分析目录取这三个目录。保留各组件随附说明。

在非系统盘上使用独立工作目录，设置临时目录和 npm 缓存后运行 npm ci --ignore-scripts，再运行 npm run dist。构建脚本使用匹配的 Electron Windows x64 归档并核验散列，缓存未命中时会下载。构建位置写在 .work/桌面构建缓存/本次构建.txt。使用独立副本测试，不要打包运行过的程序目录。

[第三方说明](第三方说明.txt)

## 课程参考与致谢

### 系列课程与视频教程

- [三分钟音乐社 · 基础乐理第二季合集](https://www.bilibili.com/video/BV14p4y1e7TV/) — 音高、节拍、音程、调式与和弦。
- [《你还不会编曲吗？》从零开始的编曲教程](https://www.bilibili.com/video/BV1Hx411S7zm/) — 皮皮老师讲解，莫逆压制。参考伴奏织体、配器与段落发展。
- [五指音乐 · 键盘、时值与单音伴奏](https://www.bilibili.com/video/BV1f64y1t7Ff/)
- [音律屋 · Cubase 入门与工程操作](https://www.bilibili.com/video/BV1K64y1Y7zM/)
- [歌声调校入门示范](https://www.bilibili.com/video/BV1wf4y1e7BK/)
- Yamaha 的 VOCALOID 教学视频 · [音符与歌词](https://www.youtube.com/watch?v=RP0DQCYOZWg) · [复制与和声](https://www.youtube.com/watch?v=L7TShisVzK4) · [弯音和颤音](https://www.youtube.com/watch?v=OTM0MFXtOmM) · [呼吸和导出](https://www.youtube.com/watch?v=3MT_44VKrnk) · [导入伴奏与工程](https://www.youtube.com/watch?v=oUV2OVM9n0o)
- [爱乐乐团 Philharmonia · 乐器演奏示范系列](https://philharmonia.co.uk/resources/instruments/) · [JBG 音乐院 · 影视配乐流程](https://jbg-ongakuin.com/staff-blog/youtube_gekiban01/)

### 教材和互动学习

[Open Music Theory](https://openmusictheory.github.io/) · [Ableton Learning Music](https://learningmusic.ableton.com/) · [Ableton Learning Synths](https://learningsynths.ableton.com/) · [Cubase Pro 13 操作手册](https://www.steinberg.help/api/khub/documents/sbqU_cWxA2hUVVPuj5P8zw/content) · [VOCALOID 7 参考手册](https://rsc-net.vocaloid.com/assets/pdf_files/cc/VOCALOID7_Reference_Manual_ENG.pdf)

### 练习交互参考

- [PianoBooster](https://github.com/pianobooster/PianoBooster) 与 [Pianly](https://github.com/KeerCode/Pianly) — 琴键与乐谱对应、逐音练习。
- [Chords Lab](https://github.com/Kitkitkittt/chords-lab) · [Ear Training](https://github.com/berruezo/ear-training) · [VexFlow](https://github.com/vexflow/vexflow) — 和弦实验、分项练耳与记谱展示。

### 实际使用的技术项目

- [Spotify Basic Pitch](https://github.com/spotify/basic-pitch) 用于音高与音符估算。[Demucs](https://github.com/facebookresearch/demucs) 用于声部分离，使用 [HT-Demucs ONNX 转换模型](https://huggingface.co/ipsilondev/htdemucs-onnx)。
- [Tonejs/Midi](https://github.com/Tonejs/Midi) 用于钢琴 MIDI 读取，[abcjs](https://github.com/paulrosen/abcjs) 用于五线谱展示。

感谢课程作者、演示者和项目维护者。各课可在资料入口查看更具体的分集和参考位置。音色、采样与运行组件另见[第三方说明](第三方说明.txt)。

