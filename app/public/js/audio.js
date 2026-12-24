// 创作室、课堂与 WAV 导出共用音色和调度代码。开发测试从项目根目录加载。
const entry=new URL(import.meta.url)
const core=entry.pathname==='/js/audio.js'?new URL('/lab/engine/audio.js',entry):new URL('../../配套练习/engine/audio.js',entry)
export const {AudioEngine,createAudioEngine,renderWav,encodeWav,createMixGraph,mtof,resolveInstrument}=await import(core.href)
