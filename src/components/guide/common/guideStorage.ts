// ===== 指引模块：localStorage 读写封装 =====
// 列表页的增删改查由 useConfigTable 统一处理（写入 GUIDE_STORAGE_KEY），
// 这里仅补充「整表读取 / 覆盖写入」等便捷方法，供播放器等旁路场景使用。
import type { RowData } from '../../common/types'
import { ensureSeed, readList, writeList } from '../../common/storage'
import { GUIDE_STORAGE_KEY } from '../../common/guidePlayerBus'
import { guidePageConfig } from './guideConfig'

/** 读取全部指引（解析失败返回空数组） */
export function loadGuides(): RowData[] {
  return readList(GUIDE_STORAGE_KEY)
}

/** 覆盖写入全部指引 */
export function saveGuides(list: RowData[]): void {
  writeList(GUIDE_STORAGE_KEY, list)
}

/**
 * 启动级种子保障：确保 localStorage 里存在指引数据。
 * 否则若用户从未打开过「指引管理」就直接访问被绑定路由（如 /user），
 * 自动播放会因找不到种子数据而不触发。App 启动期同步调用即可。
 */
export function ensureGuideSeed(): RowData[] {
  return ensureSeed(GUIDE_STORAGE_KEY, guidePageConfig.seed as RowData[])
}
