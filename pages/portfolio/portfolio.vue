<template>
  <view class="portfolio-page">
    <!-- 导航头部 -->
    <view class="nav-header">
      <picker
          class="portfolio-picker"
          :value="activeIndex"
          :range="portfolios"
          range-key="name"
          @change="switchPortfolio"
      >
        <view class="picker-content">
          <view class="portfolio-info">
            <text class="nav-title">{{ activePortfolio ? activePortfolio.name : '请选择组合' }}</text>
          </view>
          <view class="picker-icon">
            <text class="switch-icon">▼</text>
          </view>
        </view>
      </picker>
      <view class="nav-actions">
        <view class="action-btn" @tap="createPortfolio">
          <text class="icon-add">+</text>
        </view>
      </view>
    </view>

    <!-- 组合概览卡片 -->
    <view class="summary-card card" v-if="summary">
      <view class="card-header">
        <text class="section-title">投资概览</text>
        <view class="refresh-btn" @tap="refreshData">
          <text class="refresh-icon">↻</text>
        </view>
      </view>

      <view class="summary-content">
        <view class="main-metrics">
          <view class="metric-item primary-metric">
            <view class="metric-value">
              <text class="currency">¥</text>
              <text class="amount">{{ formatNumber(summary.totalAssets) }}</text>
            </view>
            <text class="metric-label">总资产</text>
          </view>

          <view class="metric-grid">
            <view class="metric-item">
              <view class="metric-value" :class="summary.totalProfit >= 0 ? 'text-danger' : 'text-success'">
                {{ formatReturn(summary.totalProfit) }}
              </view>
              <text class="metric-label">总盈亏</text>
            </view>
            <view class="metric-item">
              <view class="metric-value" :class="summary.totalProfitPercent >= 0 ? 'text-danger' : 'text-success'">
                {{ formatReturn(summary.totalProfitPercent) }}%
              </view>
              <text class="metric-label">收益率</text>
            </view>
            <view class="metric-item">
              <view class="metric-value" :class="summary.todayProfit >= 0 ? 'text-danger' : 'text-success'">
                {{ formatReturn(summary.todayProfit) }}
              </view>
              <text class="metric-label">今日收益</text>
            </view>
          </view>
        </view>

        <view class="additional-metrics">
          <view class="metric-row">
            <view class="metric-item">
              <text class="metric-label">持仓市值</text>
              <text class="metric-value">¥{{ formatNumber(summary.holdingValue) }}</text>
            </view>
            <view class="metric-item">
              <text class="metric-label">可用资金</text>
              <text class="metric-value">¥{{ formatNumber(summary.availableFunds) }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 持仓列表卡片 -->
    <view class="holdings-card card">
      <view class="card-header">
        <text class="section-title">持仓明细</text>
        <view class="holdings-count" v-if="holdings.length > 0">
          <text class="count-text">{{ holdings.length }}只股票</text>
        </view>
      </view>

      <view class="holdings-content">
        <view class="add-stock-section">
          <button class="add-stock-btn" @tap="addStock">
            <text class="add-icon">+</text>
            <text class="add-text">新增持仓</text>
          </button>
        </view>

        <view class="holdings-list" v-if="holdings.length > 0">
          <view class="holding-item" v-for="holding in holdings" :key="holding.id">
            <view class="stock-info">
              <view class="stock-basic">
                <text class="stock-code">{{ holding.stock_info.code }}</text>
                <text class="stock-name">{{ holding.stock_info.name }}</text>
              </view>
              <view class="stock-price">
                <text class="current-price">¥{{ holding.stock_info.current_price }}</text>
                <text class="price-change" :class="holding.stock_info.price_change >= 0 ? 'text-danger' : 'text-success'">
                  {{ formatReturn(holding.stock_info.price_change_percent) }}%
                </text>
              </view>
            </view>

            <view class="position-info">
              <view class="position-detail">
                <view class="detail-row">
                  <text class="detail-label">持仓:</text>
                  <text class="detail-value">{{ holding.shares }}股</text>
                </view>
                <view class="detail-row">
                  <text class="detail-label">成本:</text>
                  <text class="detail-value">¥{{ holding.avg_cost }}</text>
                </view>
              </view>

              <view class="position-pnl">
                <view class="pnl-amount" :class="holding.pnL >= 0 ? 'text-danger' : 'text-success'">
                  {{ formatReturn(holding.profit) }}
                </view>
                <view class="pnl-percent" :class="holding.profit >= 0 ? 'text-danger' : 'text-success'">
                  {{ formatReturn(holding.profit_percent) }}%
                </view>
              </view>
            </view>
          </view>
        </view>

        <view class="empty-state" v-if="holdings.length === 0">
          <view class="empty-icon">📊</view>
          <text class="empty-text">还没有持仓记录</text>
          <text class="empty-desc">点击上方按钮开始您的投资之旅</text>
        </view>
      </view>
    </view>

    <!-- 最近交易卡片 -->
    <view class="transactions-card card" v-if="recentTransactions.length > 0">
      <view class="card-header">
        <text class="section-title">最近交易</text>
        <view class="view-all-btn" @tap="viewAllTransactions">
          <text class="view-all-text">查看全部</text>
          <text class="arrow-right">→</text>
        </view>
      </view>

      <view class="transactions-list">
        <view class="transaction-item" v-for="transaction in recentTransactions.slice(0, 5)" :key="transaction.id">
          <view class="transaction-info">
            <view class="stock-info">
              <text class="stock-code">{{ transaction.stock_info.code }}</text>
              <text class="stock-name">{{ transaction.stock_info.name }}</text>
            </view>
            <view class="transaction-details">
              <text class="transaction-type" :class="transaction.type === 'buy' ? 'text-success' : 'text-danger'">
                {{ transaction.type === 'buy' ? '买入' : '卖出' }}
              </text>
              <text class="transaction-date">{{ formatDate(transaction.transaction_date) }}</text>
            </view>
          </view>

          <view class="transaction-amount">
            <view class="amount-info">
              <text class="shares">{{ transaction.shares }}股</text>
              <text class="price">@¥{{ transaction.price }}</text>
            </view>
            <view class="total-amount">
              ¥{{ formatNumber(transaction.total_amount) }}
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 创建投资组合弹窗 -->
    <view class="modal-overlay" v-if="showCreateModal" @tap="closeCreateModal">
      <view class="create-modal" @tap.stop="">
        <view class="modal-header">
          <text class="modal-title">创建投资组合</text>
          <view class="modal-close" @tap="closeCreateModal">
            <text class="close-icon">×</text>
          </view>
        </view>

        <view class="modal-content">
          <view class="form-group">
            <view class="form-label">
              <text class="label-text">组合名称</text>
              <text class="label-required">*</text>
            </view>
            <input
                class="form-input"
                v-model="createForm.name"
                placeholder="请输入组合名称"
                maxlength="20"
            />
          </view>

          <view class="form-group">
            <view class="form-label">
              <text class="label-text">备注说明</text>
            </view>
            <textarea
                class="form-textarea"
                v-model="createForm.remark"
                placeholder="请输入备注说明（可选）"
                maxlength="100"
            />
          </view>

          <view class="form-group">
            <view class="form-label">
              <text class="label-text">初始资金</text>
              <text class="label-required">*</text>
            </view>
            <view class="amount-input-wrapper">
              <text class="currency-symbol">¥</text>
              <input
                  class="form-input amount-input"
                  v-model="createForm.initialAmount"
                  placeholder="0.00"
                  type="digit"
              />
            </view>
            <view class="amount-tips">
              <text class="tip-item" @tap="setQuickAmount(10000)">1万</text>
              <text class="tip-item" @tap="setQuickAmount(50000)">5万</text>
              <text class="tip-item" @tap="setQuickAmount(100000)">10万</text>
              <text class="tip-item" @tap="setQuickAmount(500000)">50万</text>
            </view>
          </view>
        </view>

        <view class="modal-footer">
          <button class="btn-cancel" @tap="closeCreateModal">取消</button>
          <button
              class="btn-confirm"
              @tap="confirmCreate"
              :disabled="!canCreate || isCreating"
          >
            {{ isCreating ? '创建中...' : '确认创建' }}
          </button>
        </view>
      </view>
    </view>

    <!-- 新增持仓弹窗 -->
    <view class="modal-overlay" v-if="showAddHoldingModal" @tap="closeAddHoldingModal">
      <view class="add-holding-modal" @tap.stop="">
        <view class="modal-header">
          <text class="modal-title">新增持仓</text>
          <view class="modal-close" @tap="closeAddHoldingModal">
            <text class="close-icon">×</text>
          </view>
        </view>

        <view class="modal-content">
          <view class="form-group">
            <view class="form-label">
              <text class="label-text">选择股票</text>
              <text class="label-required">*</text>
            </view>
            <picker
                class="stock-picker"
                :value="addHoldingForm.selectedStockIndex"
                :range="followedStocks"
                range-key="stock_name"
                @change="selectStock"
            >
              <view class="picker-display">
                <view class="selected-stock" v-if="selectedStock">
                  <text class="stock-name">{{ selectedStock.stock_name }}</text>
                  <text class="current-price">¥{{ selectedStock.current_price }}</text>
                </view>
                <view class="placeholder" v-else>
                  <text class="placeholder-text">请选择股票</text>
                  <text class="picker-arrow">▼</text>
                </view>
              </view>
            </picker>
          </view>

          <view class="form-group">
            <view class="form-label">
              <text class="label-text">买入数量</text>
              <text class="label-required">*</text>
            </view>
            <view class="shares-input-wrapper">
              <input
                  class="form-input shares-input"
                  v-model="addHoldingForm.shares"
                  placeholder="请输入买入数量"
                  type="number"
              />
              <text class="unit-text">股</text>
            </view>
            <view class="shares-tips">
              <text class="tip-item" @tap="setQuickShares(100)">100股</text>
              <text class="tip-item" @tap="setQuickShares(500)">500股</text>
              <text class="tip-item" @tap="setQuickShares(1000)">1000股</text>
            </view>
          </view>

          <view class="form-group">
            <view class="form-label">
              <text class="label-text">买入价格</text>
              <text class="label-required">*</text>
            </view>
            <view class="price-input-wrapper">
              <text class="currency-symbol">¥</text>
              <input
                  class="form-input price-input"
                  v-model="addHoldingForm.price"
                  placeholder="请输入买入价格"
                  type="digit"
              />
            </view>
            <view class="price-actions" v-if="selectedStock">
              <text class="action-item" @tap="useCurrentPrice">使用当前价 ¥{{ selectedStock.current_price }}</text>
            </view>
          </view>

          <view class="form-group" v-if="canCalculateTotal">
            <view class="total-amount-display">
              <text class="total-label">预计总金额:</text>
              <text class="total-value">¥{{ calculateTotalAmount() }}</text>
            </view>
          </view>
        </view>

        <view class="modal-footer">
          <button class="btn-cancel" @tap="closeAddHoldingModal">取消</button>
          <button
              class="btn-confirm"
              @tap="confirmAddHolding"
              :disabled="!canAddHolding || isAddingHolding"
          >
            {{ isAddingHolding ? '添加中...' : '确认添加' }}
          </button>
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
      portfolios: [],       // 用户的所有投资组合列表
      activeIndex: 0,       // 当前选中的组合索引
      summary: null,        // 当前组合的概览数据
      holdings: [],         // 当前组合的持仓数据
      recentTransactions: [],// 当前组合的交易数据
      followedStocks: [],   // 用户关注的股票列表
      // 创建组合弹窗相关
      showCreateModal: false,
      isCreating: false,
      createForm: {
        name: '',
        remark: '',
        initialAmount: ''
      },
      // 新增持仓弹窗相关
      showAddHoldingModal: false,
      isAddingHolding: false,
      addHoldingForm: {
        selectedStockIndex: 0,
        shares: '',
        price: ''
      }
    }
  },
  computed: {
    activePortfolio() {
      return this.portfolios[this.activeIndex] || null;
    },
    canCreate() {
      return this.createForm.name.trim() &&
          this.createForm.initialAmount &&
          parseFloat(this.createForm.initialAmount) > 0;
    },
    selectedStock() {
      return this.followedStocks[this.addHoldingForm.selectedStockIndex] || null;
    },
    canAddHolding() {
      return this.selectedStock &&
          this.addHoldingForm.shares &&
          parseInt(this.addHoldingForm.shares) > 0 &&
          this.addHoldingForm.price &&
          parseFloat(this.addHoldingForm.price) > 0;
    },
    canCalculateTotal() {
      return this.addHoldingForm.shares &&
          this.addHoldingForm.price &&
          parseInt(this.addHoldingForm.shares) > 0 &&
          parseFloat(this.addHoldingForm.price) > 0;
    }
  },
  onShow() {
    // 每次进入页面都检查组合列表
    this.fetchUserPortfolios();
    // 获取关注的股票列表
    this.fetchFollowedStocks();
  },
  watch: {
    // 监听当前激活的组合ID变化，一旦变化，就去获取该组合的详细数据
    activePortfolio(newPortfolio, oldPortfolio) {
      // 只有当组合真正发生变化时才重新获取数据
      if (newPortfolio && newPortfolio.id &&
          (!oldPortfolio || newPortfolio.id !== oldPortfolio.id)) {
        this.fetchAllPortfolioData(newPortfolio.id);
      }
    }
  },
  methods: {
    // 获取用户的所有投资组合
    async fetchUserPortfolios() {
      try {
        const res = await api.getUserPortfolios();
        this.portfolios = res || [];
        if (res.length === 0) {
          // 如果没有组合，可以引导用户创建
          uni.showModal({
            title: '提示',
            content: '您还没有投资组合，是否立即创建一个？',
            success: (res) => {
              if(res.confirm) this.createPortfolio();
            }
          });
        } else {
          // 获取到组合列表后，立即获取当前组合的数据
          if (this.activeIndex < res.length) {
            const currentPortfolio = res[this.activeIndex];
            if (currentPortfolio && currentPortfolio.id) {
              await this.fetchAllPortfolioData(currentPortfolio.id);
            }
          }
        }
      } catch (error) {
        console.error('获取投资组合失败:', error);
        uni.showToast({
          title: '获取组合失败',
          icon: 'none'
        });
      }
    },

    // 获取用户关注的股票列表
    async fetchFollowedStocks() {
      try {
        const res = await api.getFollowedStocks();
        this.followedStocks = res ? res.map(stock => ({
          ...stock,
          displayName: `${stock.stock_name}`
        })) : [];
      } catch (error) {
        console.error('获取关注股票失败:', error);
      }
    },

    // 根据ID获取特定组合的所有数据
    async fetchAllPortfolioData(portfolioId) {
      if (!portfolioId) return;
      uni.showLoading({ title: '加载中...' });
      try {
        const [summaryRes, holdingsRes, transactionsRes] = await Promise.all([
          api.getPortfolioSummary(portfolioId),
          api.getPortfolioHoldings(portfolioId),
          api.getRecentTransactions(portfolioId)
        ]);
        this.summary = summaryRes || {};
        this.holdings = holdingsRes || [];
        this.recentTransactions = transactionsRes || [];
      } catch(e) {
        console.error('获取组合数据失败:', e);
        uni.showToast({
          title: '数据加载失败',
          icon: 'none'
        });
      } finally {
        uni.hideLoading();
      }
    },

    // 切换投资组合
    switchPortfolio(e) {
      const newIndex = parseInt(e.detail.value);
      if (newIndex !== this.activeIndex) {
        this.activeIndex = newIndex;
      }
    },

    // 创建投资组合
    createPortfolio() {
      this.showCreateModal = true;
      // 重置表单
      this.createForm = {
        name: '',
        remark: '',
        initialAmount: ''
      };
    },

    // 关闭创建弹窗
    closeCreateModal() {
      this.showCreateModal = false;
      this.isCreating = false;
    },

    // 快速设置金额
    setQuickAmount(amount) {
      this.createForm.initialAmount = amount.toString();
    },

    // 确认创建投资组合
    async confirmCreate() {
      if (!this.canCreate || this.isCreating) return;

      this.isCreating = true;

      try {
        const params = {
          name: this.createForm.name.trim(),
          remark: this.createForm.remark.trim() || '',
          initialAmount: parseFloat(this.createForm.initialAmount)
        };

        const result = await api.createPortfolio(params);

        if (result) {
          uni.showToast({
            title: '创建成功',
            icon: 'success',
            duration: 1500
          });

          // 关闭弹窗
          this.closeCreateModal();

          // 重新加载组合列表
          await this.fetchUserPortfolios();

          // 如果创建成功，切换到新创建的组合
          if (this.portfolios.length > 0) {
            const newIndex = this.portfolios.findIndex(p => p.name === params.name);
            if (newIndex >= 0) {
              this.activeIndex = newIndex;
            }
          }
        }
      } catch (error) {
        console.error('创建投资组合失败:', error);
        uni.showToast({
          title: error.message || '创建失败',
          icon: 'none',
          duration: 2000
        });
      } finally {
        this.isCreating = false;
      }
    },

    // 新增持仓
    addStock() {
      if (!this.activePortfolio) {
        uni.showToast({
          title: '请先选择一个投资组合',
          icon: 'none'
        });
        return;
      }

      if (this.followedStocks.length === 0) {
        uni.showModal({
          title: '提示',
          content: '您还没有关注任何股票，请先去关注股票后再添加持仓',
          showCancel: false
        });
        return;
      }

      this.showAddHoldingModal = true;
      // 重置表单
      this.addHoldingForm = {
        selectedStockIndex: 0,
        shares: '',
        price: ''
      };
    },

    // 关闭新增持仓弹窗
    closeAddHoldingModal() {
      this.showAddHoldingModal = false;
      this.isAddingHolding = false;
    },

    // 选择股票
    selectStock(e) {
      console.log(this.followedStocks);
      const index = parseInt(e.detail.value);
      this.addHoldingForm.selectedStockIndex = index;
      // 清空价格，让用户重新输入或选择当前价
      this.addHoldingForm.price = '';
    },

    // 快速设置股数
    setQuickShares(shares) {
      this.addHoldingForm.shares = shares.toString();
    },

    // 使用当前价格
    useCurrentPrice() {
      if (this.selectedStock && this.selectedStock.current_price) {
        this.addHoldingForm.price = this.selectedStock.current_price.toString();
      }
    },

    // 计算总金额
    calculateTotalAmount() {
      const shares = parseInt(this.addHoldingForm.shares) || 0;
      const price = parseFloat(this.addHoldingForm.price) || 0;
      const total = shares * price;
      return this.formatNumber(total);
    },

    // 确认新增持仓
    async confirmAddHolding() {
      if (!this.canAddHolding || this.isAddingHolding) return;

      this.isAddingHolding = true;

      try {
        const params = {
          portfolioId: this.activePortfolio.id,
          stockInfoId: this.selectedStock.stock_info_id,
          shares: parseInt(this.addHoldingForm.shares),
          price: parseFloat(this.addHoldingForm.price),
        };

        const result = await api.addHolding(params);

        if (result) {
          uni.showToast({
            title: '添加成功',
            icon: 'success',
            duration: 1500
          });

          // 关闭弹窗
          this.closeAddHoldingModal();

          // 刷新当前组合数据
          await this.fetchAllPortfolioData(this.activePortfolio.id);
        }
      } catch (error) {
        console.error('新增持仓失败:', error);
        uni.showToast({
          title: error.message || '添加失败',
          icon: 'none',
          duration: 2000
        });
      } finally {
        this.isAddingHolding = false;
      }
    },

    // 刷新数据
    async refreshData() {
      if (this.activePortfolio) {
        await this.fetchAllPortfolioData(this.activePortfolio.id);
        uni.showToast({
          title: '刷新成功',
          icon: 'success',
          duration: 1500
        });
      }
    },

    // 查看所有交易
    viewAllTransactions() {
      if (!this.activePortfolio) return;
      uni.navigateTo({
        url: `/pages/transactions/list?portfolioId=${this.activePortfolio.id}`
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

    // 格式化日期
    formatDate(dateString) {
      if (!dateString) return '';
      const date = new Date(dateString);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      if (date.toDateString() === today.toDateString()) {
        return '今天';
      } else if (date.toDateString() === yesterday.toDateString()) {
        return '昨天';
      } else {
        return `${date.getMonth() + 1}-${date.getDate()}`;
      }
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

  .portfolio-page {
    min-height: 100vh;
    background: linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%);
    padding: 20rpx;
  }

  // 导航头部
  .nav-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15rpx;

    .portfolio-picker {
      flex: 1;

      .picker-content {
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: $card-bg;
        border-radius: 15rpx;
        padding: 18rpx 20rpx;
        border: 1px solid $border-color;
        backdrop-filter: blur(10rpx);
        transition: all 0.3s ease;

        &:active {
          border-color: $primary-color;
          background: rgba(0, 212, 170, 0.1);
          transform: scale(0.98);
        }

        .portfolio-info {
          flex: 1;

          .nav-title {
            font-size: 28rpx;
            font-weight: bold;
            color: $text-primary;
            display: block;
            margin-bottom: 2rpx;
          }

          .portfolio-subtitle {
            font-size: 20rpx;
            color: $text-secondary;
          }
        }

        .picker-icon {
          margin-left: 15rpx;

          .switch-icon {
            font-size: 20rpx;
            color: $primary-color;
            transform: rotate(0deg);
            transition: transform 0.3s ease;
          }
        }

        &:active .switch-icon {
          transform: rotate(180deg);
        }
      }
    }

    .nav-actions {
      margin-left: 15rpx;

      .action-btn {
        width: 60rpx;
        height: 60rpx;
        background: linear-gradient(135deg, $primary-color 0%, #00a88f 100%);
        border-radius: 15rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4rpx 15rpx rgba(0, 212, 170, 0.3);
        transition: all 0.3s ease;

        &:active {
          transform: scale(0.95);
          box-shadow: 0 4rpx 15rpx rgba(0, 212, 170, 0.2);
        }

        .icon-add {
          font-size: 28rpx;
          color: white;
          font-weight: bold;
        }
      }
    }
  }

  // 卡片基础样式
  .card {
    background: $card-bg;
    border-radius: 25rpx;
    border: 1px solid $border-color;
    backdrop-filter: blur(10rpx);
    margin-bottom: 15rpx;
    overflow: hidden;
    transition: all 0.3s ease;

    &:hover {
      border-color: rgba(0, 212, 170, 0.3);
      box-shadow: 0 8rpx 30rpx rgba(0, 0, 0, 0.3);
    }
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 15rpx 30rpx 15rpx;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);

    .section-title {
      font-size: 32rpx;
      font-weight: bold;
      color: $primary-color;
    }

    .refresh-btn, .view-all-btn {
      display: flex;
      align-items: center;
      gap: 8rpx;
      padding: 10rpx 15rpx;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 12rpx;
      transition: all 0.3s ease;

      &:active {
        background: rgba(0, 212, 170, 0.1);
        transform: scale(0.95);
      }

      .refresh-icon, .view-all-text {
        font-size: 24rpx;
        color: $text-secondary;
      }

      .arrow-right {
        font-size: 20rpx;
        color: $primary-color;
      }
    }

    .holdings-count {
      .count-text {
        font-size: 24rpx;
        color: $text-secondary;
        background: rgba(255, 255, 255, 0.05);
        padding: 8rpx 15rpx;
        border-radius: 10rpx;
      }
    }
  }

  // 概览卡片
  .summary-card {
    .summary-content {
      padding: 20rpx 30rpx;

      .main-metrics {
        margin-bottom: 15rpx;

        .primary-metric {
          text-align: center;
          margin-bottom: 15rpx;
          padding: 15rpx;
          background: linear-gradient(135deg, rgba(0, 212, 170, 0.1) 0%, rgba(0, 168, 143, 0.05) 100%);
          border-radius: 20rpx;
          border: 1px solid rgba(0, 212, 170, 0.2);

          .metric-value {
            display: flex;
            align-items: baseline;
            justify-content: center;
            //margin-bottom: 12rpx;

            .currency {
              font-size: 28rpx;
              color: $text-secondary;
              margin-right: 5rpx;
            }

            .amount {
              font-size: 48rpx;
              font-weight: bold;
              color: $text-primary;
            }
          }

          .metric-label {
            font-size: 24rpx;
            color: $text-secondary;
          }
        }

        .metric-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 15rpx;

          .metric-item {
            text-align: center;
            padding: 10rpx;
            background: rgba(255, 255, 255, 0.02);
            border-radius: 15rpx;
            border: 1px solid rgba(255, 255, 255, 0.05);

            .metric-value {
              font-size: 28rpx;
              font-weight: bold;
            }

            .metric-label {
              font-size: 20rpx;
              color: $text-secondary;
            }
          }
        }
      }

      .additional-metrics {
        .metric-row {
          display: flex;
          gap: 20rpx;

          .metric-item {
            flex: 1;
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 20rpx;
            background: rgba(255, 255, 255, 0.02);
            border-radius: 15rpx;
            border: 1px solid rgba(255, 255, 255, 0.05);

            .metric-label {
              font-size: 24rpx;
              color: $text-secondary;
            }

            .metric-value {
              font-size: 26rpx;
              font-weight: bold;
              color: $text-primary;
            }
          }
        }
      }
    }
  }

  // 持仓卡片
  .holdings-card {
    .holdings-content {
      padding: 20rpx 30rpx;

      .add-stock-section {
        margin-bottom: 15rpx;

        .add-stock-btn {
          width: 100%;
          background: linear-gradient(135deg, rgba(0, 212, 170, 0.1) 0%, rgba(0, 168, 143, 0.05) 100%);
          border: 2px dashed rgba(0, 212, 170, 0.3);
          border-radius: 20rpx;
          padding: 15rpx;
          color: $primary-color;
          font-size: 28rpx;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 15rpx;
          transition: all 0.3s ease;

          &:active {
            background: linear-gradient(135deg, rgba(0, 212, 170, 0.2) 0%, rgba(0, 168, 143, 0.1) 100%);
            border-color: rgba(0, 212, 170, 0.5);
            transform: scale(0.98);
          }

          .add-icon {
            font-size: 32rpx;
            font-weight: bold;
          }

          .add-text {
            font-weight: 600;
          }
        }
      }

      .holdings-list {
        .holding-item {
          background: rgba(255, 255, 255, 0.02);
          border-radius: 20rpx;
          border: 1px solid rgba(255, 255, 255, 0.05);
          padding: 15rpx;
          margin-bottom: 15rpx;
          transition: all 0.3s ease;

          &:active {
            background: rgba(255, 255, 255, 0.05);
            border-color: rgba(0, 212, 170, 0.3);
            transform: translateY(-2rpx);
          }

          &:last-child {
            margin-bottom: 0;
          }

          .stock-info {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20rpx;
            padding-bottom: 15rpx;
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);

            .stock-basic {
              .stock-code {
                font-size: 28rpx;
                font-weight: bold;
                color: $primary-color;
                margin-right: 15rpx;
              }

              .stock-name {
                font-size: 24rpx;
                color: $text-secondary;
              }
            }

            .stock-price {
              text-align: right;

              .current-price {
                font-size: 26rpx;
                font-weight: bold;
                color: $text-primary;
                display: block;
                margin-bottom: 5rpx;
              }

              .price-change {
                font-size: 22rpx;
                font-weight: 600;
                padding: 4rpx 8rpx;
                border-radius: 8rpx;
                background: rgba(255, 255, 255, 0.05);
              }
            }
          }

          .position-info {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;

            .position-detail {
              .detail-row {
                display: flex;
                align-items: center;
                margin-bottom: 8rpx;

                &:last-child {
                  margin-bottom: 0;
                }

                .detail-label {
                  font-size: 22rpx;
                  color: $text-secondary;
                  width: 80rpx;
                }

                .detail-value {
                  font-size: 24rpx;
                  color: $text-primary;
                  font-weight: 500;
                }
              }
            }

            .position-pnl {
              text-align: right;

              .pnl-amount {
                font-size: 26rpx;
                font-weight: bold;
                margin-bottom: 5rpx;
              }

              .pnl-percent {
                font-size: 22rpx;
                font-weight: 600;
                padding: 4rpx 8rpx;
                border-radius: 8rpx;
                background: rgba(255, 255, 255, 0.05);
              }
            }
          }
        }
      }

      .empty-state {
        text-align: center;
        padding: 60rpx 20rpx;

        .empty-icon {
          font-size: 80rpx;
          margin-bottom: 20rpx;
        }

        .empty-text {
          font-size: 28rpx;
          color: $text-secondary;
          margin-bottom: 10rpx;
          display: block;
        }

        .empty-desc {
          font-size: 24rpx;
          color: $text-tertiary;
        }
      }
    }
  }

  // 交易记录卡片
  .transactions-card {
    .transactions-list {
      padding: 20rpx 30rpx 30rpx;

      .transaction-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 20rpx;
        margin-bottom: 15rpx;
        background: rgba(255, 255, 255, 0.02);
        border-radius: 15rpx;
        border: 1px solid rgba(255, 255, 255, 0.05);
        transition: all 0.3s ease;

        &:active {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(0, 212, 170, 0.3);
        }

        &:last-child {
          margin-bottom: 0;
        }

        .transaction-info {
          flex: 1;

          .stock-info {
            margin-bottom: 8rpx;

            .stock-code {
              font-size: 24rpx;
              font-weight: bold;
              color: $primary-color;
              margin-right: 12rpx;
            }

            .stock-name {
              font-size: 22rpx;
              color: $text-secondary;
            }
          }

          .transaction-details {
            .transaction-type {
              font-size: 20rpx;
              padding: 4rpx 8rpx;
              border-radius: 6rpx;
              margin-right: 12rpx;
              background: rgba(255, 255, 255, 0.1);
            }

            .transaction-date {
              font-size: 20rpx;
              color: $text-tertiary;
            }
          }
        }

        .transaction-amount {
          text-align: right;

          .amount-info {
            margin-bottom: 5rpx;

            .shares {
              font-size: 22rpx;
              color: $text-secondary;
              margin-right: 10rpx;
            }

            .price {
              font-size: 20rpx;
              color: $text-tertiary;
            }
          }

          .total-amount {
            font-size: 24rpx;
            font-weight: bold;
            color: $text-primary;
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

  // 创建组合弹窗样式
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
    animation: fadeIn 0.3s ease;

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .create-modal, .add-holding-modal {
      width: 100%;
      max-width: 600rpx;
      background: $card-bg;
      border-radius: 25rpx;
      border: 1px solid $border-color;
      backdrop-filter: blur(20rpx);
      overflow: hidden;
      animation: slideUp 0.3s ease;

      @keyframes slideUp {
        from {
          opacity: 0;
          transform: translateY(50rpx);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 30rpx;
        background: linear-gradient(135deg, rgba(0, 212, 170, 0.1) 0%, rgba(0, 168, 143, 0.05) 100%);
        border-bottom: 1px solid rgba(255, 255, 255, 0.05);

        .modal-title {
          font-size: 32rpx;
          font-weight: bold;
          color: $primary-color;
        }

        .modal-close {
          width: 50rpx;
          height: 50rpx;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 50%;
          transition: all 0.3s ease;

          &:active {
            background: rgba(255, 255, 255, 0.1);
            transform: scale(0.9);
          }

          .close-icon {
            font-size: 36rpx;
            color: $text-secondary;
            line-height: 1;
          }
        }
      }

      .modal-content {
        padding: 30rpx;

        .form-group {
          margin-bottom: 35rpx;

          &:last-child {
            margin-bottom: 0;
          }

          .form-label {
            display: flex;
            align-items: center;
            margin-bottom: 15rpx;

            .label-text {
              font-size: 26rpx;
              color: $text-primary;
              font-weight: 600;
            }

            .label-required {
              font-size: 24rpx;
              color: $danger-color;
              margin-left: 5rpx;
            }
          }

          .form-input {
            width: 100%;
            padding: 20rpx 25rpx;
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid $border-color;
            border-radius: 15rpx;
            font-size: 28rpx;
            color: $text-primary;
            transition: all 0.3s ease;

            &:focus {
              border-color: $primary-color;
              background: rgba(0, 212, 170, 0.05);
            }

            &::placeholder {
              color: $text-tertiary;
            }
          }

          .form-textarea {
            width: 100%;
            min-height: 120rpx;
            padding: 20rpx 25rpx;
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid $border-color;
            border-radius: 15rpx;
            font-size: 26rpx;
            color: $text-primary;
            resize: none;
            transition: all 0.3s ease;

            &:focus {
              border-color: $primary-color;
              background: rgba(0, 212, 170, 0.05);
            }

            &::placeholder {
              color: $text-tertiary;
            }
          }

          .amount-input-wrapper, .price-input-wrapper {
            position: relative;
            display: flex;
            align-items: center;

            .currency-symbol {
              position: absolute;
              left: 25rpx;
              font-size: 28rpx;
              color: $primary-color;
              font-weight: bold;
              z-index: 1;
            }

            .amount-input, .price-input {
              padding-left: 60rpx;
              font-size: 32rpx;
              font-weight: bold;
            }
          }

          .shares-input-wrapper {
            position: relative;
            display: flex;
            align-items: center;

            .shares-input {
              padding-right: 60rpx;
              font-size: 32rpx;
              font-weight: bold;
            }

            .unit-text {
              position: absolute;
              right: 25rpx;
              font-size: 24rpx;
              color: $text-secondary;
              font-weight: bold;
              z-index: 1;
            }
          }

          .amount-tips, .shares-tips {
            display: flex;
            gap: 15rpx;
            margin-top: 15rpx;

            .tip-item {
              flex: 1;
              padding: 12rpx 0;
              text-align: center;
              background: rgba(255, 255, 255, 0.05);
              border-radius: 10rpx;
              font-size: 24rpx;
              color: $text-secondary;
              transition: all 0.3s ease;

              &:active {
                background: rgba(0, 212, 170, 0.1);
                color: $primary-color;
                transform: scale(0.95);
              }
            }
          }

          .price-actions {
            margin-top: 15rpx;

            .action-item {
              display: inline-block;
              padding: 8rpx 15rpx;
              background: rgba(0, 212, 170, 0.1);
              color: $primary-color;
              border-radius: 10rpx;
              font-size: 22rpx;
              transition: all 0.3s ease;

              &:active {
                background: rgba(0, 212, 170, 0.2);
                transform: scale(0.95);
              }
            }
          }

          .total-amount-display {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 20rpx;
            background: linear-gradient(135deg, rgba(0, 212, 170, 0.1) 0%, rgba(0, 168, 143, 0.05) 100%);
            border-radius: 15rpx;
            border: 1px solid rgba(0, 212, 170, 0.2);

            .total-label {
              font-size: 26rpx;
              color: $text-secondary;
              font-weight: 600;
            }

            .total-value {
              font-size: 30rpx;
              font-weight: bold;
              color: $primary-color;
            }
          }
        }
      }

      .modal-footer {
        display: flex;
        gap: 20rpx;
        padding: 30rpx;
        background: rgba(255, 255, 255, 0.02);

        .btn-cancel, .btn-confirm {
          flex: 1;
          padding: 25rpx;
          border-radius: 15rpx;
          font-size: 28rpx;
          font-weight: bold;
          text-align: center;
          transition: all 0.3s ease;

          &:active {
            transform: scale(0.98);
          }
        }

        .btn-cancel {
          background: rgba(255, 255, 255, 0.1);
          color: $text-secondary;
          border: 1px solid $border-color;

          &:active {
            background: rgba(255, 255, 255, 0.15);
            border-color: rgba(255, 255, 255, 0.2);
          }
        }

        .btn-confirm {
          background: linear-gradient(135deg, $primary-color 0%, #00a88f 100%);
          color: white;
          border: none;
          box-shadow: 0 8rpx 25rpx rgba(0, 212, 170, 0.3);

          &:active {
            box-shadow: 0 4rpx 15rpx rgba(0, 212, 170, 0.2);
          }

          &[disabled] {
            background: #666;
            opacity: 0.6;
            box-shadow: none;
            transform: none;
          }
        }
      }
    }
  }

  // 新增持仓弹窗特殊样式
  .add-holding-modal {
    max-width: 650rpx;

    .stock-picker {
      width: 100%;

      .picker-display {
        width: 100%;
        background: rgba(255, 255, 255, 0.02);
        border: 1px solid $border-color;
        border-radius: 15rpx;
        padding: 20rpx 25rpx;
        transition: all 0.3s ease;

        &:active {
          border-color: $primary-color;
          background: rgba(0, 212, 170, 0.05);
        }

        .selected-stock {
          display: flex;
          justify-content: space-between;
          align-items: center;

          .stock-code {
            font-size: 26rpx;
            font-weight: bold;
            color: $primary-color;
          }

          .stock-name {
            flex: 1;
            font-size: 24rpx;
            color: $text-primary;
            margin: 0 15rpx;
          }

          .current-price {
            font-size: 24rpx;
            font-weight: bold;
            color: $text-secondary;
          }
        }

        .placeholder {
          display: flex;
          justify-content: space-between;
          align-items: center;

          .placeholder-text {
            font-size: 26rpx;
            color: $text-tertiary;
          }

          .picker-arrow {
            font-size: 20rpx;
            color: $primary-color;
          }
        }
      }
    }
  }
</style>
