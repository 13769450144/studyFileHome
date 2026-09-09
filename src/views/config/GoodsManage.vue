<script setup lang="ts">
// ===== 页面：商品管理（纯前端配置驱动 + localStorage 增删改查）=====
// 这个页面本身不含任何业务字段，全部结构来自下面这份配置对象：
//   筛选条件 / 列 / 按钮显隐 / 分页 / 表单 —— 改配置即改页面。
// 想换成别的业务，只需复制 common/goodsConfig.ts 改字段，再把下面的 import 换掉即可。
//
// 「配置管理」页面（/config-manage）会动态修改商品字段的类型（如下拉 / 文本框 / 数字…），
// 这里在挂载与每次从缓存激活时，都会重新合并「默认配置 + 字段配置覆盖」，使改动即时生效。
import { computed, onActivated, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ConfigFilterBar from '../../components/common/ConfigFilterBar.vue'
import ConfigDataTable from '../../components/common/ConfigDataTable.vue'
import ConfigFormDialog from '../../components/common/ConfigFormDialog.vue'
import ConfigQuickEditDialog from '../../components/common/ConfigQuickEditDialog.vue'
import ConfigDetailDialog from '../../components/common/ConfigDetailDialog.vue'
import { useConfigTable } from '../../components/common/useConfigTable'
import { mergeConfig } from '../../components/common/mergeConfig'
import { loadConfigOverride } from '../../components/common/storage'
import { goodsPageConfig, goodsConfigOverrideKey } from './common/goodsConfig'
import type { ActionConfig, PageConfig, QuickEditConfig, RowData } from '../../components/common/types'

// ===== 这里换一份配置，就变成另一个业务页面 =====
// 优先合并「配置管理」页面保存的覆盖，使类型调整能动态生效
const pageConfig = ref<PageConfig>(
  mergeConfig(goodsPageConfig, loadConfigOverride(goodsConfigOverrideKey))
)

// 配置化列表的全部能力（缓存读写 / 筛选 / 分页 / 增删改查）都来自这个 composable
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

/** 业务名称：商品管理 → 商品（用于弹窗标题） */
const entityName = computed(() => pageConfig.value.title.replace(/管理$/, ''))
/** 行标识字段：取第一个显示的列（商品名称），用于确认框与弹窗标题 */
const labelField = computed(() => visibleColumns.value[0]?.prop)

// ===== 新增 / 编辑弹窗 =====
const formVisible = ref(false)
const formMode = ref<'add' | 'edit'>('add')
const currentRow = ref<RowData | null>(null)

// ===== 快捷修改弹窗（单字段修改） =====
const quickVisible = ref(false)
const quickConfig = ref<QuickEditConfig | null>(null)
const quickRow = ref<RowData | null>(null)

// ===== 查看详情弹窗 =====
const detailVisible = ref(false)
const detailRow = ref<RowData | null>(null)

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
    await ElMessageBox.confirm(text, '提示', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    })
    return true
  } catch {
    return false
  }
}

/**
 * 行内操作按钮统一入口。
 * 判定顺序：配了 quickEdit → 快捷修改；否则按 key 分发（view / edit / delete）。
 */
async function onRowAction(action: ActionConfig, row: RowData): Promise<void> {
  if (!(await confirmAction(action, row))) return

  if (action.quickEdit) {
    quickConfig.value = action.quickEdit
    quickRow.value = row
    quickVisible.value = true
    return
  }

  switch (action.key) {
    case 'view':
      detailRow.value = row
      detailVisible.value = true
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
      await ElMessageBox.confirm(text ?? `确认执行「${action.label}」吗？`, '提示', {
        type: 'warning',
      })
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
  if (formMode.value === 'add') {
    addRow(data)
    ElMessage.success('新增成功')
    currentPage.value = 1 // 新数据排在最前，跳回第一页方便查看
    return
  }
  if (updateRow(data)) ElMessage.success('修改成功')
  else ElMessage.warning('该数据已不存在')
}

/** 快捷修改提交 */
function onQuickSubmit(prop: string, value: unknown): void {
  if (!quickRow.value) return
  if (updateField(quickRow.value, prop, value)) ElMessage.success('修改成功')
  else ElMessage.warning('该数据已不存在')
}

/** 表格里 switch 列直接改值 */
function onFieldChange(row: RowData, prop: string, value: unknown): void {
  if (updateField(row, prop, value)) ElMessage.success('已更新')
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

/** 重新合并「配置管理」覆盖，使配置页的改动在当前页面生效 */
function reloadConfig(): void {
  pageConfig.value = mergeConfig(goodsPageConfig, loadConfigOverride(goodsConfigOverrideKey))
  loadList()
}

onMounted(reloadConfig)
// 从「配置管理」页面切回来时（keep-alive 激活）重新加载覆盖配置
onActivated(reloadConfig)
</script>

<template>
  <div class="page">
    <!-- ① 筛选条件 + 查询 / 重置 / 新增（新增固定在筛选条件之后） -->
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

    <!-- ③ 新增 / 编辑弹窗 -->
    <ConfigFormDialog
      v-model:visible="formVisible"
      :fields="pageConfig.formFields"
      :mode="formMode"
      :row="currentRow"
      :entity-name="entityName"
      :width="pageConfig.dialog.width"
      :label-width="pageConfig.dialog.labelWidth"
      @submit="onFormSubmit"
    />

    <!-- ④ 快捷修改弹窗（改库存 / 改状态） -->
    <ConfigQuickEditDialog
      v-model:visible="quickVisible"
      :config="quickConfig"
      :row="quickRow"
      :label-field="labelField"
      @submit="onQuickSubmit"
    />

    <!-- ⑤ 查看详情弹窗（含表格中隐藏的列） -->
    <ConfigDetailDialog
      v-model:visible="detailVisible"
      :columns="pageConfig.columns"
      :row="detailRow"
      :entity-name="entityName"
      :width="pageConfig.dialog.width"
    />
  </div>
</template>

<style scoped>
.page {
  min-height: 100%;
  padding: 12px;
  background: #f0f5ff;
}
</style>
