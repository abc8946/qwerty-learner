/**
 * 计算句子预启动延迟。
 * - leadMs <= 0：不预启动（返回 null），等单词音频结束再读；
 * - 时长未知/为零：返回 null；
 * - lead 大于单词时长：返回 0（单词一开始就发请求，靠 TTS 延迟自然落在单词后）。
 */
export function computeSentenceStartDelay(durationMs: number | undefined, leadMs: number): number | null {
  if (!Number.isFinite(durationMs) || !durationMs || durationMs <= 0) return null
  if (leadMs <= 0) return null
  return Math.max(0, durationMs - leadMs)
}

/** 保守估算：正常语速约 12 字符/秒，再预留放大倍数与启动/引擎延迟。 */
const SPEECH_ESTIMATE_CHARS_PER_SECOND = 12
const SPEECH_WAIT_MARGIN_MS = 8000

/**
 * 等待例句朗读结束时的兜底超时。
 *
 * 正常结束依赖 SpeechSynthesis 的 onEnd；这个超时只防止 onEnd 丢失后永远卡住。
 * 不能用固定 10 秒：朗读范围可能是整段（all），长句本身也经常超过 10 秒。
 * 这里按当前文本和语速估算，并留出远超正常朗读时间的余量。
 */
export function computeSpeechWaitTimeoutMs(text: string, rate: number): number {
  const safeRate = Number.isFinite(rate) && rate > 0 ? rate : 0.95
  const estimatedMs = (text.length / (SPEECH_ESTIMATE_CHARS_PER_SECOND * safeRate)) * 1000
  return Math.max(10000, Math.ceil(estimatedMs * 2 + SPEECH_WAIT_MARGIN_MS))
}
