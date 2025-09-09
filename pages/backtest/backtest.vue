<template>
  <view class="backtest-page">
    <!-- 回测参数设置 -->
    <view class="card backtest-params">
      <view class="section-title">回测参数</view>
      <view class="param-group">
        <view class="param-item">
          <text class="param-label">选择策略</text>
          <picker
              :value="selectedStrategyIndex"
              :range="strategies"
              range-key="name"
              @change="onStrategyChange"
          >
            <view class="strategy-picker">
              {{ selectedStrategyName }}
            </view>
          </picker>
        </view>

        <view class="param-item">
          <text class="param-label">选择股票</text>
          <picker
              :value="backtestParams.stockIndex"
              :range="followedStocks"
              range-key="stock_name"
              @change="onStockChange"
          >
            <view class="stock-picker">
              {{ selectedStockName }}
            </view>
          </picker>
        </view>

        <view class="param-item">
          <text class="param-label">回测起始日期</text>
          <picker mode="date" :value="backtestParams.startDate" @change="onStartDateChange">
            <view class="date-picker">{{ backtestParams.startDate }}</view>
          </picker>
        </view>

        <view class="param-item">
          <text class="param-label">回测结束日期</text>
          <picker mode="date" :value="backtestParams.endDate" @change="onEndDateChange">
            <view class="date-picker">{{ backtestParams.endDate }}</view>
          </picker>
        </view>

        <view class="param-item">
          <text class="param-label">初始资金 (万元)</text>
          <input
              class="param-input"
              v-model="backtestParams.initialCapital"
              type="digit"
              placeholder="请输入初始资金"
          />
        </view>

        <view class="param-item">
          <text class="param-label">是否免5</text>
          <switch
              :checked="backtestParams.isFree5"
              @change="onFree5Change"
              color="#00d4aa"
          />
        </view>

        <view class="param-tip" v-if="!backtestParams.isFree5">
          <text class="tip-text">* 手续费最低收取5元</text>
        </view>
      </view>

      <button
          class="btn-primary"
          @tap="runBacktest"
          :disabled="isRunning || !canRunBacktest"
      >
        {{ isRunning ? '回测中...' : '开始回测' }}
      </button>

      <view class="validation-tip" v-if="!canRunBacktest && !isRunning">
        <text class="tip-text">请完善所有回测参数</text>
      </view>
    </view>

    <!-- 回测结果 -->
    <view class="backtest-results" v-if="backtestResult">
      <!-- 整体表现 -->
      <view class="card result-summary">
        <view class="section-title">回测结果</view>
        <view class="summary-metrics">
          <view class="metric-row">
            <view class="metric-item">
              <view class="metric-label">总收益率</view>
              <view class="metric-value" :class="backtestResult.totalReturn >= 0 ? 'text-success' : 'text-danger'">
                {{ formatReturn(backtestResult.totalReturn) }}%
              </view>
            </view>
            <view class="metric-item">
              <view class="metric-label">年化收益率</view>
              <view class="metric-value" :class="backtestResult.annualReturn >= 0 ? 'text-success' : 'text-danger'">
                {{ formatReturn(backtestResult.annualReturn) }}%
              </view>
            </view>
          </view>
          <view class="metric-row">
            <view class="metric-item">
              <view class="metric-label">最大回撤</view>
              <view class="metric-value text-danger">{{ formatReturn(backtestResult.maxDrawdown) }}%</view>
            </view>
            <view class="metric-item">
              <view class="metric-label">最终资产</view>
              <view class="metric-value">¥{{ formatNumber(backtestResult.finalEquity) }}</view>
            </view>
          </view>
        </view>
      </view>

      <!-- 交易统计 -->
      <view class="card trade-stats">
        <view class="section-title">交易统计</view>
        <view class="stats-grid">
          <view class="stat-item">
            <view class="stat-value">{{ backtestResult.totalTrades }}</view>
            <view class="stat-label">总交易次数</view>
          </view>
          <view class="stat-item">
            <view class="stat-value text-success">{{ backtestResult.winningTrades }}</view>
            <view class="stat-label">盈利交易</view>
          </view>
          <view class="stat-item">
            <view class="stat-value text-danger">{{ backtestResult.losingTrades }}</view>
            <view class="stat-label">亏损交易</view>
          </view>
          <view class="stat-item">
            <view class="stat-value">{{ formatReturn(backtestResult.winRate) }}%</view>
            <view class="stat-label">胜率</view>
          </view>
        </view>
      </view>

      <!-- 收益曲线图 -->
      <view class="card chart-section">
        <view class="chart-header">
          <view class="section-title">
            <text>收益曲线</text>
            <view class="chart-legend">
              <view class="legend-item">
                <view class="legend-color strategy-color"></view>
                <text class="legend-text">策略收益</text>
              </view>
              <view class="legend-item" v-if="showBenchmark">
                <view class="legend-color benchmark-color"></view>
                <text class="legend-text">基准收益</text>
              </view>
            </view>
          </view>
        </view>

        <!-- 图表控制 -->
        <view class="chart-controls">
          <view class="control-group">
            <text class="control-label">显示类型:</text>
            <view class="tab-buttons">
              <view
                  class="tab-button"
                  :class="{ active: chartType === 'equity' }"
                  @tap="switchChartType('equity')"
              >
                资产曲线
              </view>
              <view
                  class="tab-button"
                  :class="{ active: chartType === 'return' }"
                  @tap="switchChartType('return')"
              >
                收益率
              </view>
            </view>
          </view>
          <view class="control-group">
            <switch
                :checked="showBenchmark"
                @change="onBenchmarkToggle"
                color="#00d4aa"
                style="transform: scale(0.7);"
            />
            <text class="control-label">显示基准</text>
          </view>
        </view>

        <!-- ECharts图表容器 -->
        <view class="chart-container">
          <ec-canvas
              v-if="showChart"
              id="mychart-dom-backtest"
              canvas-id="mychart-canvas-backtest"
              :ec="ec"
              class="chart-canvas"
              @canvasToTempFilePath="canvasToTempFilePath"
              disable-scroll="true"
              @init="onEcCanvasInit"
          ></ec-canvas>
          <view v-else class="chart-placeholder">
            <text>{{ chartPlaceholderText }}</text>
          </view>
        </view>

        <!-- 图表信息 -->
        <view class="chart-info">
          <view class="info-item">
            <text class="info-label">数据点数:</text>
            <text class="info-value">{{ chartDataPoints }}</text>
          </view>
          <view class="info-item">
            <text class="info-label">时间跨度:</text>
            <text class="info-value">{{ chartTimeSpan }}</text>
          </view>
        </view>
      </view>

      <!-- 交易记录 -->
      <view class="card trade-records">
        <view class="section-title">最近交易记录</view>
        <view class="record-list">
          <view class="record-item" v-for="record in recentTradeRecords" :key="record.id">
            <view class="record-info">
              <view class="stock-info">
                <text class="stock-code">{{ record.stockCode }}</text>
                <text class="stock-name">{{ record.stockName }}</text>
              </view>
              <view class="trade-info">
                <text class="trade-type" :class="record.type === 'buy' ? 'text-success' : 'text-danger'">
                  {{ record.type === 'buy' ? '买入' : '卖出' }}
                </text>
                <text class="trade-date">{{ record.date }}</text>
              </view>
            </view>
            <view class="record-details">
              <view class="trade-price">¥{{ record.price }}</view>
              <view class="trade-return" :class="record.pnLPercent >= 0 ? 'text-success' : 'text-danger'" v-if="record.pnLPercent !== undefined">
                {{ formatReturn(record.pnLPercent) }}%
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import api from "@/util/api";
import { formatDate } from "@/util/format";

export default {
  data() {
    return {
      strategies: [],
      followedStocks: [],
      selectedStrategyIndex: 0,
      selectStrategyId: 0,
      backtestParams: {
        stockIndex: -1,
        startDate: '2020-01-01',
        endDate: '',
        initialCapital: '100',
        isFree5: true
      },
      isRunning: false,
      backtestResult: null,
      chartType: 'equity', // 'equity' 或 'return'
      showBenchmark: false,
      ec: {},
      chart: null,
      chartReady: false,
      showChart: false,
      chartPlaceholderText: '暂无图表数据',
      chartInitTimeout: null,
      chartComponent: null
    };
  },
  computed: {
    canRunBacktest() {
      return (
          this.strategies.length > 0 &&
          this.followedStocks.length > 0 &&
          this.selectStrategyId > 0 &&
          this.backtestParams.stockIndex >= 0 &&
          this.backtestParams.initialCapital > 0 &&
          this.isValidDateRange
      );
    },
    isValidDateRange() {
      return new Date(this.backtestParams.startDate) < new Date(this.backtestParams.endDate);
    },
    recentTradeRecords() {
      return this.backtestResult && this.backtestResult.tradeRecords ? this.backtestResult.tradeRecords.slice(0, 10) : [];
    },
    selectedStrategyName() {
      if (!this.strategies || this.strategies.length === 0 || !this.selectStrategyId) {
        return '请选择策略';
      }
      const strategy = this.strategies.find(item => item.id === this.selectStrategyId);
      return strategy && strategy.name ? strategy.name : '请选择策略';
    },
    selectedStockName() {
      if (!this.followedStocks || this.followedStocks.length === 0 || this.backtestParams.stockIndex < 0) {
        return '请选择股票';
      }
      const stock = this.followedStocks[this.backtestParams.stockIndex];
      return stock && stock.stock_name ? stock.stock_name : '请选择股票';
    },
    chartDataPoints() {
      return this.backtestResult && this.backtestResult.equityCurve ? this.backtestResult.equityCurve.length : 0;
    },
    chartTimeSpan() {
      if (!this.backtestResult || !this.backtestResult.equityCurve || this.backtestResult.equityCurve.length === 0) {
        return '-';
      }
      const start = this.backtestResult.equityCurve[0].date;
      const end = this.backtestResult.equityCurve[this.backtestResult.equityCurve.length - 1].date;
      return `${start} 至 ${end}`;
    }
  },
  created() {
    // 初始化图表配置
    this.initEcConfig();
  },
  onLoad(options) {
    // 设置默认结束日期为昨天
    const today = new Date();
    today.setDate(today.getDate() - 1);
    this.backtestParams.endDate = formatDate(today);

    // 初始化图表配置
    this.initEcConfig();

    // 加载数据
    this.loadData(options.strategyId);
  },
  onUnload() {
    // 页面卸载时清理定时器
    if (this.chartInitTimeout) {
      clearTimeout(this.chartInitTimeout);
    }
  },
  methods: {
    initEcConfig() {
      this.ec = {
        onInit: (canvas, width, height, dpr) => {
          console.log('ECharts onInit 被调用', { width, height, dpr });
          return this.initChart(canvas, width, height, dpr);
        }
      };
    },

    async loadData(strategyId) {
      try {
        uni.showLoading({ title: '加载数据中...' });

        const [strategiesRes, stocksRes] = await Promise.all([
          api.getUserStrategies(),
          api.getFollowedStocks()
        ]);

        this.strategies = strategiesRes || [];
        this.followedStocks = stocksRes || [];

        if (this.strategies.length > 0) {
          if (strategyId) {
            const index = this.strategies.findIndex(item => item.id == strategyId);
            this.selectedStrategyIndex = index >= 0 ? index : 0;
            this.selectStrategyId = index >= 0 ? this.strategies[index].id : this.strategies[0].id;
          } else {
            this.selectedStrategyIndex = 0;
            this.selectStrategyId = this.strategies[0].id;
          }
        } else {
          this.selectedStrategyIndex = 0;
          this.selectStrategyId = 0;
        }

        if (this.followedStocks.length > 0) {
          this.backtestParams.stockIndex = 0;
        } else {
          this.backtestParams.stockIndex = -1;
        }

        uni.hideLoading();
      } catch (error) {
        uni.hideLoading();
        uni.showToast({
          title: '数据加载失败',
          icon: 'none',
          duration: 2000
        });
        console.error('加载数据失败:', error);
      }
    },

    onStrategyChange(e) {
      const index = parseInt(e.detail.value);
      this.selectedStrategyIndex = index;
      if (index >= 0 && index < this.strategies.length && this.strategies[index]) {
        this.selectStrategyId = this.strategies[index].id;
      } else {
        this.selectStrategyId = 0;
      }
    },

    onStockChange(e) {
      this.backtestParams.stockIndex = parseInt(e.detail.value);
    },

    onStartDateChange(e) {
      this.backtestParams.startDate = e.detail.value;
    },

    onEndDateChange(e) {
      this.backtestParams.endDate = e.detail.value;
    },

    onFree5Change(e) {
      this.backtestParams.isFree5 = e.detail.value;
    },

    switchChartType(type) {
      console.log('切换图表类型:', type, '图表状态:', {
        chartReady: this.chartReady,
        hasChart: !!this.chart,
        hasData: !!(this.backtestResult && this.backtestResult.equityCurve)
      });
      this.chartType = type;
      if (this.chartReady && this.chart && this.backtestResult && this.backtestResult.equityCurve) {
        this.updateChart();
      } else {
        console.log('图表或数据未准备好，无法切换');
      }
    },

    onBenchmarkToggle(e) {
      console.log('切换基准显示:', e.detail.value, '图表状态:', {
        chartReady: this.chartReady,
        hasChart: !!this.chart,
        hasData: !!(this.backtestResult && this.backtestResult.equityCurve)
      });
      this.showBenchmark = e.detail.value;
      if (this.chartReady && this.chart && this.backtestResult && this.backtestResult.equityCurve) {
        this.updateChart();
      } else {
        console.log('图表或数据未准备好，无法切换基准');
      }
    },

    async runBacktest() {
      if (this.isRunning || !this.canRunBacktest) return;

      this.isRunning = true;
      uni.showLoading({ title: '回测中...' });

      try {
        const selectedStock = this.followedStocks[this.backtestParams.stockIndex];
        const params = {
          startDate: this.backtestParams.startDate,
          endDate: this.backtestParams.endDate,
          initialCapital: parseFloat(this.backtestParams.initialCapital) * 10000,
          stockInfoId: selectedStock ? selectedStock.stock_info_id : null,
          strategyId: this.selectStrategyId,
          isFree5: this.backtestParams.isFree5
        };

        const result = await api.runBacktest(params);

        if (!result || !result.equityCurve || !Array.isArray(result.equityCurve)) {
          throw new Error('回测数据格式错误：缺少equityCurve数据');
        }

        if (result.equityCurve.length === 0) {
          throw new Error('回测数据为空');
        }

        this.backtestResult = result;
        console.log('回测数据获取成功:', {
          hasEquityCurve: !!result.equityCurve,
          dataLength: result.equityCurve ? result.equityCurve.length : 0,
          firstPoint: result.equityCurve ? result.equityCurve[0] : null
        });

        // 启用图表显示
        this.showChart = true;
        this.chartPlaceholderText = '正在初始化图表...';

        uni.showToast({ title: '回测完成', icon: 'success', duration: 1500 });

        // 等待DOM更新和图表初始化
        this.waitForChartInit();

      } catch (error) {
        console.error('回测失败:', error);
        uni.showToast({
          title: error.message || '回测失败',
          icon: 'none',
          duration: 2000
        });
      } finally {
        uni.hideLoading();
        this.isRunning = false;
      }
    },

    waitForChartInit() {
      console.log('开始等待图表初始化...');

      // 确保图表组件重新渲染
      this.showChart = false;
      this.chartReady = false;
      this.chart = null;

      this.$nextTick(() => {
        // 重新初始化配置
        this.initEcConfig();
        this.showChart = true;

        // 给组件更多时间初始化
        setTimeout(() => {
          if (!this.chartReady) {
            console.log('图表仍未初始化，尝试强制更新');
            // 触发一次更新
            this.$forceUpdate();
          }
        }, 1000);
      });
    },

    handleChartInitFailure() {
      console.log('图表初始化失败，尝试重新初始化...');
      this.chartPlaceholderText = '正在重新初始化图表...';

      // 完全重置图表状态
      this.chart = null;
      this.chartReady = false;

      // 延迟重新尝试
      setTimeout(() => {
        this.initEcConfig();
        this.showChart = false;
        this.$nextTick(() => {
          this.showChart = true;

          // 最后一次尝试
          setTimeout(() => {
            if (this.chartReady && this.chart) {
              this.updateChart();
            } else {
              this.chartPlaceholderText = '图表初始化失败，请刷新页面重试';
              console.error('图表初始化最终失败');
            }
          }, 1000);
        });
      }, 1000);
    },

    initChart(canvas, width, height, dpr) {
      console.log('开始初始化ECharts图表:', { width, height, dpr });

      try {
        if (!canvas) {
          console.error('Canvas对象为空');
          return null;
        }

        // const chart = echarts.init(canvas, null, {
        //   width: width,
        //   height: height,
        //   devicePixelRatio: dpr
        // });

        // if (!chart) {
        //   console.error('ECharts初始化返回空对象');
        //   return null;
        // }

        // 微信小程序特有
        if (canvas.setChart) {
          canvas.setChart(chart);
        }

        this.chart = chart;
        this.chartReady = true;

        console.log('ECharts图表初始化成功');

        // 如果已有数据，立即更新图表
        if (this.backtestResult && this.backtestResult.equityCurve) {
          setTimeout(() => {
            this.updateChart();
          }, 100);
        }

        return chart;
      } catch (error) {
        console.error('ECharts图表初始化失败:', error);
        this.chartReady = false;
        return null;
      }
    },

    updateChart() {
      console.log('开始更新图表，当前状态:', {
        chartReady: this.chartReady,
        hasChart: !!this.chart,
        hasData: !!(this.backtestResult && this.backtestResult.equityCurve),
        dataLength: this.backtestResult && this.backtestResult.equityCurve ? this.backtestResult.equityCurve.length : 0,
        chartType: this.chartType
      });

      if (!this.chartReady || !this.chart) {
        console.warn('图表未就绪，跳过更新');
        return;
      }

      if (!this.backtestResult || !this.backtestResult.equityCurve) {
        console.warn('回测数据不存在，跳过更新');
        return;
      }

      try {
        console.log('开始生成图表配置...');
        const equityCurve = this.backtestResult.equityCurve;
        const dates = equityCurve.map(point => point.date);
        const initialEquity = parseFloat(this.backtestParams.initialCapital) * 10000;

        let series = [];
        let yAxisName = '';

        if (this.chartType === 'equity') {
          // 资产曲线 (万元)
          const equityData = equityCurve.map(point => (parseFloat(point.totalEquity) / 10000).toFixed(2));
          yAxisName = '资产价值 (万元)';

          series.push({
            name: '策略收益',
            type: 'line',
            data: equityData,
            smooth: true,
            symbol: 'none',
            lineStyle: {
              width: 3,
              color: {
                type: 'linear',
                x: 0, y: 0, x2: 1, y2: 0,
                colorStops: [
                  { offset: 0, color: '#00d4aa' },
                  { offset: 1, color: '#00a88f' }
                ]
              }
            },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(0, 212, 170, 0.4)' },
                  { offset: 1, color: 'rgba(0, 212, 170, 0.05)' }
                ]
              }
            }
          });

          // 基准线 (如果显示基准且有基准数据)
          if (this.showBenchmark && this.backtestResult.benchmarkReturn !== undefined) {
            // 根据基准收益率计算基准曲线
            const benchmarkData = equityCurve.map((point, index) => {
              // 假设基准是按年化收益率线性增长
              const days = index;
              const totalDays = equityCurve.length - 1;
              const benchmarkGrowth = totalDays > 0 ? (this.backtestResult.benchmarkReturn / 100) * (days / totalDays) : 0;
              return ((initialEquity * (1 + benchmarkGrowth)) / 10000).toFixed(2);
            });

            series.push({
              name: '基准收益',
              type: 'line',
              data: benchmarkData,
              smooth: true,
              symbol: 'none',
              lineStyle: {
                width: 2,
                color: '#ff9500',
                type: 'dashed'
              }
            });
          }
        } else {
          // 收益率曲线 (%)
          const returnData = equityCurve.map(point => {
            const currentEquity = parseFloat(point.totalEquity);
            return ((currentEquity - initialEquity) / initialEquity * 100).toFixed(2);
          });
          yAxisName = '收益率 (%)';

          series.push({
            name: '策略收益率',
            type: 'line',
            data: returnData,
            smooth: true,
            symbol: 'none',
            lineStyle: {
              width: 3,
              color: {
                type: 'linear',
                x: 0, y: 0, x2: 1, y2: 0,
                colorStops: [
                  { offset: 0, color: '#00d4aa' },
                  { offset: 1, color: '#00a88f' }
                ]
              }
            },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(0, 212, 170, 0.4)' },
                  { offset: 1, color: 'rgba(0, 212, 170, 0.05)' }
                ]
              }
            }
          });

          // 基准收益率线
          if (this.showBenchmark && this.backtestResult.benchmarkReturn !== undefined) {
            const benchmarkData = equityCurve.map((point, index) => {
              const days = index;
              const totalDays = equityCurve.length - 1;
              const benchmarkReturn = totalDays > 0 ? (this.backtestResult.benchmarkReturn / 100) * (days / totalDays) * 100 : 0;
              return benchmarkReturn.toFixed(2);
            });

            series.push({
              name: '基准收益率',
              type: 'line',
              data: benchmarkData,
              smooth: true,
              symbol: 'none',
              lineStyle: {
                width: 2,
                color: '#ff9500',
                type: 'dashed'
              }
            });
          }
        }

        const option = {
          backgroundColor: 'transparent',
          grid: {
            left: '5%',
            right: '5%',
            top: '10%',
            bottom: '15%',
            containLabel: true
          },
          tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            borderColor: '#00d4aa',
            borderWidth: 1,
            textStyle: {
              color: '#fff',
              fontSize: 12
            },
            axisPointer: {
              type: 'cross',
              crossStyle: {
                color: '#00d4aa',
                opacity: 0.6
              }
            },
            formatter: (params) => {
              let result = `<div style="margin-bottom: 5px; font-weight: bold; color: #00d4aa;">${params[0].axisValue}</div>`;
              params.forEach(param => {
                const suffix = this.chartType === 'equity' ? '万元' : '%';
                const color = param.color.colorStops ? param.color.colorStops[0].color : param.color;
                result += `<div style="color: ${color};">${param.seriesName}: ${param.value}${suffix}</div>`;
              });
              return result;
            }
          },
          xAxis: {
            type: 'category',
            data: dates,
            axisLine: {
              lineStyle: { color: 'rgba(255, 255, 255, 0.3)' }
            },
            axisLabel: {
              color: '#8a8a8a',
              fontSize: 10,
              interval: Math.floor(dates.length / 6), // 自动计算间隔
              formatter: function(value) {
                return value ? value.substring(5) : ''; // 只显示月-日
              }
            },
            axisTick: {
              show: false
            },
            splitLine: {
              show: false
            }
          },
          yAxis: {
            type: 'value',
            name: yAxisName,
            nameTextStyle: {
              color: '#8a8a8a',
              fontSize: 11
            },
            axisLine: {
              show: false
            },
            axisLabel: {
              color: '#8a8a8a',
              fontSize: 10,
              formatter: (value) => {
                if (this.chartType === 'return') {
                  return value + '%';
                }
                return value;
              }
            },
            axisTick: {
              show: false
            },
            splitLine: {
              lineStyle: {
                color: 'rgba(255, 255, 255, 0.1)',
                type: 'dashed'
              }
            }
          },
          series: series,
          animation: true,
          animationDuration: 1000,
          animationEasing: 'cubicOut'
        };

        console.log('图表配置生成完成，应用配置到图表');
        this.chart.setOption(option, true);
        this.chartPlaceholderText = '图表加载完成';
        console.log('图表更新完成');

      } catch (error) {
        console.error('更新图表失败:', error);
        this.chartPlaceholderText = '图表更新失败: ' + error.message;
      }
    },

    formatReturn(value) {
      if (value === undefined || value === null || isNaN(value)) return '0.00';
      const num = parseFloat(value);
      return (num >= 0 ? '+' : '') + num.toFixed(2);
    },

    formatNumber(value) {
      if (value === undefined || value === null || isNaN(value)) return '0.00';
      return parseFloat(value).toFixed(2);
    },

    // 处理canvas相关方法（微信小程序需要）
    canvasToTempFilePath(e) {
      console.log('canvasToTempFilePath', e);
    }
  }
}
</script>

<style lang="scss" scoped>
$primary-color: #00d4aa;
$danger-color: #ff6b6b;
$warning-color: #ff9500;
$card-bg: rgba(255, 255, 255, 0.02);
$border-color: rgba(255, 255, 255, 0.1);
$text-secondary: #8a8a8a;

.backtest-page {
  padding: 20rpx;
  background: #1a1a1a;
  min-height: 100vh;
}

.card {
  background: $card-bg;
  border-radius: 20rpx;
  border: 1px solid $border-color;
  padding: 30rpx;
  margin-bottom: 20rpx;
  backdrop-filter: blur(10rpx);
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  margin-bottom: 25rpx;
  color: $primary-color;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-header {
  .chart-legend {
    display: flex;
    gap: 20rpx;

    .legend-item {
      display: flex;
      align-items: center;
      gap: 8rpx;

      .legend-color {
        width: 20rpx;
        height: 4rpx;
        border-radius: 2rpx;

        &.strategy-color {
          background: linear-gradient(90deg, $primary-color 0%, #00a88f 100%);
        }

        &.benchmark-color {
          background: $warning-color;
        }
      }

      .legend-text {
        font-size: 22rpx;
        color: $text-secondary;
      }
    }
  }
}

.chart-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25rpx;
  padding: 20rpx;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 15rpx;
  border: 1px solid rgba(255, 255, 255, 0.05);

  .control-group {
    display: flex;
    align-items: center;
    gap: 15rpx;

    .control-label {
      font-size: 24rpx;
      color: $text-secondary;
    }

    .tab-buttons {
      display: flex;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 8rpx;
      overflow: hidden;

      .tab-button {
        padding: 10rpx 20rpx;
        font-size: 22rpx;
        color: $text-secondary;
        background: transparent;
        transition: all 0.3s ease;
        cursor: pointer;

        &:active {
          transform: scale(0.95);
        }

        &.active {
          background: $primary-color;
          color: white;
          font-weight: bold;
        }
      }
    }
  }
}

.chart-container {
  height: 400rpx;
  margin-bottom: 20rpx;
  border-radius: 15rpx;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.05);

  .chart-canvas {
    width: 100%;
    height: 100%;
  }

  .chart-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: $text-secondary;
    font-size: 24rpx;
  }
}

.chart-info {
  display: flex;
  justify-content: space-around;
  padding: 15rpx;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 10rpx;

  .info-item {
    text-align: center;

    .info-label {
      font-size: 22rpx;
      color: $text-secondary;
      display: block;
      margin-bottom: 5rpx;
    }

    .info-value {
      font-size: 24rpx;
      color: white;
      font-weight: bold;
    }
  }
}

.param-group {
  .param-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 25rpx;

    .param-label {
      font-size: 26rpx;
      color: $text-secondary;
      flex: 0 0 200rpx;
    }

    .strategy-picker,
    .stock-picker,
    .date-picker,
    .param-input {
      font-size: 26rpx;
      color: white;
      background: $card-bg;
      padding: 15rpx 20rpx;
      border-radius: 10rpx;
      border: 1px solid $border-color;
      flex: 1;
      text-align: right;
      max-width: 300rpx;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      transition: all 0.3s ease;

      &:active {
        border-color: $primary-color;
        background: rgba(0, 212, 170, 0.1);
      }
    }

    .param-input {
      width: 200rpx;
    }

    switch {
      transform: scale(0.8);
    }
  }
}

.param-tip,
.validation-tip {
  margin-top: 10rpx;
  text-align: center;

  .tip-text {
    font-size: 22rpx;
    color: $text-secondary;
  }
}

.validation-tip .tip-text {
  color: $danger-color;
}

.btn-primary {
  background: linear-gradient(135deg, $primary-color 0%, #00a88f 100%);
  color: white;
  border: none;
  padding: 25rpx;
  border-radius: 15rpx;
  font-size: 28rpx;
  font-weight: bold;
  margin-top: 30rpx;
  text-align: center;
  box-shadow: 0 8rpx 25rpx rgba(0, 212, 170, 0.3);
  transition: all 0.3s ease;

  &:active {
    transform: translateY(2rpx);
    box-shadow: 0 4rpx 15rpx rgba(0, 212, 170, 0.2);
  }

  &[disabled] {
    background: #666;
    opacity: 0.6;
    box-shadow: none;
    transform: none;
  }
}

.summary-metrics {
  .metric-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 25rpx;

    .metric-item {
      flex: 1;
      text-align: center;
      padding: 20rpx;
      background: rgba(255, 255, 255, 0.02);
      border-radius: 12rpx;
      margin: 0 10rpx;
      border: 1px solid rgba(255, 255, 255, 0.05);

      .metric-label {
        font-size: 24rpx;
        color: $text-secondary;
        margin-bottom: 12rpx;
      }

      .metric-value {
        font-size: 32rpx;
        font-weight: bold;
      }
    }
  }
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20rpx;

  .stat-item {
    text-align: center;
    padding: 25rpx;
    background: rgba(255, 255, 255, 0.02);
    border-radius: 12rpx;
    border: 1px solid rgba(255, 255, 255, 0.05);

    .stat-value {
      font-size: 36rpx;
      font-weight: bold;
      margin-bottom: 8rpx;
    }

    .stat-label {
      font-size: 22rpx;
      color: $text-secondary;
    }
  }
}

.record-list {
  .record-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 25rpx;
    margin-bottom: 15rpx;
    background: rgba(255, 255, 255, 0.02);
    border-radius: 12rpx;
    border: 1px solid rgba(255, 255, 255, 0.05);
    transition: all 0.3s ease;

    &:hover {
      background: rgba(255, 255, 255, 0.05);
      border-color: rgba(0, 212, 170, 0.3);
    }

    &:last-child {
      margin-bottom: 0;
    }

    .record-info {
      flex: 1;

      .stock-info {
        margin-bottom: 8rpx;

        .stock-code {
          font-size: 26rpx;
          font-weight: bold;
          margin-right: 15rpx;
          color: $primary-color;
        }

        .stock-name {
          font-size: 24rpx;
          color: $text-secondary;
        }
      }

      .trade-info {
        .trade-type {
          font-size: 22rpx;
          margin-right: 15rpx;
          padding: 4rpx 12rpx;
          border-radius: 6rpx;
          background: rgba(255, 255, 255, 0.1);
        }

        .trade-date {
          font-size: 22rpx;
          color: $text-secondary;
        }
      }
    }

    .record-details {
      text-align: right;

      .trade-price {
        font-size: 26rpx;
        font-weight: bold;
        margin-bottom: 5rpx;
      }

      .trade-return {
        font-size: 22rpx;
        font-weight: bold;
        padding: 4rpx 8rpx;
        border-radius: 4rpx;
        background: rgba(255, 255, 255, 0.05);
      }
    }
  }
}

.text-success {
  color: $primary-color;
}

.text-danger {
  color: $danger-color;
}
</style>
