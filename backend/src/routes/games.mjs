import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.mjs'
import { normalizeFlag, parseJson } from '../security.mjs'

const EMPTY_FLAG_CONTEXT = {
  closeTime: null,
  instanceEntry: null,
  instanceEntryStatus: null,
  instanceEntryReadyAt: null,
  instanceEntryError: null,
  url: null,
  fileSize: null,
}

function basicGame(row) {
  return {
    id: Number(row.id),
    title: row.title,
    summary: row.summary,
    poster: row.poster_url ?? null,
    limit: Number(row.team_member_limit),
    start: Number(row.start_at),
    end: Number(row.end_at),
  }
}

async function buildScoreboard(pool, gameRow) {
  const gameId = Number(gameRow.id)
  const [challenges] = await pool.execute(
    `SELECT id, title, category, score
     FROM game_challenges
     WHERE game_id = ? AND is_enabled = 1
     ORDER BY sort_order ASC, id ASC`,
    [gameId]
  )
  const [participations] = await pool.execute(
    `SELECT gp.team_id, t.name, t.bio, t.avatar_url
     FROM game_participations gp
     JOIN teams t ON t.id = gp.team_id
     WHERE gp.game_id = ? AND gp.status = 'Accepted'
     ORDER BY gp.joined_at ASC`,
    [gameId]
  )
  const [solves] = await pool.execute(
    `SELECT s.team_id, s.challenge_id, s.blood_type, s.awarded_score, s.submitted_at, u.user_name
     FROM submissions s
     JOIN users u ON u.id = s.user_id
     WHERE s.source_type = 'Game' AND s.game_id = ? AND s.answer_result = 'Accepted' AND s.team_id IS NOT NULL
     ORDER BY s.submitted_at ASC, s.id ASC`,
    [gameId]
  )

  const teamMap = new Map()
  for (const p of participations) {
    teamMap.set(Number(p.team_id), {
      id: Number(p.team_id),
      name: p.name,
      bio: p.bio ?? null,
      divisionId: null,
      avatar: p.avatar_url ?? null,
      ctfScore: 0,
      awdScore: 0,
      pentestScore: 0,
      score: 0,
      rank: 0,
      divisionRank: null,
      lastSubmissionTime: 0,
      solvedChallenges: [],
      solvedCount: 0,
    })
  }

  // 每个战队每道题仅计最早一次解出，同时统计每题三血
  const seenTeamChallenge = new Set()
  const challengeSolves = new Map()
  let latestUpdate = Number(gameRow.start_at)

  for (const s of solves) {
    const teamId = Number(s.team_id)
    const challengeId = Number(s.challenge_id)
    const team = teamMap.get(teamId)
    if (!team) continue
    const dedupeKey = `${teamId}:${challengeId}`
    if (seenTeamChallenge.has(dedupeKey)) continue
    seenTeamChallenge.add(dedupeKey)

    const time = Number(s.submitted_at)
    const score = Number(s.awarded_score)
    latestUpdate = Math.max(latestUpdate, time)

    team.solvedChallenges.push({
      id: challengeId,
      flagId: challengeId,
      score,
      type: s.blood_type || 'Normal',
      time,
      userName: s.user_name ?? null,
    })
    team.ctfScore += score
    team.score += score
    team.solvedCount += 1
    team.lastSubmissionTime = Math.max(team.lastSubmissionTime, time)

    const list = challengeSolves.get(challengeId) ?? []
    list.push({
      id: team.id,
      name: team.name,
      avatar: team.avatar,
      submitTimeUtc: time,
    })
    challengeSolves.set(challengeId, list)
  }

  const items = Array.from(teamMap.values()).sort(
    (a, b) => b.score - a.score || (a.lastSubmissionTime || Infinity) - (b.lastSubmissionTime || Infinity) || a.id - b.id
  )
  items.forEach((team, idx) => {
    team.rank = idx + 1
  })

  const challengesByCategory = {}
  for (const c of challenges) {
    const cid = Number(c.id)
    const solveList = challengeSolves.get(cid) ?? []
    ;(challengesByCategory[c.category] ??= []).push({
      id: cid,
      title: c.title,
      category: c.category,
      score: Number(c.score),
      solved: solveList.length,
      totalFlags: 1,
      deadline: null,
      bloods: solveList.slice(0, 3),
      disableBloodBonus: false,
    })
  }

  const timelines = [
    {
      divisionId: 0,
      teams: items.map((team) => {
        let cumulative = 0
        return {
          id: team.id,
          name: team.name,
          items: [...team.solvedChallenges]
            .sort((a, b) => a.time - b.time)
            .map((s) => ({ time: s.time, score: (cumulative += s.score) })),
        }
      }),
    },
  ]

  return {
    updateTimeUtc: latestUpdate,
    bloodBonus: 0,
    timelines,
    items,
    divisions: [],
    challenges: challengesByCategory,
    challengeCount: challenges.length,
  }
}

async function findUserParticipation(pool, gameId, userId) {
  if (!userId) return null
  const [rows] = await pool.execute(
    `SELECT gp.id, gp.team_id, gp.status, t.name AS team_name
     FROM game_participations gp
     JOIN team_members tm ON tm.team_id = gp.team_id
     JOIN teams t ON t.id = gp.team_id
     WHERE gp.game_id = ? AND tm.user_id = ?
     ORDER BY FIELD(gp.status, 'Accepted', 'Pending', 'Suspended', 'Rejected') ASC, gp.joined_at ASC
     LIMIT 1`,
    [gameId, userId]
  )
  return rows[0] ?? null
}

export function createGamesRouter(pool, config) {
  const router = Router()

  router.get('/api/game', async (req, res, next) => {
    try {
      const skip = Math.max(0, Number(req.query.skip ?? 0))
      const count = Math.max(1, Math.min(100, Number(req.query.count ?? 20)))
      const [rows] = await pool.execute(
        'SELECT * FROM games WHERE hidden = 0 ORDER BY start_at DESC, id DESC'
      )
      const sliced = rows.slice(skip, skip + count).map(basicGame)
      res.json({ data: sliced, length: sliced.length, total: rows.length })
    } catch (error) {
      next(error)
    }
  })

  router.get('/api/game/recent', async (_req, res, next) => {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM games WHERE hidden = 0 ORDER BY start_at DESC, id DESC LIMIT 10'
      )
      res.json(rows.map(basicGame))
    } catch (error) {
      next(error)
    }
  })

  router.get('/api/game/:id', async (req, res, next) => {
    try {
      const gameId = Number(req.params.id)
      const [rows] = await pool.execute('SELECT * FROM games WHERE id = ? AND hidden = 0 LIMIT 1', [gameId])
      if (rows.length === 0) return res.status(404).json({ title: '赛事不存在。', status: 404 })
      const game = rows[0]

      const [[countRow]] = await pool.execute(
        "SELECT COUNT(*) AS cnt FROM game_participations WHERE game_id = ? AND status = 'Accepted'",
        [gameId]
      )
      const participation = await findUserParticipation(pool, gameId, req.user?.id)

      return res.json({
        id: Number(game.id),
        title: game.title,
        summary: game.summary,
        content: game.content,
        hidden: Boolean(game.hidden),
        divisions: [],
        inviteCodeRequired: Boolean(game.invite_code),
        writeupRequired: Boolean(game.writeup_required),
        poster: game.poster_url ?? null,
        limit: Number(game.team_member_limit),
        teamCount: Number(countRow?.cnt ?? 0),
        practiceMode: Boolean(game.practice_mode),
        start: Number(game.start_at),
        end: Number(game.end_at),
        gameType: game.game_type || 'Jeopardy',
        status: participation ? participation.status : 'Unsubmitted',
        teamName: participation ? participation.team_name : null,
        division: null,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/game/:id/check', requireAuth, async (req, res, next) => {
    try {
      const gameId = Number(req.params.id)
      const [rows] = await pool.execute(
        `SELECT gp.team_id
         FROM game_participations gp
         JOIN team_members tm ON tm.team_id = gp.team_id
         WHERE gp.game_id = ? AND tm.user_id = ?`,
        [gameId, req.user.id]
      )
      res.json({
        joinedTeams: rows.map((r) => ({ id: Number(r.team_id), division: 0 })),
        joinableDivisions: [],
      })
    } catch (error) {
      next(error)
    }
  })

  router.post('/api/game/:id', requireAuth, async (req, res, next) => {
    try {
      const gameId = Number(req.params.id)
      const teamId = Number(req.body?.teamId)
      const inviteCode = req.body?.inviteCode ? String(req.body.inviteCode).trim() : null

      const [games] = await pool.execute('SELECT * FROM games WHERE id = ? AND hidden = 0 LIMIT 1', [gameId])
      if (games.length === 0) return res.status(404).json({ title: '赛事不存在。', status: 404 })
      const game = games[0]

      if (game.invite_code && game.invite_code !== inviteCode) {
        return res.status(400).json({ title: '赛事邀请码不正确。', status: 400 })
      }
      if (!Number.isInteger(teamId) || teamId <= 0) {
        return res.status(400).json({ title: '请选择要参赛的战队。', status: 400 })
      }

      const [membership] = await pool.execute(
        'SELECT is_captain FROM team_members WHERE team_id = ? AND user_id = ? LIMIT 1',
        [teamId, req.user.id]
      )
      if (membership.length === 0) {
        return res.status(403).json({ title: '你不是该战队成员，无法代表其报名。', status: 403 })
      }

      const existing = await findUserParticipation(pool, gameId, req.user.id)
      if (existing) {
        return res.status(400).json({ title: '你所在的战队已经报名本场赛事。', status: 400 })
      }

      await pool.execute(
        "INSERT INTO game_participations (game_id, team_id, status, joined_at) VALUES (?, ?, 'Accepted', ?)",
        [gameId, teamId, Date.now()]
      )
      return res.json({})
    } catch (error) {
      return next(error)
    }
  })

  router.delete('/api/game/:id', requireAuth, async (req, res, next) => {
    try {
      const gameId = Number(req.params.id)
      const participation = await findUserParticipation(pool, gameId, req.user.id)
      if (!participation) {
        return res.status(404).json({ title: '未找到你的参赛报名记录。', status: 404 })
      }
      await pool.execute('DELETE FROM game_participations WHERE id = ?', [participation.id])
      return res.json({})
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/game/:id/scoreboard', async (req, res, next) => {
    try {
      const gameId = Number(req.params.id)
      const [rows] = await pool.execute('SELECT * FROM games WHERE id = ? AND hidden = 0 LIMIT 1', [gameId])
      if (rows.length === 0) return res.status(404).json({ title: '赛事不存在。', status: 404 })
      const scoreboard = await buildScoreboard(pool, rows[0])
      return res.json(scoreboard)
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/game/:id/notices', async (req, res, next) => {
    try {
      const gameId = Number(req.params.id)
      const skip = Math.max(0, Number(req.query.skip ?? 0))
      const count = Math.max(1, Math.min(100, Number(req.query.count ?? 50)))
      const [rows] = await pool.execute(
        `SELECT id, notice_type, values_json, created_at
         FROM game_notices
         WHERE game_id = ?
         ORDER BY created_at DESC, id DESC`,
        [gameId]
      )
      res.json(
        rows.slice(skip, skip + count).map((r) => ({
          id: Number(r.id),
          type: r.notice_type,
          values: parseJson(r.values_json, []),
          time: Number(r.created_at),
        }))
      )
    } catch (error) {
      next(error)
    }
  })

  router.get('/api/game/:id/details', requireAuth, async (req, res, next) => {
    try {
      const gameId = Number(req.params.id)
      const [rows] = await pool.execute('SELECT * FROM games WHERE id = ? AND hidden = 0 LIMIT 1', [gameId])
      if (rows.length === 0) return res.status(404).json({ title: '赛事不存在。', status: 404 })
      const game = rows[0]

      const participation = await findUserParticipation(pool, gameId, req.user.id)
      if (!participation || participation.status !== 'Accepted') {
        return res.status(403).json({ title: '仅已通过报名的参赛队员可进入比赛工作区。', status: 403 })
      }

      const scoreboard = await buildScoreboard(pool, game)
      const ownTeam = scoreboard.items.find((t) => t.id === Number(participation.team_id)) ?? null
      return res.json({
        challenges: scoreboard.challenges,
        challengeCount: scoreboard.challengeCount,
        rank: ownTeam,
        teamToken: `YY-TEAM-${participation.team_id}`,
        writeupRequired: Boolean(game.writeup_required),
        writeupDeadline: Number(game.end_at),
      })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/game/:id/challenges/:challengeId/attachments/:fileName', requireAuth, async (req, res, next) => {
    try {
      const gameId = Number(req.params.id)
      const challengeId = Number(req.params.challengeId)
      const participation = await findUserParticipation(pool, gameId, req.user.id)
      if (!participation || participation.status !== 'Accepted') {
        return res.status(403).json({ title: '仅参赛队员可下载赛题附件。', status: 403 })
      }
      const [rows] = await pool.execute(
        'SELECT attachment_file FROM game_challenges WHERE id = ? AND game_id = ? LIMIT 1',
        [challengeId, gameId]
      )
      const expectedFile = rows[0]?.attachment_file
      const requestedFile = basename(String(req.params.fileName || ''))
      if (!expectedFile || requestedFile !== expectedFile) {
        return res.status(404).json({ title: '附件不存在。', status: 404 })
      }
      const fullPath = join(config.attachmentsDir, expectedFile)
      if (!existsSync(fullPath)) {
        return res.status(404).json({ title: '附件文件缺失。', status: 404 })
      }
      res.setHeader('Cache-Control', 'private, no-store')
      res.setHeader('Content-Type', 'text/csv; charset=utf-8')
      res.setHeader('Content-Disposition', `attachment; filename="${expectedFile}"`)
      return res.send(readFileSync(fullPath))
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/game/:id/challenges/:challengeId', requireAuth, async (req, res, next) => {
    try {
      const gameId = Number(req.params.id)
      const challengeId = Number(req.params.challengeId)
      const participation = await findUserParticipation(pool, gameId, req.user.id)
      if (!participation || participation.status !== 'Accepted') {
        return res.status(403).json({ title: '仅参赛队员可查看题目详情。', status: 403 })
      }

      const [rows] = await pool.execute(
        'SELECT * FROM game_challenges WHERE id = ? AND game_id = ? AND is_enabled = 1 LIMIT 1',
        [challengeId, gameId]
      )
      if (rows.length === 0) return res.status(404).json({ title: '题目不存在。', status: 404 })
      const c = rows[0]

      const [subStats] = await pool.execute(
        `SELECT COUNT(*) AS attempts,
                SUM(CASE WHEN answer_result = 'Accepted' THEN 1 ELSE 0 END) AS solved_cnt
         FROM submissions
         WHERE source_type = 'Game' AND game_id = ? AND team_id = ? AND challenge_id = ?`,
        [gameId, participation.team_id, challengeId]
      )

      let context = { ...EMPTY_FLAG_CONTEXT }
      if (c.attachment_file) {
        const fullPath = join(config.attachmentsDir, c.attachment_file)
        if (existsSync(fullPath)) {
          context = {
            ...EMPTY_FLAG_CONTEXT,
            url: `/api/game/${gameId}/challenges/${challengeId}/attachments/${encodeURIComponent(c.attachment_file)}`,
            fileSize: statSync(fullPath).size,
          }
        }
      }

      return res.json({
        id: Number(c.id),
        title: c.title,
        content: c.content,
        category: c.category,
        hints: parseJson(c.hints_json, []),
        score: Number(c.score),
        type: c.challenge_type,
        environment: 'None',
        context,
        limit: 0,
        attempts: Number(subStats[0]?.attempts ?? 0),
        deadline: null,
        flags: [
          {
            id: Number(c.id),
            orderIndex: 1,
            description: null,
            customName: null,
            answerType: 'Text',
            solved: Number(subStats[0]?.solved_cnt ?? 0) > 0,
          },
        ],
      })
    } catch (error) {
      return next(error)
    }
  })

  // 事务化赛题判题（防并发重复计分，精确计算一二三血并写入赛内播报）
  router.post('/api/game/:id/challenges/:challengeId', requireAuth, async (req, res, next) => {
    try {
      const gameId = Number(req.params.id)
      const challengeId = Number(req.params.challengeId)
      const submittedFlag = String(req.body?.flag ?? '').trim()
      if (!submittedFlag) {
        return res.status(400).json({ title: '请先输入 Flag 再提交。', status: 400 })
      }

      const participation = await findUserParticipation(pool, gameId, req.user.id)
      if (!participation || participation.status !== 'Accepted') {
        return res.status(403).json({ title: '仅参赛队员可提交答案。', status: 403 })
      }

      const now = Date.now()
      const conn = await pool.getConnection()
      try {
        await conn.beginTransaction()

        const [challenges] = await conn.execute(
          'SELECT id, title, score, flag_answer FROM game_challenges WHERE id = ? AND game_id = ? AND is_enabled = 1 FOR UPDATE',
          [challengeId, gameId]
        )
        if (challenges.length === 0) {
          await conn.rollback()
          return res.status(404).json({ title: '题目不存在。', status: 404 })
        }
        const challenge = challenges[0]

        const [alreadySolved] = await conn.execute(
          `SELECT id, blood_type
           FROM submissions
           WHERE source_type = 'Game' AND game_id = ? AND team_id = ? AND challenge_id = ? AND answer_result = 'Accepted'
           LIMIT 1`,
          [gameId, participation.team_id, challengeId]
        )
        if (alreadySolved.length > 0) {
          await conn.commit()
          return res.json({
            id: Number(alreadySolved[0].id),
            status: 'Accepted',
            bloodType: alreadySolved[0].blood_type || 'Normal',
          })
        }

        const isCorrect = normalizeFlag(submittedFlag) === normalizeFlag(challenge.flag_answer)
        let bloodType = 'Normal'
        let awardedScore = 0

        if (isCorrect) {
          const [[priorRow]] = await conn.execute(
            `SELECT COUNT(DISTINCT team_id) AS cnt
             FROM submissions
             WHERE source_type = 'Game' AND game_id = ? AND challenge_id = ? AND answer_result = 'Accepted'`,
            [gameId, challengeId]
          )
          const priorCount = Number(priorRow?.cnt ?? 0)
          const baseScore = Number(challenge.score)
          if (priorCount === 0) {
            bloodType = 'FirstBlood'
            awardedScore = Math.round(baseScore * 1.05)
          } else if (priorCount === 1) {
            bloodType = 'SecondBlood'
            awardedScore = Math.round(baseScore * 1.03)
          } else if (priorCount === 2) {
            bloodType = 'ThirdBlood'
            awardedScore = Math.round(baseScore * 1.01)
          } else {
            bloodType = 'Normal'
            awardedScore = baseScore
          }
        }

        const answerResult = isCorrect ? 'Accepted' : 'WrongAnswer'
        const [insertRes] = await conn.execute(
          `INSERT INTO submissions
             (source_type, game_id, team_id, challenge_id, user_id, submitted_flag, answer_result, blood_type, awarded_score, submitted_at)
           VALUES ('Game', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [gameId, participation.team_id, challengeId, req.user.id, submittedFlag, answerResult, bloodType, awardedScore, now]
        )

        if (isCorrect && bloodType !== 'Normal') {
          await conn.execute(
            'INSERT INTO game_notices (game_id, notice_type, values_json, created_at) VALUES (?, ?, ?, ?)',
            [gameId, bloodType, JSON.stringify([participation.team_name, challenge.title]), now]
          )
        }

        await conn.commit()
        return res.json({
          id: Number(insertRes.insertId),
          status: answerResult,
          bloodType,
        })
      } catch (err) {
        await conn.rollback()
        throw err
      } finally {
        conn.release()
      }
    } catch (error) {
      return next(error)
    }
  })

  router.get('/api/game/:id/challenges/:challengeId/status/:submitId', requireAuth, async (req, res, next) => {
    try {
      const submitId = Number(req.params.submitId)
      const [rows] = await pool.execute('SELECT answer_result FROM submissions WHERE id = ? LIMIT 1', [submitId])
      if (rows.length === 0) return res.json('NotFound')
      return res.json(rows[0].answer_result)
    } catch (error) {
      return next(error)
    }
  })

  return router
}
