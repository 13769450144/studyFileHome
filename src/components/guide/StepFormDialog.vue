// ===== 组件：单条步骤 新增 / 编辑 弹窗 =====
// 复用通用 ConfigFormDialog，自身只负责：把「下一步」的下拉候选项（其它步骤）动态拼好。
// next 字段用空字符串 '' 表示「顺序播放（默认）」，提交时再转回 null。
<script setup lang="ts">
import { computed } from 'vue'
import ConfigFormDialog from '../common/ConfigFormDialog.vue'
import type { FormFieldConfig, OptionItem, RowData } from '../common/types'
import type { GuideStep } from './common/guideTypes'

const props = defineProps<{
  /** 弹窗显隐（父组件 v-model:visible） */
  visible: boolean
  /** add = 新增，edit = 编辑 */
  mode: 'add' | 'edit'
  /** 编辑时的步骤数据 */
  step: GuideStep | null
  /** 其它步骤（用于「下一步」下拉，排除自身） */
  otherSteps: GuideStep[]
}>()
const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void
  (e: 'submit', data: RowData): void
}>()

const visible = computed({
  get: () => props.visible,
  set: (v) => emit('update:visible', v),
})

/** 「下一步」下拉：默认项 + 其它步骤 */
const nextOptions = computed<OptionItem[]>(() => [
  { label: '顺序播放（默认）', value: '' },
  ...props.otherSteps.map((s) => ({ label: `跳到：${s.name}`, value: s.id })),
])

/** 表单字段（route 无关，纯步骤字段） */
const fields = computed<FormFieldConfig[]>(() => [
  { prop: 'name', label: '步骤名称', type: 'input', required: true, placeholder: '如：点击新增按钮', span: 24 },
  { prop: 'howToOperate', label: '如何操作', type: 'textarea', required: true, placeholder: '给用户的操作说明', span: 24 },
  { prop: 'remark', label: '备注', type: 'textarea', span: 24, placeholder: '选填，内部备注' },
  { prop: 'target', label: '定位元素', type: 'input', span: 24, placeholder: "目标元素选择器，如 [data-guide='add-user'] 或 .add-btn；留空则居中显示" },
  { prop: 'order', label: '排序号', type: 'number', min: 1, max: 999, defaultValue: 1, span: 12 },
  { prop: 'next', label: '下一步', type: 'select', options: nextOptions.value, span: 12, placeholder: '默认按顺序' },
])

/** 编辑时把 next=null 规整为 ''，让下拉能正确回显 */
const formRow = computed<RowData | null>(() => {
  if (!props.step) return null
  return { ...props.step, next: props.step.next == null ? '' : props.step.next }
})

function onSubmit(data: RowData): void {
  const next = data.next === '' || data.next == null ? null : Number(data.next)
  emit('submit', { ...data, next })
}
</script>

<template>
  <ConfigFormDialog
    v-model:visible="visible"
    :fields="fields"
    :mode="mode"
    :row="formRow"
    entity-name="步骤"
    width="560px"
    label-width="90px"
    @submit="onSubmit"
  />
</template>
