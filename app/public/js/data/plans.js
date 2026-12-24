// 声芽 · 48 课总计划注册表

import { plansU1 } from './plans-u1.js';
import { plansU2 } from './plans-u2.js';
import { plansU3 } from './plans-u3.js';
import { plansU4 } from './plans-u4.js';
import { plansU5, plansU6 } from './plans-u56.js';
import { plansU7 } from './plans-u7.js';
import { plansU8 } from './plans-u8.js';

export const PLANS = {
  ...plansU1, ...plansU2, ...plansU3, ...plansU4, ...plansU5, ...plansU6, ...plansU7, ...plansU8,
};

export function getPlan(id) {
  return PLANS[Number(id)] || null;
}

export const ALL_PLAN_IDS = Object.keys(PLANS).map(Number);
