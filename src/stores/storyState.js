import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { buildPages } from '../config/story.js'
import { useUserData } from './userData.js'

export const useStoryState = defineStore('storyState', () => {
  const userData = useUserData()

  const gamePhase = ref('landing')
  const choiceMade = ref(null)
  const genderChoice = ref(null)
  const allPages = ref([])
  const sceneIndex = ref(0)
  const stepIndex = ref(0)
  const pageReady = ref(false)
  const hasInteracted = ref(false)
  const userMuted = ref(false)
  const videoProgress = ref(0)

  const transitionFrame = ref('')
  function setTransitionFrame(dataUrl) { transitionFrame.value = dataUrl || '' }
  function clearTransitionFrame() { transitionFrame.value = '' }

  function init() {
    userData.initFromWindow()
    allPages.value = buildPages(userData)
    sceneIndex.value = 0
    stepIndex.value = 0
    choiceMade.value = null
    genderChoice.value = null
    gamePhase.value = 'landing'
    pageReady.value = false
  }

  function startGame() {
    gamePhase.value = 'playing'
    hasInteracted.value = true
  }

  const visiblePages = computed(() => {
    return allPages.value.filter(page => {
      // Filter by story branch (reaction choice etc.)
      if (page.branch) {
        if (!choiceMade.value) return false
        if (page.branch !== choiceMade.value) return false
      }
      // Filter by gender branch
      if (page.genderBranch) {
        if (!genderChoice.value) return false
        if (page.genderBranch !== genderChoice.value) return false
      }
      return true
    })
  })

  const scenes = computed(() => {
    const result = []
    let current = null
    for (const page of visiblePages.value) {
      if (!current || current.background !== page.background) {
        current = { background: page.background, pages: [page] }
        result.push(current)
      } else {
        current.pages.push(page)
      }
    }
    return result
  })

  const totalScenes = computed(() => scenes.value.length)
  const currentScene = computed(() => scenes.value[sceneIndex.value] || null)
  const currentStep = computed(() => currentScene.value?.pages[stepIndex.value] || null)
  const stepsInScene = computed(() => currentScene.value?.pages.length || 0)
  const isLastScene = computed(() => sceneIndex.value >= totalScenes.value - 1)
  const isLastStep = computed(() => stepIndex.value >= stepsInScene.value - 1)
  const isChoiceStep = computed(() => currentStep.value?.type === 'choice')
  const isShareStep = computed(() => currentStep.value?.type === 'share')
  const isEndingStep = computed(() => currentStep.value?.type === 'ending')
  const isCreditsStep = computed(() => gamePhase.value === 'credits')

  const lastProgressFloor = ref(0)
  const PAGE_WEIGHT_DEFAULT = {
    video: 20,
    ending: 90,
    narrative: 4,
    'audio-interlude': 4,
    'match-scenario': 4,
    choice: 2,
    share: 2,
  }
  const weightOf = (page) => {
    if (!page) return 1
    if (typeof page.weight === 'number' && page.weight > 0) return page.weight
    return PAGE_WEIGHT_DEFAULT[page.type] || 2
  }
  const totalWeight = computed(() => visiblePages.value.reduce((sum, p) => sum + weightOf(p), 0))
  const progress = computed(() => {
    const total = totalWeight.value
    if (total <= 0) return 0
    let done = 0
    for (let i = 0; i < sceneIndex.value; i++) {
      for (const p of scenes.value[i].pages) done += weightOf(p)
    }
    const curScenePages = currentScene.value?.pages || []
    for (let j = 0; j < stepIndex.value; j++) done += weightOf(curScenePages[j])
    const cur = currentStep.value
    const curW = weightOf(cur)
    let frac = 0
    if (cur && (cur.type === 'video' || cur.type === 'ending')) {
      frac = Math.min(1, Math.max(0, videoProgress.value)) * curW
    }
    const pct = (done + frac) / total
    if (pct < lastProgressFloor.value) return lastProgressFloor.value
    lastProgressFloor.value = pct
    return Math.min(1, pct)
  })

  function setVideoProgress(p) {
    videoProgress.value = p
  }

  const isAtEnd = computed(() => isLastScene.value && isLastStep.value)

  function markPageReady() {
    pageReady.value = true
  }

  function advanceStep() {
    hasInteracted.value = true
    pageReady.value = false
    videoProgress.value = 0
    if (!isLastStep.value) {
      stepIndex.value++
    } else if (!isLastScene.value) {
      sceneIndex.value++
      stepIndex.value = 0
    }
  }

  function makeChoice(branchId) {
    choiceMade.value = branchId
    pageReady.value = false
    advanceStep()
  }

  function makeGenderChoice(gender) {
    genderChoice.value = gender
    userData.gender = gender
    advanceStep()
  }

  function restart() {
    sceneIndex.value = 0
    stepIndex.value = 0
    choiceMade.value = null
    genderChoice.value = null
    gamePhase.value = 'playing'
    pageReady.value = false
    lastProgressFloor.value = 0
  }

  function goToCredits() {
    gamePhase.value = 'credits'
  }

  function goToEnding() {
    gamePhase.value = 'playing'
  }

  function goToEndingScene() {
    const idx = scenes.value.findIndex(s => s.pages.some(p => p.type === 'ending'))
    if (idx >= 0) {
      const stepIdx = scenes.value[idx].pages.findIndex(p => p.type === 'ending')
      sceneIndex.value = idx
      stepIndex.value = stepIdx >= 0 ? stepIdx : 0
      pageReady.value = false
      gamePhase.value = 'playing'
    }
  }

  return {
    gamePhase,
    choiceMade,
    genderChoice,
    allPages,
    sceneIndex,
    stepIndex,
    pageReady,
    hasInteracted,
    userMuted,
    visiblePages,
    scenes,
    totalScenes,
    currentScene,
    currentStep,
    stepsInScene,
    isLastScene,
    isLastStep,
    isAtEnd,
    isChoiceStep,
    isShareStep,
    isEndingStep,
    isCreditsStep,
    progress,
    videoProgress,
    setVideoProgress,
    transitionFrame,
    setTransitionFrame,
    clearTransitionFrame,
    init,
    startGame,
    markPageReady,
    advanceStep,
    makeChoice,
    makeGenderChoice,
    restart,
    goToCredits,
    goToEnding,
    goToEndingScene,
  }
})
