import {
  Component,
  Suspense,
  lazy,
  useRef,
  useState,
  type ChangeEvent,
  type ErrorInfo,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react';
import { useTheme } from '@/app/theme';
import { learningPaths } from '@/content';
import { toLocalDateKey, useProgress } from '@/core/progress';
import { Badge, Button, Card, SectionHeader, Sheet, cn } from '@/components/ui';

const LazyCoachSettingsSection = lazy(() =>
  import('@/features/coach').then((m) => ({ default: m.CoachSettingsSection })),
);

class CoachSettingsBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(_err: Error, _info: ErrorInfo): void {
    // Graceful fallback handled in render
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <Card variant="subtle" padding="md">
          <p className="text-sm text-ink">AI 陪练设置模块暂不可用</p>
          <p className="mt-1 text-xs text-ink-muted">
            你可以直接前往 AI 陪练页面配置摄像头选项与可选的大模型点评接口。
          </p>
          <Link to="/coach" className="mt-3 inline-block">
            <Button variant="outline" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
              前往 AI 陪练
            </Button>
          </Link>
        </Card>
      );
    }
    return this.props.children;
  }
}

const DAILY_GOAL_PRESETS = [10, 15, 20, 30, 45, 60] as const;

export function SettingsPage(): ReactElement {
  const { theme, setTheme } = useTheme();
  const {
    dailyGoalMin,
    activePathId,
    xp,
    completedLessons,
    practiceSessions,
    achievements,
    setDailyGoalMin,
    setActivePath,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  } = useProgress();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleExportDownload = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wuyun-backup-${toLocalDateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setFeedback({ kind: 'ok', text: '已导出本地学习备份 JSON 文件。' });
  };

  const handleCopyJson = async () => {
    try {
      const json = exportProgressJson();
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setFeedback({ kind: 'ok', text: '已将完整备份 JSON 复制到剪贴板。' });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({ kind: 'err', text: '无法访问剪贴板，请使用「下载 JSON 文件」导出。' });
    }
  };

  const handleFileImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = importProgressJson(text);
      if (res.ok) {
        setFeedback({ kind: 'ok', text: `成功从「${file.name}」恢复学习与陪练进度！` });
      } else {
        setFeedback({ kind: 'err', text: res.error ?? '导入失败，请确认备份文件格式正确。' });
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.onerror = () => {
      setFeedback({ kind: 'err', text: '读取本地文件失败，请重试。' });
    };
    reader.readAsText(file, 'utf-8');
  };

  const handlePasteImport = () => {
    if (!pasteText.trim()) {
      setFeedback({ kind: 'err', text: '请先粘贴备份 JSON 内容。' });
      return;
    }
    const res = importProgressJson(pasteText);
    if (res.ok) {
      setPasteText('');
      setShowPasteBox(false);
      setFeedback({ kind: 'ok', text: '已从粘贴的 JSON 恢复学习进度！' });
    } else {
      setFeedback({ kind: 'err', text: res.error ?? '导入失败。' });
    }
  };

  const handleConfirmReset = () => {
    resetProgress();
    setConfirmResetOpen(false);
    setFeedback({ kind: 'ok', text: '已重置全部学习进度、段位与陪练记录。' });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7 px-4 py-6 sm:px-6 lg:py-8">
      {/* Header */}
      <div className="space-y-2">
        <Link
          to="/me"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-ink-muted hover:bg-paper-subtle hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          返回我的习舞志
        </Link>
        <div>
          <p className="text-xs font-medium tracking-[0.18em] text-vermilion">PREFERENCES</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl">
            偏好与数据设置
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            个性化外观主题、每日习舞目标、AI 陪练引擎与本机离线数据管理。
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={cn(
            'rounded-2xl border px-4 py-3 text-sm',
            feedback.kind === 'ok'
              ? 'border-jade/35 bg-jade-soft text-jade'
              : 'border-vermilion/35 bg-vermilion-soft text-vermilion',
          )}
        >
          {feedback.text}
        </div>
      )}

      {/* 1. Theme (Light / Dark) */}
      <section aria-label="外观主题设置" className="space-y-3">
        <SectionHeader
          title="外观主题"
          subtitle="宣纸素雅日间模式与宿墨夜间护眼模式，全站即时同步"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={cn(
              'flex items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-all cursor-pointer',
              theme === 'light'
                ? 'border-vermilion bg-vermilion-soft/30 shadow-xs'
                : 'border-border bg-paper-elevated hover:border-ink/30',
            )}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-black/10 bg-[#F7F3EB] text-[#C8102E]">
                <Sun className="h-5 w-5" />
              </span>
              <div>
                <p className="font-serif text-base font-semibold text-ink">素宣 · 浅色</p>
                <p className="text-xs text-ink-muted">温润宣纸底色，朱红墨韵点缀</p>
              </div>
            </div>
            {theme === 'light' && (
              <Badge variant="vermilion" size="sm">
                当前
              </Badge>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={cn(
              'flex items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-all cursor-pointer',
              theme === 'dark'
                ? 'border-vermilion bg-vermilion-soft/30 shadow-xs'
                : 'border-border bg-paper-elevated hover:border-ink/30',
            )}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#141311] text-[#D4AE62]">
                <Moon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-serif text-base font-semibold text-ink">宿墨 · 深色</p>
                <p className="text-xs text-ink-muted">沉静暗墨夜练，柔和护眼不刺目</p>
              </div>
            </div>
            {theme === 'dark' && (
              <Badge variant="vermilion" size="sm">
                当前
              </Badge>
            )}
          </button>
        </div>
      </section>

      {/* 2. Daily Goal Minutes & Active Learning Path */}
      <section aria-label="每日习舞目标设置" className="space-y-3">
        <SectionHeader
          title="每日习舞目标"
          subtitle="成人练舞贵在循序坚持，建议每日 15–30 分钟（含热身与拉伸）"
        />
        <Card variant="elevated" padding="md" className="space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-ink">目标时长</span>
              <Badge variant="seal" size="md">
                每日 {dailyGoalMin} 分钟
              </Badge>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {DAILY_GOAL_PRESETS.map((mins) => {
                const selected = dailyGoalMin === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDailyGoalMin(mins)}
                    className={cn(
                      'min-h-11 rounded-xl border text-sm font-medium tabular-nums transition-all cursor-pointer',
                      selected
                        ? 'border-vermilion bg-vermilion text-white shadow-xs'
                        : 'border-border bg-paper-subtle/60 text-ink hover:border-ink/30',
                    )}
                  >
                    {mins} 分
                  </button>
                );
              })}
            </div>
          </div>

          {learningPaths.length > 0 && (
            <div className="border-t border-border/70 pt-4">
              <p className="text-sm font-medium text-ink">默认主修学习路径</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                决定「今日」首页为你编排的每日习舞计划与推荐课时。
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {learningPaths.map((path) => {
                  const selected =
                    activePathId === path.id ||
                    (!activePathId && learningPaths[0]?.id === path.id);
                  return (
                    <button
                      key={path.id}
                      type="button"
                      onClick={() => setActivePath(path.id)}
                      className={cn(
                        'rounded-xl border p-3 text-left transition-all cursor-pointer',
                        selected
                          ? 'border-vermilion bg-vermilion-soft/25'
                          : 'border-border bg-paper-subtle/40 hover:border-ink/25',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-sm font-semibold text-ink">
                          {path.title}
                        </span>
                        <Badge variant={selected ? 'vermilion' : 'outline'} size="sm">
                          {path.weeks} 周
                        </Badge>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                        {path.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </section>

      {/* 3. Dedicated AI Coach Settings Section */}
      <section id="coach-settings" aria-label="AI 陪练与大模型设置" className="space-y-3">
        <SectionHeader
          title="AI 陪练与智能点评设置"
          subtitle="配置本地摄像头镜像/节拍偏好，以及可选的自定义 OpenAI 兼容大模型点评接口（密钥仅存于本机）"
          action={
            <Link
              to="/coach"
              className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-vermilion hover:underline"
            >
              前往 AI 陪练大厅
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          }
        />

        <CoachSettingsBoundary>
          <Suspense
            fallback={
              <Card variant="subtle" padding="md" className="text-sm text-ink-muted">
                正在加载 AI 陪练偏好配置…
              </Card>
            }
          >
            <LazyCoachSettingsSection />
          </Suspense>
        </CoachSettingsBoundary>
      </section>

      {/* 4. Data Export / Import / Reset & Privacy */}
      <section aria-label="本地学习数据管理" className="space-y-3">
        <SectionHeader
          title="学习数据与隐私保护"
          subtitle="纯前端离线优先架构，支持随时导出、跨设备迁移或清空重置"
        />

        <Card variant="elevated" padding="md" className="space-y-5">
          {/* Privacy Assurance */}
          <div className="flex items-start gap-3 rounded-xl border border-jade/25 bg-jade-soft/50 p-3.5">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-jade" />
            <div className="text-xs leading-relaxed text-ink">
              <p className="font-semibold">隐私完全由你掌控</p>
              <p className="mt-0.5 text-ink-muted">
                你的课程进度、段位成就、陪练得分均仅保存在本机浏览器{' '}
                <code className="rounded bg-paper-elevated px-1 py-0.5 text-[11px]">localStorage</code>{' '}
                中；AI 陪练摄像头画面完全在设备端运算，绝不上传至任何服务器。
              </p>
            </div>
          </div>

          {/* Current Data Snapshot */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <Badge variant="outline" size="md">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              {xp} XP
            </Badge>
            <Badge variant="outline" size="md">
              已修 {completedLessons.length} 课
            </Badge>
            <Badge variant="outline" size="md">
              陪练 {practiceSessions.length} 次
            </Badge>
            <Badge variant="outline" size="md">
              成就 {achievements.length} 枚
            </Badge>
          </div>

          {/* Export / Import Controls */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2.5 rounded-xl border border-border bg-paper-subtle/40 p-4">
              <p className="font-serif text-sm font-semibold text-ink">导出备份 (JSON)</p>
              <p className="text-xs text-ink-muted">
                将当前段位、已学课时、测验成绩、舞谱卡与陪练历史保存为 JSON 备份文件。
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<Download className="h-4 w-4" />}
                  onClick={handleExportDownload}
                >
                  下载 JSON
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  leftIcon={copied ? <Check className="h-4 w-4 text-jade" /> : <Copy className="h-4 w-4" />}
                  onClick={handleCopyJson}
                >
                  {copied ? '已复制' : '复制内容'}
                </Button>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border bg-paper-subtle/40 p-4">
              <p className="font-serif text-sm font-semibold text-ink">导入恢复 (JSON)</p>
              <p className="text-xs text-ink-muted">
                选择此前导出的备份文件，或直接粘贴 JSON 内容恢复记录。
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileImport}
                  className="hidden"
                />
                <Button
                  variant="secondary"
                  size="md"
                  leftIcon={<Upload className="h-4 w-4" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  选择备份文件
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setShowPasteBox((v) => !v)}
                >
                  {showPasteBox ? '收起粘贴框' : '粘贴 JSON'}
                </Button>
              </div>
            </div>
          </div>

          {showPasteBox && (
            <div className="space-y-2.5 rounded-xl border border-border bg-paper-subtle/50 p-4">
              <label htmlFor="import-json-textarea" className="block text-xs font-medium text-ink">
                粘贴备份 JSON 文本
              </label>
              <textarea
                id="import-json-textarea"
                rows={5}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder='{"app":"wuyun-chinese-dance","schemaVersion":1,"data":{...}}'
                className="w-full rounded-xl border border-border bg-paper-elevated p-3 font-mono text-xs text-ink placeholder:text-ink-faint focus:border-vermilion focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setShowPasteBox(false)}>
                  取消
                </Button>
                <Button variant="primary" size="sm" onClick={handlePasteImport}>
                  校验并导入
                </Button>
              </div>
            </div>
          )}

          {/* Danger Zone: Reset */}
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-vermilion/25 bg-vermilion-soft/20 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-vermilion" />
              <div>
                <p className="text-sm font-semibold text-ink">重置全部学习数据</p>
                <p className="text-xs text-ink-muted">
                  将清空段位 XP、已完成课时、舞谱卡、成就与陪练历史，且不可撤销（建议先导出备份）。
                </p>
              </div>
            </div>
            <Button
              variant="danger"
              size="md"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={() => setConfirmResetOpen(true)}
            >
              重置进度
            </Button>
          </div>
        </Card>
      </section>

      {/* Reset Confirmation Sheet */}
      <Sheet
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="确认重置全部习舞进度？"
        description="此操作将清除本机保存的所有课程完成记录、段位经验、成就印章、舞谱收藏与 AI 陪练历史。"
        side="center"
      >
        <div className="space-y-4">
          <p className="rounded-xl bg-vermilion-soft/40 p-3.5 text-xs leading-relaxed text-vermilion">
            提醒：由于本应用采用纯本地存储架构，重置后无法从云端找回。如需留存记录，请先点击取消并「下载 JSON」。
          </p>
          <div className="flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => setConfirmResetOpen(false)}>
              取消保留
            </Button>
            <Button variant="danger" onClick={handleConfirmReset}>
              确认全部清空
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
