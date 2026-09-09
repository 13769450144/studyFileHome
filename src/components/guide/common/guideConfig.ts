// ===== 指引模块：页面配置（复用配置驱动的列/按钮/表单/分页）=====
// 与 goodsConfig 同一套思路：列表、筛选、增删改查全部由这份配置驱动，
// 页面组件只负责读配置渲染，不写死业务字段。
import { Delete, Edit, Plus, RefreshRight, Search, Setting, View } from '@element-plus/icons-vue'
import type { PageConfig, RowData } from '../../common/types'
import { GUIDE_STORAGE_KEY } from '../../common/guidePlayerBus'

/** 种子数据：首次进入写入两条示例指引（分别绑定 /user 与 /role） */
const seed: RowData[] = [
  {
    id: 1,
    name: '用户管理操作指引',
    route: '/user',
    enabled: true,
    autoPrompt: true,
    description: '带你熟悉用户管理页的新增、编辑与删除。',
    steps: [
      { id: 1, name: '进入用户管理', howToOperate: '在左侧菜单点击「用户管理」进入本页面。', remark: '首次进入会自动播放本指引', order: 1, next: null, target: '' },
      { id: 2, name: '新增用户', howToOperate: '点击右上角「新增用户」按钮，填写表单后确定。', remark: '', order: 2, next: null, target: '[data-guide="add-user"]' },
      { id: 3, name: '分配角色', howToOperate: '在每行右侧点击「分配角色」为指定用户分配权限。', remark: '', order: 3, next: null, target: '[data-guide="assign-role"]' },
    ],
    createdAt: '2026-09-09 10:00:00',
    updatedAt: '2026-09-09 10:00:00',
  },
  {
    id: 2,
    name: '角色管理操作指引',
    route: '/role',
    enabled: true,
    autoPrompt: false,
    description: '介绍角色的新增与权限分配（仅手动查看，不会自动弹出）。',
    steps: [
      { id: 1, name: '查看角色列表', howToOperate: '进入「角色管理」查看现有角色。', remark: '', order: 1, next: null, target: '' },
      { id: 2, name: '新增角色', howToOperate: '点击「新增角色」按钮创建新角色。', remark: '', order: 2, next: null, target: '[data-guide="add-role"]' },
    ],
    createdAt: '2026-09-09 10:00:00',
    updatedAt: '2026-09-09 10:00:00',
  },
]

/** 指引管理页配置 */
export const guidePageConfig: PageConfig = {
  title: '指引管理',
  desc: '为指定路由页面配置分步操作指引；用户进入该页面时自动或手动播放。数据存浏览器 localStorage。',
  storageKey: GUIDE_STORAGE_KEY,
  idField: 'id',
  seed,
  showIndex: true,
  columns: [
    { prop: 'name', label: '指引名称', show: true, filterType: 'input', minWidth: 180, showOverflowTooltip: true },
    {
      prop: 'route',
      label: '绑定路由',
      show: true,
      filterType: 'input',
      width: 220,
      showOverflowTooltip: true,
      // 直接展示路由 path（列表页只用 formatter，不依赖页面标题）
      formatter: (row: RowData) => (row.route ? String(row.route) : '-'),
    },
    {
      prop: 'stepCount',
      label: '步骤数',
      show: true,
      width: 90,
      align: 'center',
      formatter: (row: RowData) => {
        const steps = row.steps as unknown as Array<{ id: number }> | undefined
        return String(steps?.length ?? 0)
      },
    },
    {
      prop: 'autoPrompt',
      label: '自动提示',
      show: true,
      columnType: 'switch',
      width: 100,
      align: 'center',
    },
    {
      prop: 'enabled',
      label: '状态',
      show: true,
      columnType: 'switch',
      width: 90,
      align: 'center',
    },
    {
      prop: 'updatedAt',
      label: '更新时间',
      show: true,
      width: 170,
      align: 'center',
    },
  ],
  rowActions: [
    { key: 'steps', label: '步骤配置', show: true, type: 'primary', link: true, icon: Setting },
    { key: 'view', label: '预览', show: true, type: 'info', link: true, icon: View },
    { key: 'edit', label: '编辑', show: true, type: 'primary', link: true, icon: Edit },
    {
      key: 'delete',
      label: '删除',
      show: true,
      type: 'danger',
      link: true,
      icon: Delete,
      confirm: true,
      confirmText: (row: RowData) => `确认删除指引《${String(row.name ?? '')}》吗？删除后不可恢复。`,
    },
  ],
  toolbar: {
    search: { key: 'search', label: '查询', show: true, type: 'primary', icon: Search },
    reset: { key: 'reset', label: '重置', show: true, icon: RefreshRight },
    add: { key: 'add', label: '新增指引', show: true, type: 'success', icon: Plus },
  },
  headerActions: [
    {
      key: 'resetData',
      label: '恢复初始数据',
      show: true,
      type: 'warning',
      plain: true,
      icon: RefreshRight,
      confirm: true,
      confirmText: '将清空本地改动并恢复为初始指引数据，确认继续？',
    },
  ],
  pagination: { show: true, defaultPageSize: 10, pageSizes: [10, 20, 50, 100] },
  dialog: { width: '640px', labelWidth: '90px' },
  formFields: [
    { prop: 'name', label: '指引名称', type: 'input', required: true, placeholder: '如：用户管理操作指引', span: 24 },
    // route 的下拉候选项由列表页动态注入（现有路由列表）
    { prop: 'route', label: '绑定路由', type: 'select', required: true, placeholder: '选择要绑定的页面路由', span: 24, options: [] },
    { prop: 'autoPrompt', label: '是否自动提示', type: 'switch', defaultValue: true, span: 24 },
    { prop: 'enabled', label: '是否启用', type: 'switch', defaultValue: true, span: 12 },
    { prop: 'description', label: '简介', type: 'textarea', span: 24, placeholder: '选填，对该指引的简要说明' },
  ],
}
