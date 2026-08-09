import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const GRADUATION_DATE = '2026-06-16'

// 体育场馆类型中文枚举（前端展示用，后端直接传中文 label 字符串到 sportTopTypes 数组）
export const SPORT_VENUE_TYPE_LABELS = ['羽毛球', '乒乓球', '篮球', '网球', '游泳', '健身房', '皮克球']

export const useUserData = defineStore('userData', () => {
  // ===== 系统标志（非数据指标） =====
  // 为 true 表示当前走的是后端兜底数据（非毕业生 / 接口返空 / userId 为空）。
  // 前端据此在顶部展示「当前为访客体验模式，系统将自动加载虚拟演示数据」提示条。
  const isVisitorMode = ref(false)

  const name = ref('')
  const enrollDate = ref('')
  const gender = ref('female')
  const degreeLevel = ref('undergrad')

  const libraryVisitDays = ref(0)
  const libraryVisitDaysPct = ref(100)
  const bookBorrowCount = ref(0)
  const bookBorrowCountPct = ref(100)
  const libraryEarlyVisits = ref(0)

  const sportVenueTotalBookings = ref(0)
  const sportTopTypes = ref([])

  const earlyClassCount = ref(0)
  const earlyBreakfastDays = ref(0)
  const secondClassActivities = ref(0)
  const secondClassActivitiesPct = ref(100)
  const totalCredits = ref(0)

  const dormBuilding = ref(0)
  const dormRoomNumber = ref('')
  const libraryFirstVisitDay = ref(0)
  const campusEntryEarliest = ref('')
  const campusEntryLatest = ref('')
  const peClassWeekdays = ref([])
  const libraryFirstVisitDate = ref('')
  const firstBorrowDate = ref('')
  const secondClassModuleCount = ref('')
  const secondClassModels = ref('')
  const busiestWeekday = ref(0)
  const maxSemesterCourseCount = ref(0)
  const maxSpendDate = ref('')
  const latestSpendTime = ref('')
  const maxSpendAmount = ref(0)
  const mostFrequentSpendHour = ref(0)
  const mostFrequentCanteenWeekday = ref(0)
  const favoriteLibraryHour = ref(0)
  const favoriteChatecnuHour = ref(0)
  const earliestChatecnuTime = ref('')
  const latestChatecnuTime = ref('')
  const chatecnuTokens = ref(0)
  const mostFrequentSportMonth = ref(0)
  const mostFrequentSportMonthCount = ref(0)
  const majorCode = ref('')
  const studentId = ref('')
  const canteenSpendCount = ref(0)
  const borrowBySemester = ref([])
  const lastBorrowDate = ref('')
  const visitDaysBySemester = ref([])

  // 编号1 入学天数
  const enrollDays = computed(() => {
    if (!enrollDate.value) return 1384
    const start = new Date(enrollDate.value)
    const end = new Date(GRADUATION_DATE)
    const diff = Math.floor((end - start) / (1000 * 60 * 60 * 24))
    return diff > 0 ? diff : 1384
  })

  const sportTypeA = computed(() => sportTopTypes.value[0] || '')
  const sportTypeB = computed(() => sportTopTypes.value[1] || '')
  const sportDistinctTypes = computed(() => sportTopTypes.value.length)

  // 后端日期/时间字段含 "YYYY-" 前缀，前端展示与第三组密码频次统计都需要去掉年份
  function stripYear(s) {
    return typeof s === 'string' ? s.replace(/^\d{4}-/, '') : s
  }

  // 二课模块名 + 对应次数（按 secondClassModels / secondClassModuleCount 拆分对齐）
  const secondClassModuleBreakdown = computed(() => {
    const models = String(secondClassModels.value || '')
      .split(/[,，]/).map(s => s.trim()).filter(Boolean)
    const counts = String(secondClassModuleCount.value || '')
      .split(/[,，]/).map(s => Number(s.trim()) || 0)
    const len = Math.min(models.length, counts.length)
    const out = []
    for (let i = 0; i < len; i++) out.push({ model: models[i], count: counts[i] })
    return out
  })

  /* ============================================================
     8 个数据卡片方案：用于第二组密码筛选 + match-scenario 页展示
     scenarios[] 顺序与文档方案 1-8 对齐
     每个 scenario：
       id, label, eligible (boolean), digits (string, 两位补零), card { ... }
  ============================================================ */
  const scenarios = computed(() => {
    const list = []

    // 方案1【图书馆】到馆天数前 30%（排名类）
    {
      const eligible = libraryVisitDaysPct.value > 0 && libraryVisitDaysPct.value <= 30
      list.push({
        id: 'libraryVisit',
        category: '图书馆',
        eligible,
        isRank: true,
        digits: pad2(libraryVisitDaysPct.value),
        card: {
          headline: `在读期间，你的图书馆到馆天数总计为 ${libraryVisitDays.value} 天`,
          highlight: `超过了 ${libraryVisitDaysPct.value === 0 ? 100 : 100 - libraryVisitDaysPct.value}% 的学生`,
        },
      })
    }

    // 方案2【图书馆】借书量前 40% 且累计借阅数 ≥ 10（排名类）
    {
      const eligible =
        bookBorrowCountPct.value > 0 &&
        bookBorrowCountPct.value <= 40 &&
        bookBorrowCount.value >= 10
      list.push({
        id: 'bookBorrow',
        category: '图书馆',
        eligible,
        isRank: true,
        digits: pad2(bookBorrowCountPct.value),
        card: {
          headline: `在读期间，你累计借书 ${bookBorrowCount.value} 本`,
          highlight: `位列全校前 ${bookBorrowCountPct.value}%`,
        },
      })
    }

    // 方案3【图书馆】早 09:30 前到馆 ≥ 10 次
    {
      const eligible = libraryEarlyVisits.value >= 10
      list.push({
        id: 'libraryEarly',
        category: '图书馆',
        eligible,
        isRank: false,
        digits: pad2(libraryEarlyVisits.value),
        card: {
          headline: `你曾经 ${libraryEarlyVisits.value} 次`,
          highlight: '在早上 9 点半之前来到图书馆',
        },
      })
    }

    // 方案4【运动】总借用 ≥ 10 且类型 ≥ 2
    {
      const total = sportVenueTotalBookings.value
      const eligible = total >= 10 && sportDistinctTypes.value === 2
      list.push({
        id: 'sport',
        category: '运动',
        eligible,
        isRank: false,
        digits: pad2(total),
        card: {
          headline: `在校期间，体育场馆累计借用 ${total} 次`,
          highlight: sportTypeA.value && sportTypeB.value
            ? `从 ${sportTypeA.value} 到 ${sportTypeB.value}，你都试过`
            : '',
        },
      })
    }

    // 方案5【学习】早八课 ≥ 6 门
    {
      const eligible = earlyClassCount.value >= 6
      list.push({
        id: 'earlyClass',
        category: '学习',
        eligible,
        isRank: false,
        digits: pad2(earlyClassCount.value),
        card: {
          headline: `在校期间，你共上了 ${earlyClassCount.value} 门"早八"的课`,
          highlight: '',
        },
      })
    }

    // 方案6【二课】二课次数前 50%（排名类）
    {
      const eligible = secondClassActivitiesPct.value > 0 && secondClassActivitiesPct.value <= 50
      list.push({
        id: 'secondClass',
        category: '二课',
        eligible,
        isRank: true,
        digits: pad2(secondClassActivitiesPct.value),
        card: {
          headline: `你曾参加过 ${secondClassActivities.value} 次二课活动`,
          highlight: `超过了 ${secondClassActivitiesPct.value === 0 ? 100 : 100 - secondClassActivitiesPct.value}% 的同学`,
        },
      })
    }

    // 方案7【食堂】8 点前吃早饭 > 40 次
    {
      const eligible = earlyBreakfastDays.value > 40
      list.push({
        id: 'breakfast',
        category: '食堂',
        eligible,
        isRank: false,
        digits: pad2(earlyBreakfastDays.value),
        card: {
          headline: `在校期间，你共 ${earlyBreakfastDays.value} 次在 8 点前吃早饭`,
          highlight: '坚持自律',
        },
      })
    }

    // 方案8【教室】托底 — 修读总学分（所有人都符合）
    {
      list.push({
        id: 'credits',
        category: '教室',
        eligible: true,
        fallback: true,
        isRank: false,
        digits: pad2(totalCredits.value),
        card: {
          headline: `你共修读过 ${totalCredits.value} 个学分`,
          highlight: '你还记得这些瞬间吗？',
        },
      })
    }

    return list
  })

  // 用于 match-scenario 页展示：所有 eligible 的非托底方案；如果一个非托底方案都没命中，仅展示托底
  const matchedScenarios = computed(() => {
    const all = scenarios.value
    const nonFallbackHits = all.filter(s => s.eligible && !s.fallback)
    if (nonFallbackHits.length > 0) return nonFallbackHits
    return all.filter(s => s.fallback)
  })

  // 编号2 第二组密码：按方案 1→7 优先级取第一个 eligible（命中），全 miss 才走方案 8 托底
  const activeScenario = computed(() => {
    const list = scenarios.value
    return list.find(s => s.eligible && !s.fallback) || list.find(s => s.fallback) || null
  })

  const secondGroupDigits = computed(() => activeScenario.value ? activeScenario.value.digits : '00')

  // 编号16 第三组密码：编号17及之后所有字段中数字频次最高（仅 1-9，排除 0）
  const mostFrequentDigit = computed(() => {
    const counts = Array(10).fill(0)
    const accumulate = (val) => {
      const s = Array.isArray(val) ? val.join(',') : String(val ?? '')
      for (const ch of s) {
        if (ch >= '0' && ch <= '9') counts[Number(ch)]++
      }
    }
    const fields = [
      dormBuilding.value, dormRoomNumber.value, libraryFirstVisitDay.value,
      campusEntryEarliest.value, campusEntryLatest.value, peClassWeekdays.value,
      stripYear(libraryFirstVisitDate.value), stripYear(firstBorrowDate.value), secondClassModuleCount.value,
      busiestWeekday.value, maxSemesterCourseCount.value, stripYear(maxSpendDate.value),
      stripYear(latestSpendTime.value), maxSpendAmount.value, mostFrequentSpendHour.value,
      mostFrequentCanteenWeekday.value, favoriteLibraryHour.value, favoriteChatecnuHour.value,
      stripYear(earliestChatecnuTime.value), stripYear(latestChatecnuTime.value), chatecnuTokens.value,
      mostFrequentSportMonth.value, mostFrequentSportMonthCount.value, majorCode.value,
      studentId.value, canteenSpendCount.value, borrowBySemester.value,
      stripYear(lastBorrowDate.value), visitDaysBySemester.value,
    ]
    fields.forEach(accumulate)
    let maxIdx = 1
    for (let i = 2; i <= 9; i++) {
      if (counts[i] > counts[maxIdx]) maxIdx = i
    }
    return maxIdx
  })

  // 编号16 数据卡命中列表：所有"包含 mostFrequentDigit 的字段"汇总，用于第三组密码展示页
  const digitHitRecords = computed(() => {
    const digit = String(mostFrequentDigit.value)
    const candidates = [
      { label: '宿舍楼号', value: String(dormBuilding.value) },
      { label: '宿舍房间号', value: String(dormRoomNumber.value) },
      { label: '入学后首次进入图书馆是开学第几天', value: `开学第 ${libraryFirstVisitDay.value} 天` },
      { label: '在校期间进校刷卡的最早时间点', value: campusEntryEarliest.value },
      { label: '在校期间进校刷卡的最晚时间点', value: campusEntryLatest.value },
      { label: '体育课在每周的星期几', value: (peClassWeekdays.value || []).map(d => `周${'一二三四五六日'[(d - 1) % 7] || d}`).join('、') },
      { label: '第一次走进图书馆的日期', value: libraryFirstVisitDate.value, match: stripYear(libraryFirstVisitDate.value) },
      { label: '第一次借书的日期', value: firstBorrowDate.value, match: stripYear(firstBorrowDate.value) },
      ...secondClassModuleBreakdown.value.map(b => ({
        label: `参与第二课堂「${b.model}」模块的次数`,
        value: `${b.count} 次`,
      })),
      { label: '一周中课最多的星期几', value: busiestWeekday.value ? `周${'一二三四五六日'[(busiestWeekday.value - 1) % 7]}` : '' },
      { label: '课最多的那一学期修读门数', value: `${maxSemesterCourseCount.value} 门` },
      { label: '校园卡单日消费最高的日期', value: maxSpendDate.value, match: stripYear(maxSpendDate.value) },
      { label: '校园卡最晚一笔食堂消费的时间点', value: latestSpendTime.value, match: stripYear(latestSpendTime.value) },
      { label: '校园卡单日最高消费金额', value: `${maxSpendAmount.value} 元` },
      { label: '校园卡消费最集中的钟点', value: `${mostFrequentSpendHour.value} 点` },
      { label: '去食堂最频繁的星期几', value: mostFrequentCanteenWeekday.value ? `周${'一二三四五六日'[(mostFrequentCanteenWeekday.value - 1) % 7]}` : '' },
      { label: '最常进入图书馆的钟点', value: `${favoriteLibraryHour.value} 点` },
      { label: '最常使用 ChatECNU 的钟点', value: `${favoriteChatecnuHour.value} 点` },
      { label: '最早一次使用 ChatECNU 的时间', value: earliestChatecnuTime.value, match: stripYear(earliestChatecnuTime.value) },
      { label: '最晚一次使用 ChatECNU 的时间', value: latestChatecnuTime.value, match: stripYear(latestChatecnuTime.value) },
      { label: 'ChatECNU 累计消耗的 Token 数', value: `${chatecnuTokens.value}` },
      { label: '体育场馆预约最多的月份', value: `${mostFrequentSportMonth.value} 月` },
      { label: '最多一个月内预约体育场馆的次数', value: `${mostFrequentSportMonthCount.value} 次` },
      { label: '专业代码', value: majorCode.value },
      { label: '学号', value: studentId.value },
      { label: '在食堂吃饭的总次数', value: `${canteenSpendCount.value} 次` },
      { label: '各学期借阅图书的本数', value: (borrowBySemester.value || []).join('、') },
      { label: '最后一次借书的日期', value: lastBorrowDate.value, match: stripYear(lastBorrowDate.value) },
      { label: '各学期进入图书馆的次数', value: (visitDaysBySemester.value || []).join('、') },
    ]
    return candidates
      .filter(c => c.value && String(c.match ?? c.value).includes(digit))
      .map(c => ({ label: c.label, value: c.value, digit }))
  })

  // 编号0 完整密码（编号1 + 编号2 + 编号16）
  const donationAmountRaw = computed(() => {
    return String(enrollDays.value) + secondGroupDigits.value + String(mostFrequentDigit.value)
  })
  const donationAmount = computed(() => Number(donationAmountRaw.value).toLocaleString())

  function pad2(n) {
    const v = Math.max(0, Math.floor(Number(n) || 0))
    return v < 10 ? `0${v}` : String(v)
  }

  function initFromWindow() {
    const d = window.USER_DATA || {}
    isVisitorMode.value = Boolean(d.isVisitorMode)
    name.value = d.name || '你'
    enrollDate.value = d.enrollDate || '2022-09-01'
    gender.value = d.gender || 'female'
    degreeLevel.value = d.degreeLevel || 'undergrad'

    libraryVisitDays.value = d.libraryVisitDays || 0
    libraryVisitDaysPct.value = d.libraryVisitDaysPct ?? 100
    bookBorrowCount.value = d.bookBorrowCount || 0
    bookBorrowCountPct.value = d.bookBorrowCountPct ?? 100
    libraryEarlyVisits.value = d.libraryEarlyVisits || 0

    sportVenueTotalBookings.value = d.sportVenueTotalBookings || 0
    sportTopTypes.value = Array.isArray(d.sportTopTypes) ? d.sportTopTypes.slice(0, 2) : []

    earlyClassCount.value = d.earlyClassCount || 0
    earlyBreakfastDays.value = d.earlyBreakfastDays || 0
    secondClassActivities.value = d.secondClassActivities || 0
    secondClassActivitiesPct.value = d.secondClassActivitiesPct ?? 100
    totalCredits.value = d.totalCredits || 0

    dormBuilding.value = d.dormBuilding || 0
    dormRoomNumber.value = d.dormRoomNumber || ''
    libraryFirstVisitDay.value = d.libraryFirstVisitDay || 0
    campusEntryEarliest.value = d.campusEntryEarliest || ''
    campusEntryLatest.value = d.campusEntryLatest || ''
    peClassWeekdays.value = d.peClassWeekdays || []
    libraryFirstVisitDate.value = d.libraryFirstVisitDate || ''
    firstBorrowDate.value = d.firstBorrowDate || ''
    secondClassModuleCount.value = String(d.secondClassModuleCount ?? '')
    secondClassModels.value = d.secondClassModels || ''
    busiestWeekday.value = d.busiestWeekday || 0
    maxSemesterCourseCount.value = d.maxSemesterCourseCount || 0
    maxSpendDate.value = d.maxSpendDate || ''
    latestSpendTime.value = d.latestSpendTime || ''
    maxSpendAmount.value = d.maxSpendAmount || 0
    mostFrequentSpendHour.value = d.mostFrequentSpendHour || 0
    mostFrequentCanteenWeekday.value = d.mostFrequentCanteenWeekday || 0
    favoriteLibraryHour.value = d.favoriteLibraryHour || 0
    favoriteChatecnuHour.value = d.favoriteChatecnuHour || 0
    earliestChatecnuTime.value = d.earliestChatecnuTime || ''
    latestChatecnuTime.value = d.latestChatecnuTime || ''
    chatecnuTokens.value = d.chatecnuTokens || 0
    mostFrequentSportMonth.value = d.mostFrequentSportMonth || 0
    mostFrequentSportMonthCount.value = d.mostFrequentSportMonthCount || 0
    majorCode.value = d.majorCode || ''
    studentId.value = d.studentId || ''
    canteenSpendCount.value = d.canteenSpendCount || 0
    borrowBySemester.value = d.borrowBySemester || []
    lastBorrowDate.value = d.lastBorrowDate || ''
    visitDaysBySemester.value = d.visitDaysBySemester || []
  }

  function getField(key) {
    const map = {
      name, enrollDate, gender, degreeLevel, enrollDays,
      libraryVisitDays, libraryVisitDaysPct, bookBorrowCount, bookBorrowCountPct,
      libraryEarlyVisits, sportVenueTotalBookings, sportTopTypes,
      sportTypeA, sportTypeB, sportDistinctTypes,
      earlyClassCount, earlyBreakfastDays,
      secondClassActivities, secondClassActivitiesPct, totalCredits,
      dormBuilding, dormRoomNumber, libraryFirstVisitDay,
      campusEntryEarliest, campusEntryLatest, peClassWeekdays,
      libraryFirstVisitDate, firstBorrowDate, secondClassModuleCount,
      busiestWeekday, maxSemesterCourseCount, maxSpendDate, latestSpendTime,
      maxSpendAmount, mostFrequentSpendHour, mostFrequentCanteenWeekday,
      favoriteLibraryHour, favoriteChatecnuHour, earliestChatecnuTime,
      latestChatecnuTime, chatecnuTokens, mostFrequentSportMonth,
      mostFrequentSportMonthCount, majorCode, studentId, canteenSpendCount,
      borrowBySemester, lastBorrowDate, visitDaysBySemester,
      donationAmount, donationAmountRaw, secondGroupDigits, mostFrequentDigit,
      scenarios, matchedScenarios, activeScenario, digitHitRecords,
      secondClassModels, secondClassModuleBreakdown,
    }
    const r = map[key]
    return r ? r.value : ''
  }

  function formatNumber(key) {
    const val = getField(key)
    if (typeof val === 'number') return val.toLocaleString()
    return val
  }

  function interpolate(text) {
    if (!text) return text
    return text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
      const val = getField(key)
      if (typeof val === 'number' && val > 999) return val.toLocaleString()
      return val ?? ''
    })
  }

  return {
    isVisitorMode,
    name, enrollDate, gender, degreeLevel,
    enrollDays,
    libraryVisitDays, libraryVisitDaysPct, bookBorrowCount, bookBorrowCountPct,
    libraryEarlyVisits, sportVenueTotalBookings, sportTopTypes,
    sportTypeA, sportTypeB, sportDistinctTypes,
    earlyClassCount, earlyBreakfastDays,
    secondClassActivities, secondClassActivitiesPct, totalCredits,
    dormBuilding, dormRoomNumber, libraryFirstVisitDay,
    campusEntryEarliest, campusEntryLatest, peClassWeekdays,
    libraryFirstVisitDate, firstBorrowDate, secondClassModuleCount,
    busiestWeekday, maxSemesterCourseCount, maxSpendDate, latestSpendTime,
    maxSpendAmount, mostFrequentSpendHour, mostFrequentCanteenWeekday,
    favoriteLibraryHour, favoriteChatecnuHour, earliestChatecnuTime,
    latestChatecnuTime, chatecnuTokens, mostFrequentSportMonth,
    mostFrequentSportMonthCount, majorCode, studentId, canteenSpendCount,
    borrowBySemester, lastBorrowDate, visitDaysBySemester,
    donationAmount, donationAmountRaw, secondGroupDigits, mostFrequentDigit,
    scenarios, matchedScenarios, activeScenario, digitHitRecords,
    secondClassModels, secondClassModuleBreakdown,
    initFromWindow, getField, formatNumber, interpolate,
  }
})
