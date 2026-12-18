import { useState, type ReactElement } from 'react';
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  FlipHorizontal2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  AlertCircle,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, cn } from '@/components/ui';
import { testLlmConnection } from '../adaptiveCoach';
import { useCoachSettings } from '../settingsStore';

export interface CoachSettingsSectionProps {
  compact?: boolean;
  className?: string;
}

/**
 * Reusable AI Coach & optional LLM settings panel.
 * Embedded inside `/me/settings` (by `@gamify`) and accessible inside `/coach`.
 * ZERO MediaPipe or Three.js imports so `/me/settings` stays ultra-lightweight.
 */
export function CoachSettingsSection({
  compact = false,
  className,
}: CoachSettingsSectionProps): ReactElement {
  const settings = useCoachSettings();
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handleTestLlm = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testLlmConnection({
      llmEndpoint: settings.llmEndpoint,
      llmModel: settings.llmModel,
      llmApiKey: settings.llmApiKey,
    });
    setTestResult(res);
    setTesting(false);
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Camera & Practice Preferences */}
      <Card variant="elevated" padding={compact ? 'sm' : 'md'}>
        <CardHeader className="mb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Camera className="h-4 w-4 text-vermilion" aria-hidden="true" />
              AI 陪练与摄像头偏好
            </CardTitle>
            <Badge variant="jade" size="sm">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              纯本地识别
            </Badge>
          </div>
          <CardDescription>
            姿态检测在浏览器端离线运行，摄像头画面绝不上传服务器。
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* Mirror Toggle */}
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-paper-subtle/50 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <FlipHorizontal2 className="h-4 w-4 shrink-0 text-indigo" aria-hidden="true" />
              <div>
                <div className="text-sm font-medium text-ink">默认开启镜面跟练</div>
                <div className="text-xs text-ink-muted">
                  像照镜子一样与 3D 教师左右对称跟练（推荐）
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.mirrorDefault}
              onChange={(e) => settings.updateSettings({ mirrorDefault: e.target.checked })}
              className="h-5 w-5 accent-vermilion cursor-pointer"
            />
          </label>

          {/* Audio Beat Cues Toggle */}
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-paper-subtle/50 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <Volume2 className="h-4 w-4 shrink-0 text-indigo" aria-hidden="true" />
              <div>
                <div className="text-sm font-medium text-ink">节拍提示音与命中音效</div>
                <div className="text-xs text-ink-muted">
                  跟练与节奏闯关播放木鱼节拍及清越提示音
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.audioEnabled}
              onChange={(e) => settings.updateSettings({ audioEnabled: e.target.checked })}
              className="h-5 w-5 accent-vermilion cursor-pointer"
            />
          </label>

          {/* Camera Facing Mode */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-paper-subtle/50 px-3.5 py-2.5">
            <div>
              <div className="text-sm font-medium text-ink">默认摄像头镜头</div>
              <div className="text-xs text-ink-muted">
                手机自拍支架选前置，他人协助拍摄选后置
              </div>
            </div>
            <div className="inline-flex rounded-lg border border-border bg-paper-elevated p-0.5">
              <button
                type="button"
                onClick={() => settings.updateSettings({ cameraFacing: 'user' })}
                className={cn(
                  'min-h-9 rounded-md px-3 text-xs font-medium transition-colors cursor-pointer',
                  settings.cameraFacing === 'user'
                    ? 'bg-vermilion text-white'
                    : 'text-ink-muted hover:text-ink',
                )}
              >
                前置镜头
              </button>
              <button
                type="button"
                onClick={() => settings.updateSettings({ cameraFacing: 'environment' })}
                className={cn(
                  'min-h-9 rounded-md px-3 text-xs font-medium transition-colors cursor-pointer',
                  settings.cameraFacing === 'environment'
                    ? 'bg-vermilion text-white'
                    : 'text-ink-muted hover:text-ink',
                )}
              >
                后置镜头
              </button>
            </div>
          </div>

          {/* Auto Demo Fallback */}
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-paper-subtle/50 px-3.5 py-2.5">
            <div>
              <div className="text-sm font-medium text-ink">无摄像头时自动提示「模拟演示模式」</div>
              <div className="text-xs text-ink-muted">
                桌面无摄像头或未授权时可一键切换模拟骨架体验评分
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoDemoFallback}
              onChange={(e) => settings.updateSettings({ autoDemoFallback: e.target.checked })}
              className="h-5 w-5 accent-vermilion cursor-pointer"
            />
          </label>
        </CardContent>
      </Card>

      {/* Optional OpenAI-Compatible LLM Coach */}
      <Card variant="elevated" padding={compact ? 'sm' : 'md'}>
        <CardHeader className="mb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
              AI 教练复盘点评（可选大模型）
            </CardTitle>
            <Badge variant={settings.llmEnabled ? 'gold' : 'outline'} size="sm">
              {settings.llmEnabled ? '已启用' : '离线模板模式'}
            </Badge>
          </div>
          <CardDescription>
            未配置时自动使用内置离线中文舞评模板。填写 OpenAI 兼容接口（如本地 Ollama 或自定义 API）后，结算报告可生成个性化建议；密钥仅保存在当前浏览器 localStorage，请求仅包含数值评分摘要，绝不传输任何视频或图像。
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-paper-subtle/50 px-3.5 py-2.5">
            <div>
              <div className="text-sm font-medium text-ink">启用自定义大模型复盘</div>
              <div className="text-xs text-ink-muted">
                支持 OpenAI / DeepSeek / 通义千问 / 本地 Ollama 等兼容 `/v1/chat/completions` 接口
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.llmEnabled}
              onChange={(e) => settings.updateSettings({ llmEnabled: e.target.checked })}
              className="h-5 w-5 accent-vermilion cursor-pointer"
            />
          </label>

          {settings.llmEnabled && (
            <div className="space-y-3 rounded-xl border border-border/80 bg-paper-subtle/35 p-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink" htmlFor="coach-llm-endpoint">
                  API Base URL（OpenAI 兼容地址）
                </label>
                <input
                  id="coach-llm-endpoint"
                  type="url"
                  value={settings.llmEndpoint}
                  onChange={(e) => settings.updateSettings({ llmEndpoint: e.target.value })}
                  placeholder="https://api.openai.com/v1 或 http://localhost:11434/v1"
                  className="min-h-11 w-full rounded-xl border border-border bg-paper-elevated px-3 text-sm text-ink placeholder:text-ink-faint focus:border-vermilion focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink" htmlFor="coach-llm-model">
                    模型名称
                  </label>
                  <input
                    id="coach-llm-model"
                    type="text"
                    value={settings.llmModel}
                    onChange={(e) => settings.updateSettings({ llmModel: e.target.value })}
                    placeholder="gpt-4o-mini / qwen2.5:7b"
                    className="min-h-11 w-full rounded-xl border border-border bg-paper-elevated px-3 text-sm text-ink placeholder:text-ink-faint focus:border-vermilion focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink" htmlFor="coach-llm-key">
                    API Key（本地 Ollama 可留空）
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="coach-llm-key"
                      type={showKey ? 'text' : 'password'}
                      value={settings.llmApiKey}
                      onChange={(e) => settings.updateSettings({ llmApiKey: e.target.value })}
                      placeholder="sk-..."
                      autoComplete="off"
                      className="min-h-11 w-full rounded-xl border border-border bg-paper-elevated pl-3 pr-10 text-sm text-ink placeholder:text-ink-faint focus:border-vermilion focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      aria-label={showKey ? '隐藏密钥' : '显示密钥'}
                      className="absolute right-2 flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:text-ink cursor-pointer"
                    >
                      {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  size="sm"
                  variant="secondary"
                  loading={testing}
                  onClick={handleTestLlm}
                >
                  测试接口连接
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => {
                    settings.resetLlmConfig();
                    setTestResult(null);
                  }}
                >
                  清除配置
                </Button>
              </div>

              {testResult && (
                <div
                  className={cn(
                    'flex items-start gap-2 rounded-lg px-3 py-2 text-xs',
                    testResult.ok
                      ? 'bg-jade-soft text-jade'
                      : 'bg-vermilion-soft text-vermilion',
                  )}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{testResult.message}</span>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
