import type { ReactElement } from 'react';

export function CoachHubPage(): ReactElement {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">AI 陪练</h1>
      <p className="mt-2 text-sm text-ink-muted">本地摄像头姿态识别，隐私不离设备。正在搭建陪练挑战大厅…</p>
    </div>
  );
}

export function CoachSessionPage(): ReactElement {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">AI 实时跟练</h1>
      <p className="mt-2 text-sm text-ink-muted">正在加载训练会话…</p>
    </div>
  );
}

export function CoachReportPage(): ReactElement {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">练习报告</h1>
      <p className="mt-2 text-sm text-ink-muted">正在加载动作评分与关节诊断报告…</p>
    </div>
  );
}

export function CoachSettingsSection(): ReactElement {
  return (
    <div className="rounded-2xl border border-ink/10 bg-paper-elevated p-5 text-sm text-ink-muted">
      AI 陪练与大模型教练设置加载中…
    </div>
  );
}
