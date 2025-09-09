<template>
  <view class="profile-container">
    <view class="user-card card">
      <view class="user-header">
        <view class="avatar-section" @tap="changeAvatar">
          <image class="avatar" :src="userInfo.avatar" mode="aspectFill" />
          <view class="avatar-badge">
            <text class="camera-icon">📷</text>
          </view>
        </view>
        <view class="user-info">
          <text class="username">{{ userInfo.nickname }}</text>
          <text class="user-level">{{ userInfo.level }}</text>
          <view class="user-stats">
            <text class="stat-item">投资经验: {{ userInfo.experience }}年</text>
            <text class="stat-item">风险偏好: {{ userInfo.riskLevel }}</text>
          </view>
        </view>
        <view class="settings-btn" @tap="goToSettings">
          <text class="settings-icon">⚙️</text>
        </view>
      </view>
    </view>

    <view class="menu-section">
      <view class="menu-group card">
        <view class="group-title">投资工具</view>
        <view class="menu-list">
          <view
              v-for="(item, index) in investmentTools"
              :key="index"
              class="menu-item"
              @tap="navigateTo(item.path)"
          >
            <view class="menu-icon" :style="{ background: item.bgColor }">
              <text>{{ item.icon }}</text>
            </view>
            <view class="menu-content">
              <text class="menu-title">{{ item.title }}</text>
              <text class="menu-desc">{{ item.desc }}</text>
            </view>
            <view class="menu-arrow">
              <text>›</text>
            </view>
          </view>
        </view>
      </view>

      <view class="menu-group card">
        <view class="group-title">账户管理</view>
        <view class="menu-list">
          <view
              v-for="(item, index) in accountTools"
              :key="index"
              class="menu-item"
              @tap="navigateTo(item.path)"
          >
            <view class="menu-icon" :style="{ background: item.bgColor }">
              <text>{{ item.icon }}</text>
            </view>
            <view class="menu-content">
              <text class="menu-title">{{ item.title }}</text>
              <text class="menu-desc">{{ item.desc }}</text>
            </view>
            <view class="menu-arrow">
              <text>›</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view class="stats-card card">
      <view class="card-title">本月数据统计</view>
      <view class="stats-grid">
        <view class="stat-item">
          <text class="stat-number">{{ monthlyStats.trades }}</text>
          <text class="stat-label">交易次数</text>
        </view>
        <view class="stat-item">
          <text class="stat-number profit">+{{ monthlyStats.profit }}%</text>
          <text class="stat-label">收益率</text>
        </view>
        <view class="stat-item">
          <text class="stat-number">{{ monthlyStats.strategies }}</text>
          <text class="stat-label">策略数量</text>
        </view>
        <view class="stat-item">
          <text class="stat-number">{{ monthlyStats.backtests }}</text>
          <text class="stat-label">回测次数</text>
        </view>
      </view>
    </view>

    <view class="version-info">
      <text class="version-text">投资助手 v1.0.0</text>
      <text class="copyright">© 2025 All Rights Reserved</text>
    </view>

    <view v-if="showSettingsModal" class="modal-overlay" @tap="closeSettingsModal">
      <view class="modal-content" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">个人设置</text>
          <text class="modal-close" @tap="closeSettingsModal">×</text>
        </view>
        <view class="modal-body">
          <view class="setting-group">
            <text class="setting-title">基本信息</text>
            <view class="setting-item">
              <text class="setting-label">昵称</text>
              <input class="setting-input" v-model="editUserInfo.nickname" />
            </view>
            <view class="setting-item">
              <text class="setting-label">投资经验</text>
              <picker mode="selector" :range="experienceOptions" :value="editUserInfo.experienceIndex" @change="onExperienceChange">
                <view class="picker-text">{{ experienceOptions[editUserInfo.experienceIndex] }}</view>
              </picker>
            </view>
            <view class="setting-item">
              <text class="setting-label">风险偏好</text>
              <picker mode="selector" :range="riskOptions" :value="editUserInfo.riskIndex" @change="onRiskChange">
                <view class="picker-text">{{ riskOptions[editUserInfo.riskIndex] }}</view>
              </picker>
            </view>
          </view>

          <view class="setting-group">
            <text class="setting-title">通知设置</text>
            <view class="setting-item switch-item">
              <text class="setting-label">价格提醒</text>
              <switch :checked="notifications.priceAlert" @change="onNotificationChange" data-type="priceAlert" />
            </view>
            <view class="setting-item switch-item">
              <text class="setting-label">策略提醒</text>
              <switch :checked="notifications.strategyAlert" @change="onNotificationChange" data-type="strategyAlert" />
            </view>
            <view class="setting-item switch-item">
              <text class="setting-label">市场资讯</text>
              <switch :checked="notifications.newsAlert" @change="onNotificationChange" data-type="newsAlert" />
            </view>
          </view>

          <view class="modal-actions">
            <button class="modal-btn cancel-btn" @tap="closeSettingsModal">取消</button>
            <button class="modal-btn confirm-btn" @tap="saveSettings">保存</button>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
// 1. 导入API工具
import api from '../../util/api.js';

export default {
  data() {
    return {
      // 用于页面展示的用户信息，初始为空
      userInfo: {
        nickname: '加载中...',
        avatar: '/static/avatar-default.png',
        level: '',
        experience: 0,
        riskLevel: ''
      },
      // 用于编辑弹窗的表单信息
      editUserInfo: {
        nickname: '',
        experienceIndex: 0,
        riskIndex: 0,
      },
      // 固定的选项，保持不变
      experienceOptions: ['1年以下', '1-3年', '3-5年', '5-10年', '10年以上'],
      riskOptions: ['保守型', '稳健型', '平衡型', '成长型', '激进型'],

      // 其他状态
      showSettingsModal: false,
      // 投资工具和账户管理的数据源现在也应该从API获取，或保持前端静态
      investmentTools: [
        {
          title: '自选股票',
          desc: '管理您的关注股票',
          icon: '⭐',
          bgColor: 'linear-gradient(135deg, #00d4aa, #2dd4bf)',
          path: '/pages/watchlist/watchlist'
        },
        {
          title: '交易记录',
          desc: '查看历史交易明细',
          icon: '📋',
          bgColor: 'linear-gradient(135deg, #667eea, #764ba2)',
          path: '/pages/transactions/transactions'
        },
        {
          title: '资产分析',
          desc: '深度分析投资表现',
          icon: '📊',
          bgColor: 'linear-gradient(135deg, #f093fb, #f5576c)',
          path: '/pages/analysis/analysis'
        }
      ],
      accountTools: [
        {
          title: '账户安全',
          desc: '修改密码、绑定手机',
          icon: '🔒',
          bgColor: 'linear-gradient(135deg, #A8E6CF, #88D8A3)',
          path: '/pages/security/security'
        },
        {
          title: '实名认证',
          desc: '完成实名认证',
          icon: '✅',
          bgColor: 'linear-gradient(135deg, #FFD93D, #FF6B35)',
          path: '/pages/verification/verification'
        },
        {
          title: '资金管理',
          desc: '充值、提现、转账',
          icon: '💰',
          bgColor: 'linear-gradient(135deg, #4facfe, #00f2fe)',
          path: '/pages/funds/funds'
        }
      ],
      monthlyStats: {
        trades: 0,
        profit: 0,
        strategies: 0,
        backtests: 0
      },
      notifications: {
        priceAlert: true,
        strategyAlert: true,
        newsAlert: false
      }
    }
  },
  onShow() {
    // 2. 每次进入页面时，都调用API加载最新的用户数据
    this.fetchUserProfile();
  },
  methods: {
    /**
     * @method fetchUserProfile
     * @description 主数据获取函数：调用API，然后更新页面和编辑表单的数据
     */
    async fetchUserProfile() {
      try {
        const profileData = await api.getUserProfile();
        this.userInfo = profileData;

        // 3. 用获取到的新数据来初始化编辑弹窗的表单
        this.initializeEditForm();

        // 您也可以在这里增加获取月度统计数据的API调用
        // this.monthlyStats = await api.getMonthlyStats();

      } catch (error) {
        console.error('获取用户信息失败', error);
        uni.showToast({ title: '加载用户信息失败', icon: 'none' });
      }
    },

    /**
     * @method initializeEditForm
     * @description 根据最新的`userInfo`来设置`editUserInfo`的初始值
     */
    initializeEditForm() {
      this.editUserInfo.nickname = this.userInfo.nickname;

      // 根据 experience 年份设置 experienceIndex
      const exp = this.userInfo.experience;
      if (exp < 1) this.editUserInfo.experienceIndex = 0;
      else if (exp >= 1 && exp < 3) this.editUserInfo.experienceIndex = 1;
      else if (exp >= 3 && exp < 5) this.editUserInfo.experienceIndex = 2;
      else if (exp >= 5 && exp < 10) this.editUserInfo.experienceIndex = 3;
      else this.editUserInfo.experienceIndex = 4;

      // 根据 riskLevel 文字设置 riskIndex
      const riskIndex = this.riskOptions.indexOf(this.userInfo.riskLevel);
      this.editUserInfo.riskIndex = riskIndex > -1 ? riskIndex : 1; // 找不到则默认为"稳健型"
    },

    /**
     * @method saveSettings
     * @description 保存用户设置
     */
    async saveSettings() {
      // 从编辑表单的数据构造提交给后端API的payload
      const payload = {
        nickname: this.editUserInfo.nickname,
        riskLevel: this.riskOptions[this.editUserInfo.riskIndex],
        // 将选择的索引转换回一个大概的年份数值
        experience: [0, 2, 4, 7, 10][this.editUserInfo.experienceIndex] || 3
      };

      uni.showLoading({ title: '正在保存...' });
      try {
        await api.updateUserProfile(payload);
        uni.hideLoading();
        uni.showToast({ title: '保存成功', icon: 'success' });
        this.closeSettingsModal();

        // 4.【关键】保存成功后，重新调用API获取最新数据，确保前后端完全同步
        this.fetchUserProfile();
      } catch (error) {
        uni.hideLoading();
        console.error("保存设置失败", error);
      }
    },

    // --- 其他既有方法保持不变 ---
    changeAvatar() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          // 在真实项目中，这里应该调用上传接口将图片上传到服务器，并获取URL
          // 然后调用 updateUserProfile 更新 avatar 字段
          this.userInfo.avatar = res.tempFilePaths[0];
          uni.showToast({ title: '头像更新成功', icon: 'success' });
        }
      });
    },
    goToSettings() {
      // 打开弹窗前，确保表单数据与当前展示数据同步
      this.initializeEditForm();
      this.showSettingsModal = true;
    },
    closeSettingsModal() {
      this.showSettingsModal = false;
    },
    navigateTo(path) {
      if (path) {
        uni.navigateTo({ url: path });
      } else {
        uni.showToast({ title: '功能开发中', icon: 'none' });
      }
    },
    onExperienceChange(e) {
      this.editUserInfo.experienceIndex = e.detail.value;
    },
    onRiskChange(e) {
      this.editUserInfo.riskIndex = e.detail.value;
    },
    onNotificationChange(e) {
      const type = e.currentTarget.dataset.type;
      this.notifications[type] = e.detail.value;
    }
  }
}
</script>

<style lang="scss" scoped>
.profile-container {
  min-height: 100vh;
  background: #0f0f23;
  padding: 20rpx;
}

.card {
  background: rgba(22, 33, 62, 0.95);
  border-radius: 20rpx;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.3);
  color: white;
}

.user-card {
  padding: 40rpx;
  margin-bottom: 30rpx;

  .user-header {
    display: flex;
    align-items: center;

    .avatar-section {
      position: relative;
      margin-right: 30rpx;

      .avatar {
        width: 120rpx;
        height: 120rpx;
        border-radius: 60rpx;
        border: 4rpx solid #00d4aa;
        box-shadow: 0 4rpx 16rpx rgba(0, 212, 170, 0.3);
      }

      .avatar-badge {
        position: absolute;
        bottom: 0;
        right: 0;
        width: 40rpx;
        height: 40rpx;
        background: linear-gradient(135deg, #00d4aa, #2dd4bf);
        border-radius: 20rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2rpx 8rpx rgba(0, 212, 170, 0.4);

        .camera-icon {
          font-size: 20rpx;
          color: white;
        }
      }
    }

    .user-info {
      flex: 1;

      .username {
        font-size: 36rpx;
        font-weight: bold;
        color: white;
        display: block;
        margin-bottom: 10rpx;
      }

      .user-level {
        font-size: 24rpx;
        color: #00d4aa;
        background: rgba(0, 212, 170, 0.2);
        padding: 6rpx 16rpx;
        border-radius: 12rpx;
        display: inline-block;
        margin-bottom: 15rpx;
        border: 1px solid rgba(0, 212, 170, 0.3);
      }

      .user-stats {
        display: flex;
        flex-direction: column;
        gap: 5rpx;

        .stat-item {
          font-size: 22rpx;
          color: #8a8a8a;
        }
      }
    }

    .settings-btn {
      width: 60rpx;
      height: 60rpx;
      border-radius: 30rpx;
      background: rgba(0, 212, 170, 0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid rgba(0, 212, 170, 0.3);
      transition: all 0.3s ease;

      &:active {
        background: rgba(0, 212, 170, 0.3);
        transform: scale(0.95);
      }

      .settings-icon {
        font-size: 24rpx;
      }
    }
  }
}

.menu-section {
  .menu-group {
    padding: 30rpx;
    margin-bottom: 20rpx;

    .group-title {
      font-size: 28rpx;
      font-weight: bold;
      color: white;
      margin-bottom: 20rpx;
    }

    .menu-list {
      .menu-item {
        display: flex;
        align-items: center;
        padding: 25rpx 0;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        transition: all 0.3s ease;

        &:last-child {
          border-bottom: none;
        }

        &:active {
          background: rgba(0, 212, 170, 0.1);
          margin: 0 -30rpx;
          padding-left: 30rpx;
          padding-right: 30rpx;
          border-radius: 10rpx;
        }

        .menu-icon {
          width: 60rpx;
          height: 60rpx;
          border-radius: 16rpx;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 20rpx;
          box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.3);

          text {
            font-size: 24rpx;
            color: #fff;
          }
        }

        .menu-content {
          flex: 1;

          .menu-title {
            font-size: 28rpx;
            color: white;
            display: block;
            margin-bottom: 5rpx;
          }

          .menu-desc {
            font-size: 22rpx;
            color: #8a8a8a;
          }
        }

        .menu-arrow {
          color: #00d4aa;
          font-size: 32rpx;
          font-weight: bold;
        }
      }
    }
  }
}

.stats-card {
  padding: 30rpx;
  margin-bottom: 30rpx;

  .card-title {
    font-size: 28rpx;
    font-weight: bold;
    color: white;
    margin-bottom: 30rpx;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 30rpx;

    .stat-item {
      text-align: center;
      padding: 20rpx;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 16rpx;
      border: 1px solid rgba(255, 255, 255, 0.1);

      .stat-number {
        font-size: 36rpx;
        font-weight: bold;
        color: white;
        display: block;
        margin-bottom: 10rpx;

        &.profit {
          color: #00d4aa;
        }
      }

      .stat-label {
        font-size: 22rpx;
        color: #8a8a8a;
      }
    }
  }
}

.version-info {
  text-align: center;
  padding: 40rpx 0;

  .version-text {
    font-size: 24rpx;
    color: rgba(255, 255, 255, 0.6);
    display: block;
    margin-bottom: 10rpx;
  }

  .copyright {
    font-size: 20rpx;
    color: rgba(255, 255, 255, 0.4);
  }
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}

.modal-content {
  background: #16213e;
  border-radius: 24rpx;
  width: 90%;
  max-height: 80%;
  border: 1px solid rgba(255, 255, 255, 0.1);

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 30rpx;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);

    .modal-title {
      font-size: 32rpx;
      font-weight: bold;
      color: white;
    }

    .modal-close {
      font-size: 36rpx;
      color: #8a8a8a;
      width: 60rpx;
      height: 60rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 30rpx;
      transition: all 0.3s ease;

      &:active {
        background: rgba(255, 255, 255, 0.1);
      }
    }
  }

  .modal-body {
    padding: 30rpx;
    max-height: 600rpx;
    overflow-y: auto;

    .setting-group {
      margin-bottom: 40rpx;

      .setting-title {
        font-size: 26rpx;
        font-weight: bold;
        color: white;
        margin-bottom: 20rpx;
      }

      .setting-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 20rpx 0;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);

        &:last-child {
          border-bottom: none;
        }

        &.switch-item {
          .setting-label {
            flex: 1;
          }
        }

        .setting-label {
          font-size: 26rpx;
          color: white;
        }

        .setting-input {
          flex: 1;
          text-align: right;
          font-size: 26rpx;
          color: white;
          background: transparent;
        }

        .picker-text {
          font-size: 26rpx;
          color: #00d4aa;
        }
      }
    }

    .modal-actions {
      display: flex;
      gap: 20rpx;
      margin-top: 40rpx;

      .modal-btn {
        flex: 1;
        height: 80rpx;
        line-height: 80rpx;
        font-size: 28rpx;
        border: none;
        border-radius: 16rpx;
        margin: 0;
        transition: all 0.3s ease;

        &.cancel-btn {
          background: rgba(255, 255, 255, 0.1);
          color: #8a8a8a;
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        &.confirm-btn {
          background: linear-gradient(135deg, #00d4aa, #2dd4bf);
          color: white;
          border: 1px solid #00d4aa;
          box-shadow: 0 4rpx 12rpx rgba(0, 212, 170, 0.3);
        }

        &:active {
          opacity: 0.8;
          transform: scale(0.98);
        }
      }
    }
  }
}

// 通用文本颜色类
.text-success {
  color: #00d4aa !important;
}

.text-danger {
  color: #ff6b6b !important;
}
</style>
