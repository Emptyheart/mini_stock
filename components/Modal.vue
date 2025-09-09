<template>
  <view class="modal" v-if="show">
    <view class="modal-content">
      <slot></slot>
    </view>
  </view>
</template>

<script>
export default {
  name: 'Modal',
  props: {
    show: {
      type: Boolean,
      default: false
    }
  }
}
</script>

<style scoped>
.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.modal-content {
  background: #fff;
  border-radius: 16rpx;
  padding: 40rpx 30rpx;
  min-width: 400rpx;
  min-height: 200rpx;
}
</style> 