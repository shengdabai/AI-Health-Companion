import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  Activity,
  Dumbbell,
  Target,
  CheckCircle,
  AlertCircle,
  Loader2,
  Play,
  Pause,
  RotateCcw,
  Calendar,
  Download,
  Zap,
  Timer,
  Award,
  ShieldAlert,
} from 'lucide-react';
import { ExercisePlan, DifficultyLevel, ExerciseType } from '../types/health';
import { generateSafeExercisePlan } from '../lib/exercisePlanGenerator';
import { loadStoredHealthProfile } from '../lib/profileStorage';
import {
  downloadTextFile,
  formatExerciseIcs,
  formatExerciseMarkdown,
} from '../lib/planExport';

const GOAL_ACTIVE_STYLES: Record<string, string> = {
  red: 'border-red-500 bg-red-50 text-red-700',
  blue: 'border-blue-500 bg-blue-50 text-blue-700',
  green: 'border-green-500 bg-green-50 text-green-700',
  purple: 'border-purple-500 bg-purple-50 text-purple-700',
  pink: 'border-pink-500 bg-pink-50 text-pink-700',
  orange: 'border-orange-500 bg-orange-50 text-orange-700',
};

function inferInitialGoalsFromProfile(goalsText: string): string[] {
  const inferred: string[] = [];
  if (/减重|减脂|瘦身/.test(goalsText)) inferred.push('weight_loss');
  if (/增肌|塑形/.test(goalsText)) inferred.push('muscle_gain');
  if (/耐力|体能|跑步/.test(goalsText)) inferred.push('endurance');
  if (/力量/.test(goalsText)) inferred.push('strength');
  if (/柔韧|拉伸|瑜伽/.test(goalsText)) inferred.push('flexibility');
  return inferred;
}

/**
 * 运动建议页面组件
 * 提供体能评估、伤病禁忌安全过滤与可导出的周训练计划
 */
const HealthExercisePage: React.FC = () => {
  const storedProfile = loadStoredHealthProfile().profile;
  const inferredGoals = inferInitialGoalsFromProfile(storedProfile.goals);

  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [exercisePlan, setExercisePlan] = useState<ExercisePlan | null>(null);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const [assessmentData, setAssessmentData] = useState({
    fitnessLevel: 'beginner' as DifficultyLevel,
    exerciseExperience: '',
    currentActivity: '',
    timeAvailable: 30,
    exerciseFrequency: 3,
    goals: inferredGoals as string[],
    preferredTypes: [] as ExerciseType[],
    equipment: [] as string[],
    injuries: [] as string[],
    preferredTime: 'morning' as 'morning' | 'afternoon' | 'evening',
  });

  const fitnessGoals = [
    { id: 'weight_loss', label: '减脂瘦身', icon: '🔥', color: 'red' },
    { id: 'muscle_gain', label: '增肌塑形', icon: '💪', color: 'blue' },
    { id: 'endurance', label: '提升耐力', icon: '🏃', color: 'green' },
    { id: 'strength', label: '增强力量', icon: '🏋️', color: 'purple' },
    { id: 'flexibility', label: '改善柔韧性', icon: '🧘', color: 'pink' },
    { id: 'general_fitness', label: '整体健康', icon: '❤️', color: 'orange' },
  ] as const;

  const exerciseTypes: {
    type: ExerciseType;
    label: string;
    icon: string;
    description: string;
  }[] = [
    { type: 'cardio', label: '有氧运动', icon: '🏃', description: '步行、低冲击有氧等' },
    { type: 'strength', label: '力量训练', icon: '🏋️', description: '自重或器械力量训练' },
    { type: 'flexibility', label: '柔韧性训练', icon: '🤸', description: '关节活动与拉伸放松' },
    { type: 'balance', label: '平衡训练', icon: '⚖️', description: '姿势与核心平衡控制' },
    { type: 'sports', label: '运动项目', icon: '⚽', description: '综合体能与协调性' },
    { type: 'yoga', label: '瑜伽', icon: '🧘', description: '呼吸放松与低冲击瑜伽' },
    { type: 'pilates', label: '普拉提', icon: '🤸', description: '核心稳定与体态保护' },
  ];

  const equipmentOptions = [
    '哑铃', '杠铃', '弹力带', '瑜伽垫', '跑步机', '动感单车', '健身球', '拉力器', '无器械',
  ];

  const commonInjuries = [
    '膝盖疼痛', '腰部疼痛', '肩膀疼痛', '脚踝扭伤', '手腕疼痛', '颈部疼痛', '无运动损伤',
  ];

  const handleInputChange = <K extends keyof typeof assessmentData,>(
    field: K,
    value: (typeof assessmentData)[K],
  ) => {
    setAssessmentData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleMultiSelectChange = (field: 'goals' | 'preferredTypes' | 'equipment' | 'injuries', value: string) => {
    setAssessmentData(prev => {
      const currentValues = prev[field] as string[];
      if (field === 'injuries') {
        if (value === '无运动损伤') {
          return {
            ...prev,
            injuries: currentValues.includes('无运动损伤') ? [] : ['无运动损伤'],
          };
        }
        const withoutNone = currentValues.filter(item => item !== '无运动损伤');
        const updated = withoutNone.includes(value)
          ? withoutNone.filter(item => item !== value)
          : [...withoutNone, value];
        return { ...prev, injuries: updated };
      }

      const newValues = currentValues.includes(value)
        ? currentValues.filter(item => item !== value)
        : [...currentValues, value];
      return {
        ...prev,
        [field]: newValues,
      };
    });
  };

  const validateCurrentStep = (): boolean => {
    switch (currentStep) {
      case 1:
        return !!(assessmentData.exerciseExperience.trim() && assessmentData.currentActivity.trim());
      case 2:
        return assessmentData.goals.length > 0 && assessmentData.preferredTypes.length > 0;
      case 3:
        return true;
      default:
        return true;
    }
  };

  const handleNextStep = () => {
    if (validateCurrentStep() && currentStep < 3) {
      setCurrentStep(prev => prev + 1);
    } else if (currentStep === 3) {
      void handleGeneratePlan();
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleGeneratePlan = async () => {
    setIsLoading(true);
    setExportNotice(null);

    try {
      await new Promise(resolve => setTimeout(resolve, 400));
      const generated = generateSafeExercisePlan(assessmentData);
      setExercisePlan(generated);
      setCurrentStep(4);
    } catch (error) {
      console.error('生成运动计划失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!exercisePlan) return;
    const content = formatExerciseMarkdown(exercisePlan, assessmentData.injuries);
    const ok = downloadTextFile(
      'ai-health-exercise-plan.md',
      content,
      'text/markdown;charset=utf-8',
    );
    setExportNotice(ok ? '已导出 Markdown 运动计划（ai-health-exercise-plan.md）。' : '当前环境不支持文件下载。');
  };

  const handleDownloadIcs = () => {
    if (!exercisePlan) return;
    const ics = formatExerciseIcs(exercisePlan, assessmentData.preferredTime);
    const ok = downloadTextFile(
      'ai-health-exercise-plan.ics',
      ics,
      'text/calendar;charset=utf-8',
    );
    setExportNotice(ok ? '已导出 RFC 5545 日历文件（ai-health-exercise-plan.ics），可导入系统日历。' : '当前环境不支持日历文件下载。');
  };

  const handleRestart = () => {
    setCurrentStep(1);
    setExercisePlan(null);
    setExportNotice(null);
    setIsTimerRunning(false);
    setTimerSeconds(0);
    setAssessmentData({
      fitnessLevel: 'beginner',
      exerciseExperience: '',
      currentActivity: '',
      timeAvailable: 30,
      exerciseFrequency: 3,
      goals: [],
      preferredTypes: [],
      equipment: [],
      injuries: [],
      preferredTime: 'morning',
    });
  };

  const toggleTimer = () => {
    setIsTimerRunning(prev => !prev);
  };

  const resetTimer = () => {
    setIsTimerRunning(false);
    setTimerSeconds(0);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const activeInjuries = assessmentData.injuries.filter(item => item !== '无运动损伤');

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6 sm:mb-8">
        <Activity className="h-14 w-14 sm:h-16 sm:w-16 text-blue-600 mx-auto mb-4" />
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">体能评估</h2>
        <p className="text-sm sm:text-base text-gray-600">了解您的运动基础与每周可用时间，制定更稳妥的计划</p>
      </div>

      {(storedProfile.height || storedProfile.weight || storedProfile.goals) && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-xs sm:text-sm text-blue-900">
          已读取本地健康档案
          {storedProfile.height && storedProfile.weight
            ? `（${storedProfile.height}cm / ${storedProfile.weight}kg）`
            : ''}
          {inferredGoals.length > 0 ? '，已自动为您勾选匹配的运动目标。' : '。'}
        </div>
      )}

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">您的运动水平 *</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {[
              { value: 'beginner' as const, label: '初学者', desc: '很少或从不运动' },
              { value: 'intermediate' as const, label: '中级', desc: '偶尔运动，有一定基础' },
              { value: 'advanced' as const, label: '高级', desc: '经常运动，有丰富经验' },
            ].map(level => (
              <button
                key={level.value}
                type="button"
                onClick={() => handleInputChange('fitnessLevel', level.value)}
                className={`p-4 text-center border rounded-xl transition-colors ${
                  assessmentData.fitnessLevel === level.value
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="font-medium">{level.label}</div>
                <div className="text-xs sm:text-sm text-gray-500 mt-1">{level.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="exercise-experience" className="block text-sm font-medium text-gray-700 mb-2">
            运动经验描述 *
          </label>
          <textarea
            id="exercise-experience"
            value={assessmentData.exerciseExperience}
            onChange={e => handleInputChange('exerciseExperience', e.target.value)}
            placeholder="请简单描述您的运动经验，比如：曾经练过什么运动、运动多长时间等"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={3}
          />
        </div>

        <div>
          <label htmlFor="current-activity" className="block text-sm font-medium text-gray-700 mb-2">
            目前的运动状况 *
          </label>
          <textarea
            id="current-activity"
            value={assessmentData.currentActivity}
            onChange={e => handleInputChange('currentActivity', e.target.value)}
            placeholder="请描述您目前的运动情况，比如：每周运动几次、主要做什么运动等"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={3}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div>
            <label htmlFor="time-available" className="block text-sm font-medium text-gray-700 mb-2">
              每次运动时间 (分钟)
            </label>
            <select
              id="time-available"
              value={assessmentData.timeAvailable}
              onChange={e => handleInputChange('timeAvailable', parseInt(e.target.value, 10))}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value={15}>15分钟</option>
              <option value={30}>30分钟</option>
              <option value={45}>45分钟</option>
              <option value={60}>60分钟</option>
              <option value={90}>90分钟</option>
            </select>
          </div>

          <div>
            <label htmlFor="exercise-frequency" className="block text-sm font-medium text-gray-700 mb-2">
              每周运动频次
            </label>
            <select
              id="exercise-frequency"
              value={assessmentData.exerciseFrequency}
              onChange={e => handleInputChange('exerciseFrequency', parseInt(e.target.value, 10))}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value={1}>1次/周</option>
              <option value={2}>2次/周</option>
              <option value={3}>3次/周</option>
              <option value={4}>4次/周</option>
              <option value={5}>5次/周</option>
              <option value={6}>6次/周</option>
              <option value={7}>每天</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">偏好的运动时间</label>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {[
              { value: 'morning' as const, label: '早晨', desc: '6:00-10:00' },
              { value: 'afternoon' as const, label: '下午', desc: '14:00-18:00' },
              { value: 'evening' as const, label: '晚上', desc: '18:00-22:00' },
            ].map(time => (
              <button
                key={time.value}
                type="button"
                onClick={() => handleInputChange('preferredTime', time.value)}
                className={`p-3 text-center border rounded-lg transition-colors ${
                  assessmentData.preferredTime === time.value
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="font-medium text-sm sm:text-base">{time.label}</div>
                <div className="text-xs text-gray-500 mt-1">{time.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6 sm:mb-8">
        <Target className="h-14 w-14 sm:h-16 sm:w-16 text-green-600 mx-auto mb-4" />
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">运动目标与偏好</h2>
        <p className="text-sm sm:text-base text-gray-600">选择您的运动目标和喜欢的运动类型</p>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3">运动目标 *</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
            {fitnessGoals.map(goal => {
              const activeClass =
                GOAL_ACTIVE_STYLES[goal.color] ?? 'border-blue-500 bg-blue-50 text-blue-700';
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => handleMultiSelectChange('goals', goal.id)}
                  className={`p-4 text-center border rounded-xl transition-colors ${
                    assessmentData.goals.includes(goal.id)
                      ? activeClass
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <div className="text-2xl mb-2">{goal.icon}</div>
                  <div className="font-medium text-sm sm:text-base">{goal.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3">偏好的运动类型 *</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {exerciseTypes.map(type => (
              <button
                key={type.type}
                type="button"
                onClick={() => handleMultiSelectChange('preferredTypes', type.type)}
                className={`p-4 text-left border rounded-xl transition-colors ${
                  assessmentData.preferredTypes.includes(type.type)
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <div className="flex items-center mb-1.5">
                  <span className="text-xl mr-2">{type.icon}</span>
                  <span className="font-medium">{type.label}</span>
                </div>
                <div className="text-xs sm:text-sm text-gray-600">{type.description}</div>
              </button>
            ))}
          </div>
        </div>

        {(assessmentData.goals.length === 0 || assessmentData.preferredTypes.length === 0) && (
          <div className="text-center text-gray-500 mt-4 text-sm">
            <AlertCircle className="h-5 w-5 inline mr-1" />
            请至少选择一个运动目标和一种运动类型
          </div>
        )}
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6 sm:mb-8">
        <Dumbbell className="h-14 w-14 sm:h-16 sm:w-16 text-purple-600 mx-auto mb-4" />
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">器械与伤病限制</h2>
        <p className="text-sm sm:text-base text-gray-600">
          勾选已有伤病或疼痛部位后，系统将自动剔除禁忌动作并替换为低冲击替代方案
        </p>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5">
        <ShieldAlert className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold mb-1">运动前医疗安全提示</p>
          <p>
            如您存在急性关节红肿疼痛、未控高血压/心脏病、近期手术或明显头晕胸闷，请在开始任何训练前先咨询医生或物理治疗师。运动中一旦出现刺痛或不适请立即停止。
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3">可用器械（可选）</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {equipmentOptions.map(equipment => (
              <button
                key={equipment}
                type="button"
                onClick={() => handleMultiSelectChange('equipment', equipment)}
                className={`p-3 text-xs sm:text-sm border rounded-lg transition-colors ${
                  assessmentData.equipment.includes(equipment)
                    ? 'border-purple-500 bg-purple-50 text-purple-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                {equipment}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3">运动损伤与疼痛史（将严格避开禁忌动作）</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            {commonInjuries.map(injury => (
              <button
                key={injury}
                type="button"
                onClick={() => handleMultiSelectChange('injuries', injury)}
                className={`p-3 text-xs sm:text-sm border rounded-lg transition-colors ${
                  assessmentData.injuries.includes(injury)
                    ? 'border-red-500 bg-red-50 text-red-700 font-medium'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                {injury}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderExercisePlan = () => {
    if (!exercisePlan) return null;

    const avgSessionDuration = Math.round(
      exercisePlan.workoutSchedule.totalDuration / Math.max(1, exercisePlan.workoutSchedule.frequency),
    );

    return (
      <div className="space-y-6">
        <div className="text-center mb-6 sm:mb-8">
          <CheckCircle className="h-14 w-14 sm:h-16 sm:w-16 text-green-600 mx-auto mb-4" />
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">您的安全运动参考计划</h2>
          <p className="text-sm sm:text-base text-gray-600">
            时长均为热身、主训与拉伸的真实累计值，并已按您的伤病选项过滤禁忌动作
          </p>
        </div>

        {/* 运动前医疗安全提示 */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5">
          <ShieldAlert className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold mb-1">运动安全提醒（非康复处方）</p>
            <p>
              每次训练前请务必完成热身；如训练中出现关节刺痛、头晕、心悸或胸闷，请立刻停止并及时就医。
              {activeInjuries.length > 0 && (
                <span className="block mt-1 font-medium text-amber-950">
                  已为您规避「{activeInjuries.join('、')}」相关高负荷动作，并替换为低冲击安全动作。
                </span>
              )}
            </p>
          </div>
        </div>

        {/* 计划概览 */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-5 sm:p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">计划概览</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {exercisePlan.workoutSchedule.frequency}
              </div>
              <div className="text-sm text-gray-600">次/周</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{avgSessionDuration}</div>
              <div className="text-sm text-gray-600">分钟/次</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {exercisePlan.workoutSchedule.totalDuration}
              </div>
              <div className="text-sm text-gray-600">分钟/周（实际累计）</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {exercisePlan.difficultyLevel === 'beginner'
                  ? '初级'
                  : exercisePlan.difficultyLevel === 'intermediate'
                    ? '中级'
                    : '高级'}
              </div>
              <div className="text-sm text-gray-600">难度等级</div>
            </div>
          </div>
        </div>

        {/* 运动计时器 */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-lg font-semibold text-gray-900">运动计时器</h3>
            <div className="flex items-center space-x-2">
              <Timer className="h-5 w-5 text-blue-600" />
              <span className="text-xs sm:text-sm text-gray-600">帮助您控制运动时间</span>
            </div>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-gray-900 mb-4 tabular-nums">
              {formatTime(timerSeconds)}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={toggleTimer}
                className={`px-6 py-2 rounded-lg font-medium transition-colors flex items-center ${
                  isTimerRunning
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                {isTimerRunning ? (
                  <>
                    <Pause className="h-4 w-4 mr-2" />
                    暂停
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    开始
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetTimer}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                重置
              </button>
            </div>
          </div>
        </div>

        {/* 每周训练计划 */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">每周训练计划</h3>

          {exercisePlan.workoutSchedule.weeklyPlan.map((dayPlan, index) => {
            const dayNames = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
            return (
              <div key={index} className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                      <span className="text-blue-600 font-semibold text-sm">{dayNames[dayPlan.day]}</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">{dayNames[dayPlan.day]}训练</h4>
                      <p className="text-xs sm:text-sm text-gray-500">总时长：{dayPlan.totalDuration}分钟</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base sm:text-lg font-semibold text-gray-900">
                      {dayPlan.exercises.reduce((total, ex) => total + ex.caloriesBurned, 0)} 卡
                    </div>
                    <div className="text-xs text-gray-500">预计消耗</div>
                  </div>
                </div>

                {dayPlan.warmUp.length > 0 && (
                  <div className="mb-4">
                    <h5 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                      <Zap className="h-4 w-4 mr-1 text-yellow-500" />
                      热身
                    </h5>
                    {dayPlan.warmUp.map(exercise => (
                      <div key={exercise.id} className="bg-yellow-50 border-l-4 border-yellow-400 p-3 mb-2">
                        <div className="flex justify-between items-center gap-2">
                          <span className="font-medium text-gray-900 text-sm sm:text-base">{exercise.name}</span>
                          <span className="text-xs sm:text-sm text-gray-600 whitespace-nowrap">{exercise.duration}分钟</span>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-600 mt-1">{exercise.description}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mb-4">
                  <h5 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                    <Activity className="h-4 w-4 mr-1 text-blue-500" />
                    主要训练
                  </h5>
                  {dayPlan.exercises.map(exercise => (
                    <div key={exercise.id} className="bg-blue-50 border-l-4 border-blue-400 p-3 mb-2">
                      <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                        <div className="min-w-0">
                          <span className="font-medium text-gray-900 text-sm sm:text-base">{exercise.name}</span>
                          <p className="text-xs sm:text-sm text-gray-600">{exercise.description}</p>
                        </div>
                        <div className="text-right text-xs sm:text-sm whitespace-nowrap">
                          <div className="text-gray-900">
                            {exercise.sets && exercise.reps
                              ? `${exercise.sets}组 × ${exercise.reps}次 · ${exercise.duration}分钟`
                              : `${exercise.duration}分钟`}
                          </div>
                          <div className="text-gray-500">{exercise.caloriesBurned}卡</div>
                        </div>
                      </div>
                      {exercise.instructions.length > 0 && (
                        <div className="text-xs text-gray-600">
                          <strong>要点：</strong>
                          {exercise.instructions.join('；')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {dayPlan.coolDown.length > 0 && (
                  <div>
                    <h5 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                      <Heart className="h-4 w-4 mr-1 text-green-500" />
                      放松整理
                    </h5>
                    {dayPlan.coolDown.map(exercise => (
                      <div key={exercise.id} className="bg-green-50 border-l-4 border-green-400 p-3">
                        <div className="flex justify-between items-center gap-2">
                          <span className="font-medium text-gray-900 text-sm sm:text-base">{exercise.name}</span>
                          <span className="text-xs sm:text-sm text-gray-600 whitespace-nowrap">{exercise.duration}分钟</span>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-600 mt-1">{exercise.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {exportNotice && (
          <div
            role="status"
            className="bg-green-50 border border-green-200 text-green-800 rounded-lg px-4 py-3 text-sm text-center"
          >
            {exportNotice}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
          >
            <Download className="h-5 w-5 mr-2" />
            下载运动计划 (.md)
          </button>
          <button
            type="button"
            onClick={handleDownloadIcs}
            className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center"
          >
            <Calendar className="h-5 w-5 mr-2" />
            添加到日历 (.ics)
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50 transition-colors"
          >
            重新制定计划
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      <div className="bg-white/90 backdrop-blur-md shadow-sm sticky top-0 z-50 border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-3 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
              <Link
                to="/"
                className="flex items-center text-sm sm:text-base text-gray-600 hover:text-purple-600 transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 mr-1" />
                返回首页
              </Link>
              <div className="flex items-center space-x-1.5 min-w-0">
                <Heart className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600 flex-shrink-0" />
                <span className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                  运动建议
                </span>
              </div>
            </div>
            {currentStep < 4 && (
              <div className="text-xs sm:text-sm text-gray-500 whitespace-nowrap">
                步骤 {currentStep} / 3
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
        {currentStep < 4 && (
          <div className="mb-6 sm:mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">完成进度</span>
              <span className="text-sm text-gray-600">{Math.round((currentStep / 3) * 100)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full transition-[width] duration-300"
                style={{ width: `${(currentStep / 3) * 100}%` }}
              />
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-5 sm:p-8">
          {isLoading ? (
            <div className="text-center py-12" aria-busy="true">
              <Loader2 className="h-12 w-12 animate-spin text-purple-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">正在为您生成安全运动计划</h3>
              <p className="text-gray-600">正在过滤伤病禁忌动作并核算每周真实训练时长，请稍候...</p>
            </div>
          ) : (
            <>
              {currentStep === 1 && renderStep1()}
              {currentStep === 2 && renderStep2()}
              {currentStep === 3 && renderStep3()}
              {currentStep === 4 && renderExercisePlan()}
            </>
          )}
        </div>

        {!isLoading && currentStep < 4 && (
          <div className="flex justify-between mt-6 sm:mt-8 gap-3">
            <button
              type="button"
              onClick={handlePrevStep}
              disabled={currentStep === 1}
              className="px-5 sm:px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              上一步
            </button>
            <button
              type="button"
              onClick={handleNextStep}
              disabled={!validateCurrentStep()}
              className="px-5 sm:px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
            >
              {currentStep === 3 ? (
                <>
                  <Award className="h-5 w-5 mr-2" />
                  生成运动计划
                </>
              ) : (
                '下一步'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default HealthExercisePage;
