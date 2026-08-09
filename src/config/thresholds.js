/**
 * 分档阈值配置
 * 集中管理所有数据点的分档边界值
 * 后续根据真实数据分布调整此文件即可
 */

export const thresholds = {
  enrollDays: {
    short: 1200,   // < 1200 为偏短
    normal: 1500,  // 1200-1500 为常规, > 1500 为超长
  },

  volunteerHours: {
    low: 20,       // <= 20 为入门
    mid: 60,       // 21-60 为达标, > 60 为突出
  },

  secondClassActivities: {
    low: 5,        // <= 5 为少
    mid: 15,       // 6-15 为中, > 15 为多
  },

  volunteerRankPct: {
    half: 50,      // >= 50 超过半数, < 50 未过半
  },

  canteenMeals: {
    low: 300,      // <= 300 吃得少
    mid: 800,      // 301-800 正常, > 800 吃得多
  },

  experimentRetries: {
    high: 30,      // <= 30 坚持型, > 30 硬核型
  },

  sportBookings: {
    high: 10,      // <= 10 初体验, > 10 老选手
  },
}

/**
 * 获取某个数据点的档位
 * @param {string} field - 字段名
 * @param {number} value - 实际值
 * @returns {string} 档位标识 ('low'|'mid'|'high'|'short'|'normal'|'long' 等)
 */
export function getTier(field, value) {
  const t = thresholds[field]
  if (!t) return 'default'

  switch (field) {
    case 'enrollDays':
      if (value < t.short) return 'short'
      if (value <= t.normal) return 'normal'
      return 'long'

    case 'volunteerHours':
      if (value <= t.low) return 'low'
      if (value <= t.mid) return 'mid'
      return 'high'

    case 'secondClassActivities':
      if (value <= t.low) return 'low'
      if (value <= t.mid) return 'mid'
      return 'high'

    case 'volunteerRankPct':
      return value >= t.half ? 'above' : 'below'

    case 'canteenMeals':
      if (value <= t.low) return 'low'
      if (value <= t.mid) return 'mid'
      return 'high'

    case 'experimentRetries':
      return value > t.high ? 'hardcore' : 'persistent'

    case 'sportBookings':
      return value > t.high ? 'veteran' : 'starter'

    default:
      return 'default'
  }
}
