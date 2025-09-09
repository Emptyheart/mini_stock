<template>
  <view class="watchlist-page">
    <!-- 头部搜索区域 - 压缩版 -->
    <view class="search-header">
      <view class="search-container">
        <view class="search-input-wrapper">
          <input
              class="search-input"
              v-model="searchKeyword"
              placeholder="输入股票代码或名称"
              @input="onSearchInput"
              @confirm="searchStock"
          />
          <view class="search-btn" @tap="searchStock">
            <text class="search-icon">🔍</text>
          </view>
        </view>
      </view>

      <!-- 搜索结果列表 -->
      <view class="search-results" v-if="showSearchResults && searchResults.length > 0">
        <view
            class="search-result-item"
            v-for="stock in searchResults"
            :key="stock.id"
            @tap="toggleFollow(stock)"
        >
          <view class="stock-info">
            <view class="stock-basic">
              <text class="stock-code">{{ stock.code }}</text>
              <text class="stock-name">{{ stock.name }}</text>
            </view>
            <view class="stock-price">
              <text class="current-price">¥{{ stock.current_price }}</text>
              <text class="price-change" :class="stock.price_change >= 0 ? 'text-danger' : 'text-success'">
                {{ formatReturn(stock.price_change_percent) }}%
              </text>
            </view>
          </view>
          <view class="follow-btn" :class="isFollowed(stock.id) ? 'followed' : ''">
            <text class="follow-text">{{ isFollowed(stock.id) ? '已关注' : '关注' }}</text>
          </view>
        </view>
      </view>

      <!-- 搜索空状态 -->
      <view class="search-empty" v-if="showSearchResults && searchResults.length === 0 && searchKeyword">
        <view class="empty-icon">🔍</view>
        <text class="empty-text">未找到相关股票</text>
        <text class="empty-desc">请尝试输入完整的股票代码或名称</text>
      </view>
    </view>

    <!-- 关注概览 - 极简版 -->
    <view class="stats-compact" v-if="followedStocks.length > 0">
      <view class="stats-row">
        <text class="stats-label">关注 {{ followedStocks.length }}</text>
        <text class="stats-item rise">涨 {{ risingCount }}</text>
        <text class="stats-item fall">跌 {{ fallingCount }}</text>
        <text class="stats-item flat">平 {{ flatCount }}</text>
        <view class="refresh-btn" @tap="refreshData">
          <text class="refresh-icon">↻</text>
        </view>
      </view>
    </view>

    <!-- 排序控制 - 增加正序/倒序 -->
    <view class="sort-control" v-if="followedStocks.length > 0">
      <text class="sort-label">排序:</text>
      <view
          class="sort-option"
          :class="{ active: currentSort.value === 'change_percent' }"
          @tap="changeSortType(0)"
      >
        <text class="sort-text">涨跌</text>
      </view>
      <view
          class="sort-option"
          :class="{ active: currentSort.value === 'price' }"
          @tap="changeSortType(1)"
      >
        <text class="sort-text">价格</text>
      </view>
      <view
          class="sort-option"
          :class="{ active: currentSort.value === 'code' }"
          @tap="changeSortType(2)"
      >
        <text class="sort-text">代码</text>
      </view>
      <view
          class="sort-option"
          :class="{ active: currentSort.value === 'follow_time' }"
          @tap="changeSortType(3)"
      >
        <text class="sort-text">时间</text>
      </view>

      <!-- 排序方向切换 -->
      <view class="sort-order" @tap="toggleSortOrder">
        <text class="order-icon">{{ sortAsc ? '↑' : '↓' }}</text>
        <text class="order-text">{{ sortAsc ? '升序' : '降序' }}</text>
      </view>
    </view>

    <!-- 表格头部 -->
    <view class="table-header" v-if="sortedStocks.length > 0">
      <view class="header-cell code">代码/名称</view>
      <view class="header-cell price">现价</view>
      <view class="header-cell change">涨跌</view>
      <view class="header-cell change-percent">涨跌幅</view>
      <view class="header-cell volume">成交量</view>
      <view class="header-cell actions">操作</view>
    </view>

    <!-- 股票表格列表 - 修改后的左滑删除功能 -->
    <view class="stock-table" v-if="sortedStocks.length > 0">
      <view
          class="table-row-wrapper"
          v-for="stock in sortedStocks"
          :key="stock.stock_info_id"
          @touchstart="handleTouchStart($event, stock)"
          @touchmove="handleTouchMove($event, stock)"
          @touchend="handleTouchEnd(stock)"
      >
        <!-- 股票行容器 -->
        <view class="stock-row-container">
          <!-- 主要股票信息行 - 现在可以左右滑动 -->
          <view
              class="table-row"
              :style="{ transform: `translateX(${stock.slideX || 0}rpx)` }"
          >
            <!-- 代码/名称 -->
            <view class="table-cell code">
              <view class="stock-info-cell">
                <text class="stock-name">{{ stock.stock_name }}</text>
                <text class="stock-code">{{ stock.stock_code }}</text>
              </view>
            </view>

            <!-- 现价 -->
            <view class="table-cell price">
              <text class="price-value">{{ stock.current_price }}</text>
            </view>

            <!-- 涨跌额 -->
            <view class="table-cell change">
              <text class="change-value" :class="stock.price_change >= 0 ? 'text-danger' : 'text-success'">
                {{ stock.price_change }}
              </text>
            </view>

            <!-- 涨跌幅 -->
            <view class="table-cell change-percent">
              <text class="percent-value" :class="stock.price_change >= 0 ? 'text-danger' : 'text-success'">
                {{ formatReturn(stock.price_change_percent) }}%
              </text>
            </view>

            <!-- 成交量 -->
            <view class="table-cell volume">
              <text class="volume-value">{{ formatVolume(stock.volume) }}</text>
            </view>

            <!-- 操作按钮 - 改为行情按钮 -->
            <view class="table-cell actions">
              <view class="action-btns">
                <view class="btn-detail" @tap.stop="viewStockDetail(stock)">行情</view>
              </view>
            </view>
          </view>

          <!-- 右侧删除按钮 - 现在默认显示在右侧 -->
          <view
              class="delete-actions"
              :style="{ transform: `translateX(${stock.slideX || 0}rpx)` }"
          >
            <view class="btn-unfollow" @tap.stop="unfollowStock(stock)">
              <text class="unfollow-text">取消关注</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-if="followedStocks.length === 0">
      <view class="empty-icon">⭐</view>
      <text class="empty-text">还没有关注任何股票</text>
      <text class="empty-desc">搜索并关注您感兴趣的股票</text>
      <button class="empty-action-btn" @tap="focusSearchInput">
        <text class="btn-text">开始搜索</text>
      </button>
    </view>

    <!-- 热门股票推荐 - 极简版 -->
    <view class="recommend-compact" v-if="hotStocks.length > 0">
      <view class="recommend-header">
        <text class="recommend-title">热门推荐</text>
        <view class="more-btn" @tap="viewMoreHotStocks">
          <text class="more-text">更多→</text>
        </view>
      </view>

      <scroll-view class="hot-list" scroll-x>
        <view class="hot-items">
          <view
              class="hot-item"
              v-for="stock in hotStocks"
              :key="stock.id"
              @tap="toggleFollow(stock)"
          >
            <text class="hot-code">{{ stock.code }}</text>
            <text class="hot-change" :class="stock.price_change >= 0 ? 'text-danger' : 'text-success'">
              {{ formatReturn(stock.price_change_percent) }}%
            </text>
            <view class="hot-follow" :class="isFollowed(stock.id) ? 'followed' : ''">
              {{ isFollowed(stock.id) ? '★' : '☆' }}
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 取消关注确认弹窗 -->
    <view class="modal-overlay" v-if="showUnfollowModal" @tap="closeUnfollowModal">
      <view class="unfollow-modal" @tap.stop="">
        <view class="modal-header">
          <text class="modal-title">取消关注</text>
        </view>

        <view class="modal-content">
          <view class="stock-to-unfollow" v-if="stockToUnfollow">
            <text class="unfollow-text">确定要取消关注</text>
            <text class="stock-highlight">{{ stockToUnfollow.stock_code }} {{ stockToUnfollow.stock_name }}</text>
            <text class="unfollow-text">吗？</text>
          </view>
        </view>

        <view class="modal-footer">
          <button class="btn-cancel" @tap="closeUnfollowModal">取消</button>
          <button class="btn-confirm" @tap="confirmUnfollow">确认取消</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import api from '../../util/api.js';

export default {
  data() {
    return {
      searchKeyword: '',           // 搜索关键词
      searchResults: [],           // 搜索结果
      showSearchResults: false,    // 是否显示搜索结果
      followedStocks: [],          // 关注的股票列表
      hotStocks: [],              // 热门股票推荐
      searchTimer: null,          // 搜索防抖定时器

      // 排序相关
      sortIndex: 0,
      sortAsc: false,             // 排序方向：true为升序，false为降序
      sortOptions: [
        { name: '按涨跌幅', value: 'change_percent' },
        { name: '按价格', value: 'price' },
        { name: '按代码', value: 'code' },
        { name: '按关注时间', value: 'follow_time' }
      ],

      // 取消关注弹窗
      showUnfollowModal: false,
      stockToUnfollow: null,

      // 滑动删除相关 - 修改滑动距离为负值，表示向左滑动的最大距离
      slideDistance: -120,        // 向左滑动的最大距离（负值）
      touchStartX: 0,             // 触摸开始X坐标
      touchStartTime: 0,          // 触摸开始时间
    }
  },

  computed: {
    currentSort() {
      return this.sortOptions[this.sortIndex] || this.sortOptions[0];
    },

    // 统计数据
    risingCount() {
      return this.followedStocks.filter(stock => stock.price_change > 0).length;
    },

    fallingCount() {
      return this.followedStocks.filter(stock => stock.price_change < 0).length;
    },

    flatCount() {
      return this.followedStocks.filter(stock => stock.price_change === 0).length;
    },

    // 排序后的股票列表
    sortedStocks() {
      const stocks = [...this.followedStocks];
      const sortType = this.currentSort.value;

      return stocks.sort((a, b) => {
        let result = 0;

        switch (sortType) {
          case 'change_percent':
            result = (b.price_change_percent || 0) - (a.price_change_percent || 0);
            break;
          case 'price':
            result = (b.current_price || 0) - (a.current_price || 0);
            break;
          case 'code':
            result = (a.stock_code || '').localeCompare(b.stock_code || '');
            break;
          case 'follow_time':
            result = new Date(b.follow_time || 0) - new Date(a.follow_time || 0);
            break;
          default:
            result = 0;
        }

        // 根据排序方向调整结果
        return this.sortAsc ? -result : result;
      });
    }
  },

  onShow() {
    this.fetchFollowedStocks();
    this.fetchHotStocks();
  },

  onLoad() {
    this.fetchFollowedStocks();
    this.fetchHotStocks();
  },

  methods: {
    // 获取关注的股票列表
    async fetchFollowedStocks() {
      try {
        uni.showLoading({ title: '加载中...' });
        const res = await api.getFollowedStocks();
        console.log('获取到的关注股票数据:', res);
        // 为每个股票项添加滑动状态
        this.followedStocks = (res || []).map(stock => ({
          ...stock,
          slideX: 0  // 初始滑动位置
        }));
      } catch (error) {
        console.error('获取关注股票失败:', error);
        uni.showToast({
          title: '加载失败',
          icon: 'none'
        });
      } finally {
        uni.hideLoading();
      }
    },

    // 获取热门股票
    async fetchHotStocks() {
      try {
        const res = await api.getHotStocks();
        this.hotStocks = res ? res.slice(0, 6) : [];
      } catch (error) {
        console.error('获取热门股票失败:', error);
      }
    },

    // 搜索输入处理
    onSearchInput(e) {
      const keyword = e.detail.value.trim();
      this.searchKeyword = keyword;

      // 清除之前的定时器
      if (this.searchTimer) {
        clearTimeout(this.searchTimer);
      }

      if (!keyword) {
        this.showSearchResults = false;
        this.searchResults = [];
        return;
      }

      // 防抖搜索
      this.searchTimer = setTimeout(() => {
        this.searchStock();
      }, 500);
    },

    // 搜索股票
    async searchStock() {
      if (!this.searchKeyword.trim()) {
        this.showSearchResults = false;
        return;
      }

      try {
        uni.showLoading({ title: '搜索中...' });
        const res = await api.searchStocks(this.searchKeyword);
        this.searchResults = res || [];
        this.showSearchResults = true;
      } catch (error) {
        console.error('搜索股票失败:', error);
        uni.showToast({
          title: '搜索失败',
          icon: 'none'
        });
      } finally {
        uni.hideLoading();
      }
    },

    // 切换关注状态
    async toggleFollow(stock) {
      const isCurrentlyFollowed = this.isFollowed(stock.id);

      try {
        if (isCurrentlyFollowed) {
          await api.unfollowStock(stock.id);
          // 从关注列表中移除
          this.followedStocks = this.followedStocks.filter(s => s.stock_info_id !== stock.id);
          uni.showToast({
            title: '取消关注成功',
            icon: 'success'
          });
        } else {
          await api.followStock(stock.id);
          // 添加到关注列表
          const newStock = {
            stock_info_id: stock.id,
            stock_code: stock.code,
            stock_name: stock.name,
            current_price: stock.current_price,
            price_change: stock.price_change,
            price_change_percent: stock.price_change_percent,
            volume: stock.volume,
            market_cap: stock.market_cap,
            follow_time: new Date().toISOString(),
            slideX: 0  // 添加滑动状态
          };
          this.followedStocks.unshift(newStock);
          uni.showToast({
            title: '关注成功',
            icon: 'success'
          });
        }
      } catch (error) {
        console.error('切换关注状态失败:', error);
        uni.showToast({
          title: error.message || '操作失败',
          icon: 'none'
        });
      }
    },

    // 检查是否已关注
    isFollowed(stockId) {
      return this.followedStocks.some(stock => stock.stock_info_id === stockId);
    },

    // 处理触摸开始事件
    handleTouchStart(e, stock) {
      this.touchStartX = e.touches[0].clientX;
      this.touchStartTime = Date.now();
      // 重置其他股票的滑动状态
      this.followedStocks.forEach(item => {
        if (item.stock_info_id !== stock.stock_info_id) {
          item.slideX = 0;
        }
      });
    },

    // 处理触摸移动事件 - 修改滑动逻辑
    handleTouchMove(e, stock) {
      const currentX = e.touches[0].clientX;
      const deltaX = currentX - this.touchStartX;

      // 向左滑动时，slideX变为负值
      if (deltaX < 0) {
        const slideX = Math.max(deltaX, this.slideDistance);
        stock.slideX = slideX;
      } else if (deltaX > 0 && stock.slideX < 0) {
        // 向右滑动时恢复
        const slideX = Math.min(stock.slideX + deltaX, 0);
        stock.slideX = slideX;
      }
    },

    // 处理触摸结束事件 - 修改自动贴合逻辑
    handleTouchEnd(stock) {
      const touchEndTime = Date.now();
      const touchDuration = touchEndTime - this.touchStartTime;

      // 如果是快速点击（小于150ms），不处理滑动
      if (touchDuration < 150) {
        return;
      }

      // 自动贴合逻辑
      setTimeout(() => {
        if (stock.slideX < this.slideDistance / 2) {
          // 滑动超过一半，保持显示删除按钮
          stock.slideX = this.slideDistance;
        } else {
          // 滑动不足一半，恢复原位
          stock.slideX = 0;
        }
      }, 50);
    },

    // 重置所有滑动状态
    resetAllSlides() {
      this.followedStocks.forEach(stock => {
        stock.slideX = 0;
      });
    },

    // 取消关注股票
    unfollowStock(stock) {
      this.resetAllSlides(); // 重置滑动状态
      this.stockToUnfollow = stock;
      this.showUnfollowModal = true;
    },

    // 关闭取消关注弹窗
    closeUnfollowModal() {
      this.showUnfollowModal = false;
      this.stockToUnfollow = null;
    },

    // 确认取消关注
    async confirmUnfollow() {
      if (!this.stockToUnfollow) return;

      try {
        await api.unfollowStock(this.stockToUnfollow.stock_info_id);
        this.followedStocks = this.followedStocks.filter(
            stock => stock.stock_info_id !== this.stockToUnfollow.stock_info_id
        );

        uni.showToast({
          title: '取消关注成功',
          icon: 'success'
        });

        this.closeUnfollowModal();
      } catch (error) {
        console.error('取消关注失败:', error);
        uni.showToast({
          title: error.message || '取消失败',
          icon: 'none'
        });
      }
    },

    // 查看股票详情
    viewStockDetail(stock) {
      this.resetAllSlides(); // 重置滑动状态
      uni.navigateTo({
        url: `/pages/stockDetail/stockDetail?id=${stock.stock_info_id}`
      });
    },

    // 改变排序方式
    changeSortType(index) {
      if (this.sortIndex === index) {
        // 如果点击的是当前排序方式，则切换升序/降序
        this.toggleSortOrder();
      } else {
        // 切换到新的排序方式
        this.sortIndex = index;
        // 根据排序类型设置默认顺序
        if (index === 2) { // 代码排序默认升序
          this.sortAsc = true;
        } else {
          this.sortAsc = false; // 其他排序默认降序
        }
      }
      this.resetAllSlides(); // 重置滑动状态
    },

    // 切换排序方向
    toggleSortOrder() {
      this.sortAsc = !this.sortAsc;
      this.resetAllSlides(); // 重置滑动状态
    },

    // 刷新数据
    async refreshData() {
      this.resetAllSlides(); // 重置滑动状态
      await Promise.all([
        this.fetchFollowedStocks(),
        this.fetchHotStocks()
      ]);
      uni.showToast({
        title: '刷新成功',
        icon: 'success'
      });
    },

    // 聚焦搜索框
    focusSearchInput() {
      this.searchKeyword = '';
      this.showSearchResults = false;
    },

    // 查看更多热门股票
    viewMoreHotStocks() {
      uni.navigateTo({
        url: '/pages/stock/hot'
      });
    },

    // 格式化数字
    formatNumber(value) {
      if (value === undefined || value === null || isNaN(value)) return '0.00';
      return parseFloat(value).toLocaleString('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    },

    // 格式化收益率
    formatReturn(value) {
      if (value === undefined || value === null || isNaN(value)) return '0.00';
      const num = parseFloat(value);
      return (num >= 0 ? '+' : '') + num.toFixed(2);
    },

    // 格式化成交量
    formatVolume(volume) {
      if (!volume || volume === 0) return '0';
      if (volume >= 100000000) {
        return (volume / 100000000).toFixed(1) + '亿';
      }
      if (volume >= 10000) {
        return (volume / 10000).toFixed(1) + '万';
      }
      return volume.toString();
    },

    // 格式化市值
    formatMarketCap(marketCap) {
      if (!marketCap || marketCap === 0) return '0';
      if (marketCap >= 100000000) {
        return (marketCap / 100000000).toFixed(1) + '亿';
      }
      if (marketCap >= 10000) {
        return (marketCap / 10000).toFixed(1) + '万';
      }
      return marketCap.toString();
    }
  }
}
</script>

<style lang="scss" scoped>
$primary-color: #00d4aa;
$success-color: #00d4aa;
$danger-color: #ff6b6b;
$warning-color: #ff9500;
$card-bg: rgba(255, 255, 255, 0.02);
$border-color: rgba(255, 255, 255, 0.1);
$text-primary: #ffffff;
$text-secondary: #8a8a8a;
$text-tertiary: #666666;

.watchlist-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%);
  padding: 10rpx;
}

// 搜索头部 - 极简版
.search-header {
  margin-bottom: 10rpx;
  position: relative;

  .search-container {
    .search-input-wrapper {
      display: flex;
      align-items: center;
      background: $card-bg;
      border: 1px solid $border-color;
      border-radius: 15rpx;
      backdrop-filter: blur(10rpx);
      height: 60rpx;

      .search-input {
        flex: 1;
        padding: 0 20rpx;
        font-size: 24rpx;
        color: $text-primary;
        background: transparent;
        border: none;
        height: 100%;

        &::placeholder {
          color: $text-tertiary;
        }
      }

      .search-btn {
        width: 60rpx;
        height: 60rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        background: $primary-color;
        border-radius: 0 15rpx 15rpx 0;

        .search-icon {
          font-size: 20rpx;
          color: white;
        }
      }
    }
  }

  // 搜索结果保持原样
  .search-results {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: $card-bg;
    border: 1px solid $border-color;
    border-radius: 10rpx;
    backdrop-filter: blur(20rpx);
    z-index: 100;
    max-height: 400rpx;
    overflow-y: auto;
    margin-top: 5rpx;

    .search-result-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15rpx 20rpx;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);

      &:last-child {
        border-bottom: none;
      }

      .stock-info {
        flex: 1;
        display: flex;
        justify-content: space-between;
        align-items: center;

        .stock-basic {
          .stock-name {
            font-size: 22rpx;
            font-weight: bold;
            color: $primary-color;
            margin-right: 10rpx;
          }

          .stock-code {
            font-size: 20rpx;
            color: $text-secondary;
          }
        }

        .stock-price {
          text-align: right;

          .current-price {
            font-size: 20rpx;
            font-weight: bold;
            color: $text-primary;
            display: block;
            margin-bottom: 2rpx;
          }

          .price-change {
            font-size: 18rpx;
            font-weight: 600;
          }
        }
      }

      .follow-btn {
        margin-left: 15rpx;
        padding: 6rpx 12rpx;
        background: rgba(0, 212, 170, 0.1);
        border: 1px solid $primary-color;
        border-radius: 8rpx;
        display: flex;
        align-items: center;
        justify-content: center;

        &.followed {
          background: $primary-color;
        }

        .follow-text {
          font-size: 20rpx;
          color: $primary-color;
        }

        &.followed .follow-text {
          color: white;
        }
      }
    }
  }

  .search-empty {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: $card-bg;
    border: 1px solid $border-color;
    border-radius: 10rpx;
    backdrop-filter: blur(20rpx);
    z-index: 100;
    margin-top: 5rpx;
    padding: 30rpx 20rpx;
    text-align: center;

    .empty-icon {
      font-size: 40rpx;
      margin-bottom: 10rpx;
    }

    .empty-text {
      font-size: 22rpx;
      color: $text-secondary;
      margin-bottom: 5rpx;
      display: block;
    }

    .empty-desc {
      font-size: 20rpx;
      color: $text-tertiary;
    }
  }
}

// 关注概览 - 极简版
.stats-compact {
  background: $card-bg;
  border-radius: 10rpx;
  border: 1px solid $border-color;
  backdrop-filter: blur(10rpx);
  margin-bottom: 10rpx;
  padding: 10rpx 15rpx;

  .stats-row {
    display: flex;
    align-items: center;
    gap: 20rpx;
    font-size: 20rpx;

    .stats-label {
      font-weight: bold;
      color: $primary-color;
    }

    .stats-item {
      font-weight: 500;

      &.rise {
        color: $danger-color;
      }

      &.fall {
        color: $success-color;
      }

      &.flat {
        color: $text-secondary;
      }
    }

    .refresh-btn {
      margin-left: auto;
      padding: 4rpx 8rpx;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 6rpx;
      display: flex;
      align-items: center;
      justify-content: center;

      .refresh-icon {
        font-size: 18rpx;
        color: $text-secondary;
      }
    }
  }
}

// 排序控制 - 增强版
.sort-control {
  display: flex;
  align-items: center;
  gap: 15rpx;
  background: $card-bg;
  border-radius: 10rpx;
  border: 1px solid $border-color;
  backdrop-filter: blur(10rpx);
  padding: 8rpx 15rpx;
  margin-bottom: 10rpx;

  .sort-label {
    font-size: 20rpx;
    color: $text-secondary;
  }

  .sort-option {
    padding: 4rpx 12rpx;
    background: rgba(255, 255, 255, 0.05);
    border-radius: 6rpx;
    border: 1px solid transparent;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 30rpx;

    &.active {
      background: rgba(0, 212, 170, 0.1);
      border-color: $primary-color;
    }

    .sort-text {
      font-size: 18rpx;
      color: $text-secondary;
      line-height: 1;
    }

    &.active .sort-text {
      color: $primary-color;
      font-weight: 600;
    }
  }

  .sort-order {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 4rpx;
    padding: 4rpx 8rpx;
    background: rgba(0, 212, 170, 0.1);
    border-radius: 6rpx;
    border: 1px solid rgba(0, 212, 170, 0.3);
    min-height: 30rpx;

    .order-icon {
      font-size: 16rpx;
      color: $primary-color;
      font-weight: bold;
      line-height: 1;
    }

    .order-text {
      font-size: 16rpx;
      color: $primary-color;
      font-weight: 500;
      line-height: 1;
    }
  }
}

// 表格头部
.table-header {
  display: flex;
  background: rgba(0, 212, 170, 0.1);
  border-radius: 8rpx;
  border: 1px solid rgba(0, 212, 170, 0.2);
  padding: 8rpx 5rpx;
  margin-bottom: 5rpx;

  .header-cell {
    font-size: 18rpx;
    font-weight: bold;
    color: $primary-color;
    text-align: center;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 1;

    &.code {
      flex: 2.5;
      text-align: left;
      justify-content: flex-start;
      padding-left: 10rpx;
    }

    &.price {
      flex: 1.5;
    }

    &.change {
      flex: 1.5;
    }

    &.change-percent {
      flex: 1.5;
    }

    &.volume {
      flex: 1.5;
    }

    &.actions {
      flex: 1.5;
    }
  }
}

// 修改后的左滑删除相关样式
.stock-table {
  .table-row-wrapper {
    margin-bottom: 4rpx;
    position: relative;
    overflow: hidden;
    border-radius: 8rpx;

    .stock-row-container {
      position: relative;
      width: 100%;
      height: 80rpx;
      display: flex;
      background: $card-bg;
      border: 1px solid $border-color;
      backdrop-filter: blur(10rpx);
    }

    .table-row {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      background: $card-bg;
      backdrop-filter: blur(10rpx);
      padding: 8rpx 5rpx;
      box-sizing: border-box;
      z-index: 2;
      transition: transform 0.3s ease;

      &:active {
        background: rgba(255, 255, 255, 0.05);
      }

      .table-cell {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100%;

        &.code {
          flex: 2.5;
          justify-content: flex-start;
          padding-left: 10rpx;

          .stock-info-cell {
            display: flex;
            flex-direction: column;
            justify-content: center;
            gap: 2rpx;

            .stock-code {
              font-size: 20rpx;
              font-weight: bold;
              color: $primary-color;
              line-height: 1.2;
            }

            .stock-name {
              font-size: 16rpx;
              color: $text-secondary;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
              max-width: 120rpx;
              line-height: 1.2;
            }
          }
        }

        &.price {
          flex: 1.5;

          .price-value {
            font-size: 20rpx;
            font-weight: bold;
            color: $text-primary;
            line-height: 1;
          }
        }

        &.change {
          flex: 1.5;

          .change-value {
            font-size: 18rpx;
            font-weight: 600;
            line-height: 1;
          }
        }

        &.change-percent {
          flex: 1.5;

          .percent-value {
            font-size: 18rpx;
            font-weight: bold;
            line-height: 1;
          }
        }

        &.volume {
          flex: 1.5;

          .volume-value {
            font-size: 16rpx;
            color: $text-secondary;
            line-height: 1;
          }
        }

        &.actions {
          flex: 1.5;

          .action-btns {
            display: flex;
            align-items: center;
            justify-content: center;

            .btn-detail {
              background: linear-gradient(135deg, $primary-color 0%, #00a88f 100%);
              color: white;
              padding: 8rpx 16rpx;
              border-radius: 8rpx;
              font-size: 18rpx;
              font-weight: bold;
              line-height: 1;
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 32rpx;
              box-shadow: 0 2rpx 8rpx rgba(0, 212, 170, 0.3);
            }
          }
        }
      }
    }

    // 修改删除按钮样式 - 现在默认显示在右侧
    .delete-actions {
      position: absolute;
      right: -120rpx; // 默认显示在右侧，距离边缘10rpx
      top: 0;
      height: 100%;
      width: 120rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1;
      transition: transform 0.3s ease;
      background: $card-bg;
      backdrop-filter: blur(10rpx);

      .btn-unfollow {
        width: 90rpx;
        height: 60rpx;
        background: linear-gradient(135deg, $danger-color 0%, #ff5252 100%);
        color: white;
        border-radius: 8rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2rpx 8rpx rgba(255, 107, 107, 0.3);

        .unfollow-text {
          font-size: 18rpx;
          font-weight: bold;
          color: white;
          line-height: 1;
        }
      }
    }
  }
}

// 空状态
.empty-state {
  text-align: center;
  padding: 60rpx 20rpx;
  background: $card-bg;
  border-radius: 15rpx;
  border: 1px solid $border-color;
  backdrop-filter: blur(10rpx);

  .empty-icon {
    font-size: 80rpx;
    margin-bottom: 20rpx;
    opacity: 0.6;
  }

  .empty-text {
    font-size: 26rpx;
    color: $text-secondary;
    margin-bottom: 10rpx;
    display: block;
  }

  .empty-desc {
    font-size: 22rpx;
    color: $text-tertiary;
    margin-bottom: 25rpx;
    display: block;
  }

  .empty-action-btn {
    background: linear-gradient(135deg, $primary-color 0%, #00a88f 100%);
    color: white;
    border: none;
    padding: 12rpx 30rpx;
    border-radius: 18rpx;
    font-size: 22rpx;
    font-weight: bold;
    box-shadow: 0 4rpx 15rpx rgba(0, 212, 170, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;

    .btn-text {
      color: white;
      line-height: 1;
    }
  }
}

// 热门推荐 - 极简版
.recommend-compact {
  background: $card-bg;
  border-radius: 10rpx;
  border: 1px solid $border-color;
  backdrop-filter: blur(10rpx);
  margin-top: 15rpx;

  .recommend-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10rpx 15rpx;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);

    .recommend-title {
      font-size: 22rpx;
      font-weight: bold;
      color: $primary-color;
    }

    .more-btn {
      padding: 4rpx 8rpx;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 6rpx;
      display: flex;
      align-items: center;
      justify-content: center;

      .more-text {
        font-size: 18rpx;
        color: $text-secondary;
        line-height: 1;
      }
    }
  }

  .hot-list {
    width: 100%;
    white-space: nowrap;

    .hot-items {
      display: inline-flex;
      gap: 8rpx;
      padding: 10rpx 15rpx;

      .hot-item {
        background: rgba(255, 255, 255, 0.02);
        border-radius: 8rpx;
        border: 1px solid rgba(255, 255, 255, 0.05);
        padding: 8rpx 12rpx;
        min-width: 100rpx;
        position: relative;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4rpx;

        .hot-code {
          font-size: 18rpx;
          font-weight: bold;
          color: $primary-color;
          line-height: 1.2;
        }

        .hot-change {
          font-size: 16rpx;
          font-weight: bold;
          line-height: 1.2;
        }

        .hot-follow {
          font-size: 16rpx;
          color: $text-secondary;
          line-height: 1;

          &.followed {
            color: $primary-color;
          }
        }
      }
    }
  }
}

// 颜色类
.text-success {
  color: $success-color;
}

.text-danger {
  color: $danger-color;
}

.text-warning {
  color: $warning-color;
}

.text-secondary {
  color: $text-secondary;
}

// 取消关注弹窗
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(5rpx);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 40rpx;
  box-sizing: border-box;

  .unfollow-modal {
    width: 100%;
    max-width: 450rpx;
    background: $card-bg;
    border-radius: 20rpx;
    border: 1px solid $border-color;
    backdrop-filter: blur(20rpx);
    overflow: hidden;

    .modal-header {
      padding: 25rpx;
      background: linear-gradient(135deg, rgba(255, 107, 107, 0.1) 0%, rgba(255, 107, 107, 0.05) 100%);
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);

      .modal-title {
        font-size: 28rpx;
        font-weight: bold;
        color: $danger-color;
        text-align: center;
        line-height: 1;
      }
    }

    .modal-content {
      padding: 30rpx 25rpx;
      text-align: center;

      .stock-to-unfollow {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 6rpx;

        .unfollow-text {
          font-size: 24rpx;
          color: $text-secondary;
          line-height: 1.2;
        }

        .stock-highlight {
          font-size: 24rpx;
          font-weight: bold;
          color: $primary-color;
          line-height: 1.2;
        }
      }
    }

    .modal-footer {
      display: flex;
      gap: 15rpx;
      padding: 25rpx;
      background: rgba(255, 255, 255, 0.02);

      .btn-cancel, .btn-confirm {
        flex: 1;
        padding: 20rpx;
        border-radius: 12rpx;
        font-size: 24rpx;
        font-weight: bold;
        text-align: center;
        display: flex;
        align-items: center;
        justify-content: center;
        line-height: 1;
      }

      .btn-cancel {
        background: rgba(255, 255, 255, 0.1);
        color: $text-secondary;
        border: 1px solid $border-color;
      }

      .btn-confirm {
        background: linear-gradient(135deg, $danger-color 0%, #ff5252 100%);
        color: white;
        border: none;
        box-shadow: 0 6rpx 20rpx rgba(255, 107, 107, 0.3);
      }
    }
  }
}
</style>
