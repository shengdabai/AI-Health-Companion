import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  downloadTextFile,
  formatExerciseIcs,
  formatExerciseMarkdown,
  formatNutritionIcs,
  formatNutritionMarkdown,
} from '@/lib/planExport';
import { generateSafeExercisePlan } from '@/lib/exercisePlanGenerator';
import type { NutritionPlan } from '@/types/health';

afterEach(() => {
  vi.restoreAllMocks();
});

const sampleNutritionPlan: NutritionPlan = {
  id: 'nut-1',
  userId: 'local-user',
  mealPlan: {
    breakfast: [
      {
        id: 'b1',
        name: '燕麦粥配蓝莓',
        description: '营养早餐',
        ingredients: [{ name: '燕麦片', amount: 50, unit: 'g', calories: 190 }],
        calories: 400,
        preparationTime: 10,
        cookingInstructions: ['搅拌均匀'],
      },
    ],
    lunch: [
      {
        id: 'l1',
        name: '鸡胸肉沙拉',
        description: '高蛋白午餐',
        ingredients: [{ name: '鸡胸肉', amount: 120, unit: 'g', calories: 200 }],
        calories: 330,
        preparationTime: 15,
        cookingInstructions: ['切片装盘'],
      },
    ],
    dinner: [
      {
        id: 'd1',
        name: '三文鱼配蒸蔬菜',
        description: '均衡晚餐',
        ingredients: [{ name: '三文鱼', amount: 150, unit: 'g', calories: 280 }],
        calories: 615,
        preparationTime: 20,
        cookingInstructions: ['蒸熟食用'],
      },
    ],
    snacks: [],
    totalCalories: 2000,
    planDuration: 7,
  },
  nutritionAnalysis: {
    totalCalories: 2000,
    protein: 125,
    carbohydrates: 225,
    fat: 67,
    fiber: 35,
    sugar: 50,
    sodium: 2000,
    vitamins: {},
    minerals: {},
  },
  status: 'active',
  createdAt: '2026-12-29T00:00:00.000Z',
  expiresAt: '2027-01-28T00:00:00.000Z',
};

describe('Markdown and RFC 5545 ICS plan export helpers', () => {
  it('formats nutrition Markdown and valid RFC 5545 ICS with CRLF line endings', () => {
    const md = formatNutritionMarkdown(sampleNutritionPlan);
    expect(md).toContain('# AI健康顾问 · 示例营养方案');
    expect(md).toContain('2000 千卡');
    expect(md).toContain('燕麦粥配蓝莓');
    expect(md).toContain('不构成临床营养处方');

    const ics = formatNutritionIcs(sampleNutritionPlan, new Date('2026-12-29T08:00:00Z'));
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('VERSION:2.0\r\n');
    expect(ics).toContain('BEGIN:VEVENT\r\n');
    expect(ics).toContain('RRULE:FREQ=DAILY;COUNT=7\r\n');
    expect(ics).toContain('END:VCALENDAR\r\n');
  });

  it('formats exercise Markdown and valid RFC 5545 weekly ICS', () => {
    const plan = generateSafeExercisePlan({
      fitnessLevel: 'beginner',
      timeAvailable: 30,
      exerciseFrequency: 3,
      goals: ['general_fitness'],
      preferredTypes: ['yoga'],
      equipment: [],
      injuries: ['膝盖疼痛'],
      preferredTime: 'morning',
    });

    const md = formatExerciseMarkdown(plan, ['膝盖疼痛']);
    expect(md).toContain('# AI健康顾问 · 个人运动计划');
    expect(md).toContain('已避开的伤病部位：膝盖疼痛');
    expect(md).toContain(`每周总时长：${plan.workoutSchedule.totalDuration} 分钟`);

    const ics = formatExerciseIcs(plan, 'morning', new Date('2026-12-29T08:00:00Z'));
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=4\r\n');
    expect(ics).toContain('END:VCALENDAR\r\n');
  });

  it('revokes object URL after triggering browser download', () => {
    const createSpy = vi.fn(() => 'blob:test-export');
    const revokeSpy = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: createSpy, revokeObjectURL: revokeSpy }));
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    const ok = downloadTextFile('plan.md', '# Hello', 'text/markdown;charset=utf-8');
    expect(ok).toBe(true);
    expect(createSpy).toHaveBeenCalledOnce();
    expect(clickSpy).toHaveBeenCalledOnce();
    expect(revokeSpy).toHaveBeenCalledWith('blob:test-export');
  });
});
