<template>
  <view class="news-item">
    <!-- 新闻项内容 -->
    <slot></slot>
  </view>
</template>

<script>
export default {
  name: 'NewsItem',
  props: {
    news: {
      type: Object,
      default: () => ({})
    }
  }
}
</script>

<style scoped>
.news-item {
  margin-bottom: 20rpx;
}
</style> 