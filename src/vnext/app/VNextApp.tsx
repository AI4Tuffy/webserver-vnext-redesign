import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { VNextRouteLoading } from './VNextRouteLoading'
import { PlatformShell } from './shell/PlatformShell'

const AuthShell = lazy(() => import('../features/auth/AuthShell').then((module) => ({ default: module.AuthShell })))
const LoginPage = lazy(() => import('../features/auth/LoginPage').then((module) => ({ default: module.LoginPage })))
const RegisterPage = lazy(() =>
  import('../features/auth/RegisterPage').then((module) => ({ default: module.RegisterPage }))
)
const RecoveryPage = lazy(() =>
  import('../features/auth/RecoveryPage').then((module) => ({ default: module.RecoveryPage }))
)
const ResetPage = lazy(() => import('../features/auth/ResetPage').then((module) => ({ default: module.ResetPage })))
const VerifyPage = lazy(() => import('../features/auth/VerifyPage').then((module) => ({ default: module.VerifyPage })))
const AuthPendingPage = lazy(() =>
  import('../features/auth/PendingPage').then((module) => ({ default: module.PendingPage }))
)

const HomePage = lazy(() => import('../features/home/HomePage').then((module) => ({ default: module.HomePage })))
const GamesPage = lazy(() => import('../features/games/GamesPage').then((module) => ({ default: module.GamesPage })))
const GameDetailPage = lazy(() =>
  import('../features/games/GameDetailPage').then((module) => ({ default: module.GameDetailPage }))
)
const GameWorkspaceShell = lazy(() =>
  import('../features/games/workspace/GameWorkspaceShell').then((module) => ({ default: module.GameWorkspaceShell }))
)
const ScoreboardPage = lazy(() =>
  import('../features/games/scoreboard/ScoreboardPage').then((module) => ({ default: module.ScoreboardPage }))
)
const ChallengesPage = lazy(() =>
  import('../features/games/challenges/ChallengesPage').then((module) => ({ default: module.ChallengesPage }))
)
const GameTheoryPage = lazy(() =>
  import('../features/games/theory/GameTheoryPage').then((module) => ({ default: module.GameTheoryPage }))
)
const TheoryScoreboardPage = lazy(() =>
  import('../features/games/theory/TheoryScoreboardPage').then((module) => ({ default: module.TheoryScoreboardPage }))
)
const AwdpWorkspacePage = lazy(() =>
  import('../features/games/awdp/AwdpWorkspacePage').then((module) => ({ default: module.AwdpWorkspacePage }))
)
const PostsPage = lazy(() => import('../features/posts/PostsPage').then((module) => ({ default: module.PostsPage })))
const PostDetailPage = lazy(() =>
  import('../features/posts/PostDetailPage').then((module) => ({ default: module.PostDetailPage }))
)
const SettingsPage = lazy(() =>
  import('../features/settings/SettingsPage').then((module) => ({ default: module.SettingsPage }))
)
const TeamsPage = lazy(() => import('../features/teams/TeamsPage').then((module) => ({ default: module.TeamsPage })))
const UserProfilePage = lazy(() =>
  import('../features/profile/UserProfilePage').then((module) => ({ default: module.UserProfilePage }))
)
const PracticePage = lazy(() =>
  import('../features/practice/PracticePage').then((module) => ({ default: module.PracticePage }))
)
const PracticeBrowsePage = lazy(() =>
  import('../features/practice/PracticeBrowsePage').then((module) => ({ default: module.PracticeBrowsePage }))
)
const PracticeChallengePage = lazy(() =>
  import('../features/practice/PracticeChallengePage').then((module) => ({ default: module.PracticeChallengePage }))
)
const PracticeStatsPage = lazy(() =>
  import('../features/practice/PracticeStatsPage').then((module) => ({ default: module.PracticeStatsPage }))
)
const TrainingPage = lazy(() =>
  import('../features/training/catalog/TrainingPage').then((module) => ({ default: module.TrainingPage }))
)
const TrainingCoursePage = lazy(() =>
  import('../features/training/course/TrainingCoursePage').then((module) => ({ default: module.TrainingCoursePage }))
)
const TrainingChapterPage = lazy(() =>
  import('../features/training/chapter/TrainingChapterPage').then((module) => ({ default: module.TrainingChapterPage }))
)
const TrainingTheoryPage = lazy(() =>
  import('../features/training/theory/TrainingTheoryPage').then((module) => ({ default: module.TrainingTheoryPage }))
)
const PendingPage = lazy(() =>
  import('../features/pending/PendingPage').then((module) => ({ default: module.PendingPage }))
)
const TeamLabWorkspacePage = lazy(() =>
  import('../features/games/teamlab/TeamLabWorkspacePage').then((module) => ({ default: module.TeamLabWorkspacePage }))
)
const TeamLabConsolePage = lazy(() =>
  import('../features/teamlab/TeamLabConsolePage').then((module) => ({ default: module.TeamLabConsolePage }))
)

export function VNextApp() {
  return (
    <Suspense fallback={<VNextRouteLoading />}>
      <Routes>
        <Route path="admin/*" element={<Navigate replace to="/" />} />
        <Route path="games/:gameId/pentest/console/:assetId/:kind" element={<TeamLabConsolePage />} />
        <Route element={<AuthShell />}>
          <Route path="account/login" element={<LoginPage />} />
          <Route path="account/register" element={<RegisterPage />} />
          <Route path="account/recovery" element={<RecoveryPage />} />
          <Route path="account/reset" element={<ResetPage />} />
          <Route path="account/verify" element={<VerifyPage />} />
          <Route path="account/confirm" element={<VerifyPage mode="email-change" />} />
          <Route path="account/pending" element={<AuthPendingPage />} />
        </Route>
        <Route element={<PlatformShell />}>
          <Route index element={<HomePage />} />
          <Route path="games" element={<GamesPage />} />
          <Route path="games/:gameId">
            <Route index element={<GameDetailPage />} />
            <Route element={<GameWorkspaceShell />}>
              <Route path="challenges" element={<ChallengesPage />} />
              <Route path="scoreboard" element={<ScoreboardPage />} />
              <Route path="theory" element={<GameTheoryPage />} />
              <Route path="theory-scoreboard" element={<TheoryScoreboardPage />} />
              <Route path="awdp" element={<AwdpWorkspacePage />} />
              <Route path="pentest" element={<TeamLabWorkspacePage />} />
            </Route>
          </Route>
          <Route path="posts" element={<PostsPage />} />
          <Route path="posts/:postId" element={<PostDetailPage />} />
          <Route path="settings/:section?" element={<SettingsPage />} />
          <Route path="teams" element={<TeamsPage />} />
          <Route path="users/:userId" element={<UserProfilePage />} />
          <Route path="practice" element={<PracticePage />} />
          <Route path="practice/browse" element={<PracticeBrowsePage />} />
          <Route path="practice/challenge/:id" element={<PracticeChallengePage />} />
          <Route path="practice/stats" element={<PracticeStatsPage />} />
          <Route path="training" element={<TrainingPage />} />
          <Route path="training/courses/new" element={<Navigate replace to="/training" />} />
          <Route path="training/courses/:courseId" element={<TrainingCoursePage />} />
          <Route path="training/courses/:courseId/edit" element={<Navigate replace to="/training" />} />
          <Route path="training/courses/:courseId/chapters/new" element={<Navigate replace to="/training" />} />
          <Route path="training/courses/:courseId/chapters/:chapterId/edit" element={<Navigate replace to="/training" />} />
          <Route path="training/courses/:courseId/challenges/new" element={<Navigate replace to="/training" />} />
          <Route path="training/courses/:courseId/challenges/:challengeId/edit" element={<Navigate replace to="/training" />} />
          <Route
            path="training/courses/:courseId/chapters/:chapterId/theory-edit"
            element={<Navigate replace to="/training" />}
          />
          <Route path="training/courses/:courseId/chapters/:chapterId" element={<TrainingChapterPage />} />
          <Route path="training/courses/:courseId/chapters/:chapterId/theory" element={<TrainingTheoryPage />} />
          <Route path="account/profile" element={<Navigate replace to="/settings/profile" />} />
          <Route path="account/settings" element={<Navigate replace to="/settings/security" />} />
          <Route path="admin" element={<Navigate replace to="/" />} />
          <Route path="admin/*" element={<Navigate replace to="/" />} />
          <Route path="*" element={<PendingPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
