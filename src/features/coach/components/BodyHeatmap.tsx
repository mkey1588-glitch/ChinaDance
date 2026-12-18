import { useState, type ReactElement } from 'react';
import type { JointName } from '@/core/types';
import { Badge, cn } from '@/components/ui';
import { JOINT_LABELS_ZH } from '../types';
import { scoreToHeatColor } from '../vision/landmarkAdapter';

export interface BodyHeatmapProps {
  jointScores: Partial<Record<JointName, number>>;
  className?: string;
}

interface HeatmapNode {
  joint: JointName;
  cx: number;
  cy: number;
  r: number;
  tip: string;
}

const HEATMAP_NODES: readonly HeatmapNode[] = [
  { joint: 'head', cx: 110, cy: 36, r: 10, tip: '保持头顶上拎、下颌微收，眼随手动。' },
  { joint: 'neck', cx: 110, cy: 56, r: 6.5, tip: '颈后自然拉长，切勿前探或僵硬。' },
  { joint: 'chest', cx: 110, cy: 86, r: 9.5, tip: '胸腔随呼吸自然含腆开合，勿耸胸。' },
  { joint: 'spine', cx: 110, cy: 118, r: 9.5, tip: '立腰拔背、核心微收，稳定上身中轴。' },
  { joint: 'pelvis', cx: 110, cy: 148, r: 9.5, tip: '重心平稳落于脚掌，双胯端平不塌胯。' },
  // Note: Viewer faces dancer -> dancer's LEFT is on SVG RIGHT (+x), dancer's RIGHT is on SVG LEFT (-x)
  { joint: 'rShoulder', cx: 74, cy: 74, r: 8.5, tip: '右肩沉肩放松，锁骨舒展。' },
  { joint: 'lShoulder', cx: 146, cy: 74, r: 8.5, tip: '左肩沉肩放松，锁骨舒展。' },
  { joint: 'rUpperArm', cx: 56, cy: 106, r: 8, tip: '右上臂发力由背带动，注意抬臂高度。' },
  { joint: 'lUpperArm', cx: 164, cy: 106, r: 8, tip: '左上臂发力由背带动，注意抬臂高度。' },
  { joint: 'rForearm', cx: 46, cy: 140, r: 7.5, tip: '右前臂微曲留圆，手腕柔中带韧。' },
  { joint: 'lForearm', cx: 174, cy: 140, r: 7.5, tip: '左前臂微曲留圆，手腕柔中带韧。' },
  { joint: 'rThigh', cx: 92, cy: 184, r: 8, tip: '右大腿外开适度，重心稳住。' },
  { joint: 'lThigh', cx: 128, cy: 184, r: 8, tip: '左大腿外开适度，重心稳住。' },
  { joint: 'rShin', cx: 88, cy: 224, r: 8, tip: '右膝对准脚尖方向，避免内扣护膝。' },
  { joint: 'lShin', cx: 132, cy: 224, r: 8, tip: '左膝对准脚尖方向，避免内扣护膝。' },
  { joint: 'rFoot', cx: 84, cy: 264, r: 7, tip: '右脚脚掌贴地平稳，勾绷清晰。' },
  { joint: 'lFoot', cx: 136, cy: 264, r: 7, tip: '左脚脚掌贴地平稳，勾绷清晰。' },
];

function scoreBandLabel(score?: number): { text: string; variant: 'jade' | 'gold' | 'vermilion' | 'default' } {
  if (score === undefined) return { text: '未采集', variant: 'default' };
  if (score >= 85) return { text: '优秀', variant: 'jade' };
  if (score >= 68) return { text: '可微调', variant: 'gold' };
  return { text: '重点改进', variant: 'vermilion' };
}

export function BodyHeatmap({ jointScores, className }: BodyHeatmapProps): ReactElement {
  // Default select weakest scored joint so learners immediately see their priority focus
  const initialJoint =
    (Object.entries(jointScores) as [JointName, number][])
      .filter(([, v]) => typeof v === 'number')
      .sort((a, b) => a[1] - b[1])[0]?.[0] ?? 'spine';

  const [selectedJoint, setSelectedJoint] = useState<JointName>(initialJoint);
  const selectedNode = HEATMAP_NODES.find((n) => n.joint === selectedJoint) ?? HEATMAP_NODES[3];
  const selectedScore = jointScores[selectedNode.joint];
  const band = scoreBandLabel(selectedScore);

  return (
    <div className={cn('flex flex-col items-center gap-4', className)}>
      <div className="relative flex w-full max-w-[260px] flex-col items-center">
        <svg
          viewBox="0 0 220 292"
          className="h-auto w-full select-none"
          role="img"
          aria-label="人体关节评分热力图"
        >
          {/* Subtle ink-wash studio floor ellipse */}
          <ellipse cx="110" cy="274" rx="58" ry="8" className="fill-ink/6" />

          {/* Stylized silhouette limbs & torso */}
          <g
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-ink/20"
            fill="none"
          >
            {/* Head outline */}
            <circle cx="110" cy="36" r="16" strokeWidth="2.5" className="fill-paper-subtle/70" />
            {/* Neck & Spine */}
            <line x1="110" y1="52" x2="110" y2="148" strokeWidth="5" />
            {/* Torso contour */}
            <path
              d="M 74 74 Q 110 66 146 74 L 132 148 Q 110 156 88 148 Z"
              strokeWidth="2"
              className="fill-paper-subtle/60"
            />
            {/* Arms */}
            <path d="M 74 74 L 56 106 L 46 140 L 40 162" strokeWidth="4.5" />
            <path d="M 146 74 L 164 106 L 174 140 L 180 162" strokeWidth="4.5" />
            {/* Legs */}
            <path d="M 94 148 L 92 184 L 88 224 L 84 264 L 74 271" strokeWidth="5" />
            <path d="M 126 148 L 128 184 L 132 224 L 136 264 L 146 271" strokeWidth="5" />
          </g>

          {/* Left / Right orientation cues */}
          <text x="20" y="24" className="fill-ink-faint text-[10px]">
            右侧
          </text>
          <text x="176" y="24" className="fill-ink-faint text-[10px]">
            左侧
          </text>

          {/* Interactive heat nodes */}
          {HEATMAP_NODES.map((node) => {
            const score = jointScores[node.joint];
            const fill = score === undefined ? 'rgba(130, 128, 122, 0.35)' : scoreToHeatColor(score);
            const isSelected = node.joint === selectedNode.joint;
            return (
              <g
                key={node.joint}
                role="button"
                tabIndex={0}
                aria-label={`${JOINT_LABELS_ZH[node.joint]}：${score ?? '未采集'}分`}
                className="cursor-pointer focus:outline-none"
                onClick={() => setSelectedJoint(node.joint)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedJoint(node.joint);
                  }
                }}
              >
                {isSelected && (
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    r={node.r + 5}
                    fill="none"
                    stroke={fill}
                    strokeWidth="2"
                    opacity="0.55"
                  />
                )}
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r={node.r}
                  fill={fill}
                  fillOpacity={score === undefined ? 0.45 : 0.88}
                  stroke="#F7F3EB"
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />
                {score !== undefined && node.r >= 8 && (
                  <text
                    x={node.cx}
                    y={node.cy + 3}
                    textAnchor="middle"
                    className="pointer-events-none fill-white text-[8px] font-semibold"
                  >
                    {score}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Legend */}
        <div className="mt-1 flex items-center justify-center gap-3 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2F7D65]" />
            ≥85 优秀
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C98A2E]" />
            68–84 微调
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C8102E]" />
            &lt;68 重点
          </span>
        </div>
      </div>

      {/* Selected joint detail box */}
      <div className="w-full rounded-xl border border-border bg-paper-subtle/70 p-3.5 text-left">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-serif text-sm font-semibold text-ink">
              {JOINT_LABELS_ZH[selectedNode.joint]}
            </span>
            <Badge variant={band.variant} size="sm">
              {band.text}
            </Badge>
          </div>
          <span className="font-serif text-base font-bold text-ink">
            {selectedScore !== undefined ? `${selectedScore} 分` : '—'}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
          {selectedNode.tip}
        </p>
        <p className="mt-1 text-[11px] text-ink-faint">
          点击图中任意关节节点可查看单项诊断
        </p>
      </div>
    </div>
  );
}
