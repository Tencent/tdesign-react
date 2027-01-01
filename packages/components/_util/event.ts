/**
 * 判断键盘事件是否与输入法（IME，Input Method Editor）相关
 */
export function isIMEEvent(event: KeyboardEvent): boolean {
  // 部分输入法在 compositionend 后才派发确认键，此时 isComposing 已为 false，仍需用 keyCode 229 判断
  return event.isComposing || event.keyCode === 229;
}
