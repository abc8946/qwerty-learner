# 输入错误与记忆错误分类：上游贡献摘要

> 来源：本分支内部讨论纪要见 [phase2-interface-contract.zh-CN.md](phase2-interface-contract.zh-CN.md) 第 13 节。
> 目的：只向上游贡献纯分类算法，不要求上游采用本分支的设置、UI、数据库或练习流程。

## 形成原因

在原版中，所有击键错误都按记忆错误处理。实际使用时，QWERTY 同排相邻键误触、空格/标点等排版差异，以及左右手快速转置，属于机械输入错误，不代表用户忘记了单词。

如果把这类错误写入错题本、加练队列或熟练度统计，会污染记忆数据；如果完全忽略它们，又会丢失真实的输入质量反馈。因此需要区分：

- **输入错误**：键盘/输入造成的机械错误，只提示，不进入错题本、加练、熟练度和撤销队列；
- **记忆错误**：无法由这些机械规则解释的错误，进入错题本、加练和原有熟练度流程。

准确率仍按总错误数（输入错误 + 记忆错误）计算，避免掩盖实际输入错误。

## 一句话规则

开启识别后，首字符空格、空格/标点等轻微排版差异、可信 US QWERTY 同排左右相邻键误触，以及 50ms 内左右手相邻字符转置，判为**输入错误**；其余判为**记忆错误**。

## 纯算法

核心文件：[typing-error.ts](../../src/core/practice/typing-error.ts)

公开入口：

```ts
isInputTypingError(
  inputChar,
  correctChar,
  inputLength,
  code,
  detectMinor,
  detectAdjacent,
): boolean
```

组成部分：

```ts
isMinorTypingError(inputChar, correctChar, inputLength)
isAdjacentTypingError(inputChar, correctChar, code)
typingHandOf(code)
isHandTransposition(actualChar, expectedChar, expectedNext, firstCode, secondCode)
```

规则细节：

- 轻微输入错误：
  - `inputLength === 1 && inputChar === ' '`：新词界面首字符空格，通常是跳过上一个词朗读的残留；
  - 输入字符和目标字符都来自：空格、`,`、`.`、`。`、`-`、`‐`、`‑`、`–`、`—`。
- 相邻键：
  - 只接受 `KeyboardEvent.code` 以 `Key` 开头、且与输入字符一致的 US QWERTY 桌面键盘；
  - 仅同排左右相邻（`|col diff| === 1`），不接受上下、斜角、同指近似。
- 左右手转置：
  - 当前错字等于目标下一个字符；
  - 下一键等于目标当前字符；
  - 两次击键来自不同手（`g`/`h` 为边界，`b` 归右手）；
  - 时间窗口 50ms。纯函数 `isHandTransposition` 只判断字符和左右手，时间窗口由调用方处理。
- 不纳入输入错误：漏字、重复字符、上下/斜角相邻、同一手指、整词近似匹配。

## 调用约定

集成方应在判断出错字符后、写入 `wrongCount` / `LetterMistakes` 之前调用：

```text
isInputTypingError(...)
  true  → inputErrorCount++，不写入记忆错误/错题/加练
  false → wrongCount++，写入 LetterMistakes，进入记忆错误流程
```

左右手转置需要先缓存首错字符，再在时间窗口内等待下一键确认；超时或下一键不符合时按记忆错误处理。相关集成位置在当前分支的 `src/pages/Typing/components/WordPanel/components/Word/index.tsx`，上游可按自己的状态机接入。

## 当前分支的最终结果

- 分类算法已实现于 `src/core/practice/typing-error.ts`；
- 单测覆盖轻微输入错误、同排相邻键、左右手转置和手别边界：
  [`tests/unit/practice-mode.spec.ts`](../../tests/unit/practice-mode.spec.ts)；
- 输入错误不进入错题本、加练、熟练度、撤销队列；
- 错题本、加练、熟练度、撤销队列只读取记忆错误；
- 输入错误仍参与总错误数和准确率分母；
- 原版结果页热键保持不变，另有结果页数字键用于手动补录/追加错误词（属于本分支产品行为，不是核心分类算法的一部分）。

## 上游只需取用

建议上游只需移植：

1. `src/core/practice/typing-error.ts`；
2. `tests/unit/practice-mode.spec.ts` 中与分类有关的测试；
3. 本摘要和 `phase2-interface-contract.zh-CN.md` 第 13 节作为规则依据。

其余设置开关、UI 提示、错题本/加练/熟练度适配、结果页数字键可以由上游按自己的架构实现。