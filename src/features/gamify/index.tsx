import type { ReactElement } from 'react';

export function HomePage(): ReactElement {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <p className="text-xs tracking-[0.2em] text-vermilion uppercase">舞韵 · 成人中国舞</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-ink">今日习舞</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
        参照北京舞蹈学院教学体系，为成人零基础至进阶爱好者打造系统化课程、3D 动作拆解与本地 AI 陪练。
      </p>
    </div>
  );
}

export function MePage(): ReactElement {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">我的舞韵</h1>
      <p className="mt-2 text-sm text-ink-muted">正在加载段位成长、学习统计与舞谱卡收藏…</p>
    </div>
  );
}

export function AchievementsPage(): ReactElement {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">成就墙</h1>
      <p className="mt-2 text-sm text-ink-muted">正在加载成就勋章…</p>
    </div>
  );
}

export function SettingsPage(): ReactElement {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">偏好与数据设置</h1>
      <p className="mt-2 text-sm text-ink-muted">正在加载外观、每日目标与本地数据备份设置…</p>
    </div>
  );
}
