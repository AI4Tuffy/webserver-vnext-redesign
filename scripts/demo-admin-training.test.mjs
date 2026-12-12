import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createDemoTeaching, demoPaperSummary } from './demo-admin-training.mjs'
import { tracks } from './demo-seed-content.mjs'

const now = Date.UTC(2026, 11, 12, 12)
const teachers = tracks.map(({ teacher }, index) => ({
  id: 'teacher-' + index, userName: teacher, realName: teacher, role: 'Teacher', emailConfirmed: true,
}))
const students = Array.from({ length: 20 }, (_, i) => ({
  id: 'student-' + i, userName: '学员' + i, realName: '同学' + i, stdNumber: 'YN' + (100 + i),
  email: 'user' + i + '@study.invalid', role: 'Student', emailConfirmed: true, private: 'hidden-field',
}))
const groups = [1, 3].map((owner, i) => ({
  managers: [{ teacherId: teachers[owner].id, roleInGroup: 'Owner' }],
  members: students.slice(i * 10, i * 10 + 10).map((student) => ({
    ...student, studentId: student.id, joinedAt: now - 12 * 86_400_000,
  })),
}))
const directory = {
  users: [...teachers, ...students, { ...students[0], id: 'waiting', emailConfirmed: false }],
  groups: [{ ...groups[1], managers: groups[0].managers, isArchived: true }, ...groups],
}
const notebooks = JSON.parse(readFileSync(new URL('./demo-data/course-notebooks.json', import.meta.url), 'utf8'))
const courses = () => [...notebooks.map((row) => {
  const owner = teachers[row.id === 1 ? 1 : 3]
  const challenges = row.challenges.map((item) => ({
    ...item, chapterId: row.chapters.at(-1).id, type: 'StaticAttachment', environment: 'None',
  }))
  return {
    ...row, challenges, teachers: [{ teacherId: owner.id, userName: owner.userName, role: 'Owner' }],
    chapters: row.chapters.map((chapter) => ({
      ...chapter, challenges: challenges.filter((item) => item.chapterId === chapter.id),
    })),
  }
}), { id: 881001 }]
const theory = [4, 5, 6, 7, 8, 9].map((id) => ({
  id, bankName: id < 7 ? '数据与图表' : '时间与编码', type: 'TrueFalse', title: '复习题 ' + id,
  options: ['正确', '错误'], answerIndexes: [1], tags: ['复习'], private: 'hidden-field',
}))
const images = [
  { id: 1, name: '练习通用环境', status: 0, imageType: 0, registryAuth: 'hidden-field' },
  { id: 2, status: 2 }, { id: 3, status: 0 },
]
const teaching = createDemoTeaching({ now, directory, courses, theory, images })
const request = (path) => teaching(new URL('/api/admin/training/courses' + path, 'https://demo.invalid'))
async function read(path) {
  const response = request(path)
  assert.equal(response.status, 200, path)
  const json = await response.json()
  assert.doesNotMatch(JSON.stringify(json), /hidden-field|staticFlag|flagTemplate|instanceEntry|registryAuth/)
  return json
}

test('只读授课仅覆盖两门内建课。目录、教师、章节和资料与登录态教材相符', async () => {
  const rows = await read('')
  assert.deepEqual(rows.map((row) => row.id).sort(), [1, 2])
  for (const row of rows) {
    assert.equal(row.chapters, undefined)
    const { chapters, resources, challenges, ...summary } = await read('/' + row.id)
    const source = courses().find((course) => course.id === row.id)
    assert.deepEqual(summary, row)
    assert.deepEqual(chapters.map((chapter) => chapter.content), source.chapters.map((chapter) => chapter.content))
    assert.deepEqual(resources, source.resources)
    assert.deepEqual(challenges, source.challenges)
    assert.deepEqual(row.teachers, source.teachers)
  }
  assert.equal(request('/881001').status, 404)
  for (const path of ['/1/publish', '/1/archive', '/1/chapters', '/1/challenges/9/submit', '/2/image-templates/upload-docker'])
    assert.equal(request(path), null)
})

test('授课学员来自活跃学员组。报名、成绩摘要和详情逐人逐章核对，往期成绩与本期草稿分开', async () => {
  for (const id of [1, 2]) {
    const base = '/' + id
    const roster = await read(base + '/enrollments')
    const summaries = await read(base + '/learning-summaries')
    const course = await read(base)
    assert.equal(course.enrollmentCount, roster.filter((item) => item.status === 'Approved').length)
    assert.deepEqual(roster.map((item) => item.userId), groups[id - 1].members.map((member) => member.studentId))
    assert.deepEqual(new Set(roster.map((item) => item.status)), new Set(['Approved', 'Pending', 'Rejected', 'Cancelled']))
    for (const item of roster) {
      const { chapters, ...summary } = await read(base + '/students/' + item.userId + '/learning')
      assert.deepEqual(summary, summaries.find((row) => row.userId === item.userId))
      assert.equal(summary.enrollmentStatus, item.status)
      assert.equal(summary.completedChapterCount, chapters.filter((row) => row.completedAt).length)
      assert.equal(summary.theoryScore, chapters.reduce((n, row) => n + (row.theory?.score ?? 0), 0))
      assert.equal(summary.theoryPassedCount, chapters.filter((row) => row.theory?.passed).length)
      assert.equal(summary.challengeTotalCount, course.challenges.length)
      assert.equal(summary.challengeSolvedCount, 0)
      for (const row of chapters) {
        if (item.status !== 'Approved') assert.equal(row.readPercent, 0)
        if (row.theory) assert.notEqual(row.theory.paperId, demoPaperSummary(id, row.chapterId).id)
      }
    }
  }
  assert.equal(request('/1/students/student-10/learning').status, 404)
})

test('教师和学员搜索按职责、确认状态、姓名、学号和邮箱缩小范围，标记已加入者', async () => {
  assert.equal((await read('/1/teacher-candidates?keyword=苏砚'))[0].alreadyTeacher, true)
  assert.equal((await read('/2/teacher-candidates?keyword=苏砚'))[0].alreadyTeacher, false)
  assert.equal((await read('/1/student-candidates?keyword=yn100'))[0].alreadyEnrolled, true)
  assert.equal((await read('/2/student-candidates?keyword=USER0%40study.invalid'))[0].alreadyEnrolled, false)
  assert.equal((await read('/2/student-candidates')).length, students.length)
  assert.deepEqual(await read('/1/student-candidates?keyword=苏砚'), [])
})

test('所有章节都能打开对应组卷。题库按课隔离，分数与来源一致，草稿摘要不含答案且不要求学员提交', async () => {
  for (const id of [1, 2]) {
    const base = '/' + id
    const course = await read(base)
    const bank = await read(base + '/theory-questions')
    assert.ok(bank.every((item) => item.courseId === id && item.bankName === (id === 1 ? '时间与编码' : '数据与图表')))
    assert.deepEqual(await read(base + '/theory-questions?keyword=复习&count=1'), bank.slice(0, 1))
    assert.equal(request(base + '/theory-questions?count=-1').status, 400)
    const summaries = await read(base + '/theory-papers')
    assert.deepEqual(summaries, course.chapters.map((chapter) => chapter.theoryPaper))
    for (const row of summaries) {
      assert.equal(row.isPublished, false)
      assert.doesNotMatch(JSON.stringify(row), /questions|answerIndexes|options/)
      const paper = await read(base + '/chapters/' + row.chapterId + '/theory-paper')
      assert.equal(paper.id, row.id)
      assert.equal(paper.questions.length, row.questionCount)
      assert.equal(paper.questions.reduce((n, question) => n + question.score, 0), row.totalScore)
      for (const question of paper.questions) {
        const source = bank.find((item) => item.id === question.sourceQuestionId)
        assert.equal(question.title, source.title)
        assert.deepEqual(question.answerIndexes, source.answerIndexes)
      }
    }
  }
  assert.equal(demoPaperSummary(1, 4), null)
  assert.equal(request('/1/chapters/4/theory-paper').status, 404)
})

test('实操只读原始课程题目，模板仅提供展示字段，镜像仓库明确未连接', async () => {
  const lab = await read('/1/challenges/9/edit')
  assert.equal(lab.title, '纸带的采样率')
  assert.equal(lab.hasSubmittedAnswers, false)
  assert.equal(lab.environment, 'None')
  assert.equal(request('/2/challenges/9/edit').status, 404)
  const templates = await read('/1/image-templates')
  assert.deepEqual(templates.map((item) => item.id), [1])
  assert.equal(templates[0].supportsInstanceCredentials, false)
  assert.equal((await read('/1/image-templates/docker-registry')).enabled, false)
})
