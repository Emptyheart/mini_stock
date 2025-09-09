<template>
  <view class="history-page">
    <!-- 横向滚动容器 -->
    <scroll-view scroll-x="true" class="horizontal-scroll">
      <view class="table-content">
        <!-- 表头 -->
        <view class="table-header">
          <view class="header-cell date-cell">日期</view>
          <view class="header-cell price-cell">开盘价</view>
          <view class="header-cell price-cell">收盘价</view>
          <view class="header-cell price-cell">涨幅</view>
          <view class="header-cell price-cell">最高价</view>
          <view class="header-cell price-cell">最低价</view>
          <view class="header-cell indicator-cell">MA(20)</view>
          <view class="header-cell indicator-cell">MA(60)</view>
          <view class="header-cell indicator-cell">RSI(6)</view>
          <view class="header-cell indicator-cell">RSI(12)</view>
        </view>

        <!-- 数据区域 - 垂直滚动 -->
        <scroll-view scroll-y="true" class="table-body">
          <!-- 加载状态 -->
          <view v-if="loading" class="loading-container">
            <view class="table-row loading-row" v-for="n in 8" :key="n">
              <view class="table-cell date-cell">
                <text class="loading-text">加载中...</text>
              </view>
              <view class="table-cell price-cell">
                <text class="loading-text">--</text>
              </view>
              <view class="table-cell price-cell">
                <text class="loading-text">--</text>
              </view>
              <view class="table-cell price-cell">
                <text class="loading-text">--</text>
              </view>
              <view class="table-cell price-cell">
                <text class="loading-text">--</text>
              </view>
              <view class="table-cell price-cell">
                <text class="loading-text">--</text>
              </view>
              <view class="table-cell indicator-cell">
                <text class="loading-text">--</text>
              </view>
              <view class="table-cell indicator-cell">
                <text class="loading-text">--</text>
              </view>
              <view class="table-cell indicator-cell">
                <text class="loading-text">--</text>
              </view>
              <view class="table-cell indicator-cell">
                <text class="loading-text">--</text>
              </view>
            </view>
          </view>

          <!-- 无数据状态 -->
          <view v-else-if="historyData.length === 0" class="no-data-row">
            <view class="no-data-content">
              <text class="no-data-text">暂无历史数据</text>
            </view>
          </view>

          <!-- 数据行 -->
          <view v-else class="data-container">
            <view
                class="table-row"
                :class="{ 'row-alternate': index % 2 === 1 }"
                v-for="(item, index) in historyData"
                :key="index">
              <view class="table-cell date-cell">
                <text class="cell-text">{{ formatDate(item.trade_date) }}</text>
              </view>
              <view class="table-cell price-cell">
                <text class="cell-text">{{ item.open }}</text>
              </view>
              <view class="table-cell price-cell">
                <text class="cell-text">{{ item.close }}</text>
              </view>
              <view class="table-cell price-cell">
                <text class="cell-text" :class="item.change_amount >= 0 ? 'text-up' : 'text-down'">
                  {{ formatChange(item.change_amount, item.change_percent) }}
                </text>
              </view>
              <view class="table-cell price-cell">
                <text class="cell-text">{{ item.high }}</text>
              </view>
              <view class="table-cell price-cell">
                <text class="cell-text">{{ item.low }}</text>
              </view>
              <view class="table-cell indicator-cell">
                <text class="cell-text">{{ formatIndicator(item.ma20) }}</text>
              </view>
              <view class="table-cell indicator-cell">
                <text class="cell-text">{{ formatIndicator(item.ma60) }}</text>
              </view>
              <view class="table-cell indicator-cell">
                <text class="cell-text">{{ formatIndicator(item.rsi6) }}</text>
              </view>
              <view class="table-cell indicator-cell">
                <text class="cell-text">{{ formatIndicator(item.rsi12) }}</text>
              </view>
            </view>
          </view>
        </scroll-view>
      </view>
    </scroll-view>
  </view>
</template>

<script>
// 修复导入问题
import api from '@/util/api.js';

export default {
  data() {
    return {
      stockId: '',
      name: '',
      historyData: [],
      loading: true
    };
  },

  onLoad(options) {
    console.log('onLoad options:', options);
    this.stockId = options.id || '';
    this.name = options.name || '股票';

    uni.setNavigationBarTitle({
      title: `${this.name} - 历史行情`
    });

    this.fetchHistory();
  },

  methods: {
    async fetchHistory() {
      this.loading = true;
      uni.showLoading({ title: '加载中...' });

      try {
        console.log('Fetching history for stockId:', this.stockId);

        const data = await api.getStockHistory(this.stockId);

        if (Array.isArray(data)) {
          this.historyData = data;
          console.log('History data fetched:', this.historyData.length, 'records');
        } else {
          console.warn('API返回非数组数据:', data);
          this.historyData = [];
        }
      } catch (error) {
        console.error('获取历史数据失败:', error);
        uni.showToast({
          title: '加载失败，请重试',
          icon: 'error',
          duration: 2000
        });
        this.historyData = [];
      } finally {
        this.loading = false;
        uni.hideLoading();
      }
    },

    formatDate(date) {
      if (!date) return '-';
      if (typeof date === 'string') {
        return date.length >= 10 ? date.substring(0, 10) : date;
      }
      return '-';
    },

    formatPrice(value) {
      if (typeof value === 'number' && !isNaN(value)) {
        return value.toFixed(2);
      }
      return '-';
    },

    formatChange(amount, percent) {
      if (typeof amount === 'number' && !isNaN(amount) &&
          typeof percent === 'number' && !isNaN(percent)) {
        const amountStr = amount;
        const percentStr = amount >= 0 ? `+${percent.toFixed(2)}%` : `-${percent.toFixed(2)}%`;
        return `${amountStr} (${percentStr})`;
      }
      return '-';
    },

    formatIndicator(value) {
      if (typeof value === 'number' && !isNaN(value) && value > 0) {
        return value.toFixed(2);
      }
      return '-';
    }
  }
};
</script>

<style>
.history-page {
  background-color: #1a1a2e;
  height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 横向滚动容器 */
.horizontal-scroll {
  width: 100%;
  height: 100%;
  white-space: nowrap;
}

.table-content {
  display: inline-block;
  min-width: 100%;
  width: 1400rpx; /* 固定宽度确保可以横向滚动 */
  height: 100%;
  vertical-align: top;
  white-space: normal;
}

/* 表头 */
.table-header {
  display: flex;
  background: linear-gradient(180deg, #3b3b5b 0%, #2c2c4a 100%);
  border-bottom: 2rpx solid #3a3a5a;
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20rpx 8rpx;
  font-size: 26rpx;
  font-weight: 600;
  color: #e0e0e0;
  border-right: 1rpx solid #3a3a5a;
  box-sizing: border-box;
  flex-shrink: 0;
}

/* 数据区域 */
.table-body {
  height: calc(100% - 80rpx);
  width: 100%;
}

.table-row {
  display: flex;
  background-color: #2a2a40;
  border-bottom: 1rpx solid #3a3a5a;
}

.row-alternate {
  background-color: #25253a;
}

.table-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16rpx 8rpx;
  border-right: 1rpx solid #3a3a5a;
  box-sizing: border-box;
  flex-shrink: 0;
}

.cell-text {
  font-size: 24rpx;
  color: #d0d0d0;
  text-align: center;
  word-break: break-all;
}

/* 列宽定义 */
.date-cell {
  width: 180rpx;
}

.price-cell {
  width: 140rpx;
}

.indicator-cell {
  width: 120rpx;
}

/* 涨跌颜色 */
.text-up {
  color: #ff6b6b !important;
}

.text-down {
  color: #4ecdc4 !important;
}

/* 无数据状态 */
.no-data-row {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 300rpx;
  width: 100%;
}

.no-data-content {
  text-align: center;
}

.no-data-text {
  font-size: 28rpx;
  color: #88889b;
}

/* 加载状态 */
.loading-container {
  width: 100%;
}

.loading-row {
  background-color: #2a2a40;
  opacity: 0.6;
}

.loading-text {
  color: #88889b !important;
  font-size: 22rpx !important;
}

/* 悬停效果 */
.table-row:active {
  background-color: #2e2e4e;
}

.row-alternate:active {
  background-color: #2a2a4e;
}
</style>
