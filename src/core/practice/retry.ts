/** 找出某个源词追加的加练副本下标（从后往前删除时可安全使用） */
export function findRetryCopyIndexes(words: Array<{ retry?: boolean; retrySourceIndex?: number }>, sourceIndex: number): number[] {
  const indexes: number[] = []
  for (let index = words.length - 1; index >= 0; index -= 1) {
    const word = words[index]
    if (word.retry && word.retrySourceIndex === sourceIndex) indexes.push(index)
  }
  return indexes
}
