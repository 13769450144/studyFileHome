// ===== 配置化页面公共模块：统一出口 =====
// 通用基础设施已迁至 src/components/common，这里仅保留商品模块自身的导出，
// 并复用公共基础设施，保持「一处引入」的便利性。
export * from '../../../components/common/types'
export * from '../../../components/common/storage'
export * from '../../../components/common/render'
export * from '../../../components/common/useConfigTable'
export * from '../../../components/common/mergeConfig'
export { goodsPageConfig, goodsConfigOverrideKey } from './goodsConfig'
