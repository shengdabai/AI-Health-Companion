import type { ExercisePlan, Meal, NutritionPlan } from '../types/health';

const DAY_NAMES = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const ICS_WEEKDAYS = ['', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsLocalDateTime(date: Date, hours: number, minutes: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  return `${y}${m}${d}T${pad(hours)}${pad(minutes)}00`;
}

function formatIcsUtcStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function addMinutesToTime(hours: number, minutes: number, addMinutes: number): { hours: number; minutes: number } {
  const total = hours * 60 + minutes + addMinutes;
  return {
    hours: Math.floor(total / 60) % 24,
    minutes: total % 60,
  };
}

function nextDateForWeekday(base: Date, targetIsoDay: number): Date {
  // JS getDay(): 0=Sun..6=Sat -> ISO: 1=Mon..7=Sun
  const currentIso = base.getDay() === 0 ? 7 : base.getDay();
  const delta = (targetIsoDay - currentIso + 7) % 7;
  const result = new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
  return result;
}

function formatMealSection(title: string, meals: Meal[]): string[] {
  if (meals.length === 0) return [];
  const lines: string[] = [`### ${title}`, ''];
  for (const meal of meals) {
    lines.push(`- **${meal.name}**（约 ${meal.calories} 千卡 · 准备 ${meal.preparationTime} 分钟）`);
    lines.push(`  - 说明：${meal.description}`);
    lines.push(
      `  - 食材：${meal.ingredients.map(i => `${i.name} ${i.amount}${i.unit}`).join('、')}`,
    );
    if (meal.cookingInstructions.length > 0) {
      lines.push(`  - 步骤：${meal.cookingInstructions.join('；')}`);
    }
  }
  lines.push('');
  return lines;
}

export function formatNutritionMarkdown(plan: NutritionPlan): string {
  const { nutritionAnalysis, mealPlan } = plan;
  const lines: string[] = [
    '# AI健康顾问 · 示例营养方案',
    '',
    `> 生成时间：${plan.createdAt}`,
    '> 免责声明：本方案热量目标由本地公式估算，餐食为一般健康参考示例，不构成临床营养处方或医疗诊断。',
    '',
    '## 每日营养目标（估算）',
    '',
    `- 每日总热量：${nutritionAnalysis.totalCalories} 千卡`,
    `- 蛋白质：${nutritionAnalysis.protein} g`,
    `- 碳水化合物：${nutritionAnalysis.carbohydrates} g`,
    `- 脂肪：${nutritionAnalysis.fat} g`,
    `- 建议周期：${mealPlan.planDuration} 天`,
    '',
    '## 每日示例餐食安排',
    '',
    ...formatMealSection('早餐（建议 07:30）', mealPlan.breakfast),
    ...formatMealSection('午餐（建议 12:00）', mealPlan.lunch),
    ...formatMealSection('加餐（建议 15:30）', mealPlan.snacks),
    ...formatMealSection('晚餐（建议 18:30）', mealPlan.dinner),
  ];
  return lines.join('\n');
}

export function formatNutritionIcs(plan: NutritionPlan, startDate = new Date()): string {
  const stamp = formatIcsUtcStamp(startDate);
  const count = Math.max(1, plan.mealPlan.planDuration || 7);

  const slots: Array<{ key: string; title: string; hour: number; minute: number; durationMin: number; meals: Meal[] }> = [
    { key: 'breakfast', title: '健康早餐', hour: 7, minute: 30, durationMin: 30, meals: plan.mealPlan.breakfast },
    { key: 'lunch', title: '健康午餐', hour: 12, minute: 0, durationMin: 45, meals: plan.mealPlan.lunch },
    { key: 'snack', title: '健康加餐', hour: 15, minute: 30, durationMin: 15, meals: plan.mealPlan.snacks },
    { key: 'dinner', title: '健康晚餐', hour: 18, minute: 30, durationMin: 45, meals: plan.mealPlan.dinner },
  ];

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AI Health Companion//Nutrition Plan//ZH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const slot of slots) {
    if (slot.meals.length === 0) continue;
    const end = addMinutesToTime(slot.hour, slot.minute, slot.durationMin);
    const summary = `${slot.title}：${slot.meals.map(m => m.name).join('、')}`;
    const desc = slot.meals
      .map(
        m =>
          `${m.name} (${m.calories} kcal): ${m.ingredients
            .map(i => `${i.name}${i.amount}${i.unit}`)
            .join('、')}`,
      )
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${plan.id}-${slot.key}@zturnsgo.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${formatIcsLocalDateTime(startDate, slot.hour, slot.minute)}`,
      `DTEND:${formatIcsLocalDateTime(startDate, end.hours, end.minutes)}`,
      `RRULE:FREQ=DAILY;COUNT=${count}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(`${desc}\n仅供一般健康参考，非临床医疗处方。`)}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}

export function formatExerciseMarkdown(plan: ExercisePlan, injuries: string[] = []): string {
  const { workoutSchedule } = plan;
  const activeInjuries = injuries.filter(item => item !== '无运动损伤');
  const difficultyLabel =
    plan.difficultyLevel === 'beginner'
      ? '初级'
      : plan.difficultyLevel === 'intermediate'
        ? '中级'
        : '高级';

  const lines: string[] = [
    '# AI健康顾问 · 个人运动计划',
    '',
    `> 生成时间：${plan.createdAt}`,
    '> 运动安全提示：开始前请充分热身；如出现急性关节刺痛、头晕、胸痛或呼吸困难，请立即停止并就医。慢性病或急性损伤人群请先咨询医生或物理治疗师。',
    '',
    '## 计划概览',
    '',
    `- 难度等级：${difficultyLabel}`,
    `- 训练频次：每周 ${workoutSchedule.frequency} 次`,
    `- 每周总时长：${workoutSchedule.totalDuration} 分钟`,
    `- 已避开的伤病部位：${activeInjuries.length > 0 ? activeInjuries.join('、') : '无特定伤病限制'}`,
    '',
    '## 每周训练安排',
    '',
  ];

  for (const dayPlan of workoutSchedule.weeklyPlan) {
    lines.push(`### ${DAY_NAMES[dayPlan.day] || `第 ${dayPlan.day} 天`}（总时长 ${dayPlan.totalDuration} 分钟）`);
    lines.push('');
    if (dayPlan.warmUp.length > 0) {
      lines.push('**热身：**');
      for (const ex of dayPlan.warmUp) {
        lines.push(`- ${ex.name}（${ex.duration} 分钟）：${ex.description}`);
      }
      lines.push('');
    }
    lines.push('**主要训练：**');
    for (const ex of dayPlan.exercises) {
      const volume = ex.sets && ex.reps ? `${ex.sets} 组 × ${ex.reps} 次，${ex.duration} 分钟` : `${ex.duration} 分钟`;
      lines.push(`- **${ex.name}**（${volume} · 约 ${ex.caloriesBurned} 千卡）：${ex.description}`);
      if (ex.instructions.length > 0) {
        lines.push(`  - 动作要点：${ex.instructions.join('；')}`);
      }
    }
    lines.push('');
    if (dayPlan.coolDown.length > 0) {
      lines.push('**放松整理：**');
      for (const ex of dayPlan.coolDown) {
        lines.push(`- ${ex.name}（${ex.duration} 分钟）：${ex.description}`);
      }
      lines.push('');
    }
  }

  return lines.join('\n');
}

export function formatExerciseIcs(
  plan: ExercisePlan,
  preferredTime: 'morning' | 'afternoon' | 'evening' = 'morning',
  startDate = new Date(),
): string {
  const stamp = formatIcsUtcStamp(startDate);
  const startHour = preferredTime === 'morning' ? 7 : preferredTime === 'afternoon' ? 16 : 19;
  const startMinute = preferredTime === 'morning' ? 30 : 0;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AI Health Companion//Exercise Plan//ZH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const dayPlan of plan.workoutSchedule.weeklyPlan) {
    const weekdayCode = ICS_WEEKDAYS[dayPlan.day] || 'MO';
    const dayDate = nextDateForWeekday(startDate, dayPlan.day);
    const end = addMinutesToTime(startHour, startMinute, Math.max(15, dayPlan.totalDuration));
    const names = dayPlan.exercises.map(ex => ex.name).join('、');
    const summary = `运动训练（${DAY_NAMES[dayPlan.day] || ''}）：${names}`;
    const desc = [
      `总时长：${dayPlan.totalDuration} 分钟`,
      `主要动作：${names}`,
      '安全提示：充分热身，如出现剧烈疼痛、头晕或胸闷请立即停止。',
    ].join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${plan.id}-day-${dayPlan.day}@zturnsgo.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${formatIcsLocalDateTime(dayDate, startHour, startMinute)}`,
      `DTEND:${formatIcsLocalDateTime(dayDate, end.hours, end.minutes)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${weekdayCode};COUNT=4`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}

/**
 * Triggers a browser file download and always revokes the created Object URL.
 */
export function downloadTextFile(filename: string, content: string, mimeType: string): boolean {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof document === 'undefined') {
    return false;
  }
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  try {
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    return true;
  } finally {
    if (anchor.parentNode) {
      anchor.parentNode.removeChild(anchor);
    }
    URL.revokeObjectURL(objectUrl);
  }
}
