// ===== 组件：指引聚光灯覆盖层（全局可复用）=====
// 进入被绑定路由时，整页蒙版 + 目标元素高亮（洞 + 描边环），步骤卡片（GuideStepper）
// 定位到目标附近并用箭头指向它；无 target 的步骤则居中显示。
// 采用「四块遮罩面板围出洞」而非目标自身 box-shadow，规避 el-card overflow:hidden 裁切问题。
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import GuideStepper, { type StepperStep } from './GuideStepper.vue'

const props = defineProps<{
  /** 是否可见 */
  visible: boolean
  /** 已按 order 排序的全部步骤 */
  steps: StepperStep[]
  /** 当前步骤索引 */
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

const cardRef = ref<HTMLElement | null>(null)
/** 目标元素矩形（洞 / 描边环位置） */
const hole = ref({ top: 0, left: 0, width: 0, height: 0 })
/** 卡片定位 */
const cardPos = ref({ top: 0, left: 0, width: 360 })
/** 箭头样式（指向目标） */
const arrowStyle = ref<Record<string, string>>({})
/** 箭头朝向：up=指向目标在卡片上方；down=指向目标在卡片下方 */
const arrowDir = ref<'up' | 'down'>('up')
/** 是否成功定位到目标 */
const hasTarget = ref(false)

const CARD_W = 360
const GAP = 14
const ARROW = 10

const currentStep = computed(() => props.steps[props.current] ?? null)

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(v, max))
}

/** 计算卡片定位 + 箭头 + 遮罩洞，并把目标矩形写回 hole */
function computeGeometry(): void {
  const step = currentStep.value
  const target = step?.target
  const vw = window.innerWidth
  const vh = window.innerHeight

  // 无 target 或未找到：整页居中、无箭头
  if (!target) {
    hasTarget.value = false
    arrowStyle.value = {}
    hole.value = { top: 0, left: 0, width: 0, height: 0 }
    const cardH = cardRef.value?.offsetHeight || 240
    const w = Math.min(CARD_W, vw - 16)
    cardPos.value = {
      width: w,
      left: clamp((vw - w) / 2, 8, vw - w - 8),
      top: clamp((vh - cardH) / 2, 8, vh - cardH - 8),
    }
    return
  }

  const el = document.querySelector(target) as HTMLElement | null
  if (!el) {
    // 目标尚未渲染（路由切换/懒加载中）：标记未定位，由 retry 重试
    hasTarget.value = false
    arrowStyle.value = {}
    return
  }

  hasTarget.value = true
  const r = el.getBoundingClientRect()
  hole.value = { top: r.top, left: r.left, width: r.width, height: r.height }

  const cardH = cardRef.value?.offsetHeight || 240
  const w = Math.min(CARD_W, vw - 16)
  // 默认放目标下方；下方空间不足则放上方
  const placeBelow = r.bottom + GAP + cardH <= vh
  let top = placeBelow ? r.bottom + GAP : r.top - GAP - cardH
  top = clamp(top, 8, vh - cardH - 8)
  let left = r.left + r.width / 2 - w / 2
  left = clamp(left, 8, vw - w - 8)

  // 箭头：贴卡片靠近目标的一侧，水平对齐目标中心
  const arrowLeft = clamp(r.left + r.width / 2 - left - ARROW / 2, 10, w - ARROW - 10)
  arrowDir.value = placeBelow ? 'up' : 'down'
  arrowStyle.value = placeBelow
    ? { left: `${arrowLeft}px`, top: `-${ARROW}px` } // 卡片在目标下方 → 箭头在卡片顶部朝上
    : { left: `${arrowLeft}px`, bottom: `-${ARROW}px` } // 卡片在目标上方 → 箭头在卡片底部朝下

  cardPos.value = { width: w, left, top }
}

let rafId = 0
let retryCount = 0
function scheduleCompute(): void {
  cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(() => {
    computeGeometry()
    // 目标未定位但有 target：最多重试 ~0.5s（路由/懒加载子组件挂载后再试）
    if (currentStep.value?.target && !hasTarget.value && retryCount < 30) {
      retryCount++
      scheduleCompute()
    }
  })
}

// 滚动 / 缩放时重算定位
function onViewportChange(): void {
  if (props.visible) scheduleCompute()
}

onMounted(() => {
  window.addEventListener('scroll', onViewportChange, true)
  window.addEventListener('resize', onViewportChange)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onViewportChange, true)
  window.removeEventListener('resize', onViewportChange)
  cancelAnimationFrame(rafId)
})

// 显示 / 步骤变化：等卡片渲染后计算，并用 rAF 重试等待目标
watch(
  () => [props.visible, props.current, props.steps],
  async () => {
    if (!props.visible) return
    retryCount = 0
    await nextTick()
    scheduleCompute()
  },
  { immediate: true }
)

// 四块遮罩面板：围出 target 矩形这个"洞"
const panelTop = computed(() => ({
  top: '0px',
  left: '0px',
  width: '100vw',
  height: `${hole.value.top}px`,
}))
const panelBottom = computed(() => ({
  top: `${hole.value.top + hole.value.height}px`,
  left: '0px',
  width: '100vw',
  height: `${Math.max(0, window.innerHeight - hole.value.top - hole.value.height)}px`,
}))
const panelLeft = computed(() => ({
  top: `${hole.value.top}px`,
  left: '0px',
  width: `${hole.value.left}px`,
  height: `${hole.value.height}px`,
}))
const panelRight = computed(() => ({
  top: `${hole.value.top}px`,
  left: `${hole.value.left + hole.value.width}px`,
  width: `${Math.max(0, window.innerWidth - hole.value.left - hole.value.width)}px`,
  height: `${hole.value.height}px`,
}))

const ringStyle = computed(() => ({
  top: `${hole.value.top}px`,
  left: `${hole.value.left}px`,
  width: `${hole.value.width}px`,
  height: `${hole.value.height}px`,
}))
const cardStyle = computed(() => ({
  position: 'fixed' as const,
  top: `${cardPos.value.top}px`,
  left: `${cardPos.value.left}px`,
  width: `${cardPos.value.width}px`,
}))
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="guide-spotlight">
      <!-- 无目标：整页蒙版 -->
      <div v-if="!hasTarget" class="guide-mask-full" />
      <!-- 有目标：四块面板围出洞 + 目标描边环 -->
      <template v-else>
        <div class="guide-panel" :style="panelTop" />
        <div class="guide-panel" :style="panelBottom" />
        <div class="guide-panel" :style="panelLeft" />
        <div class="guide-panel" :style="panelRight" />
        <div class="guide-ring" :style="ringStyle" />
      </template>

      <!-- 步骤卡片（定位到目标附近，用箭头指向目标） -->
      <div ref="cardRef" class="guide-card" :style="cardStyle">
        <GuideStepper
          :steps="steps"
          :current="current"
          :no-more-auto="noMoreAuto"
          @update:no-more-auto="(v: boolean) => emit('update:noMoreAuto', v)"
          @next="emit('next')"
          @prev="emit('prev')"
          @finish="emit('finish')"
          @skip="emit('skip')"
        />
        <div v-if="Object.keys(arrowStyle).length" class="guide-arrow" :class="arrowDir" :style="arrowStyle" />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.guide-spotlight {
  position: fixed;
  inset: 0;
  z-index: 2000;
}
/* 整页蒙版（无目标时） */
.guide-mask-full {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  z-index: 2000;
}
/* 四块遮罩面板：共同围出目标矩形空洞 */
.guide-panel {
  position: fixed;
  background: rgba(0, 0, 0, 0.55);
  z-index: 2000;
}
/* 目标描边环：高亮被指引的元素 */
.guide-ring {
  position: fixed;
  border: 2px solid #409eff;
  border-radius: 6px;
  box-shadow: 0 0 0 4px rgba(64, 158, 255, 0.25);
  pointer-events: none;
  z-index: 2001;
}
/* 步骤卡片 */
.guide-card {
  z-index: 2002;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
  padding: 6px;
}
/* 指向目标的箭头 */
.guide-arrow {
  position: absolute;
  width: 0;
  height: 0;
  border-left: 9px solid transparent;
  border-right: 9px solid transparent;
  filter: drop-shadow(0 0 1px rgba(0, 0, 0, 0.15));
}
.guide-arrow.up {
  border-bottom: 10px solid #fff;
}
.guide-arrow.down {
  border-top: 10px solid #fff;
}
</style>
