<template>
  <view class="stock-item">
    <!-- 股票项内容 -->
    <slot></slot>
  </view>
</template>

<script>
export default {
  name: 'StockItem',
  props: {
    stock: {
      type: Object,
      default: () => ({})
    }
  }
}
</script>

<style scoped>
.stock-item {
  margin-bottom: 20rpx;
}
</style> 