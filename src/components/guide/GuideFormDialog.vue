// ===== 组件：新增 / 编辑 指引 弹窗 =====
// 复用通用 ConfigFormDialog，仅把「绑定路由」下拉的候选项替换为当前项目已有路由（由父组件传入）。
<script setup lang="ts">
import { computed } from 'vue'
import ConfigFormDialog from '../common/ConfigFormDialog.vue'
import type { FormFieldConfig, OptionItem, RowData } from '../common/types'
import { guidePageConfig } from './common/guideConfig'

const props = defineProps<{
  /** 弹窗显隐（父组件 v-model:visible） */
  visible: boolean
  /** add = 新增，edit = 编辑 */
  mode: 'add' | 'edit'
  /** 编辑时的指引数据 */
  row?: RowData | null
  /** 绑定路由下拉候选项（父组件从 router.getRoutes() 动态生成） */
  routeOptions: OptionItem[]
  /** 业务名称，用于拼标题 */
  entityName?: string
  width?: string
  labelWidth?: string
}>()
const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void
  (e: 'submit', data: RowData): void
}>()

const visible = computed({
  get: () => props.visible,
  set: (v) => emit('update:visible', v),
})

/** 用动态路由候选项覆盖配置里的 route 字段（配置里默认 options 为空） */
const fields = computed<FormFieldConfig[]>(() =>
  guidePageConfig.formFields.map((f) => (f.prop === 'route' ? { ...f, options: props.routeOptions } : f))
)

function onSubmit(data: RowData): void {
  emit('submit', data)
}
</script>

<template>
  <ConfigFormDialog
    v-model:visible="visible"
    :fields="fields"
    :mode="mode"
    :row="row"
    :entity-name="entityName ?? '指引'"
    :width="width"
    :label-width="labelWidth"
    @submit="onSubmit"
  />
</template>
