// ===== 指引模块类型定义 =====
// Guide：一条「指引」= 一个被指引的路由页面（含有序步骤）。
// GuideStep：指引里的单个步骤。两者均可作为 RowData 存入 localStorage。
import type { RowData } from '../../common/types'

/** 指引里的单个步骤 */
export interface GuideStep {
  /** 步骤主键 */
  id: number
  /** 步骤名称，如「点击新增按钮」 */
  name: string
  /** 如何操作：给终端用户的操作说明（多行文本） */
  howToOperate: string
  /** 备注：内部备注，可空 */
  remark?: string
  /** 排序号，决定播放顺序 */
  order: number
  /** 下一步骤 id：null 表示按 order 顺序前进；指定 id 则跳到该步（支持分支） */
  next: number | null
  /** 定位目标：指向页面上具体元素的 CSS 选择器（如 [data-guide='add-user']）。
   *  留空则卡片居中显示（不触发聚光灯）。播放时高亮该元素并用箭头指向它。 */
  target?: string
}

/** 一条指引（对应一个路由页面） */
export interface Guide extends RowData {
  id: number
  /** 指引名称，如「用户管理操作指引」 */
  name: string
  /** 绑定的路由 path，如 "/user"（指向一个已存在的路由） */
  route: string
  /** 总开关（开启状态）：关闭后该指引彻底不生效（自动/手动都不显示） */
  enabled: boolean
  /** 是否自动提示：开启且 enabled 且未"不再提示"时，进入页面自动播放；
   *  关闭则仅能由顶部「查看指引」按钮手动触发。 */
  autoPrompt: boolean
  /** 简介（选填） */
  description?: string
  /** 有序步骤数组（嵌套存储） */
  steps: GuideStep[]
  createdAt: string
  updatedAt: string
}
