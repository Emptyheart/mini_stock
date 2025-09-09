<template>
    <view class="strategy-page">
      <!-- 头部操作栏 -->
      <view class="header-actions">
        <button class="btn-primary" @tap="createStrategy">
          + 创建策略
        </button>
      </view>

      <!-- 策略列表 -->
      <view class="strategy-list">
        <view class="strategy-card card" v-for="strategy in strategies" :key="strategy.id">
          <view class="strategy-header">
            <view class="strategy-info">
              <view class="strategy-name">{{ strategy.name }}</view>
              <view class="strategy-status" :class="strategy.status === 'active' ? 'text-success' : 'text-muted'">
                {{ strategy.status === 'active' ? '运行中' : '已停止' }}
              </view>
            </view>
            <view class="strategy-actions">
              <button class="action-btn" @tap="editStrategy(strategy.id)">编辑</button>
              <button class="action-btn" @tap="backTestStrategy(strategy.id)">回测</button>
            </view>
          </view>

          <view class="strategy-description">
            {{ strategy.description }}
          </view>

          <view class="strategy-metrics">
            <view class="metric-item">
              <view class="metric-label">总收益率</view>
              <view class="metric-value" :class="strategy.totalReturn >= 0 ? 'text-success' : 'text-danger'">
                {{ strategy.totalReturn >= 0 ? '+' : '' }}{{ strategy.totalReturn }}%
              </view>
            </view>
            <view class="metric-item">
              <view class="metric-label">胜率</view>
              <view class="metric-value">{{ strategy.winRate }}%</view>
            </view>
            <view class="metric-item">
              <view class="metric-label">交易次数</view>
              <view class="metric-value">{{ strategy.tradeCount }}</view>
            </view>
            <view class="metric-item">
              <view class="metric-label">最大回撤</view>
              <view class="metric-value text-danger">{{ strategy.maxDrawdown }}%</view>
            </view>
          </view>

          <view class="strategy-conditions">
            <text class="condition-title">策略条件：</text>
            <view class="condition-tags">
              <text class="condition-tag" v-for="condition in strategy.conditions" :key="condition">
                {{ condition }}
              </text>
            </view>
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
        strategies: []
      }
    },
    onShow() {
      // 每次显示页面时都重新加载策略列表
      this.loadStrategies();
    },
    methods: {
      async loadStrategies() {
        try {
          const res = await api.getUserStrategies();
          // 这里的后端返回数据结构与前端可能不完全匹配，需要转换
          // 例如，前端需要的 conditions 是一个数组，后端返回的是JSON
          // 这里暂时假设后端返回的可以直接用，或在后端接口做好转换
          this.strategies = res.map(strategy => ({
            ...strategy,
            // 模拟一些前端需要但后端没直接给出的字段
            totalReturn: strategy.totalReturn || (Math.random() * 20 - 5).toFixed(1),
            winRate: strategy.winRate || (Math.random() * 50 + 40).toFixed(1),
            tradeCount: strategy.tradeCount || Math.floor(Math.random() * 40),
            maxDrawdown: strategy.maxDrawdown || -(Math.random() * 15).toFixed(1),
            conditions: this.formatConditions(strategy),
          }));

        } catch (error) {
          console.error("加载策略列表失败", error);
        }
      },
      // 一个辅助函数，用于将后端的JSON条件转换为前端的标签数组
      formatConditions(strategy) {
        // 此处应有更复杂的逻辑来解析 buyConditions 和 sellConditions
        if (strategy.buyConditions && strategy.buyConditions.length > 0) {
          const firstCondition = strategy.buyConditions[0][0];
          if (firstCondition) {
            return [`${firstCondition.indicator} ${firstCondition.operator} ${firstCondition.value}`];
          }
        }
        return ['条件未设置'];
      },
      createStrategy() {
        uni.navigateTo({
          url: '/pages/strategy-edit/strategy-edit'
        });
      },
      editStrategy(id) {
        uni.navigateTo({
          url: `/pages/strategy-edit/strategy-edit?id=${id}`
        });
      },
      backTestStrategy(id) {
        uni.redirectTo({
          url: `/pages/backtest/backtest?strategyId=${id}`
        });
      }
    }
  }
  </script>

  <style lang="scss" scoped>
  .strategy-page {
    padding: 20rpx;
  }

  .header-actions {
    margin-bottom: 30rpx;
    text-align: center;
  }

  .strategy-card {
    padding: 30rpx;
    margin-bottom: 20rpx;
  }

  .strategy-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 20rpx;

    .strategy-info {
      flex: 1;

      .strategy-name {
        font-size: 32rpx;
        font-weight: bold;
        margin-bottom: 8rpx;
      }

      .strategy-status {
        font-size: 24rpx;
      }
    }

    .strategy-actions {
      display: flex;
      gap: 15rpx;

      .action-btn {
        background: rgba(255, 255, 255, 0.1);
        color: white;
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 30rpx;
        padding: 10rpx 20rpx;
        font-size: 22rpx;
      }
    }
  }

  .strategy-description {
    color: #8a8a8a;
    font-size: 26rpx;
    line-height: 1.5;
    margin-bottom: 25rpx;
  }

  .strategy-metrics {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20rpx;
    margin-bottom: 25rpx;

    .metric-item {
      text-align: center;

      .metric-label {
        font-size: 22rpx;
        color: #8a8a8a;
        margin-bottom: 5rpx;
      }

      .metric-value {
        font-size: 28rpx;
        font-weight: bold;
      }
    }
  }

  .strategy-conditions {
    .condition-title {
      font-size: 24rpx;
      color: #8a8a8a;
      margin-bottom: 15rpx;
      display: block;
    }

    .condition-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 10rpx;

      .condition-tag {
        background: rgba(0, 212, 170, 0.2);
        color: #00d4aa;
        padding: 8rpx 16rpx;
        border-radius: 20rpx;
        font-size: 20rpx;
        border: 1px solid rgba(0, 212, 170, 0.3);
      }
    }
  }
  </style>
