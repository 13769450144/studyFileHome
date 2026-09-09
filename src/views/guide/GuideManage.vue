<!-- // ===== 页面：指引管理（配置驱动 + localStorage 增删改查）=====
// 列表 / 筛选 / 分页 / 增删改查复用通用配置组件（ConfigDataTable / ConfigFilterBar / useConfigTable），
// 指引表单用 GuideFormDialog（注入路由下拉），步骤编辑用 StepDrawer。
// 与商品管理同一套思路：页面结构全由 guidePageConfig 驱动，这里只负责编排。 -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import ConfigFilterBar from '../../components/common/ConfigFilterBar.vue'
import ConfigDataTable from '../../components/common/ConfigDataTable.vue'
import { useConfigTable } from '../../components/common/useConfigTable'
import { formatDateTime } from '../../components/common/storage'
import type { ActionConfig, OptionItem, PageConfig, RowData } from '../../components/common/types'
import { guidePageConfig } from '../../components/guide/common/guideConfig'
import GuideFormDialog from '../../components/guide/GuideFormDialog.vue'
import StepDrawer from '../../components/guide/StepDrawer.vue'
import { clearGuideSeen, requestPlay } from '../../components/common/guidePlayerBus'
import type { Guide } from '../../components/guide/common/guideTypes'

const router = useRouter()

// 配置驱动列表的全部能力（缓存读写 / 筛选 / 分页 / 增删改查）来自这个 composable
const pageConfig = ref<PageConfig>(guidePageConfig)
const {
  visibleColumns,
  filterColumns,
  visibleRowActions,
  visibleHeaderActions,
  filters,
  pagedList,
  total,
  currentPage,
  pageSize,
  loadList,
  addRow,
  updateRow,
  updateField,
  removeRow,
  resetData,
  handleSearch,
  resetFilters,
} = useConfigTable(pageConfig)

/** 绑定路由下拉候选项：自动列出当前项目所有路由（排除首页与 404 通配），无需手动维护 */
const routeOptions = computed<OptionItem[]>(() =>
  router
    .getRoutes()
    .filter((r) => r.path !== '/' && !r.path.includes(':'))
    .map((r) => ({ label: `${r.meta?.title ?? r.path} (${r.path})`, value: r.path }))
)

// ===== 新增 / 编辑弹窗 =====
const formVisible = ref(false)
const formMode = ref<'add' | 'edit'>('add')
const currentRow = ref<RowData | null>(null)

// ===== 步骤配置抽屉 =====
const drawerVisible = ref(false)
const drawerGuide = ref<Guide | null>(null)

/** 点「新增」：打开空白表单 */
function openAdd(): void {
  formMode.value = 'add'
  currentRow.value = null
  formVisible.value = true
}

/** 二次确认（删除类按钮用），取消返回 false */
async function confirmAction(action: ActionConfig, row: RowData): Promise<boolean> {
  if (!action.confirm) return true
  const text =
    typeof action.confirmText === 'function'
      ? action.confirmText(row)
      : (action.confirmText ?? `确认执行「${action.label}」操作吗？`)
  try {
    await ElMessageBox.confirm(text, '提示', { type: 'warning', confirmButtonText: '确定', cancelButtonText: '取消' })
    return true
  } catch {
    return false
  }
}

/** 行内操作按钮统一入口 */
async function onRowAction(action: ActionConfig, row: RowData): Promise<void> {
  if (!(await confirmAction(action, row))) return
  switch (action.key) {
    case 'steps':
      openSteps(row)
      break
    case 'view':
      requestPlay(row)
      break
    case 'edit':
      formMode.value = 'edit'
      currentRow.value = { ...row }
      formVisible.value = true
      break
    case 'delete':
      if (removeRow(row)) ElMessage.success('删除成功')
      else ElMessage.warning('该数据已不存在')
      break
    default:
      ElMessage.info(`按钮「${action.label}」暂未配置行为`)
  }
}

/** 表格右上角按钮（示例：恢复初始数据） */
async function onHeaderAction(action: ActionConfig): Promise<void> {
  const text =
    typeof action.confirmText === 'function' ? action.confirmText({}) : action.confirmText
  if (action.confirm) {
    try {
      await ElMessageBox.confirm(text ?? `确认执行「${action.label}」吗？`, '提示', { type: 'warning' })
    } catch {
      return
    }
  }
  if (action.key === 'resetData') {
    resetData()
    ElMessage.success('已恢复初始数据')
  }
}

/** 弹窗提交：新增走 addRow，编辑走 updateRow，都会写入 localStorage */
function onFormSubmit(data: RowData): void {
  const now = formatDateTime(new Date())
  if (formMode.value === 'add') {
    addRow({ ...data, steps: Array.isArray(data.steps) ? data.steps : [], createdAt: now, updatedAt: now })
    ElMessage.success('新增成功')
    currentPage.value = 1
  } else {
    updateRow({ ...data, updatedAt: now })
    ElMessage.success('修改成功')
  }
}

/** 表格里 switch 列直接改值（状态启用/停用） */
function onFieldChange(row: RowData, prop: string, value: unknown): void {
  if (updateField(row, prop, value)) ElMessage.success('已更新')
}

/** 打开步骤配置抽屉 */
function openSteps(row: RowData): void {
  drawerGuide.value = row as unknown as Guide
  drawerVisible.value = true
}

/** 步骤抽屉保存：把最新步骤数组写回该指引，并清除「已读」标记，使其能重新自动播放 */
function onStepsSave(steps: Guide['steps']): void {
  if (drawerGuide.value) {
    updateRow({ ...(drawerGuide.value as RowData), steps })
    clearGuideSeen(drawerGuide.value.id)
    ElMessage.success('步骤已保存')
  }
}

/** 重置筛选 */
function onReset(): void {
  resetFilters()
  ElMessage.info('已重置筛选条件')
}

/** 查询：回到第一页并提示命中条数 */
function onSearch(): void {
  handleSearch()
  ElMessage.success(`共筛选出 ${total.value} 条数据`)
}

onMounted(loadList)
</script>

<template>
  <div class="page">
    <!-- ① 筛选条件 + 查询 / 重置 / 新增 -->
    <ConfigFilterBar
      :columns="filterColumns"
      :filters="filters"
      :toolbar="pageConfig.toolbar"
      @search="onSearch"
      @reset="onReset"
      @add="openAdd"
    />

    <!-- ② 数据列表 + 行内操作按钮 + 分页 -->
    <ConfigDataTable
      v-model:current-page="currentPage"
      v-model:page-size="pageSize"
      :title="pageConfig.title"
      :desc="pageConfig.desc"
      :columns="visibleColumns"
      :data="pagedList"
      :row-actions="visibleRowActions"
      :header-actions="visibleHeaderActions"
      :show-index="pageConfig.showIndex"
      :total="total"
      :pagination="pageConfig.pagination"
      @action="onRowAction"
      @header-action="onHeaderAction"
      @field-change="onFieldChange"
    />

    <!-- ③ 新增 / 编辑指引弹窗（含动态路由下拉） -->
    <GuideFormDialog
      v-model:visible="formVisible"
      :mode="formMode"
      :row="currentRow"
      :route-options="routeOptions"
      entity-name="指引"
      :width="pageConfig.dialog.width"
      :label-width="pageConfig.dialog.labelWidth"
      @submit="onFormSubmit"
    />

    <!-- ④ 步骤配置抽屉 -->
    <StepDrawer v-model:visible="drawerVisible" :guide="drawerGuide" @save="onStepsSave" />
  </div>
</template>

<style scoped>
.page {
  min-height: 100%;
  padding: 12px;
  background: #f0f5ff;
}
</style>
