// 定义后端的API基础URL
// const BASE_URL = 'http://127.0.0.1:8080/api/v1'; // 请根据您的实际后端地址修改
const BASE_URL = 'https://stock.itfang.top/api/v1'; // 请根据您的实际后端地址修改

/**
 * 封装 uni.request
 * @param {Object} options - uni.request的配置项
 * @param {boolean} requiresAuth - 该请求是否需要认证
 */
const request = (options, requiresAuth = true) => { // 默认需要认证
    return new Promise((resolve, reject) => {
        let header = { ...options.header, 'Content-Type': 'application/json' };
        const token = uni.getStorageSync('token');

        if (requiresAuth) {
            if (!token) {
                // 如果需要认证但没有token，直接拒绝
                return reject({ error: 'No token found', statusCode: 401 });
            }
            header['Authorization'] = `Bearer ${token}`;
        }

        uni.request({
            url: BASE_URL + options.url,
            method: options.method || 'GET',
            header: header,
            data: options.data || {},
            success: (res) => {
                if (res.statusCode === 200 || res.statusCode === 201) {
                    resolve(res.data);
                } else {
                    // 将错误信息和状态码一起拒绝出去
                    uni.showToast({ title: res.data.error, icon: 'none' });
                    reject({ error: res.data.error || 'Request failed', statusCode: res.statusCode });
                }
            },
            fail: (err) => {
                uni.showToast({ title: '网络连接错误', icon: 'none' });
                reject(err);
            }
        });
    });
};

// 导出所有API函数
export default {
    // 认证
    login: (data) => request({ url: '/auth/login', method: 'POST', data }),
    register: (data) => request({ url: '/auth/register', method: 'POST', data }),
    wxLogin: (data) => request({ url: '/auth/wx-login', method: 'POST', data }, false), // 微信登录本身不需要认证


    // 首页
    getMarketIndices: () => request({ url: '/market/indices' }, false),
    getMarketHotspots: () => request({ url: '/market/hotspots' }, false),
    getRecentStrategies: () => request({ url: '/strategies/recent', method: 'GET' }, true),

    // 投资组合API
    getUserPortfolios: () => request({ url: '/portfolios', method: 'GET' }, true),
    createPortfolio: (data) => request({ url: '/portfolios', method: 'POST', data }, true),
    getPortfolioSummary: (id) => request({ url: `/portfolio/${id}/summary`, method: 'GET' }, true),
    getPortfolioHoldings: (id) => request({ url: `/portfolio/${id}/holdings`, method: 'GET' }, true),
    getRecentTransactions: (id) => request({ url: `/portfolio/${id}/transactions`, method: 'GET' }, true),

    // 持仓交易API
    addHolding: (data) => request({ url: '/holdings/buy', method: 'POST', data }, true),
    reduceHolding: (data) => request({ url: '/holdings/sell', method: 'POST', data }, true),
    getStockHolding: (id) => request({ url: `/holdings/${id}`, method: 'GET' }, true),

    //交易
    getStockTransaction: (id) => request({ url: `/transactions/${id}`, method: 'GET' }, true),

    // 策略
    getUserStrategies: () => request({ url: '/strategies', method: 'GET' }, true),
    getStrategyById: (id) => request({ url: `/strategies/${id}`, method: 'GET' }, true),
    createStrategy: (data) => request({ url: '/strategies', method: 'POST', data }, true),
    updateStrategy: (id, data) => request({ url: `/strategies/${id}`, method: 'PUT', data }, true),
    deleteStrategy: (id) => request({ url: `/strategies/${id}`, method: 'DELETE' }, true),

    // 个人中心
    getUserProfile: () => request({ url: '/user/profile', method: 'GET' }, true),
    updateUserProfile: (data) => request({ url: '/user/profile', method: 'PUT', data }, true),

    // 新的股票相关API
    searchStocks: (query) => request({ url: `/stocks/search?q=${query}` }),
    getStockDetails: (id) => request({ url: `/stocks/details/${id}` }),
    getStockHistory: (id) => request({ url: `/stocks/history/${id}` }),

    //关注股票
    followedStock: (id) => request({ url: `/stocks/followed/${id}`, method: 'POST' }, true),
    unfollowedStock: (id) => request({ url: `/stocks/unfollowed/${id}`, method: 'POST' }, true),
    getFollowedStocks: () => request({ url: '/stocks/followed', method: 'GET' }, true),

    // 回测
    runBacktest: (data) => request({ url: '/backtest/run', method: 'POST', data }, true),
};
