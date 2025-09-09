<template>
  <view class="strategy-edit-page">
    <!-- 策略基本信息 -->
    <view class="edit-section card">
      <view class="section-title">基本信息</view>
      <view class="form-group">
        <text class="form-label">策略名称</text>
        <input
            class="form-input"
            v-model="strategyForm.name"
            placeholder="请输入策略名称"
            maxlength="20"
        />
      </view>
      <view class="form-group">
        <text class="form-label">策略描述</text>
        <textarea
            class="form-textarea"
            v-model="strategyForm.description"
            placeholder="请描述策略的核心思路和预期效果"
            maxlength="100"
        />
      </view>
    </view>

    <!-- 买入规则设置 -->
    <view class="edit-section card">
      <view class="section-title">
        买入规则设置
        <view class="btn-box">
          <button class="add-btn" @tap="addBuyRuleGroup">+ 添加条件组</button>
        </view>
      </view>

      <view class="rule-groups">
        <view
            class="rule-group"
            v-for="(group, groupIndex) in strategyForm.buyRules"
            :key="groupIndex"
        >
          <!-- 条件组标题 -->
          <view class="rule-group-header">
            <view class="rule-type">
              {{ groupIndex === 0 ? 'IF' : 'ELIF' }}
            </view>
            <view class="rule-logic">
              <picker
                  class="logic-picker"
                  :value="getLogicPickerIndex(group.logic)"
                  :range="logicOptions"
                  range-key="label"
                  @change="onBuyLogicChange(groupIndex, $event)"
              >
                <view class="picker-text">{{ getLogicLabel(group.logic) }}</view>
              </picker>
            </view>
            <view class="rule-actions">
              <button
                  v-if="strategyForm.buyRules.length > 1"
                  class="remove-btn"
                  @tap="removeBuyRuleGroup(groupIndex)"
              >
                删除
              </button>
            </view>
          </view>

          <!-- 条件列表 -->
          <view class="conditions-list">
            <view
                class="condition-item"
                v-for="(condition, condIndex) in group.conditions"
                :key="condIndex"
            >
              <view class="condition-row">
                <!-- 条件类型选择 -->
                <picker
                    class="condition-picker type-picker"
                    :value="getConditionTypeIndex(condition.type)"
                    :range="conditionTypes"
                    range-key="label"
                    @change="onBuyConditionTypeChange(groupIndex, condIndex, $event)"
                >
                  <view class="picker-text">{{ getConditionTypeLabel(condition.type) || '选择类型' }}</view>
                </picker>

                <!-- 根据条件类型显示不同的输入框 -->
                <view v-if="condition.type === 'compare'" class="compare-condition">
                  <picker
                      class="condition-picker indicator-picker"
                      :value="getIndicatorIndex(condition.leftIndicator)"
                      :range="indicators"
                      range-key="name"
                      @change="onBuyLeftIndicatorChange(groupIndex, condIndex, $event)"
                  >
                    <view class="picker-text">{{ getIndicatorName(condition.leftIndicator) || '左指标' }}</view>
                  </picker>

                  <picker
                      class="condition-picker operator-picker"
                      :value="getOperatorIndex(condition.operator)"
                      :range="compareOperators"
                      range-key="label"
                      @change="onBuyConditionOperatorChange(groupIndex, condIndex, $event)"
                  >
                    <view class="picker-text">{{ getOperatorLabel(condition.operator) || '条件' }}</view>
                  </picker>

                  <!-- 右侧可以是指标或数值 -->
                  <picker
                      class="condition-picker right-type-picker"
                      :value="condition.rightType === 'indicator' ? 0 : 1"
                      :range="[{label: '指标'}, {label: '数值'}]"
                      range-key="label"
                      @change="onBuyRightTypeChange(groupIndex, condIndex, $event)"
                  >
                    <view class="picker-text">{{ condition.rightType === 'indicator' ? '指标' : '数值' }}</view>
                  </picker>

                  <picker
                      v-if="condition.rightType === 'indicator'"
                      class="condition-picker indicator-picker"
                      :value="getIndicatorIndex(condition.rightIndicator)"
                      :range="indicators"
                      range-key="name"
                      @change="onBuyRightIndicatorChange(groupIndex, condIndex, $event)"
                  >
                    <view class="picker-text">{{ getIndicatorName(condition.rightIndicator) || '右指标' }}</view>
                  </picker>

                  <input
                      v-else
                      class="condition-input"
                      v-model="condition.value"
                      placeholder="数值"
                      type="digit"
                  />
                </view>

                <!-- 特殊条件 -->
                <view v-else-if="condition.type === 'special'" class="special-condition">
                  <picker
                      class="condition-picker special-picker"
                      :value="getSpecialConditionIndex(condition.specialType)"
                      :range="specialConditions"
                      range-key="label"
                      @change="onBuySpecialTypeChange(groupIndex, condIndex, $event)"
                  >
                    <view class="picker-text">{{ getSpecialConditionLabel(condition.specialType) || '特殊条件' }}</view>
                  </picker>
                </view>

                <button
                    class="remove-condition-btn"
                    @tap="removeBuyCondition(groupIndex, condIndex)"
                >
                  ×
                </button>
              </view>

              <!-- 条件间的逻辑连接符 -->
              <view
                  v-if="condIndex < group.conditions.length - 1"
                  class="condition-connector"
              >
                {{ group.logic === 'and' ? 'AND' : 'OR' }}
              </view>
            </view>

            <button class="add-condition-btn" @tap="addBuyCondition(groupIndex)">
              + 添加条件
            </button>
          </view>
        </view>
      </view>
    </view>

    <!-- 卖出规则设置 -->
    <view class="edit-section card">
      <view class="section-title">
        卖出规则设置
        <view class="btn-box">
          <button class="add-btn" @tap="addSellRuleGroup">+ 添加条件组</button>
        </view>
      </view>

      <view class="rule-groups">
        <view
            class="rule-group"
            v-for="(group, groupIndex) in strategyForm.sellRules"
            :key="groupIndex"
        >
          <!-- 条件组标题 -->
          <view class="rule-group-header">
            <view class="rule-type">
              {{ groupIndex === 0 ? 'IF' : 'ELIF' }}
            </view>
            <view class="rule-logic">
              <picker
                  class="logic-picker"
                  :value="getLogicPickerIndex(group.logic)"
                  :range="logicOptions"
                  range-key="label"
                  @change="onSellLogicChange(groupIndex, $event)"
              >
                <view class="picker-text">{{ getLogicLabel(group.logic) }}</view>
              </picker>
            </view>
            <view class="rule-actions">
              <button
                  v-if="strategyForm.sellRules.length > 1"
                  class="remove-btn"
                  @tap="removeSellRuleGroup(groupIndex)"
              >
                删除
              </button>
            </view>
          </view>

          <!-- 条件列表 -->
          <view class="conditions-list">
            <view
                class="condition-item"
                v-for="(condition, condIndex) in group.conditions"
                :key="condIndex"
            >
              <view class="condition-row">
                <!-- 条件类型选择 -->
                <picker
                    class="condition-picker type-picker"
                    :value="getConditionTypeIndex(condition.type)"
                    :range="conditionTypes"
                    range-key="label"
                    @change="onSellConditionTypeChange(groupIndex, condIndex, $event)"
                >
                  <view class="picker-text">{{ getConditionTypeLabel(condition.type) || '选择类型' }}</view>
                </picker>

                <!-- 根据条件类型显示不同的输入框 -->
                <view v-if="condition.type === 'compare'" class="compare-condition">
                  <picker
                      class="condition-picker indicator-picker"
                      :value="getIndicatorIndex(condition.leftIndicator)"
                      :range="indicators"
                      range-key="name"
                      @change="onSellLeftIndicatorChange(groupIndex, condIndex, $event)"
                  >
                    <view class="picker-text">{{ getIndicatorName(condition.leftIndicator) || '左指标' }}</view>
                  </picker>

                  <picker
                      class="condition-picker operator-picker"
                      :value="getOperatorIndex(condition.operator)"
                      :range="compareOperators"
                      range-key="label"
                      @change="onSellConditionOperatorChange(groupIndex, condIndex, $event)"
                  >
                    <view class="picker-text">{{ getOperatorLabel(condition.operator) || '条件' }}</view>
                  </picker>

                  <!-- 右侧可以是指标或数值 -->
                  <picker
                      class="condition-picker right-type-picker"
                      :value="condition.rightType === 'indicator' ? 0 : 1"
                      :range="[{label: '指标'}, {label: '数值'}]"
                      range-key="label"
                      @change="onSellRightTypeChange(groupIndex, condIndex, $event)"
                  >
                    <view class="picker-text">{{ condition.rightType === 'indicator' ? '指标' : '数值' }}</view>
                  </picker>

                  <picker
                      v-if="condition.rightType === 'indicator'"
                      class="condition-picker indicator-picker"
                      :value="getIndicatorIndex(condition.rightIndicator)"
                      :range="indicators"
                      range-key="name"
                      @change="onSellRightIndicatorChange(groupIndex, condIndex, $event)"
                  >
                    <view class="picker-text">{{ getIndicatorName(condition.rightIndicator) || '右指标' }}</view>
                  </picker>

                  <input
                      v-else
                      class="condition-input"
                      v-model="condition.value"
                      placeholder="数值"
                      type="digit"
                  />
                </view>

                <!-- 特殊条件 -->
                <view v-else-if="condition.type === 'special'" class="special-condition">
                  <picker
                      class="condition-picker special-picker"
                      :value="getSpecialConditionIndex(condition.specialType)"
                      :range="specialConditions"
                      range-key="label"
                      @change="onSellSpecialTypeChange(groupIndex, condIndex, $event)"
                  >
                    <view class="picker-text">{{ getSpecialConditionLabel(condition.specialType) || '特殊条件' }}</view>
                  </picker>
                </view>

                <button
                    class="remove-condition-btn"
                    @tap="removeSellCondition(groupIndex, condIndex)"
                >
                  ×
                </button>
              </view>

              <!-- 条件间的逻辑连接符 -->
              <view
                  v-if="condIndex < group.conditions.length - 1"
                  class="condition-connector"
              >
                {{ group.logic === 'and' ? 'AND' : 'OR' }}
              </view>
            </view>

            <button class="add-condition-btn" @tap="addSellCondition(groupIndex)">
              + 添加条件
            </button>
          </view>
        </view>
      </view>
    </view>

    <!-- 风险控制 -->
    <view class="edit-section card">
      <view class="section-title">风险控制</view>
      <view class="form-group">
        <text class="form-label">止损比例 (%)</text>
        <input
            class="form-input"
            v-model="strategyForm.stopLoss"
            placeholder="如：-5"
            type="digit"
        />
      </view>
      <view class="form-group">
        <text class="form-label">止盈比例 (%)</text>
        <input
            class="form-input"
            v-model="strategyForm.takeProfit"
            placeholder="如：15"
            type="digit"
        />
      </view>
      <view class="form-group">
        <text class="form-label">单笔最大投入比例 (%)</text>
        <input
            class="form-input"
            v-model="strategyForm.maxPositionPercent"
            placeholder="如：20"
            type="digit"
        />
      </view>
    </view>

    <!-- 保存按钮 -->
    <view class="save-actions">
      <button class="btn-secondary" @tap="previewStrategy">预览回测</button>
      <button class="btn-primary" @tap="saveStrategy">保存策略</button>
    </view>
  </view>
</template>

<script>
import api from '../../util/api.js';

export default {
  data() {
    const createDefaultCondition = () => {
      return {
        type: 'compare',
        leftIndicator: '',
        operator: '',
        rightType: 'value',
        rightIndicator: '',
        value: '',
        specialType: ''
      };
    };

    return {
      strategyId: null,
      updateCounter: 0, // 用于强制更新
      strategyForm: {
        name: '',
        description: '',
        buyRules: [
          {
            logic: 'and',
            conditions: [
              createDefaultCondition()
            ]
          }
        ],
        sellRules: [
          {
            logic: 'and',
            conditions: [
              createDefaultCondition()
            ]
          }
        ],
        stopLoss: '',
        takeProfit: '',
        maxPositionPercent: '20'
      },

      // 逻辑选项
      logicOptions: [
        { value: 'and', label: '且 (AND)' },
        { value: 'or', label: '或 (OR)' }
      ],

      // 条件类型
      conditionTypes: [
        { value: 'compare', label: '比较条件' },
        { value: 'special', label: '特殊条件' }
      ],

      // 指标选项
      indicators: [
        { value: 'price', name: '收盘价' },
        { value: 'open', name: '开盘价' },
        { value: 'high', name: '最高价' },
        { value: 'low', name: '最低价' },
        { value: 'volume', name: '成交量' },
        { value: 'ma5', name: 'MA5' },
        { value: 'ma10', name: 'MA10' },
        { value: 'ma20', name: 'MA20' },
        { value: 'ma30', name: 'MA30' },
        { value: 'ma60', name: 'MA60' },
        { value: 'rsi6', name: 'RSI6' },
        { value: 'rsi12', name: 'RSI12' },
        { value: 'rsi24', name: 'RSI24' },
        { value: 'macd', name: 'MACD' },
        { value: 'macd_signal', name: 'MACD信号线' },
        { value: 'macd_histogram', name: 'MACD柱状图' },
        { value: 'kdj_k', name: 'KDJ-K' },
        { value: 'kdj_d', name: 'KDJ-D' },
        { value: 'kdj_j', name: 'KDJ-J' },
        { value: 'boll_up', name: '布林上轨' },
        { value: 'boll_mid', name: '布林中轨' },
        { value: 'boll_down', name: '布林下轨' },
        { value: 'cci', name: 'CCI' },
        { value: 'williams_r', name: 'Williams %R' }
      ],

      // 比较操作符
      compareOperators: [
        { value: '>', label: '大于 (>)' },
        { value: '<', label: '小于 (<)' },
        { value: '>=', label: '大于等于 (>=)' },
        { value: '<=', label: '小于等于 (<=)' },
        { value: '==', label: '等于 (==)' },
        { value: '!=', label: '不等于 (!=)' },
        { value: 'cross_above', label: '上穿' },
        { value: 'cross_below', label: '下穿' }
      ],

      // 特殊条件
      specialConditions: [
        { value: 'macd_golden_cross', label: 'MACD金叉' },
        { value: 'macd_death_cross', label: 'MACD死叉' },
        { value: 'kdj_golden_cross', label: 'KDJ金叉' },
        { value: 'kdj_death_cross', label: 'KDJ死叉' },
        { value: 'rsi_oversold', label: 'RSI超卖' },
        { value: 'rsi_overbought', label: 'RSI超买' },
        { value: 'volume_surge', label: '成交量放量' },
        { value: 'price_break_boll_up', label: '价格突破布林上轨' },
        { value: 'price_break_boll_down', label: '价格跌破布林下轨' }
      ]
    }
  },

  onLoad(options) {
    if (options.id) {
      this.strategyId = options.id;
      this.loadStrategy();
    }
  },

  methods: {
	// 生成唯一ID
	generateId() {
	  return Date.now() + '_' + Math.random().toString(36).substr(2, 9);
	},

	// 创建默认条件并分配唯一ID
	createDefaultCondition() {
	  return {
		type: 'compare',
		leftIndicator: '',
		operator: '',
		rightType: 'value',
		rightIndicator: '',
		value: '',
		specialType: ''
	  };
	},

	// 触发更新
	triggerUpdate() {
	  this.updateCounter++;
	  this.$nextTick(() => {
		this.$forceUpdate();
	  });
	},

	// 加载已有策略
	async loadStrategy() {
	  try {
		const strategy = await api.getStrategyById(this.strategyId);

		const riskControls = typeof strategy.riskControls === 'string'
			? JSON.parse(strategy.riskControls)
			: strategy.riskControls;

		const buyConditions = typeof strategy.buyConditions === 'string'
			? JSON.parse(strategy.buyConditions)
			: strategy.buyConditions;

		const sellConditions = typeof strategy.sellConditions === 'string'
			? JSON.parse(strategy.sellConditions)
			: strategy.sellConditions;

		// 为加载的数据添加唯一ID
		const addIdsToRules = (rules) => {
		  return rules.map(group => ({
			...group,
			conditions: group.conditions.map(condition => ({
			  ...condition
			}))
		  }));
		};

		this.strategyForm = {
		  name: strategy.name,
		  description: strategy.description,
		  buyRules: buyConditions ? addIdsToRules(buyConditions) : [
			{
			  logic: 'and',
			  conditions: [this.createDefaultCondition()]
			}
		  ],
		  sellRules: sellConditions ? addIdsToRules(sellConditions) : [
			{
			  logic: 'and',
			  conditions: [this.createDefaultCondition()]
			}
		  ],
		  stopLoss: riskControls?.stopLoss || '',
		  takeProfit: riskControls?.takeProfit || '',
		  maxPositionPercent: riskControls?.maxPositionPercent || ''
		};
	  } catch (error) {
		console.error("加载策略失败", error);
		uni.showToast({ title: '加载策略失败', icon: 'error' });
	  }
	},

	// 获取默认条件结构
	getDefaultCondition() {
	  return this.createDefaultCondition();
	},

	// 添加买入规则组
	addBuyRuleGroup() {
	  const newGroup = {
		logic: 'and',
		conditions: [this.createDefaultCondition()]
	  };
	  this.strategyForm.buyRules.push(newGroup);
	},

	// 添加卖出规则组
	addSellRuleGroup() {
	  const newGroup = {
		logic: 'and',
		conditions: [this.createDefaultCondition()]
	  };
	  this.strategyForm.sellRules.push(newGroup);
	},

	// 删除买入规则组
	removeBuyRuleGroup(groupIndex) {
	  this.strategyForm.buyRules.splice(groupIndex, 1);
	},

	// 删除卖出规则组
	removeSellRuleGroup(groupIndex) {
	  this.strategyForm.sellRules.splice(groupIndex, 1);
	},

	// 添加买入条件
	addBuyCondition(groupIndex) {
	  this.strategyForm.buyRules[groupIndex].conditions.push(this.createDefaultCondition());
	},

	// 添加卖出条件
	addSellCondition(groupIndex) {
	  this.strategyForm.sellRules[groupIndex].conditions.push(this.createDefaultCondition());
	},

	// 删除买入条件
	removeBuyCondition(groupIndex, condIndex) {
	  const conditions = this.strategyForm.buyRules[groupIndex].conditions;
	  if (conditions.length > 1) {
		conditions.splice(condIndex, 1);
	  }
	},

	// 删除卖出条件
	removeSellCondition(groupIndex, condIndex) {
	  const conditions = this.strategyForm.sellRules[groupIndex].conditions;
	  if (conditions.length > 1) {
		conditions.splice(condIndex, 1);
	  }
	},

	// 获取索引的辅助函数
	getLogicPickerIndex(value) {
	  const index = this.logicOptions.findIndex(item => item.value === value);
	  return index >= 0 ? index : 0;
	},

	getConditionTypeIndex(value) {
	  const index = this.conditionTypes.findIndex(item => item.value === value);
	  return index >= 0 ? index : 0;
	},

	getIndicatorIndex(value) {
	  const index = this.indicators.findIndex(item => item.value === value);
	  return index >= 0 ? index : 0;
	},

	getOperatorIndex(value) {
	  const index = this.compareOperators.findIndex(item => item.value === value);
	  return index >= 0 ? index : 0;
	},

	getSpecialConditionIndex(value) {
	  const index = this.specialConditions.findIndex(item => item.value === value);
	  return index >= 0 ? index : 0;
	},

	// 事件处理函数
	onBuyLogicChange(groupIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedLogic = this.logicOptions[selectedIndex].value;
	  this.$set(this.strategyForm.buyRules[groupIndex], 'logic', selectedLogic);
	},

	onSellLogicChange(groupIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedLogic = this.logicOptions[selectedIndex].value;
	  this.$set(this.strategyForm.sellRules[groupIndex], 'logic', selectedLogic);
	},

	// 强制更新视图
	forceUpdate() {
	  this.forceUpdateKey++;
	  this.$forceUpdate();
	},

	// 买入条件类型变化
	onBuyConditionTypeChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedType = this.conditionTypes[selectedIndex].value;

	  // 创建新的条件对象
	  const newCondition = {
		...this.createDefaultCondition(),
		type: selectedType
	  };

	  // 使用$set确保响应式更新
	  this.$set(this.strategyForm.buyRules[groupIndex].conditions, condIndex, newCondition);

	  // 强制更新
	  this.triggerUpdate();
	},

	// 卖出条件类型变化
	onSellConditionTypeChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedType = this.conditionTypes[selectedIndex].value;

	  // 创建新的条件对象
	  const newCondition = {
		...this.createDefaultCondition(),
		type: selectedType
	  };

	  // 使用$set确保响应式更新
	  this.$set(this.strategyForm.sellRules[groupIndex].conditions, condIndex, newCondition);

	  // 强制更新
	  this.triggerUpdate();
	},

	// 买入条件指标变化
	onBuyLeftIndicatorChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedValue = this.indicators[selectedIndex].value;
	  this.$set(this.strategyForm.buyRules[groupIndex].conditions[condIndex], 'leftIndicator', selectedValue);
	},

	onBuyRightIndicatorChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedValue = this.indicators[selectedIndex].value;
	  this.$set(this.strategyForm.buyRules[groupIndex].conditions[condIndex], 'rightIndicator', selectedValue);
	},

	// 卖出条件指标变化
	onSellLeftIndicatorChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedValue = this.indicators[selectedIndex].value;
	  this.$set(this.strategyForm.sellRules[groupIndex].conditions[condIndex], 'leftIndicator', selectedValue);
	},

	onSellRightIndicatorChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedValue = this.indicators[selectedIndex].value;
	  this.$set(this.strategyForm.sellRules[groupIndex].conditions[condIndex], 'rightIndicator', selectedValue);
	},

	// 操作符变化
	onBuyConditionOperatorChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedValue = this.compareOperators[selectedIndex].value;
	  this.$set(this.strategyForm.buyRules[groupIndex].conditions[condIndex], 'operator', selectedValue);
	},

	onSellConditionOperatorChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedValue = this.compareOperators[selectedIndex].value;
	  this.$set(this.strategyForm.sellRules[groupIndex].conditions[condIndex], 'operator', selectedValue);
	},

	// 右侧类型变化
	onBuyRightTypeChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedType = selectedIndex === 0 ? 'indicator' : 'value';
	  const condition = this.strategyForm.buyRules[groupIndex].conditions[condIndex];

	  this.$set(condition, 'rightType', selectedType);

	  // 清空相关字段
	  if (selectedType === 'indicator') {
		this.$set(condition, 'value', '');
	  } else {
		this.$set(condition, 'rightIndicator', '');
	  }
	},

	onSellRightTypeChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedType = selectedIndex === 0 ? 'indicator' : 'value';
	  const condition = this.strategyForm.sellRules[groupIndex].conditions[condIndex];

	  this.$set(condition, 'rightType', selectedType);

	  // 清空相关字段
	  if (selectedType === 'indicator') {
		this.$set(condition, 'value', '');
	  } else {
		this.$set(condition, 'rightIndicator', '');
	  }
	},

	// 特殊条件类型变化
	onBuySpecialTypeChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedValue = this.specialConditions[selectedIndex].value;
	  this.$set(this.strategyForm.buyRules[groupIndex].conditions[condIndex], 'specialType', selectedValue);

	  // 强制更新
	  this.triggerUpdate();
	},

	onSellSpecialTypeChange(groupIndex, condIndex, event) {
	  const selectedIndex = event.detail.value;
	  const selectedValue = this.specialConditions[selectedIndex].value;
	  this.$set(this.strategyForm.sellRules[groupIndex].conditions[condIndex], 'specialType', selectedValue);

	  // 强制更新
	  this.triggerUpdate();
	},

	// 获取标签的辅助函数
	getIndicatorName(value) {
	  const indicator = this.indicators.find(item => item.value === value);
	  return indicator ? indicator.name : '';
	},

	getOperatorLabel(value) {
	  const operator = this.compareOperators.find(item => item.value === value);
	  return operator ? operator.label : '';
	},

	getSpecialConditionLabel(value) {
	  const condition = this.specialConditions.find(item => item.value === value);
	  return condition ? condition.label : '';
	},

	getLogicLabel(value) {
	  const logic = this.logicOptions.find(item => item.value === value);
	  return logic ? logic.label : '';
	},

	getConditionTypeLabel(value) {
	  const type = this.conditionTypes.find(item => item.value === value);
	  return type ? type.label : '';
	},

	// 表单验证
	validateForm() {
	  if (!this.strategyForm.name.trim()) {
		uni.showToast({ title: '请输入策略名称', icon: 'error' });
		return false;
	  }

	  // 验证买入规则
	  for (let i = 0; i < this.strategyForm.buyRules.length; i++) {
		const group = this.strategyForm.buyRules[i];
		for (let j = 0; j < group.conditions.length; j++) {
		  const condition = group.conditions[j];
		  if (!this.validateCondition(condition, `买入规则${i+1}的条件${j+1}`)) {
			return false;
		  }
		}
	  }

	  // 验证卖出规则
	  for (let i = 0; i < this.strategyForm.sellRules.length; i++) {
		const group = this.strategyForm.sellRules[i];
		for (let j = 0; j < group.conditions.length; j++) {
		  const condition = group.conditions[j];
		  if (!this.validateCondition(condition, `卖出规则${i+1}的条件${j+1}`)) {
			return false;
		  }
		}
	  }

	  return true;
	},

	// 验证单个条件
	validateCondition(condition, prefix) {
	  if (!condition.type) {
		uni.showToast({ title: `${prefix}类型未选择`, icon: 'error' });
		return false;
	  }

	  switch (condition.type) {
		case 'compare':
		  if (!condition.leftIndicator || !condition.operator) {
			uni.showToast({ title: `${prefix}比较条件不完整`, icon: 'error' });
			return false;
		  }
		  if (condition.rightType === 'indicator' && !condition.rightIndicator) {
			uni.showToast({ title: `${prefix}右侧指标未选择`, icon: 'error' });
			return false;
		  }
		  if (condition.rightType === 'value' && (!condition.value || condition.value === '')) {
			uni.showToast({ title: `${prefix}数值未填写`, icon: 'error' });
			return false;
		  }
		  break;
		case 'special':
		  if (!condition.specialType) {
			uni.showToast({ title: `${prefix}特殊条件未选择`, icon: 'error' });
			return false;
		  }
		  break;
	  }
	  return true;
	},

	// 保存策略
	async saveStrategy() {
	  if (!this.validateForm()) return;

	  // 清理数据，移除可能的临时字段用于保存
	  const cleanRules = (rules) => {
		return rules.map(group => ({
		  logic: group.logic,
		  conditions: group.conditions.map(condition => {
			// 只保留必要的字段
			return {
			  type: condition.type,
			  leftIndicator: condition.leftIndicator,
			  operator: condition.operator,
			  rightType: condition.rightType,
			  rightIndicator: condition.rightIndicator,
			  value: condition.value,
			  specialType: condition.specialType
			};
		  })
		}));
	  };

	  const payload = {
		name: this.strategyForm.name,
		description: this.strategyForm.description,
		buyConditions: cleanRules(this.strategyForm.buyRules),
		sellConditions: cleanRules(this.strategyForm.sellRules),
		riskControls: {
		  stopLoss: parseFloat(this.strategyForm.stopLoss) || 0,
		  takeProfit: parseFloat(this.strategyForm.takeProfit) || 0,
		  maxPositionPercent: parseFloat(this.strategyForm.maxPositionPercent) || 0
		}
	  };

	  uni.showLoading({ title: '保存中...' });
	  try {
		if (this.strategyId) {
		  await api.updateStrategy(this.strategyId, payload);
		} else {
		  await api.createStrategy(payload);
		}
		uni.hideLoading();
		uni.showToast({ title: '策略保存成功' });

		setTimeout(() => {
		  uni.navigateBack();
		}, 1500);

	  } catch (error) {
		uni.hideLoading();
		console.error("保存策略失败", error);
		uni.showToast({ title: '保存失败', icon: 'error' });
	  }
	},

	// 预览策略
	previewStrategy() {
	  if (!this.validateForm()) return;

	  console.log('预览策略:', this.strategyForm);
	  uni.showToast({ title: '预览功能开发中' });
	}
  }
}
</script>

<style lang="scss" scoped>
.strategy-edit-page {
  padding: 20rpx;
  background: #1a1a1a;
  min-height: 100vh;
}

.card {
  background: rgba(255, 255, 255, 0.08);
  border-radius: 20rpx;
  backdrop-filter: blur(10rpx);
}

.edit-section {
  padding: 30rpx;
  margin-bottom: 20rpx;

  .section-title {
    font-size: 32rpx;
    font-weight: bold;
    margin-bottom: 25rpx;
    color: #00d4aa;
    display: flex;
    justify-content: space-between;
    align-items: center;

    .btn-box {
      display: flex;
      align-items: center;
    }

    .add-btn {
      background: #00d4aa;
      color: #fff;
      border: none;
      border-radius: 15rpx;
      padding: 10rpx 20rpx;
      font-size: 24rpx;
    }
  }
}

.form-group {
  margin-bottom: 25rpx;

  .form-label {
    display: block;
    font-size: 26rpx;
    margin-bottom: 10rpx;
    color: #8a8a8a;
  }

  .form-input, .form-textarea {
    width: 100%;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 15rpx;
    padding: 20rpx;
    color: white;
    font-size: 28rpx;
  }

  .form-textarea {
    height: 120rpx;
    resize: none;
  }
}

// 规则组样式
.rule-groups {
  .rule-group {
    margin-bottom: 30rpx;
    border: 2px solid rgba(0, 212, 170, 0.3);
    border-radius: 15rpx;
    overflow: hidden;

    .rule-group-header {
      background: rgba(0, 212, 170, 0.1);
      padding: 20rpx;
      display: flex;
      align-items: center;
      justify-content: space-between;

      .rule-type {
        background: #00d4aa;
        color: white;
        padding: 8rpx 16rpx;
        border-radius: 8rpx;
        font-size: 24rpx;
        font-weight: bold;
        min-width: 80rpx;
        text-align: center;
      }

      .rule-logic {
        flex: 1;
        margin: 0 20rpx;

        .logic-picker {
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 10rpx;
          padding: 15rpx;

          .picker-text {
            color: white;
            font-size: 26rpx;
            text-align: center;
          }
        }
      }

      .rule-actions {
        .remove-btn {
          background: rgba(255, 107, 107, 0.2);
          color: #ff6b6b;
          border: 1px solid rgba(255, 107, 107, 0.3);
          border-radius: 10rpx;
          padding: 10rpx 20rpx;
          font-size: 24rpx;
        }
      }
    }

    .conditions-list {
      padding: 20rpx;

      .condition-item {
        .condition-row {
          display: flex;
          align-items: center;
          gap: 10rpx;
          margin-bottom: 15rpx;
          padding: 15rpx;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 15rpx;
          flex-wrap: wrap;

          .condition-picker {
            background: rgba(255, 255, 255, 0.08);
            border: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 10rpx;
            padding: 12rpx;

            .picker-text {
              color: white;
              font-size: 22rpx;
              text-align: center;
            }
          }

          .type-picker {
            flex: 1;
            min-width: 120rpx;
          }

          .compare-condition, .special-condition {
            display: flex;
            align-items: center;
            gap: 10rpx;
            flex: 1;
            flex-wrap: wrap;
            min-width: 300rpx;
          }

          .indicator-picker {
            flex: 1.5;
            min-width: 100rpx;
          }

          .operator-picker {
            flex: 1;
            min-width: 80rpx;
          }

          .right-type-picker {
            flex: 0.8;
            min-width: 60rpx;
          }

          .special-picker {
            flex: 2;
            min-width: 150rpx;
          }

          .condition-input {
            flex: 1;
            background: rgba(255, 255, 255, 0.08);
            border: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 10rpx;
            padding: 10rpx;
            color: white;
            font-size: 22rpx;
            height: 21px;
            min-height: 21px;
            text-align: center;
            min-width: 80rpx;
          }

          .remove-condition-btn {
            width: 50rpx;
            height: 50rpx;
            background: rgba(255, 107, 107, 0.2);
            color: #ff6b6b;
            border: 1px solid rgba(255, 107, 107, 0.3);
            border-radius: 50%;
            font-size: 24rpx;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
        }

        .condition-connector {
          text-align: center;
          color: #00d4aa;
          font-weight: bold;
          font-size: 24rpx;
          margin: 10rpx 0;
          position: relative;

          &::before,
          &::after {
            content: '';
            position: absolute;
            top: 50%;
            width: 60rpx;
            height: 2rpx;
            background: rgba(0, 212, 170, 0.5);
          }

          &::before {
            right: 100%;
            margin-right: 20rpx;
          }

          &::after {
            left: 100%;
            margin-left: 20rpx;
          }
        }
      }

      .add-condition-btn {
        width: 100%;
        background: rgba(0, 212, 170, 0.1);
        color: #00d4aa;
        border: 1px dashed rgba(0, 212, 170, 0.3);
        border-radius: 15rpx;
        padding: 20rpx;
        font-size: 26rpx;
        margin-top: 15rpx;
      }
    }
  }
}

.save-actions {
  display: flex;
  gap: 20rpx;
  margin-top: 40rpx;

  button {
    flex: 1;
    padding: 25rpx;
    font-size: 28rpx;
    border-radius: 15rpx;
  }

  .btn-secondary {
    background: rgba(255, 255, 255, 0.1);
    color: white;
    border: 1px solid rgba(255, 255, 255, 0.2);
  }

  .btn-primary {
    background: #00d4aa;
    color: white;
    border: none;
  }
}
</style>
