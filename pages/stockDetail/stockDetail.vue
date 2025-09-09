<template>
  <view class="detail-page" v-if="stock">
    <!-- 股票基本信息 -->
    <view class="header">
      <text class="name">{{ stock.name }} ({{ stock.code }})</text>
      <view class="price-change-group">
        <text class="price" :class="stock.price_change >= 0 ? 'text-danger' : 'text-success'">{{ stock.current_price }}</text>
        <view class="change-info">
          <text class="change-amount" :class="stock.price_change >= 0 ? 'text-danger' : 'text-success'">
            {{ stock.price_change > 0 ? '+' : '' }}{{ stock.price_change }}
          </text>
          <text class="change-percent" :class="stock.price_change >= 0 ? 'text-danger' : 'text-success'">
            ({{ stock.price_change > 0 ? '+' : '' }}{{ stock.price_change_percent.toFixed(3) }}%)
          </text>
        </view>
        <button class="history-btn-inline" @tap="viewHistory">
          <text class="btn-text">📊</text>
        </button>
      </view>
    </view>

    <!--    &lt;!&ndash; 悬浮的历史行情按钮 &ndash;&gt;-->
    <!--    <view class="floating-history-btn" @tap="viewHistory">-->
    <!--      <text class="btn-text">�</text>-->
    <!--    </view>-->

    <!-- 股票详细信息 -->
    <view class="info-grid card">
      <view class="grid-item"><text class="label">今开</text><text class="value">{{ stock.open_price }}</text></view>
      <view class="grid-item"><text class="label">昨收</text><text class="value">{{ stock.yesterday_close }}</text></view>
      <view class="grid-item"><text class="label">最高</text><text class="value">{{ stock.high_price }}</text></view>
      <view class="grid-item"><text class="label">最低</text><text class="value">{{ stock.low_price }}</text></view>
      <view class="grid-item"><text class="label">成交量</text><text class="value">{{ (stock.volume / 10000).toFixed(2) }}万手</text></view>
      <view class="grid-item"><text class="label">成交额</text><text class="value">{{ (stock.amount / 100000000).toFixed(2) }}亿</text></view>
      <view class="grid-item"><text class="label">换手率</text><text class="value">{{ stock.turnover_rate }}%</text></view>
      <view class="grid-item"><text class="label">振幅</text><text class="value">{{ stock.amplitude }}%</text></view>
      <view class="grid-item"><text class="label">市盈(TTM)</text><text class="value">{{ stock.pe_ratio || '--' }}</text></view>
      <view class="grid-item"><text class="label">市净率</text><text class="value">{{ stock.pb_ratio || '--' }}</text></view>
      <view class="grid-item"><text class="label">流通市值</text><text class="value">{{ (stock.circulating_market_value / 100000000).toFixed(2) }}亿</text></view>
      <view class="grid-item"><text class="label">总市值</text><text class="value">{{ (stock.total_market_value / 100000000).toFixed(2) }}亿</text></view>
      <view class="grid-item" v-if="stock.followedTime"><text class="label">关注时间</text><text class="value">{{ stock.followedTime }}</text></view>
    </view>

    <!-- 当前持仓模块 - 优化版 -->
    <view class="current-position card" v-if="portfolioPositions && portfolioPositions.length > 0">
      <view class="section-header">
        <text class="section-title">当前持仓</text>
        <view class="total-profit" :class="totalProfitLoss >= 0 ? 'profit' : 'loss'">
          <text class="profit-label">{{ totalProfitLoss >= 0 ? '盈利' : '亏损' }}</text>
          <text class="profit-value">{{ totalProfitLoss >= 0 ? '+' : '' }}{{ totalProfitLoss.toFixed(2) }}</text>
        </view>
      </view>

      <!-- 按组合显示持仓 -->
      <view class="portfolio-grid">
        <view class="portfolio-card" v-for="(portfolio, index) in portfolioPositions" :key="portfolio.portfolio_id">
          <view class="portfolio-header">
            <text class="portfolio-name">{{ portfolio.portfolio_name }}</text>
            <view class="portfolio-profit-badge" :class="portfolio.profit_loss >= 0 ? 'profit' : 'loss'">
              {{ portfolio.profit_loss >= 0 ? '+' : '' }}{{ portfolio.profit_loss.toFixed(2) }}
            </view>
          </view>

          <!-- 2×3 网格布局 -->
          <view class="portfolio-grid-content">
            <!-- 第一行 -->
            <view class="stat-item">
              <text class="stat-label">持股</text>
              <text class="stat-value">{{ portfolio.total_shares }}股</text>
            </view>
            <view class="stat-item">
              <text class="stat-label">成本</text>
              <text class="stat-value">{{ portfolio.average_cost.toFixed(2) }}</text>
            </view>
            <button class="action-btn buy-btn" @tap="showTradeModal('buy', portfolio.portfolio_id)">买入</button>

            <!-- 第二行 -->
            <view class="stat-item">
              <text class="stat-label">市值</text>
              <text class="stat-value">{{ (portfolio.total_shares * stock.current_price).toFixed(2) }}</text>
            </view>
            <view class="stat-item">
              <text class="stat-label">盈亏率</text>
              <text class="stat-value" :class="portfolio.profit_loss_percent >= 0 ? 'text-danger' : 'text-success'">
                {{ portfolio.profit_loss_percent >= 0 ? '+' : '' }}{{ portfolio.profit_loss_percent.toFixed(2) }}%
              </text>
            </view>
            <button class="action-btn sell-btn" @tap="showTradeModal('sell', portfolio.portfolio_id)">卖出</button>
          </view>
        </view>
      </view>
    </view>

    <!-- 历史交易模块 - 新样式 -->
    <view class="trade-history card" v-if="stockTransactions && stockTransactions.length > 0">
      <view class="section-header">
        <text class="section-title">历史交易记录</text>
        <text class="view-all" @tap="viewAllTrades">查看全部</text>
      </view>

      <view class="trade-list">
        <view class="trade-item" v-for="(trade, index) in displayTradeHistory" :key="index">
          <view class="trade-main">
            <view class="trade-type-time">
              <text class="trade-type" :class="trade.type === 'buy' ? 'text-danger' : 'text-success'">
                {{ trade.type === 'buy' ? '买入' : '卖出' }}
              </text>
              <text class="trade-time">{{ formatTime(trade.transaction_date) }}</text>
            </view>
            <view class="trade-details">
              <text class="trade-price">{{ trade.price.toFixed(2) }}</text>
              <text class="trade-quantity">{{ trade.shares }}股</text>
            </view>
          </view>
          <view class="trade-amount">
            <text class="amount-value" :class="trade.type === 'buy' ? 'text-success' : 'text-danger'">
              {{ trade.type === 'buy' ? '-' : '+' }}{{ trade.total_amount.toFixed(2) }}
            </text>
          </view>
        </view>
      </view>
    </view>

    <!-- 当没有交易记录时显示 -->
    <view class="trade-history card" v-else-if="stockTransactions && stockTransactions.length === 0">
      <view class="section-header">
        <text class="section-title">历史交易记录</text>
      </view>
      <view class="no-trades">
        <text class="no-trades-icon">📊</text>
        <text class="no-trades-text">暂无交易记录</text>
      </view>
    </view>

    <!-- 组合选择弹窗 -->
    <view class="portfolio-selector-modal" v-if="showPortfolioSelectorModal" @tap="hidePortfolioSelector">
      <view class="modal-content" @tap.stop="">
        <view class="modal-header">
          <text class="modal-title">选择投资组合</text>
          <text class="modal-close" @tap="hidePortfolioSelector">×</text>
        </view>
        <view class="modal-body">
          <view class="portfolio-option"
                v-for="portfolio in availablePortfolios"
                :key="portfolio.portfolio_id"
                @tap="selectPortfolioForTrade(portfolio.portfolio_id)">
            <text class="portfolio-option-name">{{ portfolio.portfolio_name }}</text>
            <text class="portfolio-option-arrow">→</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 交易弹窗 -->
    <view class="trade-modal" v-if="showModal" @tap="hideTradeModal">
      <view class="modal-content" @tap.stop="">
        <view class="modal-header">
          <text class="modal-title">{{ tradeType === 'buy' ? '买入' : '卖出' }}{{ stock.name }}</text>
          <view class="modal-subtitle" v-if="selectedPortfolio">
            <text class="portfolio-badge">{{ selectedPortfolio.portfolio_name }}</text>
          </view>
          <text class="modal-close" @tap="hideTradeModal">×</text>
        </view>
        <view class="modal-body">
          <view class="input-group">
            <text class="input-label">价格</text>
            <input class="input-field" type="digit" v-model="tradeForm.price" placeholder="请输入价格" />
          </view>
          <view class="input-group">
            <text class="input-label">数量</text>
            <input class="input-field" type="number" v-model="tradeForm.quantity" placeholder="请输入数量(股)" />
          </view>
          <view class="available-info" v-if="tradeType === 'sell' && selectedPortfolio">
            <text class="available-text">可卖数量：{{ selectedPortfolio.total_shares }}股</text>
          </view>
          <view class="trade-summary">
            <text class="summary-text">交易金额：{{ tradeTotalAmount.toFixed(2) }}元</text>
          </view>
        </view>
        <view class="modal-footer">
          <button class="modal-btn cancel-btn" @tap="hideTradeModal">取消</button>
          <button class="modal-btn confirm-btn" @tap="confirmTrade" :disabled="!canTrade">
            确认{{ tradeType === 'buy' ? '买入' : '卖出' }}
          </button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import api from '@/util/api.js';
import {formatDate, formatTime} from "@/util/format";
export default {
  data() {
    return {
      stockId: null,
      stock: null,
      stockHoldings: [],
      availablePortfolios: [],
      stockTransactions: [],
      showModal: false,
      showPortfolioSelectorModal: false,
      tradeType: 'buy',
      selectedPortfolioId: null,
      tradeForm: {
        price: '',
        quantity: ''
      }
    };
  },
  computed: {
    portfolioPositions() {
      if (!this.stockHoldings || !this.stock) return [];

      const portfolioMap = {};
      this.stockHoldings.forEach(holding => {
        const portfolioId = holding.portfolio_id;
        const portfolioName = holding.portfolio_name;
        if (!portfolioMap[portfolioId]) {
          portfolioMap[portfolioId] = {
            portfolio_id: portfolioId,
            portfolio_name: portfolioName,
            total_shares: 0,
            total_cost: 0
          };
        }
        portfolioMap[portfolioId].total_shares += holding.shares;
        portfolioMap[portfolioId].total_cost += holding.shares * holding.avg_cost;
      });

      return Object.values(portfolioMap).map(portfolio => {
        const averageCost = portfolio.total_shares === 0 ? 0 : portfolio.total_cost / portfolio.total_shares;
        const currentValue = portfolio.total_shares * this.stock.current_price;
        const profitLoss = currentValue - portfolio.total_cost;
        const profitLossPercent = portfolio.total_cost === 0 ? 0 : (profitLoss / portfolio.total_cost) * 100;
        return {
          ...portfolio,
          average_cost: averageCost,
          profit_loss: profitLoss,
          profit_loss_percent: profitLossPercent
        };
      });
    },
    totalProfitLoss() {
      return this.portfolioPositions.reduce((sum, p) => sum + p.profit_loss, 0);
    },
    selectedPortfolio() {
      return this.portfolioPositions.find(p => p.portfolio_id === this.selectedPortfolioId);
    },
    displayTradeHistory() {
      return this.stockTransactions.slice(0, 5);
    },
    tradeTotalAmount() {
      const price = parseFloat(this.tradeForm.price) || 0;
      const quantity = parseInt(this.tradeForm.quantity) || 0;
      return price * quantity;
    },
    canTrade() {
      const price = parseFloat(this.tradeForm.price);
      const quantity = parseInt(this.tradeForm.quantity);
      if (!price || !quantity || !this.selectedPortfolioId) return false;
      if (this.tradeType === 'sell' && this.selectedPortfolio) return quantity <= this.selectedPortfolio.total_shares;
      return true;
    }
  },
  onLoad(options) {
    this.stockId = options.id;
    this.fetchAllData();
  },
  methods: {
    formatTime,
    formatDate,
    async fetchAllData() {
      uni.showLoading({title: '加载中...'});
      try {
        const [stockDetails, stockHoldings, stockTransactions] = await Promise.all([
          api.getStockDetails(this.stockId),
          api.getStockHolding(this.stockId),
          api.getStockTransaction(this.stockId)
        ]);
        this.stock = stockDetails;
        this.stockHoldings = stockHoldings;
        this.availablePortfolios = []; // 若接口返回可用组合，请补充
        this.stockTransactions = stockTransactions.map(item => ({
          ...item,
          shares: item.shares,
          total_amount: item.total_amount
        }));
        uni.setNavigationBarTitle({title: this.stock.name});
      } catch (err) {
        console.error('加载数据失败', err);
        uni.showToast({title: '数据加载失败', icon: 'none'});
      } finally {
        uni.hideLoading();
      }
    },
    showPortfolioSelector() {
      this.showPortfolioSelectorModal = true;
    },
    hidePortfolioSelector() {
      this.showPortfolioSelectorModal = false;
    },
    selectPortfolioForTrade(portfolioId) {
      this.hidePortfolioSelector();
      this.showTradeModal('buy', portfolioId);
    },
    showTradeModal(type, portfolioId) {
      this.tradeType = type;
      this.selectedPortfolioId = portfolioId;
      this.tradeForm.price = this.stock.current_price.toString();
      this.tradeForm.quantity = '';
      this.showModal = true;
    },
    hideTradeModal() {
      this.showModal = false;
      this.selectedPortfolioId = null;
      this.tradeForm = {price: '', quantity: ''};
    },
    async confirmTrade() {
      if (!this.canTrade) return;
      uni.showLoading({title: '交易中...'});
      try {
        const tradeData = {
          stockId: this.stockId,
          portfolioId: this.selectedPortfolioId,
          type: this.tradeType,
          price: parseFloat(this.tradeForm.price),
          quantity: parseInt(this.tradeForm.quantity),
          amount: this.tradeTotalAmount
        };
        await api.submitTrade(tradeData);
        uni.showToast({title: '交易成功', icon: 'success'});
        this.hideTradeModal();
        this.fetchAllData();
      } catch (err) {
        console.error('交易失败', err);
        uni.showToast({title: '交易失败', icon: 'none'});
      } finally {
        uni.hideLoading();
      }
    },
    viewAllTrades() {
      uni.navigateTo({
        url: `/pages/tradeHistory/tradeHistory?stockId=${this.stockId}&name=${this.stock.name}`
      });
    },
    viewHistory() {
      uni.navigateTo({
        url: `/pages/stockHistory/stockHistory?id=${this.stockId}&name=${this.stock.name}`
      });
    }
  }
};
</script>

<style scoped lang="scss">
.detail-page {
  padding: 20rpx;
  background-color: #1a2a3a;
  min-height: 100vh;
  color: #ffffff;
}

/* 统一卡片样式 */
.card {
  background-color: #2c3e50;
  border-radius: 15rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.2);
}

.header {
  text-align: center;
  margin-bottom: 40rpx;
  position: relative;

  .name {
    font-size: 48rpx;
    font-weight: bold;
    display: block;
    margin-bottom: 10rpx;
  }

  .price-change-group {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .price {
    font-size: 80rpx;
    font-weight: bold;
    line-height: 1;
  }

  .change-info {
    display: flex;
    gap: 20rpx;
    font-size: 32rpx;
    margin-top: 10rpx;
  }

  .change-amount, .change-percent {
    font-weight: bold;
  }
}

.history-btn-inline {
  position: absolute;
  bottom: 0;
  right: 10rpx;
  width: 80rpx;
  height: 80rpx;
  background: linear-gradient(135deg, #00d4aa, #00b894);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 20rpx rgba(0, 212, 170, 0.3);

  .btn-text {
    font-size: 32rpx;
    color: white;
  }

  &:active {
    transform: translateY(-5%) scale(0.95);
  }
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 25rpx 30rpx;
}

.grid-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 15rpx;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);

  &:nth-child(2n-1) {
    padding-right: 15rpx;
  }

  &:nth-child(2n) {
    padding-left: 15rpx;
  }

  &:nth-last-child(-n + 2) {
    border-bottom: none;
    padding-bottom: 0;
  }
}

.label {
  font-size: 26rpx;
  color: #8a8a8a;
  white-space: nowrap;
  margin-right: 10rpx;
}

.value {
  font-size: 28rpx;
  font-weight: bold;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 当前持仓样式 - 优化版 */
.current-position {
  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 30rpx;

    .section-title {
      font-size: 36rpx;
      font-weight: bold;
      color: #ffffff;
    }

    .total-profit {
      display: flex;
      flex-direction: column;
      align-items: flex-end;

      .profit-label {
        font-size: 22rpx;
        color: #8a8a8a;
        margin-bottom: 4rpx;
      }

      .profit-value {
        font-size: 28rpx;
        font-weight: bold;
      }

      &.profit .profit-value {
        color: #e74c3c;
      }

      &.loss .profit-value {
        color: #00d4aa;
      }
    }
  }

  .portfolio-grid {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
  }

  .portfolio-card {
    background: linear-gradient(135deg, #34495e 0%, #2c3e50 100%);
    border-radius: 15rpx;
    padding: 20rpx;
    border: 1px solid rgba(255, 255, 255, 0.08);
    position: relative;
    overflow: hidden;

    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3rpx;
      background: linear-gradient(90deg, #00d4aa, #e74c3c);
    }

    .portfolio-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15rpx;

      .portfolio-name {
        font-size: 28rpx;
        font-weight: bold;
        color: #ffffff;
      }

      .portfolio-profit-badge {
        padding: 6rpx 12rpx;
        border-radius: 15rpx;
        font-size: 22rpx;
        font-weight: bold;

        &.profit {
          background-color: rgba(231, 76, 60, 0.15);
          color: #e74c3c;
          border: 1px solid rgba(231, 76, 60, 0.3);
        }

        &.loss {
          background-color: rgba(0, 212, 170, 0.15);
          color: #00d4aa;
          border: 1px solid rgba(0, 212, 170, 0.3);
        }
      }
    }

    .portfolio-grid-content {
      display: grid;
      grid-template-columns: 2fr 2fr 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 10rpx;
      align-items: stretch;

      .stat-item {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: center;
        padding: 12rpx 10rpx;
        background-color: rgba(255, 255, 255, 0.05);
        border-radius: 8rpx;
        min-height: 70rpx;

        .stat-label {
          font-size: 20rpx;
          color: #8a8a8a;
          margin-bottom: 4rpx;
          line-height: 1;
        }

        .stat-value {
          font-size: 24rpx;
          font-weight: bold;
          color: #ffffff;
          line-height: 1.2;
        }
      }

      .action-btn {
        border-radius: 8rpx;
        font-size: 22rpx;
        font-weight: bold;
        border: none;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 70rpx;
        margin: 0;

        &.buy-btn {
          background: linear-gradient(135deg, #e74c3c, #c0392b);
          color: white;
        }

        &.sell-btn {
          background: linear-gradient(135deg, #00d4aa, #00b894);
          color: white;
        }

        &:active {
          transform: scale(0.98);
        }
      }
    }
  }
}

/* 历史交易记录样式 - 全新设计 */
.trade-history {
  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 25rpx;

    .section-title {
      font-size: 36rpx;
      font-weight: bold;
      color: #ffffff;
    }

    .view-all {
      font-size: 26rpx;
      color: #00d4aa;
      padding: 8rpx 16rpx;
      background: rgba(0, 212, 170, 0.1);
      border-radius: 20rpx;
      border: 1px solid rgba(0, 212, 170, 0.3);
      transition: all 0.3s ease;

      &:active {
        background: rgba(0, 212, 170, 0.2);
        transform: scale(0.95);
      }
    }
  }

  .trade-list {
    .trade-item {
      background: linear-gradient(135deg, #34495e 0%, #2c3e50 100%);
      border-radius: 12rpx;
      padding: 20rpx;
      margin-bottom: 15rpx;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-left: 4rpx solid transparent;
      position: relative;
      overflow: hidden;

      &::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 4rpx;
        background: linear-gradient(180deg, #00d4aa, #e74c3c);
      }

      &:last-child {
        margin-bottom: 0;
      }

      .trade-main {
        flex: 1;
        display: flex;
        justify-content: space-between;
        align-items: center;

        .trade-type-time {
          display: flex;
          flex-direction: column;
          gap: 6rpx;

          .trade-type {
            font-size: 26rpx;
            font-weight: bold;
            padding: 4rpx 10rpx;
            border-radius: 10rpx;
            line-height: 1;
            display: inline-block;
            width: fit-content;

            &.text-danger {
              background: rgba(231, 76, 60, 0.15);
              color: #e74c3c;
              border: 1px solid rgba(231, 76, 60, 0.3);
            }

            &.text-success {
              background: rgba(0, 212, 170, 0.15);
              color: #00d4aa;
              border: 1px solid rgba(0, 212, 170, 0.3);
            }
          }

          .trade-time {
            font-size: 22rpx;
            color: #8a8a8a;
            line-height: 1;
          }
        }

        .trade-details {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6rpx;

          .trade-price {
            font-size: 28rpx;
            font-weight: bold;
            color: #ffffff;
            line-height: 1;
          }

          .trade-quantity {
            font-size: 22rpx;
            color: #8a8a8a;
            background: rgba(255, 255, 255, 0.05);
            padding: 4rpx 8rpx;
            border-radius: 8rpx;
            line-height: 1;
          }
        }
      }

      .trade-amount {
        margin-left: 15rpx;
        display: flex;
        flex-direction: column;
        align-items: flex-end;

        .amount-value {
          font-size: 28rpx;
          font-weight: bold;
          line-height: 1;

          &.text-success {
            color: #00d4aa;
          }

          &.text-danger {
            color: #e74c3c;
          }
        }
      }

      /* 添加交易项目的hover效果 */
      &:active {
        transform: translateX(5rpx);
        background: linear-gradient(135deg, #3c566e 0%, #34495e 100%);
      }
    }
  }

  /* 当没有交易记录时的样式 */
  .no-trades {
    text-align: center;
    padding: 60rpx 0;
    color: #8a8a8a;

    .no-trades-icon {
      font-size: 80rpx;
      margin-bottom: 20rpx;
      opacity: 0.5;
    }

    .no-trades-text {
      font-size: 28rpx;
      line-height: 1.5;
    }
  }
}

/* 投资组合选择器样式 */
.portfolio-selector-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;

  .modal-content {
    background-color: #2c3e50;
    border-radius: 15rpx;
    width: 90%;
    max-width: 500rpx;
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 30rpx;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);

    .modal-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #ffffff;
    }

    .modal-close {
      font-size: 40rpx;
      color: #8a8a8a;
    }
  }

  .modal-body {
    padding: 20rpx;

    .portfolio-option {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 25rpx 20rpx;
      margin-bottom: 10rpx;
      background-color: #34495e;
      border-radius: 10rpx;
      cursor: pointer;

      &:hover {
        background-color: #3c566e;
      }

      &:last-child {
        margin-bottom: 0;
      }

      .portfolio-option-name {
        font-size: 28rpx;
        color: #ffffff;
      }

      .portfolio-option-arrow {
        font-size: 24rpx;
        color: #00d4aa;
      }
    }
  }
}

/* 交易弹窗样式 */
.trade-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;

  .modal-content {
    background-color: #2c3e50;
    border-radius: 15rpx;
    width: 90%;
    max-width: 600rpx;
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 30rpx;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);

    .modal-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #ffffff;
    }

    .modal-subtitle {
      margin-top: 8rpx;

      .portfolio-badge {
        background-color: #00d4aa;
        color: white;
        padding: 6rpx 12rpx;
        border-radius: 20rpx;
        font-size: 22rpx;
      }
    }

    .modal-close {
      font-size: 40rpx;
      color: #8a8a8a;
    }
  }

  .modal-body {
    padding: 30rpx;

    .input-group {
      margin-bottom: 30rpx;

      .input-label {
        font-size: 28rpx;
        color: #ffffff;
        display: block;
        margin-bottom: 10rpx;
      }

      .input-field {
        width: 100%;
        padding: 20rpx;
        background-color: #34495e;
        border: none;
        border-radius: 10rpx;
        color: #ffffff;
        font-size: 28rpx;
      }
    }

    .available-info {
      margin-bottom: 20rpx;
      padding: 15rpx;
      background-color: rgba(0, 212, 170, 0.1);
      border-radius: 8rpx;
      border-left: 4rpx solid #00d4aa;

      .available-text {
        font-size: 26rpx;
        color: #00d4aa;
      }
    }

    .trade-summary {
      padding: 20rpx;
      background-color: #34495e;
      border-radius: 10rpx;
      text-align: center;

      .summary-text {
        font-size: 30rpx;
        color: #00d4aa;
        font-weight: bold;
      }
    }
  }

  .modal-footer {
    display: flex;
    padding: 30rpx;
    gap: 20rpx;

    .modal-btn {
      flex: 1;
      padding: 20rpx;
      border-radius: 10rpx;
      font-size: 28rpx;
      font-weight: bold;
      border: none;

      &.cancel-btn {
        background-color: #7f8c8d;
        color: white;
      }

      &.confirm-btn {
        background-color: #00d4aa;
        color: white;

        &:disabled {
          background-color: #7f8c8d;
          opacity: 0.5;
        }
      }
    }
  }
}

/* 颜色辅助类 */
.text-success {
  color: #00d4aa;
}

.text-danger {
  color: #e74c3c;
}
</style>
