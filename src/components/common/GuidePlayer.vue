// ===== 组件：全局指引播放器（挂载于 App 根，与具体页面解耦）=====
// 工作机制：
//   1. 监听 route.path 变化，命中「启用中 + 自动提示 + 未读」的指引时，按触发方式自动播放；
//   2. 也监听跨组件播放请求（requestPlay），供「指引管理」列表页「预览」、App 顶部「查看指引」按钮调用；
//   3. 播放时整页蒙版 + 目标元素聚光灯（GuideSpotlight），步骤卡片定位到目标并用箭头指向它；
//   4. 自动模式播放完成后，勾选「不再自动提示」会把该指引标记为已读，再次进入不再自动弹。
// 通过 defineExpose 暴露 playCurrent()，App 顶部按钮可触发「播放当前页指引」。
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { readList } from './storage'
import { GUIDE_STORAGE_KEY, usePlayRequest } from './guidePlayerBus'
import GuideSpotlight from './GuideSpotlight.vue'
import type { RowData } from './types'

const route = useRoute()
const playRequest = usePlayRequest()

const visible = ref(false)
const currentGuide = ref<RowData | null>(null)
const stepIndex = ref(0)
const noMoreAuto = ref(false)

/** 当前指引的步骤，按 order 排序，并映射为 StepperStep */
const sortedSteps = computed(() => {
  const steps = (currentGuide.value?.steps as unknown as Array<{ id: number; name: string; howToOperate: string; remark?: string; order?: number; next?: number | null; target?: string }> | undefined) ?? []
  return [...steps].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
})

/** 从 localStorage 找出绑定该路由且启用的指引 */
function findGuideForRoute(path: string): RowData | null {
  const list = readList(GUIDE_STORAGE_KEY) as RowData[]
  return (list.find((g) => g.route === path && g.enabled === true) as RowData) ?? null
}

function isGuideSeen(id: number | string): boolean {
  try {
    return localStorage.getItem(`guide:seen:${id}`) === '1'
  } catch {
    return false
  }
}
function markGuideSeen(id: number | string): void {
  try {
    localStorage.setItem(`guide:seen:${id}`, '1')
  } catch {
    /* ignore */
  }
}

function openPlay(guide: RowData): void {
  currentGuide.value = guide
  stepIndex.value = 0
  noMoreAuto.value = false
  visible.value = true
}

/** 进入路由时：启用 + 自动提示 + 未读过 → 自动播放（autoPrompt 缺省视为自动，仅显式 false 才不自动） */
function autoForRoute(path: string): void {
  const g = findGuideForRoute(path)
  if (!g) return
  if (g.autoPrompt === false) return
  if (isGuideSeen(String(g.id))) return
  openPlay(g)
}

function currentStep(): (typeof sortedSteps.value)[number] | null {
  return sortedSteps.value[stepIndex.value] ?? null
}

function onNext(): void {
  const cur = currentStep()
  if (!cur) return
  // 分支：显式指定下一步骤则跳过去，否则顺序前进；最后一步则完成
  if (cur.next != null) {
    const idx = sortedSteps.value.findIndex((s) => s.id === cur.next)
    if (idx >= 0) {
      stepIndex.value = idx
      return
    }
  }
  if (stepIndex.value < sortedSteps.value.length - 1) stepIndex.value += 1
  else onFinish()
}
function onPrev(): void {
  if (stepIndex.value > 0) stepIndex.value -= 1
}
function onFinish(): void {
  if (noMoreAuto.value && currentGuide.value) markGuideSeen(String(currentGuide.value.id))
  visible.value = false
}
function onSkip(): void {
  visible.value = false
}

/** 供 App 顶部「查看指引」按钮调用：播放当前路由的指引（忽略已读/自动提示状态，仅看是否启用） */
function playCurrent(): void {
  const g = findGuideForRoute(route.path)
  if (g && g.enabled) openPlay(g)
  else ElMessage.info('当前页面没有配置操作指引')
}

onMounted(() => autoForRoute(route.path))
watch(() => route.path, (p) => autoForRoute(p))
// 跨组件请求（如列表页「预览」）优先播放
watch(playRequest, (g) => {
  if (g) {
    openPlay(g)
    playRequest.value = null
  }
})

defineExpose({ playCurrent })
</script>

<template>
  <GuideSpotlight
    :visible="visible"
    :steps="sortedSteps"
    :current="stepIndex"
    :no-more-auto="noMoreAuto"
    @next="onNext"
    @prev="onPrev"
    @finish="onFinish"
    @skip="onSkip"
    @update:no-more-auto="(v: boolean) => (noMoreAuto = v)"
  />
</template>
