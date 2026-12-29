import type { DifficultyLevel, Exercise, ExercisePlan, ExerciseType, WeeklyWorkout } from '../types/health';

export interface ExerciseAssessmentInput {
  fitnessLevel: DifficultyLevel;
  timeAvailable: number;
  exerciseFrequency: number;
  goals: string[];
  preferredTypes: ExerciseType[];
  equipment: string[];
  injuries: string[];
  preferredTime: 'morning' | 'afternoon' | 'evening';
}

interface ExerciseTemplate {
  id: string;
  name: string;
  description: string;
  type: ExerciseType;
  baseDuration: number;
  sets?: number;
  reps?: number;
  restTime?: number;
  caloriesPerMin: number;
  equipment: string[];
  instructions: string[];
  /** Injury labels that contraindicate this exercise */
  contraindications: string[];
  /** True when safe as a universal low-impact fallback */
  lowImpactSafe?: boolean;
}

const EXERCISE_LIBRARY: readonly ExerciseTemplate[] = [
  // Cardio & low-impact aerobic
  {
    id: 'ex-jog',
    name: '热身慢跑',
    description: '轻松节奏的慢跑有氧训练',
    type: 'cardio',
    baseDuration: 15,
    caloriesPerMin: 8,
    equipment: [],
    instructions: ['保持轻松节奏', '注意呼吸节律', '落地柔和避免重踩'],
    contraindications: ['膝盖疼痛', '脚踝扭伤', '腰部疼痛', '颈部疼痛'],
  },
  {
    id: 'ex-brisk-walk',
    name: '平地舒缓快走',
    description: '低冲击有氧步行，保护关节并提升心肺耐力',
    type: 'cardio',
    baseDuration: 20,
    caloriesPerMin: 5,
    equipment: [],
    instructions: ['选择平坦路面', '步幅自然不跨大步', '保持均匀呼吸与放松肩部'],
    contraindications: ['脚踝扭伤'],
  },
  {
    id: 'ex-seated-cardio',
    name: '坐姿上肢节律有氧与呼吸训练',
    description: '不增加下肢及腰椎负重的温和心肺活动',
    type: 'cardio',
    baseDuration: 15,
    caloriesPerMin: 3.5,
    equipment: [],
    instructions: ['坐姿挺胸收腹', '配合鼻吸口呼进行轻柔摆臂或小幅踏步', '以不引起任何部位疼痛为前提'],
    contraindications: [],
    lowImpactSafe: true,
  },
  // Strength - lower body
  {
    id: 'ex-squat',
    name: '徒手深蹲',
    description: '经典下肢力量训练基础动作',
    type: 'strength',
    baseDuration: 12,
    sets: 3,
    reps: 12,
    restTime: 60,
    caloriesPerMin: 5,
    equipment: [],
    instructions: ['双脚与肩同宽站立', '臀部向后下方坐下', '保持背部挺直、膝盖与脚尖同向'],
    contraindications: ['膝盖疼痛', '腰部疼痛', '脚踝扭伤'],
  },
  {
    id: 'ex-lunge',
    name: '弓步箭步蹲',
    description: '单侧下肢力量与稳定性训练',
    type: 'strength',
    baseDuration: 12,
    sets: 3,
    reps: 10,
    restTime: 60,
    caloriesPerMin: 5.5,
    equipment: [],
    instructions: ['躯干保持直立', '前后脚保持稳定间距', '控制下放速度'],
    contraindications: ['膝盖疼痛', '脚踝扭伤'],
  },
  {
    id: 'ex-glute-bridge',
    name: '仰卧臀桥（膝友好）',
    description: '低膝关节剪切力的臀部与核心激活训练',
    type: 'strength',
    baseDuration: 10,
    sets: 3,
    reps: 12,
    restTime: 45,
    caloriesPerMin: 3.5,
    equipment: ['瑜伽垫'],
    instructions: ['仰卧屈膝双脚平放', '呼气时轻抬臀部至肩髋呈一线', '不顶腰不过度反弓，缓慢还原'],
    contraindications: [],
    lowImpactSafe: true,
  },
  // Strength - upper body & core
  {
    id: 'ex-pushup',
    name: '标准俯卧撑',
    description: '上肢与胸背推力训练',
    type: 'strength',
    baseDuration: 12,
    sets: 3,
    reps: 10,
    restTime: 60,
    caloriesPerMin: 5,
    equipment: [],
    instructions: ['保持身体呈一条直线', '核心收紧避免塌腰', '动作全程缓慢可控'],
    contraindications: ['肩膀疼痛', '手腕疼痛', '腰部疼痛', '颈部疼痛'],
  },
  {
    id: 'ex-plank',
    name: '标准平板支撑',
    description: '核心等长稳定性训练',
    type: 'strength',
    baseDuration: 10,
    sets: 3,
    reps: 1,
    restTime: 60,
    caloriesPerMin: 4,
    equipment: ['瑜伽垫'],
    instructions: ['肩肘垂直对齐', '收紧腹部与臀部', '保持自然呼吸不憋气'],
    contraindications: ['肩膀疼痛', '手腕疼痛', '腰部疼痛', '颈部疼痛'],
  },
  {
    id: 'ex-dead-bug',
    name: '仰卧死虫式（护腰无手腕负重）',
    description: '仰卧核心稳定训练，保护腰椎且无需手腕或肩部支撑',
    type: 'pilates',
    baseDuration: 10,
    sets: 3,
    reps: 10,
    restTime: 45,
    caloriesPerMin: 3.5,
    equipment: ['瑜伽垫'],
    instructions: ['仰卧保持下背轻贴垫面', '缓慢交替伸展对侧手脚或仅做下肢小幅移动', '全程保持腰部不离地'],
    contraindications: [],
    lowImpactSafe: true,
  },
  {
    id: 'ex-scapula-retraction',
    name: '坐姿肩胛后缩与胸椎舒展',
    description: '低负荷上背体态激活，无需撑地或过头举重',
    type: 'flexibility',
    baseDuration: 10,
    sets: 3,
    reps: 12,
    restTime: 30,
    caloriesPerMin: 2.5,
    equipment: [],
    instructions: ['自然坐姿放松颈部', '轻柔将两侧肩胛骨向脊柱中间收拢保持 3 秒', '疼痛范围外操作，切勿耸肩'],
    contraindications: [],
    lowImpactSafe: true,
  },
  {
    id: 'ex-gentle-mobility',
    name: '低冲击全身关节活动与呼吸放松',
    description: '温和的关节活动度与腹式呼吸训练，适合伤病恢复期',
    type: 'yoga',
    baseDuration: 15,
    caloriesPerMin: 2.5,
    equipment: ['瑜伽垫'],
    instructions: ['配合深缓腹式呼吸', '只在无痛舒适幅度内轻柔活动', '出现刺痛感立即停止'],
    contraindications: [],
    lowImpactSafe: true,
  },
  {
    id: 'ex-wall-core-balance',
    name: '靠墙站姿核心收紧与呼吸平衡',
    description: '无深蹲、无跳跃的温和姿势控制训练',
    type: 'balance',
    baseDuration: 10,
    sets: 3,
    reps: 8,
    restTime: 30,
    caloriesPerMin: 2.5,
    equipment: [],
    instructions: ['背部轻靠墙面站立', '呼气时轻收下腹保持骨盆中立', '维持 15-20 秒后放松'],
    contraindications: ['脚踝扭伤'],
    lowImpactSafe: true,
  },
];

const SCHEDULE_DAYS_BY_FREQUENCY: Record<number, number[]> = {
  1: [1],
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 6],
  5: [1, 2, 3, 5, 6],
  6: [1, 2, 3, 4, 5, 6],
  7: [1, 2, 3, 4, 5, 6, 7],
};

function toExercise(template: ExerciseTemplate, duration: number, level: DifficultyLevel): Exercise {
  const repMultiplier = level === 'beginner' ? 0.8 : level === 'advanced' ? 1.25 : 1;
  return {
    id: `${template.id}-${duration}`,
    name: template.name,
    description: template.description,
    type: template.type,
    duration,
    ...(template.sets ? { sets: template.sets } : {}),
    ...(template.reps ? { reps: Math.max(6, Math.round(template.reps * repMultiplier)) } : {}),
    ...(template.restTime ? { restTime: template.restTime } : {}),
    caloriesBurned: Math.max(15, Math.round(duration * template.caloriesPerMin)),
    equipment: [...template.equipment],
    instructions: [...template.instructions],
  };
}

function buildWarmUp(activeInjuries: readonly string[]): Exercise {
  const injuryNote =
    activeInjuries.length > 0
      ? `避开受限部位（${activeInjuries.join('、')}）负重，仅做无痛幅度的温和关节预热`
      : '轻柔活动肩颈、脊柱、髋膝踝关节，逐步提升体温';
  return {
    id: 'warmup-safe',
    name: '安全关节预热与呼吸激活',
    description: '运动前低强度热身，降低拉伤风险',
    type: 'flexibility',
    duration: 5,
    caloriesBurned: 15,
    equipment: [],
    instructions: [injuryNote, '配合缓慢深呼吸，保持动作轻柔'],
  };
}

function buildCoolDown(): Exercise {
  return {
    id: 'cooldown-safe',
    name: '静态拉伸与心率平复',
    description: '运动后放松主要肌群，帮助心率平稳恢复',
    type: 'flexibility',
    duration: 5,
    caloriesBurned: 15,
    equipment: [],
    instructions: ['在无痛范围内轻柔拉伸目标肌群，每个动作保持 15-30 秒', '补充适量温水'],
  };
}

/**
 * Generates an injury-safe exercise plan whose session and weekly durations are exact sums.
 */
export function generateSafeExercisePlan(assessment: ExerciseAssessmentInput): ExercisePlan {
  const activeInjuries = assessment.injuries.filter(item => item && item !== '无运动损伤');
  const injurySet = new Set(activeInjuries);

  // Strictly filter out EVERY exercise contraindicated by any selected injury
  const safePool = EXERCISE_LIBRARY.filter(
    ex => !ex.contraindications.some(contra => injurySet.has(contra)),
  );

  // Prioritize exercises matching user's preferred types while strictly staying inside safePool
  const preferredSet = new Set(assessment.preferredTypes);
  const prioritized = [
    ...safePool.filter(ex => preferredSet.has(ex.type)),
    ...safePool.filter(ex => !preferredSet.has(ex.type)),
  ];

  // Fallback safeguard (safePool always contains >= 4 universally safe exercises)
  const effectivePool =
    prioritized.length > 0 ? prioritized : EXERCISE_LIBRARY.filter(ex => ex.lowImpactSafe);

  const clampedFrequency = Math.min(7, Math.max(1, Math.round(assessment.exerciseFrequency || 3)));
  const trainingDays = SCHEDULE_DAYS_BY_FREQUENCY[clampedFrequency] ?? [1, 3, 5];
  const restDays = [1, 2, 3, 4, 5, 6, 7].filter(day => !trainingDays.includes(day));

  const targetSessionMinutes = Math.min(90, Math.max(15, Math.round(assessment.timeAvailable || 30)));
  const warmUpMinutes = 5;
  const coolDownMinutes = 5;
  const mainBudget = Math.max(10, targetSessionMinutes - warmUpMinutes - coolDownMinutes);

  const weeklyPlan: WeeklyWorkout[] = trainingDays.map((day, dayIndex) => {
    const warmUp = [buildWarmUp(activeInjuries)];
    const coolDown = [buildCoolDown()];

    const exercisesCount = mainBudget >= 30 ? 3 : 2;
    const picked: ExerciseTemplate[] = [];
    for (let i = 0; i < exercisesCount; i++) {
      const candidate = effectivePool[(dayIndex * 2 + i) % effectivePool.length]!;
      if (!picked.some(item => item.id === candidate.id)) {
        picked.push(candidate);
      }
    }
    if (picked.length === 0) {
      picked.push(effectivePool[0]!);
    }

    const baseSlice = Math.max(5, Math.floor(mainBudget / picked.length));
    let remainder = Math.max(0, mainBudget - baseSlice * picked.length);

    const exercises = picked.map((tpl, idx) => {
      const extra = idx === 0 ? remainder : 0;
      if (idx === 0) remainder = 0;
      const duration = baseSlice + extra;
      return toExercise(tpl, duration, assessment.fitnessLevel);
    });

    // Exact sum of warmUp + exercises + coolDown durations
    const dayTotalDuration =
      warmUp.reduce((sum, e) => sum + e.duration, 0) +
      exercises.reduce((sum, e) => sum + e.duration, 0) +
      coolDown.reduce((sum, e) => sum + e.duration, 0);

    return {
      day,
      warmUp,
      exercises,
      coolDown,
      totalDuration: dayTotalDuration,
    };
  });

  // Exact weekly total duration (real sum, never hardcoded!)
  const totalWeeklyDuration = weeklyPlan.reduce((sum, d) => sum + d.totalDuration, 0);

  return {
    id: `plan-${Date.now()}`,
    userId: 'local-user',
    workoutSchedule: {
      weeklyPlan,
      totalDuration: totalWeeklyDuration,
      frequency: weeklyPlan.length,
      restDays,
    },
    difficultyLevel: assessment.fitnessLevel,
    progressTracking: {
      completedWorkouts: 0,
      totalWorkouts: weeklyPlan.length * 4,
      caloriesBurned: 0,
      strengthProgress: {},
      enduranceProgress: {},
      bodyMeasurements: [],
      achievements: [],
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
