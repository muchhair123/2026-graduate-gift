/**
 * 分档动态文案配置
 * 每个数据点根据档位返回不同的文案
 * 文案中支持 {{fieldName}} 模板变量
 */

import { getTier } from './thresholds.js'

/* ──────────────────────────────────────────────
   在校天数
────────────────────────────────────────────── */
const enrollDaysCopy = {
  short: {
    subtitle: '每一天都不曾浪费',
    comment: '{{enrollDays}}天。比大多数人短了一些——但浓度够高。',
  },
  normal: {
    subtitle: '2022.09 → 2026.06',
    comment: '{{enrollDays}}天。不多不少，整整齐齐的一组数字，像是命中注定。',
  },
  long: {
    subtitle: '多待的每一天都有意义',
    comment: '{{enrollDays}}天。比大多数人多待了一阵子，但每多待一天，都有它的意义。',
  },
}

/* ──────────────────────────────────────────────
   志愿服务时长
────────────────────────────────────────────── */
const volunteerHoursCopy = {
  low: {
    subtitle: '每一步都算数',
    comment: '{{volunteerHours}}小时。不算多，但你走出了第一步。有些事，开始做就已经赢了。',
    color: 'cyan',
  },
  mid: {
    subtitle: '超越大多数人',
    comment: '{{volunteerHours}}小时。你在很多人选择躺平的时候，选择了站出来。',
    color: 'cyan',
  },
  high: {
    subtitle: '远超学分要求',
    comment: '{{volunteerHours}}小时。这已经远超学分要求了——捐款人记得的，就是这些多出来的部分。',
    color: 'gold',
  },
}

/* ──────────────────────────────────────────────
   第二课堂
────────────────────────────────────────────── */
const secondClassCopy = {
  low: '第二课堂 {{secondClassActivities}} 次。虽然不多，但每一次出现都算数。',
  mid: '第二课堂 {{secondClassActivities}} 次。你比你以为的更活跃。',
  high: '第二课堂 {{secondClassActivities}} 次。积极分子实锤了。',
}

/* ──────────────────────────────────────────────
   志愿排名
────────────────────────────────────────────── */
const volunteerRankCopy = {
  above: '高置信度命中——全校有同学没有完成志愿时长要求，你在另外那 {{volunteerRankPct}}% 里。',
  below: '志愿时长这件事，有人做到了，有人还在路上。重要的是——你开始了。',
}

/* ──────────────────────────────────────────────
   志愿场景
────────────────────────────────────────────── */
const volunteerSceneCopy = {
  hasScene: '第 {{longestVolunteerSession}} 小时，你{{volunteerScene}}。其实那次志愿，只需要你做半小时，但是你做了 {{longestVolunteerSession}} 小时。',
  noScene: '多花的那些时间，想必你一定知道它的意义。',
}

/* ──────────────────────────────────────────────
   食堂消费
────────────────────────────────────────────── */
const canteenMealsCopy = {
  low: {
    line: '你在 {{canteenName}} 吃了 {{canteenMeals}} 顿饭。',
    punchline: '没有然后，就是觉得，你吃得挺少的，挺能饿。',
  },
  mid: {
    line: '你在 {{canteenName}} 吃了 {{canteenMeals}} 顿饭。',
    punchline: '没有然后。就是觉得你挺稳定的，风雨无阻。',
  },
  high: {
    line: '你在 {{canteenName}} 吃了 {{canteenMeals}} 顿饭。',
    punchline: '没有然后。就是觉得你，挺能吃的。',
  },
}

/* ──────────────────────────────────────────────
   差异化版本彩蛋
────────────────────────────────────────────── */
const studentTypeCopy = {
  science: {
    persistent: '第 {{experimentRetries}} 条记录——你有一次实验数据全部报错，重新跑了 {{experimentRetries}} 遍。捐款人记得这个数字。他说……那 {{experimentRetries}} 次里，任何一次你放弃了，都不会有后来。',
    hardcore: '第 {{experimentRetries}} 条记录——你有一次实验数据全部报错，重新跑了 {{experimentRetries}} 遍。系统告诉我，这个数字在全院排名前 10%。捐款人记得这个数字。他说……那 {{experimentRetries}} 次里，任何一次你放弃了，都不会有后来。',
  },
  liberal: '你借阅 {{meaningfulBook}} 的时间是凌晨 {{bookBorrowTime}}。捐款人特别标注了这条记录，备注写着：那本书，改变了一些什么，你自己知道。',
  sports: {
    starter: '{{sportType}}预约 {{sportBookings}} 次。不多，但每一次你都到场了。这就够了。',
    veteran: [
      { speaker: '查', text: '{{sportType}}预约第 {{sportBookings}} 次，你赢了吗？' },
      { speaker: '{{name}}', text: '……输了。' },
      { speaker: '查', text: '捐款备注里写了一句话：第 {{sportBookings}} 次之后，赢了。' },
    ],
  },
  default: '有一件事我一直没说。丽娃河边没有感应区，所以你和朋友在那散步了多少次，我不知道。那是系统唯一的空白。我一直觉得，那个空白，是留给你们自己的。',
}


/* ──────────────────────────────────────────────
   导出：根据数据点和用户数据获取文案
────────────────────────────────────────────── */

/**
 * 获取分档文案
 * @param {string} field - 数据点字段名
 * @param {object} userData - 用户数据 store 实例
 * @returns {object|string} 对应档位的文案
 */
export function getCopy(field, userData) {
  const val = userData.getField(field)

  switch (field) {
    case 'enrollDays': {
      const tier = getTier('enrollDays', val)
      return enrollDaysCopy[tier] || enrollDaysCopy.normal
    }

    case 'volunteerHours': {
      const tier = getTier('volunteerHours', val)
      return volunteerHoursCopy[tier] || volunteerHoursCopy.mid
    }

    case 'secondClassActivities': {
      const tier = getTier('secondClassActivities', val)
      return secondClassCopy[tier] || secondClassCopy.mid
    }

    case 'volunteerRankPct': {
      const tier = getTier('volunteerRankPct', val)
      return volunteerRankCopy[tier] || volunteerRankCopy.below
    }

    case 'volunteerScene': {
      return val ? volunteerSceneCopy.hasScene : volunteerSceneCopy.noScene
    }

    case 'canteenMeals': {
      const tier = getTier('canteenMeals', val)
      return canteenMealsCopy[tier] || canteenMealsCopy.mid
    }

    case 'studentType': {
      const type = userData.getField('studentType')
      if (type === 'science') {
        const tier = getTier('experimentRetries', userData.getField('experimentRetries'))
        return studentTypeCopy.science[tier] || studentTypeCopy.science.persistent
      }
      if (type === 'liberal') return studentTypeCopy.liberal
      if (type === 'sports') {
        const tier = getTier('sportBookings', userData.getField('sportBookings'))
        return studentTypeCopy.sports[tier] || studentTypeCopy.sports.starter
      }
      return studentTypeCopy.default
    }

    default:
      return ''
  }
}

export {
  enrollDaysCopy,
  volunteerHoursCopy,
  secondClassCopy,
  volunteerRankCopy,
  volunteerSceneCopy,
  canteenMealsCopy,
  studentTypeCopy,
}
