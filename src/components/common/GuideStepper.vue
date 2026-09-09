// ===== 组件：步骤指引 步骤条（全局可复用）=====
// 基于 Element Plus 的 el-steps 步骤条 + 卡片效果，纯展示组件：
// 父组件（GuidePlayer）持有当前步骤索引与数据，本组件只负责渲染与抛出交互事件，
// 因此也能单独嵌入任意页面复用。
<script setup lang="ts">
import { computed } from 'vue'
import { InfoFilled } from '@element-plus/icons-vue'

export interface StepperStep {
  id: number
  name: string
  howToOperate: string
  remark?: string
  /** 排序号（播放前按它升序） */
  order?: number
  /** 下一步骤 id（用于跳步/分支） */
  next?: number | null
  /** 定位目标：指向页面元素的选择器（聚光灯用，留空则居中） */
  target?: string
}

const props = defineProps<{
  /** 步骤列表（已按 order 排序） */
  steps: StepperStep[]
  /** 当前步骤索引（0 基） */
  current: number
  /** 是否勾选「不再自动提示」 */
  noMoreAuto: boolean
}>()
const emit = defineEmits<{
  (e: 'next'): void
  (e: 'prev'): void
  (e: 'finish'): void
  (e: 'skip'): void
  (e: 'update:noMoreAuto', v: boolean): void
}>()

const activeStep = computed(() => props.steps[props.current] ?? null)
const isLast = computed(() => props.current >= props.steps.length - 1)
</script>

<template>
  <div class="stepper">
    <!-- 步骤进度条：el-steps 展示整体进度，当前步高亮 -->
    <el-steps :active="current" finish-status="success" align-center>
      <el-step v-for="(s, i) in steps" :key="s.id" :title="s.name" :description="`第 ${i + 1} 步`" />
    </el-steps>

    <!-- 当前步骤卡片：卡片效果承载具体操作说明 -->
    <el-card v-if="activeStep" class="step-card" shadow="never">
      <div class="step-head">
        <el-tag size="small" type="primary" effect="plain">第 {{ current + 1 }} / {{ steps.length }} 步</el-tag>
        <h3 class="step-name">{{ activeStep.name }}</h3>
      </div>
      <div class="step-body">
        <p class="how">{{ activeStep.howToOperate }}</p>
        <p v-if="activeStep.remark" class="remark">
          <el-icon><InfoFilled /></el-icon>
          <span>备注：{{ activeStep.remark }}</span>
        </p>
      </div>
    </el-card>
    <el-empty v-else description="该指引暂无步骤" />

    <!-- 底部操作区 -->
    <div class="step-footer">
      <el-checkbox :model-value="noMoreAuto" @update:model-value="(v: boolean) => emit('update:noMoreAuto', v)">
        不再自动提示
      </el-checkbox>
      <div class="btns">
        <el-button text @click="emit('skip')">跳过</el-button>
        <el-button :disabled="current === 0" @click="emit('prev')">上一步</el-button>
        <el-button type="primary" @click="isLast ? emit('finish') : emit('next')">
          {{ isLast ? '完成' : '下一步' }}
        </el-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stepper {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.step-card {
  border-radius: 10px;
  background: #f7faff;
  border: 1px solid #e4edff;
}
.step-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.step-name {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}
.step-body .how {
  margin: 0;
  font-size: 14px;
  line-height: 1.8;
  color: #303133;
  white-space: pre-wrap;
}
.step-body .remark {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 10px 0 0;
  font-size: 13px;
  color: #909399;
}
.step-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.btns {
  display: flex;
  gap: 8px;
}
</style>
