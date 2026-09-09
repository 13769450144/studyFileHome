// ===== 组件：步骤管理抽屉 =====
// 在「指引管理」列表页点「步骤配置」打开：抽屉内维护该指引的全部步骤
// （新增 / 编辑 / 删除 / 上移下移排序），确定后把最新步骤数组回传给列表页落库。
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import StepFormDialog from './StepFormDialog.vue'
import type { Guide, GuideStep } from './common/guideTypes'

const props = defineProps<{
  /** 抽屉显隐（父组件 v-model:visible） */
  visible: boolean
  /** 当前正在编辑的指引（含 steps） */
  guide: Guide | null
}>()
const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void
  (e: 'save', steps: GuideStep[]): void
}>()

const drawerVisible = computed({
  get: () => props.visible,
  set: (v) => emit('update:visible', v),
})

/** 本地步骤副本（深拷贝，避免直接改到列表里的原对象） */
const localSteps = ref<GuideStep[]>([])

watch(
  () => props.visible,
  (open) => {
    if (open && props.guide) {
      localSteps.value = (props.guide.steps ?? []).map((s) => ({ ...s }))
    }
  }
)

/** 按 order 升序展示 */
const sortedSteps = computed(() =>
  [...localSteps.value].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
)

// ===== 步骤增删改 =====
const stepFormVisible = ref(false)
const stepFormMode = ref<'add' | 'edit'>('add')
const editingStep = ref<GuideStep | null>(null)
let nextStepId = 1

function openAdd(): void {
  stepFormMode.value = 'add'
  editingStep.value = null
  stepFormVisible.value = true
}
function openEdit(step: GuideStep): void {
  stepFormMode.value = 'edit'
  editingStep.value = step
  stepFormVisible.value = true
}
function otherSteps(current: GuideStep | null): GuideStep[] {
  return localSteps.value.filter((s) => s !== current)
}
function onStepSubmit(data: Record<string, unknown>): void {
  const next = data.next === '' || data.next == null ? null : Number(data.next)
  if (stepFormMode.value === 'add') {
    nextStepId = Math.max(nextStepId, ...localSteps.value.map((s) => s.id), 0) + 1
    localSteps.value.push({
      id: nextStepId,
      name: String(data.name ?? ''),
      howToOperate: String(data.howToOperate ?? ''),
      remark: data.remark ? String(data.remark) : '',
      order: Number(data.order ?? localSteps.value.length + 1),
      next,
    })
  } else if (editingStep.value) {
    Object.assign(editingStep.value, {
      name: String(data.name ?? ''),
      howToOperate: String(data.howToOperate ?? ''),
      remark: data.remark ? String(data.remark) : '',
      order: Number(data.order ?? editingStep.value.order),
      next,
    })
  }
  ElMessage.success('已保存步骤')
}

function removeStep(step: GuideStep): void {
  ElMessageBox.confirm(`确认删除步骤「${step.name}」吗？`, '提示', { type: 'warning' })
    .then(() => {
      localSteps.value = localSteps.value.filter((s) => s.id !== step.id)
      ElMessage.success('已删除')
    })
    .catch(() => {})
}

/** 上移 / 下移：交换两项的 order 值（基于排序后的展示顺序） */
function move(index: number, dir: -1 | 1): void {
  const arr = sortedSteps.value
  const target = index + dir
  if (target < 0 || target >= arr.length) return
  const a = arr[index]
  const b = arr[target]
  const tmp = a.order
  a.order = b.order
  b.order = tmp
  // 触发视图刷新
  localSteps.value = [...localSteps.value]
}

/** 保存：按当前顺序重排 order 并回传 */
function save(): void {
  const ordered = [...localSteps.value].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  ordered.forEach((s, i) => (s.order = i + 1))
  emit('save', ordered)
  drawerVisible.value = false
  ElMessage.success('步骤已保存')
}
</script>

<template>
  <el-drawer v-model="drawerVisible" :title="`步骤配置 · ${guide?.name ?? ''}`" size="720px" append-to-body>
    <div class="step-toolbar">
      <span class="count">共 {{ sortedSteps.length }} 个步骤</span>
      <el-button type="primary" :icon="Plus" @click="openAdd">新增步骤</el-button>
    </div>

    <el-table :data="sortedSteps" border stripe style="width: 100%">
      <el-table-column type="index" label="序号" width="64" align="center" />
      <el-table-column prop="name" label="步骤名称" min-width="140" show-overflow-tooltip />
      <el-table-column prop="howToOperate" label="如何操作" min-width="220" show-overflow-tooltip>
        <template #default="{ row }">
          <span class="op-text">{{ row.howToOperate }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" width="120" show-overflow-tooltip>
        <template #default="{ row }">{{ row.remark || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template #default="{ $index, row }">
          <el-button size="small" link type="primary" :disabled="$index === 0" @click="move($index, -1)">上移</el-button>
          <el-button size="small" link type="primary" :disabled="$index === sortedSteps.length - 1" @click="move($index, 1)">下移</el-button>
          <el-button size="small" link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" link type="danger" @click="removeStep(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <template #footer>
      <el-button @click="drawerVisible = false">取消</el-button>
      <el-button type="primary" @click="save">保存步骤</el-button>
    </template>

    <StepFormDialog
      v-model:visible="stepFormVisible"
      :mode="stepFormMode"
      :step="editingStep"
      :other-steps="otherSteps(editingStep)"
      @submit="onStepSubmit"
    />
  </el-drawer>
</template>

<style scoped>
.step-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.count {
  font-size: 13px;
  color: #909399;
}
.op-text {
  color: #303133;
}
</style>
