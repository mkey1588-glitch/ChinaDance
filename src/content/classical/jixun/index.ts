import type { Course } from '@/core/types';
import { jixunUnit1Floor } from './unit1-floor';
import { jixunUnit2Barre } from './unit2-barre';
import { jixunUnit3Center } from './unit3-center';
import { jixunUnit4Tech } from './unit4-tech';

export const jixunCourse: Course = {
  id: 'cl-jixun',
  title: '中国古典舞基训（成人科学进阶）',
  subtitle: '地面 · 把杆 · 中间 · 跳转翻｜32 课成人护关节体系',
  system: 'classical-jixun',
  level: 1,
  description:
    '参照北京舞蹈学院中国古典舞基本功训练四大递进板块（地面、把杆、中间、跳转翻），结合成人骨骼与关节生理特点全面适配：坚持“热身先行、力量先于柔韧、膝盖对脚尖、绝不硬压折腰”，带你从零建立优雅挺拔的古典体态与扎实舞姿控制力。',
  coverStyle: 'ink-jixun',
  units: [
    jixunUnit1Floor,
    jixunUnit2Barre,
    jixunUnit3Center,
    jixunUnit4Tech,
  ],
};
