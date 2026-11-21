export const MOCK_WORDS = [
  {
    id: 1, word: 'make', phonetic: '/meɪk/', meaning: '制作；使得',
    textbook: 'PEP', grade: '三年级', unit: 'Unit 2', difficulty: 'medium',
    knowledgePoint: 'a_e 长元音规则', errorType: '元音组合不稳、发音混淆',
    transferWords: ['take', 'cake', 'name', 'game'],
    enabled: true, accuracy: 45, isWeakness: true
  },
  {
    id: 2, word: 'take', phonetic: '/teɪk/', meaning: '拿取；花费',
    textbook: 'PEP', grade: '三年级', unit: 'Unit 2', difficulty: 'easy',
    knowledgePoint: 'a_e 长元音规则', errorType: '辅音结尾发音吞音',
    transferWords: ['make', 'cake', 'wake'],
    enabled: true, accuracy: 60, isWeakness: false
  },
  {
    id: 3, word: 'apple', phonetic: '/ˈæpl/', meaning: '苹果',
    textbook: 'PEP', grade: '三年级', unit: 'Unit 1', difficulty: 'easy',
    knowledgePoint: '短元音 a 发音', errorType: '重音误读',
    transferWords: ['ant', 'cat'],
    enabled: true, accuracy: 92, isWeakness: false
  },
  {
    id: 4, word: 'beautiful', phonetic: '/ˈbjuːtɪfl/', meaning: '美丽的',
    textbook: 'PEP', grade: '三年级', unit: 'Unit 3', difficulty: 'hard',
    knowledgePoint: '多音节词汇拼写', errorType: '音节遗漏、元音组合(eau)混淆',
    transferWords: ['wonderful', 'colorful'],
    enabled: false, accuracy: 30, isWeakness: true
  },
  {
    id: 5, word: 'cake', phonetic: '/keɪk/', meaning: '蛋糕',
    textbook: 'PEP', grade: '三年级', unit: 'Unit 2', difficulty: 'easy',
    knowledgePoint: 'a_e 长元音规则', errorType: '元音组合不稳',
    transferWords: ['make', 'take', 'bake'],
    enabled: true, accuracy: 75, isWeakness: false
  }
];

export const MOCK_KNOWLEDGE = [
  {
    id: 'kp1',
    name: 'a_e 长元音规则',
    type: 'phonics',
    desc: '识别并掌握 make、take、cake 等单词中的 a_e 长元音发音与拼写规则',
    errors: ['漏写结尾 e', '将 make 误拼写为 mak', '将 cake 误拼写为 cak', '无法将 take 的发音迁移至 name'],
    strategies: ['transfer_words', 'phonics_split', 'first_letter_hint'],
    words: ['make', 'take', 'cake', 'name', 'game', 'lake'],
    enabled: true,
    isWeakness: true,
    wordCount: 8
  },
  {
    id: 'kp2',
    name: '辅音双写规则 (短元音后)',
    type: 'spelling',
    desc: '单音节词且以一个元音加一个辅音结尾时，双写词尾辅音字母再加后缀',
    errors: ['漏双写辅音 (如 running 写为 runing)', '不该双写时误双写 (如 looking 写为 lookking)'],
    strategies: ['retry_original', 'delayed_review', 'confidence_practice'],
    words: ['running', 'swimming', 'sitting', 'getting'],
    enabled: true,
    isWeakness: false,
    wordCount: 12
  },
  {
    id: 'kp3',
    name: '近音词听辨 (th vs s/z)',
    type: 'confusion',
    desc: '区分咬舌音 /θ/ /ð/ 与齿龈音 /s/ /z/ 的听辨与拼写',
    errors: ['听辨不稳定', '近音单词互相替换 (如 think 听成 sink)', '需要多次重读才能勉强判断'],
    strategies: ['phonics_split', 'difficulty_down', 'transfer_words'],
    words: ['think', 'sink', 'mouth', 'mouse', 'thick', 'sick'],
    enabled: true,
    isWeakness: true,
    wordCount: 15
  },
  {
    id: 'kp4',
    name: '第三人称单数 (s/es/ies)',
    type: 'meaning',
    desc: '动词第三人称单数变化规则及读音规则',
    errors: ['主语为三单时动词未加 s', '以 ch/sh/s/x/o 结尾未加 es', '辅音+y 结尾未改 y 为 ies'],
    strategies: ['first_letter_hint', 'retry_original', 'delayed_review'],
    words: ['watches', 'washes', 'goes', 'does', 'studies'],
    enabled: true,
    isWeakness: false,
    wordCount: 22
  },
  {
    id: 'kp5',
    name: '复合词前缀/后缀迁移',
    type: 'transfer',
    desc: '掌握 un-, re-, -ful, -ly 等常见词缀的含义并能迁移推导',
    errors: ['无法通过词根推导词义', '词缀拼写错误 (如 beautifull)'],
    strategies: ['transfer_words', 'confidence_practice'],
    words: ['beautiful', 'careful', 'unhappy', 'rewrite'],
    enabled: false,
    isWeakness: false,
    wordCount: 39
  }
];

export const MOCK_RECORDS = [
  {
    id: 'rec_001',
    student: '小明',
    sessionId: 'PS202604270001',
    word: 'make',
    answer: 'mak',
    isCorrect: false,
    duration: 8.2,
    replays: 3,
    hintRequested: true,
    concept: 'a_e 长元音规则',
    timestamp: '2026-04-27 20:12:00',
    unit: 'Unit 2',
    anomalies: ['响应过慢', '提示依赖'],
    timeline: [
      { time: '20:11:10', event: '系统播放语音', icon: 'Volume2' },
      { time: '20:11:15', event: '请求重读', icon: 'Volume2' },
      { time: '20:11:25', event: '再次请求重读', icon: 'Volume2' },
      { time: '20:11:40', event: '请求首字母提示 (m)', icon: 'HelpCircle' },
      { time: '20:11:55', event: '最后一次重读', icon: 'Volume2' },
      { time: '20:12:00', event: '提交答案: mak', icon: 'Fingerprint' },
    ]
  },
  {
    id: 'rec_002',
    student: '小明',
    sessionId: 'PS202604270001',
    word: 'take',
    answer: 'take',
    isCorrect: true,
    duration: 3.1,
    replays: 0,
    hintRequested: false,
    concept: 'a_e 长元音规则',
    timestamp: '2026-04-27 20:14:22',
    unit: 'Unit 2',
    anomalies: [],
    timeline: [
      { time: '20:14:15', event: '系统播放语音', icon: 'Volume2' },
      { time: '20:14:22', event: '提交答案: take', icon: 'Fingerprint' },
    ]
  },
  {
    id: 'rec_003',
    student: '小明',
    sessionId: 'PS202604270001',
    word: 'cake',
    answer: 'kake',
    isCorrect: false,
    duration: 12.5,
    replays: 5,
    hintRequested: true,
    concept: 'a_e 长元音规则',
    timestamp: '2026-04-27 20:17:10',
    unit: 'Unit 2',
    anomalies: ['重读次数过多', '同一知识点反复错误'],
    timeline: [
      { time: '20:16:10', event: '系统播放语音', icon: 'Volume2' },
      { time: '20:16:20', event: '请求重读 x5', icon: 'Volume2' },
      { time: '20:16:50', event: '请求提示', icon: 'HelpCircle' },
      { time: '20:17:10', event: '提交答案: kake', icon: 'Fingerprint' },
    ]
  },
  {
    id: 'rec_004',
    student: '小明',
    sessionId: 'PS202604280002',
    word: 'apple',
    answer: 'apple',
    isCorrect: true,
    duration: 5.8,
    replays: 2,
    hintRequested: false,
    concept: '短元音 a 发音',
    timestamp: '2026-04-28 10:05:30',
    unit: 'Unit 1',
    anomalies: ['答对但过程不稳定'],
    timeline: [
      { time: '10:05:10', event: '系统播放语音', icon: 'Volume2' },
      { time: '10:05:15', event: '请求重读', icon: 'Volume2' },
      { time: '10:05:22', event: '请求重读', icon: 'Volume2' },
      { time: '10:05:30', event: '提交答案: apple', icon: 'Fingerprint' },
    ]
  },
  {
    id: 'rec_005',
    student: '小明',
    sessionId: 'PS202604280002',
    word: 'beautiful',
    answer: 'beatful',
    isCorrect: false,
    duration: 15.2,
    replays: 4,
    hintRequested: true,
    concept: '多音节词汇拼写',
    timestamp: '2026-04-28 10:08:45',
    unit: 'Unit 3',
    anomalies: ['响应过慢', '多音节遗漏'],
    timeline: [
      { time: '10:07:30', event: '系统播放语音', icon: 'Volume2' },
      { time: '10:07:50', event: '请求重读', icon: 'Volume2' },
      { time: '10:08:10', event: '请求提示', icon: 'HelpCircle' },
      { time: '10:08:45', event: '提交答案: beatful', icon: 'Fingerprint' },
    ]
  }
];

export const REPORT_DATA = {
  student: '小明',
  grade: '三年级',
  unit: 'Unit 2',
  mode: '英语听写',
  sessionId: 'PS202604270001',
  timestamp: '2026-04-27 20:10:00',
  stats: {
    total: 5,
    completed: 5,
    correct: 3,
    accuracy: 60,
    avgDuration: 8.2,
    totalReplays: 7,
    totalHints: 3,
    weakConcepts: 1,
    diagnosticRules: 3,
    remediationStrategies: 2
  },
  conclusion: "本次练习整体完成度正常，但学生在 a_e 长元音规则相关单词中出现连续错误，同时伴随响应时长偏高、重读次数较多和提示依赖现象。系统判断该知识点处于不稳定掌握阶段，建议优先进行同知识点迁移练习。",
  weakConcepts: [
    {
      name: 'a_e 长元音规则',
      type: 'Phonics / 发音拼写规则',
      severity: 'high',
      errorWords: ['make', 'take', 'cake'],
      status: '知识点掌握不稳定',
      trigger: '同一知识点下连续错误，且平均响应时长偏高 (8.2s)。'
    }
  ],
  anomalies: [
    { id: 'knowledge_unstable', label: '知识点掌握不稳定', desc: '规律性错误，规则映射不稳' },
    { id: 'slow_response', label: '响应过慢', desc: '平均耗时超过正常范围 40%' },
    { id: 'hint_dependency', label: '提示依赖', desc: '在拼写关键位置请求系统提示' }
  ],
  evidenceChain: [
    { type: 'seq', content: 'make, take, cake 连续拼写错误' },
    { type: 'pattern', content: 'make 被写成 mak，漏写结尾不发音 e' },
    { type: 'signal', content: '响应时长 8.2s，伴随 3 次重读行为' },
    { type: 'dependency', content: '在 cake 的拼写过程中请求了首字母提示' }
  ],
  errorSample: {
    word: 'make',
    studentAnswer: 'mak',
    correctAnswer: 'make',
    concept: 'a_e 长元音规则',
    signals: '响应 8.2s / 重读 3 次 / 请求提示',
    diagnostic: '拼写规则错误 / 知识点掌握不稳定',
    interpretation: '学生可能未稳定掌握 a_e 长元音规则，出现漏写结尾 e 的规则性错误。'
  },
  remediation: [
    {
      type: '同知识点迁移练习',
      concept: 'a_e 长元音规则',
      words: ['name', 'game', 'lake'],
      reason: 'make, take, cake 连续错误，说明对该拼写规则迁移不稳定。',
      priority: 1,
      status: '待执行'
    },
    {
      type: '稳定性强化练习',
      concept: '基础发音辨析',
      words: ['make', 'take'],
      reason: '针对已错单词进行“去提示化”复练习。',
      priority: 2,
      status: '建议执行'
    }
  ],
  humanSummary: "孩子不是完全不会这些单词，而是在 a_e 长元音规则上掌握不稳定。建议下一轮练习减少新词数量，优先围绕 make、take、cake、name、game、lake 等同规则词进行迁移练习，并逐步减少提示强度。"
};

export const MOCK_PLATFORM = {
  engineStatus: 'MindLink 引擎运行中',
  terminals: '2,401',
  strategies: '18,294',
  latency: '0.12S',
  device: 'MindLink 学习终端',
  deviceStatus: '待连接',
  serviceStatus: '可用',
  student: '小明 / 三年级',
  unit: 'Unit 2',
};
