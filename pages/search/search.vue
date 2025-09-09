<template>
  <view class="search-page">
    <view class="search-bar">
      <input
          class="search-input"
          v-model="keyword"
          placeholder="输入股票代码或名称"
          @confirm="searchAndNavigate"
          @input="onInput"
      />
      <text class="search-icon" @tap="searchStock">🔍</text>
    </view>

    <view class="stock-list-container">
      <view class="stock-card" v-for="item in results" :key="item.id" @tap="selectStock(item.id)">
        <view class="card-header">
          <text class="stock-code">{{ item.code }}</text>
          <text class="stock-name">{{ item.name }}</text>
          <view class="follow-action" @tap.stop="toggleFollow(item)">
            <text v-if="item.is_followed" class="followed-status">已关注</text>
            <button v-else class="follow-btn">添加关注</button>
          </view>
        </view>

        <view class="card-body">
          <view class="price-info">
            <text class="current-price" :class="item.price_change >= 0 ? 'text-danger' : 'text-success'">
              {{ item.current_price }}
            </text>
            <view class="change-info">
              <text class="change-amount" :class="item.price_change >= 0 ? 'text-danger' : 'text-success'">
                {{ item.price_change > 0 ? '+' : '' }}{{ item.price_change }}
              </text>
              <text class="change-percent" :class="item.price_change >= 0 ? 'text-danger' : 'text-success'">
                {{ item.price_change_percent > 0 ? '+' : '' }}{{ formatPercent(item.price_change_percent) }}%
              </text>
            </view>
          </view>

          <view class="other-info">
            <view class="info-item">
              <text class="label">今开</text>
              <text class="value">{{ item.open_price }}</text>
            </view>
            <view class="info-item">
              <text class="label">成交量</text>
              <text class="value">{{ formatVolume(item.volume) }}</text>
            </view>
          </view>
        </view>
      </view>

      <view v-if="results.length === 0 && !isLoading && hasSearched" class="no-results">
        <text>未找到相关股票</text>
      </view>

      <view v-if="isLoading" class="loading">
        <text>搜索中...</text>
      </view>
    </view>
  </view>
</template>

<script>
import api from '../../util/api.js';

export default {
  data() {
    return {
      keyword: '',
      results: [],
      isLoading: false,
      hasSearched: false,
    }
  },

  onLoad(options) {
    if (options.keyword) {
      this.keyword = decodeURIComponent(options.keyword);
      this.loadData();
    }
  },

  methods: {
    async loadData() {
      if (!this.keyword) {
        this.results = [];
        return;
      }
      await this.searchStock();
    },

    // 输入框输入事件
    onInput(e) {
      this.keyword = e.detail.value;
    },

    // 搜索股票
    async searchStock() {
      if (!this.keyword.trim()) {
        uni.showToast({ title: '请输入股票代码或名称', icon: 'none' });
        return;
      }

      this.isLoading = true;
      this.hasSearched = true;

      try {
        const res = await api.searchStocks(this.keyword);

        if (res && res.length > 0) {
          this.results = res.map(item => ({
            ...item,
            id: item.id,
            code: item.code,
            name: item.name,
            current_price: item.current_price,
            price_change: item.price_change,
            price_change_percent: item.price_change_percent,
            open_price: item.open_price,
            volume: item.volume
          }));
        } else {
          this.results = [];
          uni.showToast({ title: '未找到相关股票', icon: 'none' });
        }
      } catch (error) {
        console.error('搜索失败', error);
        uni.showToast({ title: '搜索失败，请重试', icon: 'none' });
        this.results = [];
      } finally {
        this.isLoading = false;
      }
    },

    // 搜索并跳转
    async searchAndNavigate() {
      if (!this.keyword.trim()) {
        uni.showToast({ title: '请输入股票代码或名称', icon: 'none' });
        return;
      }

      await this.searchStock();

      if (this.results.length === 1) {
        this.selectStock(this.results[0].id);
      }
    },

    // 关注股票
    async followStock(stock) {
      try {
        uni.showLoading({ title: '处理中...' });
        const res = await api.followedStock(stock.id);

        if (res && res.success) {
          uni.showToast({
            title: '关注成功',
            icon: 'success',
            duration: 1500
          });

          stock.is_followed = true
        }
      } catch (error) {
        console.error('关注股票失败', error);
        uni.showToast({
          title: error.message || '关注失败，请重试',
          icon: 'none',
          duration: 2000
        });
      } finally {
        uni.hideLoading();
      }
    },

    // 取消关注股票
    async unfollowStock(stock) {
      uni.showModal({
        title: '确认操作',
        content: '确定要取消关注这只股票吗？',
        success: async function (res) {
          if (!res.confirm) {
            return false;
          }
          uni.showLoading({ title: '处理中...' });

          const result = await api.unfollowedStock(stock.id);

          if (result && result.success) {
            uni.showToast({
              title: '取消关注成功',
              icon: 'success',
              duration: 1500
            });
            stock.is_followed = false
          } else {
            console.error('取消关注失败', error);
            uni.showToast({
              title: error.message || '取消关注失败，请重试',
              icon: 'none',
              duration: 2000
            });
          }
          uni.hideLoading();
        }
      });
    },

    // 切换关注状态
    async toggleFollow(item) {
      if (item.is_followed) {
        await this.unfollowStock(item);
      } else {
        await this.followStock(item);
      }
    },

    // 选择股票，跳转到详情页
    selectStock(id) {
      uni.navigateTo({
        url: `/pages/stockDetail/stockDetail?id=${id}`
      });
    },

    // 格式化价格
    formatPrice(price) {
      if (price === null || price === undefined) return '--';
      return parseFloat(price).toFixed(2);
    },

    // 格式化百分比
    formatPercent(percent) {
      if (percent === null || percent === undefined) return '--';
      return parseFloat(percent).toFixed(2);
    },

    // 格式化成交量
    formatVolume(volume) {
      if (!volume) return '--';

      if (volume >= 100000000) {
        return (volume / 100000000).toFixed(1) + '亿';
      } else if (volume >= 10000) {
        return (volume / 10000).toFixed(1) + '万';
      } else {
        return volume.toString();
      }
    }
  }
}
</script>

<style scoped lang="scss">
.search-page {
  padding: 20rpx;
  background-color: #1a2a3a;
  min-height: 100vh;
}

.search-bar {
  display: flex;
  justify-content: space-between;
  background-color: #2c3e50;
  border-radius: 10rpx;
  padding: 15rpx 30rpx;
  align-items: center;
  margin-bottom: 30rpx;

  .search-input {
    flex: 1;
    color: #ffffff;
    font-size: 28rpx;
    background: transparent;
    border: none;
    outline: none;
  }

  .search-icon {
    margin-left: 15rpx;
    font-size: 32rpx;
    color: #00d4aa;
    cursor: pointer;
  }
}

.stock-list-container {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.stock-card {
  background-color: #2c3e50;
  border-radius: 15rpx;
  padding: 25rpx 30rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.2);
  color: #ffffff;
  transition: all 0.3s ease;

  &:active {
    transform: scale(0.98);
    background-color: #34495e;
  }
}

.card-header {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
  border-bottom: 1rpx solid rgba(255, 255, 255, 0.1);
  padding-bottom: 15rpx;

  .stock-code {
    font-size: 32rpx;
    font-weight: bold;
    color: #00d4aa;
    margin-right: 15rpx;
  }

  .stock-name {
    font-size: 32rpx;
    font-weight: bold;
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .follow-action {
    margin-left: 20rpx;

    .followed-status {
      font-size: 24rpx;
      color: #00d4aa;
      white-space: nowrap;
      padding: 8rpx 20rpx;
      border: 1rpx solid #00d4aa;
      border-radius: 30rpx;
      background-color: rgba(0, 212, 170, 0.1);
    }

    .follow-btn {
      background-color: #00d4aa;
      color: white;
      font-size: 24rpx;
      padding: 8rpx 20rpx;
      line-height: 1;
      border-radius: 30rpx;
      height: auto;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0;
      border: none;
      transition: all 0.3s ease;

      &:active {
        background-color: #00b89a;
        transform: scale(0.95);
      }
    }
  }
}

.card-body {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.price-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  flex: 1;
}

.current-price {
  font-size: 64rpx;
  font-weight: bold;
  margin-bottom: 5rpx;
}

.change-info {
  display: flex;
  gap: 15rpx;
  font-size: 28rpx;
}

.change-amount, .change-percent {
  font-weight: bold;
}

.other-info {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15rpx 30rpx;
  flex: 1;
  padding-left: 30rpx;
  border-left: 1rpx solid rgba(255, 255, 255, 0.1);
}

.info-item {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.label {
  font-size: 24rpx;
  color: #8a8a8a;
}

.value {
  font-size: 28rpx;
  font-weight: bold;
}

.no-results, .loading {
  text-align: center;
  padding: 50rpx;
  color: #8a8a8a;
  font-size: 28rpx;
}

.loading {
  color: #00d4aa;
}

/* 颜色辅助类 */
.text-success { color: #00d4aa; }
.text-danger { color: #e74c3c; }
</style>
