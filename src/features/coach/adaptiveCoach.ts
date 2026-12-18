import { courses } from '@/content';
import { motions } from '@/content/motions';
import type { Course, JointName, Lesson, Motion, PracticeMode, PracticeResult } from '@/core/types';
import { JOINT_LABELS_ZH, MODE_META, type CoachSettings } from './types';

export interface NextStepRecommendation {
  kind: 'lesson' | 'motion' | 'retry-mode';
  title: string;
  subtitle: string;
  reason: string;
  to: string;
  ctaLabel: string;
  badge: string;
}

export interface CoachReflection {
  source: 'template' | 'llm';
  headline: string;
  summary: string;
  strengths: string[];
  drills: string[];
  modelUsed?: string;
  fallbackNotice?: string;
}

/** Finds lessons in the catalog that reference the given motionId. */
export function findRelatedLessons(
  motionId: string,
): Array<{ course: Course; lesson: Lesson }> {
  const found: Array<{ course: Course; lesson: Lesson }> = [];
  for (const course of courses) {
    for (const unit of course.units) {
      for (const lesson of unit.lessons) {
        const directMatch =
          lesson.motionIds?.includes(motionId) ||
          lesson.practice?.motionId === motionId;
        if (directMatch) {
          found.push({ course, lesson });
        }
      }
    }
  }
  return found;
}

/**
 * Generates adaptive next-step lesson / mode / progression recommendation based on session result.
 */
export function getNextStepRecommendations(
  result: PracticeResult,
  motion: Motion | undefined,
  completedLessons: string[] = [],
): NextStepRecommendation[] {
  const recs: NextStepRecommendation[] = [];
  const relatedLessons = findRelatedLessons(result.motionId);
  const allMotions = Object.values(motions);

  // 1. Score < 70: reinforce fundamentals with Hold mode & related theory lesson
  if (result.score < 70) {
    recs.push({
      kind: 'retry-mode',
      title: `定点定格打牢「${motion?.name ?? result.motionId}」架型`,
      subtitle: '放慢节奏逐帧定格，先找准肩、腰、臂的静态发力点',
      reason: `本次综合 ${result.score} 分，建议先通过定点模式稳定关键姿态后再加速跟练`,
      to: `/coach/session/${result.motionId}?mode=hold`,
      ctaLabel: '进入定点定格',
      badge: '夯实基础',
    });

    const primaryLesson = relatedLessons[0];
    if (primaryLesson) {
      recs.push({
        kind: 'lesson',
        title: `回看课时：${primaryLesson.lesson.title}`,
        subtitle: `${primaryLesson.course.title} · 复习口令与常见纠错`,
        reason: '结合图文口令与常见错误拆解，纠偏效率更高',
        to: `/learn/${primaryLesson.course.id}/${primaryLesson.lesson.id}`,
        ctaLabel: '去复习课时',
        badge: '联动课时',
      });
    }
  } else if (result.score < 86) {
    // 2. Score 70..85: polish weak joints via Diagnose or Rhythm
    const nextMode: PracticeMode = result.mode === 'diagnose' ? 'rhythm' : 'diagnose';
    recs.push({
      kind: 'retry-mode',
      title: `用「${MODE_META[nextMode].title}」精修细节`,
      subtitle:
        nextMode === 'diagnose'
          ? '录制一段完整乐句，通过热力图定位薄弱关节'
          : '挑战节奏闯关，把准确度融入音乐节拍',
      reason: `您已基本掌握动作框架（${result.score} 分），距离 S 级仅差临门一脚`,
      to: `/coach/session/${result.motionId}?mode=${nextMode}`,
      ctaLabel: `挑战${MODE_META[nextMode].shortTitle}`,
      badge: '精修冲 S',
    });
  } else {
    // 3. Score >= 86: advance to next motion in same category or next unfinished lesson
    const sameCategory = motion
      ? allMotions.filter((m) => m.category === motion.category)
      : allMotions;
    const currentIndex = sameCategory.findIndex((m) => m.id === result.motionId);
    const nextMotion =
      (currentIndex >= 0 && sameCategory[currentIndex + 1]) ||
      allMotions.find((m) => m.id !== result.motionId);

    if (nextMotion) {
      recs.push({
        kind: 'motion',
        title: `进阶挑战：${nextMotion.name}`,
        subtitle: `${nextMotion.meter} · ${nextMotion.bpm} BPM · ${nextMotion.description.slice(0, 32)}`,
        reason: `「${motion?.name ?? result.motionId}」已达到 ${result.grade} 级（${result.score} 分），可以向下一阶动作迈进`,
        to: `/coach/session/${nextMotion.id}?mode=follow`,
        ctaLabel: '开启新挑战',
        badge: '进阶推荐',
      });
    }

    if (result.mode !== 'rhythm') {
      recs.push({
        kind: 'retry-mode',
        title: `冲击「${motion?.name ?? result.motionId}」节奏满连击`,
        subtitle: '在节拍判定窗口中检验动作的流畅衔接与韵律感',
        reason: '动作准确度极佳，试试高连击节奏闯关赢取更多经验值',
        to: `/coach/session/${result.motionId}?mode=rhythm`,
        ctaLabel: '节奏闯关',
        badge: '巩固提速',
      });
    }
  }

  // Always offer an uncompleted related lesson if available and not yet pushed
  const uncompletedRelated = relatedLessons.find(
    ({ lesson }) => !completedLessons.includes(lesson.id),
  );
  if (
    uncompletedRelated &&
    !recs.some((r) => r.to.includes(uncompletedRelated.lesson.id))
  ) {
    recs.push({
      kind: 'lesson',
      title: `系统学习：${uncompletedRelated.lesson.title}`,
      subtitle: `${uncompletedRelated.course.title} · 约 ${uncompletedRelated.lesson.durationMin} 分钟`,
      reason: '该动作对应体系课程尚未打卡完成，练学结合进步更快',
      to: `/learn/${uncompletedRelated.course.id}/${uncompletedRelated.lesson.id}`,
      ctaLabel: '前往学习',
      badge: '课程推荐',
    });
  }

  return recs.slice(0, 3);
}

/**
 * Rich deterministic Simplified-Chinese template coach feedback (works 100% offline).
 */
export function buildTemplateReflection(
  result: PracticeResult,
  motion: Motion | undefined,
): CoachReflection {
  const entries = (Object.entries(result.jointScores) as [JointName, number][])
    .filter(([, v]) => typeof v === 'number')
    .sort((a, b) => a[1] - b[1]);

  const weakest = entries.slice(0, 3);
  const strongest = [...entries].reverse().slice(0, 2);
  const motionName = motion?.name ?? result.motionId;
  const modeTitle = MODE_META[result.mode].title;

  let headline = '稳步精进，继续保持！';
  let summary = '';

  if (result.score >= 90) {
    headline = '气韵贯通，形神兼备！';
    summary = `本次在「${motionName}」${modeTitle}中拿下 ${result.score} 分（${result.grade} 级，最高连击 ${result.maxCombo}），整体线条舒展、节拍贴合度非常出色。`;
  } else if (result.score >= 80) {
    headline = '框架端正，细节可再润色';
    summary = `本次「${motionName}」${modeTitle}获得 ${result.score} 分（${result.grade} 级），主要姿态与动律方向已经到位，重点微调个别薄弱部位即可冲刺 S 级。`;
  } else if (result.score >= 65) {
    headline = '初见轮廓，放慢细抠发力点';
    summary = `本次「${motionName}」${modeTitle}获得 ${result.score} 分（${result.grade} 级）。动作大方向正确，但部分肢体角度与中轴稳定性还有提升空间，建议配合呼吸放慢体会。`;
  } else {
    headline = '万丈高楼平地起，先稳基本功';
    summary = `本次「${motionName}」${modeTitle}得分 ${result.score} 分。成人习舞切忌急于求成，建议先用定点定格模式对着 3D 教师逐一校准手位、脚位与腰背立直。`;
  }

  const strengths: string[] = [];
  for (const [joint, score] of strongest) {
    if (score >= 78) {
      strengths.push(`${JOINT_LABELS_ZH[joint]}控制稳定（${score} 分），发力路线清晰`);
    }
  }
  if (result.maxCombo >= 4) {
    strengths.push(`连续达标 ${result.maxCombo} 拍，具备不错的节拍保持能力`);
  }
  if (strengths.length === 0) {
    strengths.push('坚持完成整组练习，建立了对动作节奏与镜面空间的初步感知');
  }

  const drills: string[] = [];
  for (const [joint, score] of weakest) {
    if (score >= 88) continue;
    drills.push(drillForJoint(joint, score));
  }
  if (result.feedback.length > 0 && drills.length < 3) {
    for (const tip of result.feedback) {
      if (drills.length >= 3) break;
      if (!drills.some((d) => d.includes(tip.slice(0, 6)))) {
        drills.push(tip);
      }
    }
  }
  if (drills.length === 0) {
    drills.push('尝试加入眼神配合（眼随手动）与呼吸提沉，让动作更具中国舞韵味。');
    drills.push('可切换至 1.0x 原速或节奏闯关模式，提升动作过渡的流畅度。');
  }

  return {
    source: 'template',
    headline,
    summary,
    strengths: strengths.slice(0, 3),
    drills: drills.slice(0, 3),
  };
}

function drillForJoint(joint: JointName, score: number): string {
  const label = JOINT_LABELS_ZH[joint];
  switch (joint) {
    case 'lShoulder':
    case 'rShoulder':
      return `${label}（${score} 分）：对镜做 10 次吸气耸肩—呼气沉肩练习，记住锁骨舒展、沉肩坠肘的感觉。`;
    case 'lUpperArm':
    case 'rUpperArm':
    case 'lForearm':
    case 'rForearm':
      return `${label}（${score} 分）：先不加脚下动作，单独对照 3D 教师定格手臂弧度 5 秒，注意肘部留圆不僵直。`;
    case 'spine':
    case 'chest':
      return `${label}（${score} 分）：练习前做 1 分钟靠墙站姿或慢速提沉呼吸，体会头顶上拎、尾闾下垂的立腰中轴。`;
    case 'pelvis':
      return `${label}（${score} 分）：双手扶胯缓慢移动重心，保持双侧髂骨水平不塌胯。`;
    case 'lThigh':
    case 'rThigh':
    case 'lShin':
    case 'rShin':
    case 'lFoot':
    case 'rFoot':
      return `${label}（${score} 分）：半蹲时低头确认膝盖正对第二脚趾方向，避免膝盖内扣，成人训练量力而行。`;
    case 'head':
    case 'neck':
    default:
      return `${label}（${score} 分）：下颌微收、颈后拉长，眼神随主力手方向自然移动。`;
  }
}

/**
 * Optional OpenAI-compatible LLM Coach reflection.
 * PRIVACY: Only sends structured numeric joint scores & motion metadata — NEVER camera frames.
 * Gracefully falls back to `buildTemplateReflection` if disabled, unconfigured, or unreachable.
 */
export async function generateCoachReflection(
  result: PracticeResult,
  motion: Motion | undefined,
  settings: Pick<CoachSettings, 'llmEnabled' | 'llmEndpoint' | 'llmModel' | 'llmApiKey'>,
): Promise<CoachReflection> {
  const fallback = buildTemplateReflection(result, motion);

  if (!settings.llmEnabled || !settings.llmEndpoint.trim()) {
    return fallback;
  }

  const base = settings.llmEndpoint.trim().replace(/\/+$/, '');
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;

  const jointSummary = (Object.entries(result.jointScores) as [JointName, number][])
    .sort((a, b) => a[1] - b[1])
    .map(([k, v]) => `${JOINT_LABELS_ZH[k]}:${v}分`)
    .join('，');

  const prompt = [
    `你是一位温和专业的成人中国舞指导老师（熟悉北京舞蹈学院古典舞基训、身韵及民族民间舞教学法）。`,
    `请根据以下纯数值练习报告，用简体中文给出鼓励且具可操作性的复盘点评（严禁夸大或编造动作，注意成人关节安全）：`,
    `- 动作：${motion?.name ?? result.motionId}（${motion?.category ?? '中国舞'}，${motion?.meter ?? '4/4'} ${motion?.bpm ?? 80}BPM）`,
    `- 练习模式：${MODE_META[result.mode].title}`,
    `- 总分：${result.score} 分（${result.grade} 级，${result.stars} 星），最高连击：${result.maxCombo}`,
    `- 各部位得分（由低到高）：${jointSummary || '暂无明细'}`,
    `- 实时纠偏摘要：${result.feedback.join('；') || '整体良好'}`,
    `请严格返回 JSON 对象，字段如下：{"headline":"10字以内标题","summary":"2句总体点评","strengths":["亮点1","亮点2"],"drills":["可操作训练建议1","可操作训练建议2","可操作训练建议3"]}`,
  ].join('\n');

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12000);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (settings.llmApiKey.trim()) {
      headers.Authorization = `Bearer ${settings.llmApiKey.trim()}`;
    }

    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: settings.llmModel.trim() || 'gpt-4o-mini',
        temperature: 0.6,
        max_tokens: 420,
        messages: [
          {
            role: 'system',
            content: '你是专业温和的中国舞 AI 陪练老师，仅输出合法 JSON。',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });

    window.clearTimeout(timeout);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawText = json.choices?.[0]?.message?.content?.trim();
    if (!rawText) throw new Error('Empty LLM response');

    const cleaned = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned) as Partial<CoachReflection>;

    if (typeof parsed.summary === 'string' && parsed.summary.length > 0) {
      return {
        source: 'llm',
        headline: parsed.headline || fallback.headline,
        summary: parsed.summary,
        strengths:
          Array.isArray(parsed.strengths) && parsed.strengths.length > 0
            ? parsed.strengths.slice(0, 3)
            : fallback.strengths,
        drills:
          Array.isArray(parsed.drills) && parsed.drills.length > 0
            ? parsed.drills.slice(0, 3)
            : fallback.drills,
        modelUsed: settings.llmModel || 'custom',
      };
    }

    return {
      ...fallback,
      fallbackNotice: '大模型返回格式未能解析，已自动展示本地离线教练点评。',
    };
  } catch (err) {
    window.clearTimeout(timeout);
    const reason = err instanceof Error ? err.message : '网络请求失败';
    return {
      ...fallback,
      fallbackNotice: `远程大模型未连通（${reason}），已自动切换本地离线教练点评。`,
    };
  }
}

export async function testLlmConnection(
  settings: Pick<CoachSettings, 'llmEndpoint' | 'llmModel' | 'llmApiKey'>,
): Promise<{ ok: boolean; message: string }> {
  const base = settings.llmEndpoint.trim().replace(/\/+$/, '');
  if (!base) {
    return { ok: false, message: '请先填写 OpenAI 兼容接口地址' };
  }
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (settings.llmApiKey.trim()) {
      headers.Authorization = `Bearer ${settings.llmApiKey.trim()}`;
    }
    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: settings.llmModel.trim() || 'gpt-4o-mini',
        max_tokens: 16,
        messages: [{ role: 'user', content: '回复“连接成功”' }],
      }),
    });
    window.clearTimeout(timeout);
    if (!res.ok) {
      return { ok: false, message: `接口返回状态码 ${res.status}` };
    }
    return { ok: true, message: '连接成功，结算页可生成大模型复盘点评。' };
  } catch (err) {
    window.clearTimeout(timeout);
    const msg = err instanceof Error ? err.message : '网络不可达';
    return { ok: false, message: `连接失败：${msg}` };
  }
}
