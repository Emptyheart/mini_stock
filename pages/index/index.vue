<template>
    <view class="index-page">
      <view class="search-bar">
        <input class="search-input" v-model="searchText" placeholder="输入股票代码或名称" @confirm="searchAndNavigate" />
        <text class="search-icon" @tap="searchAndNavigate">🔍</text>
      </view>

      <!-- 头部概览 -->
      <view class="header-overview">
        <view class="market-summary card">
          <view class="summary-title">今日市场</view>
          <view class="market-indices">
            <view class="index-item" v-for="index in marketIndices" :key="index.code">
              <view class="index-name">{{ index.name }}</view>
              <view class="index-price" :class="index.change >= 0 ? 'text-danger' : 'text-success'">
                {{ index.price }}
                <text class="index-price-change" >{{ index.change }}</text>
              </view>
              <view class="index-change" :class="index.change >= 0 ? 'text-danger' : 'text-success'">
                {{ index.change >= 0 ? '+' : '' }}{{ index.change_percent }}%
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 功能入口 -->
      <view class="function-grid">
        <view class="grid-item card" @tap="redirectToPage('/pages/strategy/strategy')">
          <view class="grid-icon">📊</view>
          <view class="grid-title">策略管理</view>
          <view class="grid-desc">创建和管理投资策略</view>
        </view>
        <view class="grid-item card" @tap="goToPage('/pages/backtest/backtest')">
          <view class="grid-icon">📈</view>
          <view class="grid-title">回测分析</view>
          <view class="grid-desc">验证策略历史表现</view>
        </view>
        <view class="grid-item card" @tap="goToPage('/pages/portfolio/portfolio')">
          <view class="grid-icon">💼</view>
          <view class="grid-title">投资组合</view>
          <view class="grid-desc">管理持仓和收益</view>
        </view>
        <view class="grid-item card" @tap="goToPage('/pages/follow/follow')">
          <view class="grid-icon">📱</view>
          <view class="grid-title">实时行情</view>
          <view class="grid-desc">查看股票实时数据</view>
        </view>
      </view>

      <!-- 最近策略 -->
      <view class="recent-strategies card">
        <view class="section-header">
          <text class="section-title">最近策略</text>
          <text class="more-btn" @tap="goToPage('/pages/strategy/strategy')">查看全部 ></text>
        </view>
        <view class="strategy-list">
          <view class="strategy-item" v-for="strategy in recentStrategies" :key="strategy.id">
            <view class="strategy-info">
              <view class="strategy-name">{{ strategy.name }}</view>
              <view class="strategy-desc">{{ strategy.description }}</view>
            </view>
            <view class="strategy-performance">
              <view class="return-rate" :class="strategy.returnRate >= 0 ? 'text-success' : 'text-danger'">
                {{ strategy.returnRate >= 0 ? '+' : '' }}{{ strategy.returnRate }}%
              </view>
              <view class="trade-count">{{ strategy.tradeCount }}笔交易</view>
            </view>
          </view>
        </view>
      </view>

      <!-- 市场热点 -->
      <view class="market-hotspots card">
        <view class="section-header">
          <text class="section-title">市场热点</text>
        </view>
        <view class="hotspot-tags">
          <text class="hotspot-tag" v-for="tag in hotspotTags" :key="tag">{{ tag }}</text>
        </view>
      </view>
    </view>
  </template>

  <script>
    import api from '../../util/api.js';
    export default {
      data() { return { marketIndices: [], recentStrategies: [], hotspotTags: [], searchText:"" }; },
      onLoad() { this.loadPageData(); },
      onPullDownRefresh() { this.refreshData(); console.log(1234);},
      methods: {
        async loadPageData() {
          uni.showLoading({ title: '加载中...' });
          try {
            console.log(123);
            this.marketIndices = await api.getMarketIndices();
            this.recentStrategies = await api.getRecentStrategies();
            this.hotspotTags = await api.getMarketHotspots();
          } catch (error) { console.error('加载首页数据失败', error); console.log(12345);}
          finally { uni.hideLoading(); }
        },
        refreshData() {
          this.loadPageData().then(() => {
            uni.stopPullDownRefresh();
            uni.showToast({ title: '数据已更新' });
          });
        },
        goToPage(url) {
          console.log('跳转到:', url);
          uni.switchTab({
            url,
            fail(err) {
              console.error('跳转失败:', err);
              uni.showToast({ title: '跳转失败', icon: 'none' });
            }
          });
        },
        redirectToPage(url){
          uni.redirectTo({
            url,
            fail(err) {
              console.error('跳转失败:', err);
              uni.showToast({ title: '跳转失败', icon: 'none' });
            }
          });
        },
        async searchAndNavigate() {
          const res = await api.searchStocks(this.searchText)
          if (res.length === 0) {
            uni.showToast({ title: '未找到相关股票', icon: 'none' });
          }else{
            uni.redirectTo({
              url: '/pages/search/search?keyword='+this.searchText,
            });
          }
        }
      }
    }
  </script>

  <style lang="scss" scoped>
  .index-page {
    padding: 20rpx;
  }

  .search-bar {
    display: flex;
    justify-content: space-between;
    background-color: #2c3e50;
    border-radius: 10rpx;
    padding: 15rpx 30rpx;
    align-items: center;
    margin-bottom: 30rpx;
    .search-icon { margin-right: 15rpx; }
    .search-placeholder { color: #8a8a8a; font-size: 26rpx; }
  }
  .search-input{
    width: 90%;
  }

  .header-overview {
    margin-bottom: 30rpx;
  }

  .market-summary {
    padding: 30rpx;

    .summary-title {
      font-size: 32rpx;
      font-weight: bold;
      margin-bottom: 20rpx;
    }

    .market-indices {
      display: flex;
      justify-content: space-between;

      .index-item {
        text-align: center;

        .index-name {
          font-size: 24rpx;
          color: #8a8a8a;
          margin-bottom: 8rpx;
        }

        .index-price {
          font-size: 28rpx;
          font-weight: bold;
          margin-bottom: 5rpx;

          .index-price-change{
            font-size: 18rpx;
            font-weight: normal;
            margin-left: 10rpx;
          }
        }

        .index-change {
          font-size: 24rpx;
          font-weight: bold;
        }
      }
    }
  }

  .function-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20rpx;
    margin-bottom: 30rpx;

    .grid-item {
      padding: 30rpx;
      text-align: center;
      transition: transform 0.2s;

      &:active {
        transform: scale(0.95);
      }

      .grid-icon {
        font-size: 60rpx;
        margin-bottom: 15rpx;
      }

      .grid-title {
        font-size: 28rpx;
        font-weight: bold;
        margin-bottom: 10rpx;
      }

      .grid-desc {
        font-size: 22rpx;
        color: #8a8a8a;
      }
    }
  }

  .recent-strategies, .market-hotspots {
    padding: 30rpx;
    margin-bottom: 30rpx;
  }

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20rpx;

    .section-title {
      font-size: 32rpx;
      font-weight: bold;
    }

    .more-btn {
      font-size: 24rpx;
      color: #00d4aa;
    }
  }

  .strategy-list {
    .strategy-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20rpx 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);

      &:last-child {
        border-bottom: none;
      }

      .strategy-info {
        flex: 1;

        .strategy-name {
          font-size: 28rpx;
          font-weight: bold;
          margin-bottom: 5rpx;
        }

        .strategy-desc {
          font-size: 22rpx;
          color: #8a8a8a;
        }
      }

      .strategy-performance {
        text-align: right;

        .return-rate {
          font-size: 28rpx;
          font-weight: bold;
          margin-bottom: 5rpx;
        }

        .trade-count {
          font-size: 22rpx;
          color: #8a8a8a;
        }
      }
    }
  }

  .hotspot-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 15rpx;

    .hotspot-tag {
      background: linear-gradient(45deg, #667eea, #764ba2);
      color: white;
      padding: 10rpx 20rpx;
      border-radius: 30rpx;
      font-size: 22rpx;
    }
  }
  </style>
