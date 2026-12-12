// 仅用于本地内建课程的授课预览。学习记录取自固定的往期样本，不处理作答或环境请求。
const base = '/api/admin/training/courses'
const day = 86_400_000
const notebooks = {
  1: { teacher: 1, bank: '时间与编码' },
  2: { teacher: 3, bank: '数据与图表' },
}
const drafts = [
  { courseId: 1, chapterId: 1, title: '采样间隔与波形周期', ids: [101, 102] },
  { courseId: 1, chapterId: 2, title: '从位到字节', ids: [8, 9] },
  { courseId: 1, chapterId: 3, title: '奇偶校验的边界', ids: [103, 104] },
  { courseId: 2, chapterId: 4, title: '先检查图例与数据', ids: [5, 6] },
  { courseId: 2, chapterId: 5, title: '比较客流与到访率', ids: [4, 105] },
]

// 教材页与管理页共用这份摘要。草稿不参与章节完成条件，也不包含题干或答案。
export function demoPaperSummary(courseId, chapterId) {
  const draft = drafts.find((paper) => paper.courseId === courseId && paper.chapterId === chapterId)
  if (!draft) return null
  return {
    id: 600 + chapterId, courseId, chapterId, title: draft.title,
    isPublished: false, allowRetake: true, showCorrectAnswerAfterSubmit: true,
    questionCount: draft.ids.length, totalScore: draft.ids.length * 5, passRate: 60,
  }
}

function questionBank(courseId, theory, now) {
  const extra = [
    {
      id: 101, type: 'SingleChoice', title: '相邻刻度', tags: ['采样间隔'],
      content: '记录依次位于 0、2、4、6 毫秒，相邻两次采样相隔多久？',
      options: ['1 毫秒', '2 毫秒', '6 毫秒'], answerIndexes: [1],
    },
    {
      id: 102, type: 'TrueFalse', title: '过零点与周期', tags: ['波形'],
      content: '正弦波相邻两次经过零点，运动方向相反，这段时间是一个完整周期。',
      options: ['正确', '错误'], answerIndexes: [1],
    },
    {
      id: 103, type: 'SingleChoice', title: '补一位偶校验', tags: ['偶校验'],
      content: '一条记录中已有三个 1，采用偶校验时应补哪一位？',
      options: ['0', '1'], answerIndexes: [1],
    },
    {
      id: 104, type: 'MultipleChoice', title: '哪些变化能被发现', tags: ['奇偶性'],
      content: '保留原校验位，哪些数据位变化会改变整条记录的奇偶性？',
      options: ['翻转一位', '翻转两位', '翻转三位'], answerIndexes: [0, 2],
    },
    {
      id: 105, type: 'SingleChoice', title: '合并观察窗口', tags: ['加权平均'],
      content: '各窗口的观测时长不同。要计算全程平均每小时的客流，应使用哪一种方法？',
      options: ['直接平均各窗口的速率', '总人次除以总小时数', '只统计观察时间最长的窗口'], answerIndexes: [1],
    },
  ]
  const bank = notebooks[courseId].bank
  const custom = extra.filter(({ id }) => drafts.some((draft) => draft.courseId === courseId && draft.ids.includes(id)))
  const shared = theory.filter((question) => question.bankName === bank)
  return [...shared, ...custom].map(({ id, title, type, content, tags, options, answerIndexes, createdAt, updatedAt }) => ({
    id, courseId, bankName: bank, title, type, content, tags, options, answerIndexes,
    createdAt: createdAt ?? now - 10 * day, updatedAt: updatedAt ?? now - 2 * day,
  }))
}

function paperDetail(courseId, chapter, bank, now) {
  const summary = demoPaperSummary(courseId, chapter.id)
  if (!summary) return null
  const draft = drafts.find((row) => row.chapterId === chapter.id && row.courseId === courseId)
  const questions = draft.ids.map((sourceQuestionId, index) => {
    const row = bank.find((question) => question.id === sourceQuestionId)
    if (!row) return null
    const { bankName, type, title, content, options, answerIndexes, tags } = row
    return {
      id: summary.id * 10 + index + 1, sourceQuestionId, bankName, type, title, content,
      options, answerIndexes, tags, score: 5, order: index + 1,
    }
  })
  if (questions.includes(null)) return null
  return { ...summary, description: chapter.summary, publishedAt: null, updatedAt: now - day, questions }
}

// 阅读百分比和往期测验分数按章记录。当前草稿、当前登录者及实操题均没有提交结果。
const history = [
  { read: [100, 100, 100], scores: [10, 8, 10] },
  { read: [100, 52, 0], scores: [8] },
  { status: 'Pending' },
  { read: [100, 100, 36], scores: [6, 10] },
  { read: [0, 0, 0], scores: [] },
  { read: [82, 0, 0], scores: [4] },
  { status: 'Cancelled' },
  { read: [100, 100, 100], scores: [8, 8, 6] },
  { status: 'Rejected' },
  { read: [100, 0, 0], scores: [10] },
]

function learningRecord(course, member, index, now) {
  const { studentId: userId, userName, realName, stdNumber, joinedAt } = member
  const identity = { userId, userName, realName, stdNumber }
  const { status = 'Approved', read = [], scores = [] } = history[index % history.length]
  const lastIndex = read.slice(0, course.chapters.length).findLastIndex((percent) => percent > 0)
  const lastActivityAt = lastIndex < 0 ? null : now - (index + 1) * 3_600_000
  const chapters = course.chapters.map((chapter, i) => {
    const { id: chapterId, title, summary, order, isPublished, completionPolicy } = chapter
    const readPercent = read[i] ?? 0
    const time = readPercent ? lastActivityAt - (lastIndex - i) * day : null
    const score = scores[i] ?? null
    const theory = status === 'Approved' ? {
      paperId: 500 + chapterId, title: '上期测验 · ' + title, isPublished: true,
      questionCount: 5, totalScore: 10, passRate: 60, score,
      status: score === null ? null : 'Submitted', passed: score === null ? null : score >= 6,
      submittedAt: score === null ? null : time, answers: [],
    } : null
    const challenges = chapter.challenges.map(({ exerciseChallengeId, title, category, type, environment, isRequired }) => ({
      exerciseChallengeId, title, category, type, environment, isRequired,
      solved: false, submissionCount: 0, acceptedSubmissionCount: 0,
    }))
    return {
      chapterId, title, summary, order, isPublished, completionPolicy, readPercent, theory, challenges,
      progressStatus: readPercent === 100 ? 'Completed' : readPercent ? 'Learning' : 'NotStarted',
      completedAt: readPercent === 100 ? time : null,
    }
  })
  const completedChapterCount = chapters.filter((row) => row.progressStatus === 'Completed').length
  const progress = {
    completedChapterCount, totalChapterCount: chapters.length,
    progressStatus: completedChapterCount === chapters.length ? 'Completed' : lastActivityAt ? 'Learning' : 'NotStarted',
  }
  const tests = chapters.map((chapter) => chapter.theory).filter(Boolean)
  const summary = {
    ...identity, ...progress, enrollmentStatus: status, lastActivityAt,
    challengeSolvedCount: 0, challengeTotalCount: chapters.flatMap((chapter) => chapter.challenges).length,
    theoryTotalCount: tests.length, theorySubmittedCount: tests.filter((test) => test.status === 'Submitted').length,
    theoryPassedCount: tests.filter((test) => test.passed).length,
    theoryScore: tests.reduce((total, row) => total + (row.score ?? 0), 0),
    theoryMaxScore: tests.reduce((total, row) => total + row.totalScore, 0),
  }
  const requestedAt = status === 'Pending' ? now - 3_600_000 : joinedAt
  const enrollment = {
    ...identity, ...progress, courseId: course.id, status, requestedAt, progressUpdatedAt: lastActivityAt,
    reviewedAt: status === 'Approved' || status === 'Rejected' ? requestedAt + 3_600_000 : null,
  }
  return { enrollment, summary, chapters }
}

function contains(keyword, ...fields) {
  return !keyword || fields.some((value) => value?.toLowerCase().includes(keyword))
}

function candidates(users, staff, keyword, course, records) {
  return users.filter((user) => {
    const eligible = staff ? ['Teacher', 'Admin', 'SuperAdmin'].includes(user.role) : user.role === 'Student'
    return eligible && user.emailConfirmed && contains(keyword, user.userName, user.realName, user.stdNumber, user.email)
  }).map(({ id: userId, userName, realName, stdNumber, email, role, avatar }) => {
    const brief = { userId, userName, realName, stdNumber, email }
    if (staff) return { ...brief, role, alreadyTeacher: course.teachers.some(({ teacherId }) => teacherId === userId) }
    const alreadyEnrolled = records.some(({ enrollment }) =>
      enrollment.userId === userId && ['Approved', 'Pending'].includes(enrollment.status)
    )
    return { ...brief, avatar, alreadyEnrolled }
  })
}

const missing = (label) => Response.json({ title: '未找到' + label + '。' }, { status: 404 })

// 入口先验证登录和 GET，再把公开课程视图传入。不会读取原始练习、附件内容或用户会话。
export function notebookOwner(directory, courseId) {
  return directory.users.filter((user) => user.role === 'Teacher')[notebooks[courseId].teacher]
}

export function createDemoTeaching({ now, directory, courses, theory, images }) {
  const banks = new Map([1, 2].map((id) => [id, questionBank(id, theory, now)]))
  const templates = images.filter((image) => image.status === 0 && [1, 2, 4].includes(image.id))
    .map(({ id, name, imageType, osType, status, fileSize, uploadedAt, description }) => ({
      id, name, imageType, osType, status, fileSize, uploadedAt, description, supportsInstanceCredentials: false,
    }))

  function notebook(source) {
    const owner = notebookOwner(directory, source.id)
    const group = directory.groups.find((item) => !item.isArchived && item.managers.some(
      (manager) => manager.teacherId === owner.id && manager.roleInGroup === 'Owner'
    ))
    const records = (group?.members ?? []).map((member, index) => learningRecord(source, member, index, now))
    const course = {
      ...source,
      enrollmentCount: records.filter((row) => row.enrollment.status === 'Approved').length,
      chapters: source.chapters.map((chapter) => ({ ...chapter, theoryPaper: demoPaperSummary(source.id, chapter.id) })),
    }
    return { course, records }
  }

  return ({ pathname, searchParams }) => {
    if (pathname === base) {
      return Response.json(courses().filter(({ id }) => banks.has(id)).map((source) => {
        const { chapters, challenges, resources, ...summary } = notebook(source).course
        return summary
      }))
    }
    const route = /^\/api\/admin\/training\/courses\/(\d+)(?:\/(.+))?$/.exec(pathname)
    if (!route) return null
    const courseId = Number(route[1])
    const sub = route[2]
    const source = banks.has(courseId) && courses().find((item) => item.id === courseId)
    if (!source) return missing('课程')
    const { course, records } = notebook(source)
    if (!sub) return Response.json(course)
    if (sub === 'enrollments') return Response.json(records.map((row) => row.enrollment))
    if (sub === 'learning-summaries') return Response.json(records.map((row) => row.summary))
    const student = /^students\/([^/]+)\/learning$/.exec(sub)
    if (student) {
      const row = records.find((record) => record.enrollment.userId === student[1])
      return row ? Response.json({ ...row.summary, chapters: row.chapters }) : missing('学员记录')
    }
    const keyword = searchParams.get('keyword')?.trim().toLowerCase() ?? ''
    if (sub === 'student-candidates' || sub === 'teacher-candidates') {
      return Response.json(candidates(directory.users, sub === 'teacher-candidates', keyword, course, records))
    }
    if (sub === 'image-templates') return Response.json(templates)
    if (sub === 'image-templates/docker-registry') return Response.json({ enabled: false, address: '', namespace: 'demo' })
    const bank = banks.get(courseId)
    if (sub === 'theory-questions') {
      const count = Number(searchParams.get('count') ?? 5000)
      if (!Number.isSafeInteger(count) || count < 1) return Response.json({ title: '题目数量无效。' }, { status: 400 })
      const matches = bank.filter((item) => contains(keyword, item.title, item.content, item.bankName, ...item.tags))
      return Response.json(matches.slice(0, count))
    }
    if (sub === 'theory-papers') return Response.json(course.chapters.map((row) => row.theoryPaper).filter(Boolean))
    const paper = /^chapters\/(\d+)\/theory-paper$/.exec(sub)
    if (paper) {
      const chapter = course.chapters.find((item) => item.id === Number(paper[1]))
      const detail = chapter && paperDetail(courseId, chapter, bank, now)
      return detail ? Response.json(detail) : missing('章节试卷')
    }
    const edit = /^challenges\/(\d+)\/edit$/.exec(sub)
    if (edit) {
      const item = course.challenges.find((item) => item.exerciseChallengeId === Number(edit[1]))
      if (!item) return missing('课程实操')
      const { exerciseChallengeId, title, category, type, environment, order, isRequired, chapterId } = item
      return Response.json({
        exerciseChallengeId, title, category, type, environment, order, isRequired, chapterId,
        content: '下载课程资料《采样记录原表》，根据相邻时间戳计算每秒的采样次数。请填写十进制整数，不带单位。',
        attachmentType: 'None', submissionLimit: 0, submissionCount: 0, hasSubmittedAnswers: false,
      })
    }
    return null
  }
}
