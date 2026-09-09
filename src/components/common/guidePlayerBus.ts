// ===== 指引播放：跨组件通信总线 =====
// 全局播放器（GuidePlayer）挂载在 App 根，任何页面都能通过 requestPlay(guide)
// 让它播放某条指引（典型场景：在「指引管理」列表页点「预览」）。
// 同时定义全项目统一的 localStorage 键名，播放器与列表页共用，避免魔法字符串漂移。
import { ref } from 'vue'
import type { RowData } from './types'

/** 指引数据在 localStorage 的键名（列表页与播放器共用） */
export const GUIDE_STORAGE_KEY = 'guide:list'

/** 播放请求：被设置时全局播放器会立即播放对应指引 */
const playRequest = ref<RowData | null>(null)

/** 请求播放某条指引（guide 需含 steps 字段） */
export function requestPlay(guide: RowData): void {
  playRequest.value = guide
}

/** 供播放器内部监听的响应式引用 */
export function usePlayRequest() {
  return playRequest
}

/** 清除某指引的「已读」标记：编辑步骤后调用，使其能再次自动播放 */
export function clearGuideSeen(id: number | string): void {
  try {
    localStorage.removeItem(`guide:seen:${id}`)
  } catch {
    /* ignore */
  }
}
