import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  User,
  Scale,
  Ruler,
  Target,
  Apple,
  Clock,
  ChefHat,
  CheckCircle,
  AlertCircle,
  Loader2,
  Download,
  Calendar,
} from 'lucide-react';
import { NutritionPlan } from '../types/health';
import { loadStoredHealthProfile, PROFILE_NUMERIC_LIMITS } from '../lib/profileStorage';
import {
  downloadTextFile,
  formatNutritionIcs,
  formatNutritionMarkdown,
} from '../lib/planExport';

const PROFILE_LIMITS = PROFILE_NUMERIC_LIMITS;

/**
 * 饮食建议页面组件
 * 提供个人信息录入（支持自动预填本地健康档案）、本地热量估算与 .md/.ics 导出
 */
const HealthNutritionPage: React.FC = () => {
  const initialStored = loadStoredHealthProfile();
  const hasPrefilledProfile = Boolean(
    initialStored.profile.age || initialStored.profile.height || initialStored.profile.weight,
  );

  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [nutritionPlan, setNutritionPlan] = useState<NutritionPlan | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // 用户健康档案表单数据（优先从 localStorage 安全预填）
  const [profileData, setProfileData] = useState({
    age: initialStored.profile.age,
    gender: 'male' as 'male' | 'female' | 'other',
    height: initialStored.profile.height,
    weight: initialStored.profile.weight,
    activityLevel: 'moderate' as 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active',
    goals: [] as string[],
    medicalConditions: [] as string[],
    dietaryRestrictions: [] as string[],
    allergies: [] as string[],
    preferredMeals: [] as string[],
  });

  const unsupportedProfileReason = profileData.gender === 'other'
    ? '当前热量计算未实现所选性别的公式，无法生成估算。'
    : profileData.medicalConditions.length || profileData.dietaryRestrictions.length || profileData.allergies.length
      ? '当前示例菜单尚未适配疾病史、饮食限制或过敏原，无法生成符合这些条件的方案。'
      : '';

  // 健康目标选项
  const healthGoals = [
    { id: 'weight_loss', label: '减重瘦身', icon: '⚖️' },
    { id: 'weight_gain', label: '增重增肌', icon: '💪' },
    { id: 'maintain_weight', label: '维持体重', icon: '⚖️' },
    { id: 'muscle_gain', label: '增肌塑形', icon: '🏋️' },
    { id: 'improve_health', label: '改善健康', icon: '❤️' },
    { id: 'boost_energy', label: '提升精力', icon: '⚡' },
  ];

  // 疾病史选项
  const medicalConditions = [
    '糖尿病', '高血压', '高血脂', '心脏病', '肾病', '肝病', '甲状腺疾病', '消化系统疾病',
  ];

  // 饮食限制选项
  const dietaryRestrictions = [
    '素食主义', '严格素食', '低盐饮食', '低糖饮食', '低脂饮食', '生酮饮食', '地中海饮食', '无麸质饮食',
  ];

  // 常见过敏原
  const commonAllergies = [
    '牛奶', '鸡蛋', '坚果', '海鲜', '大豆', '小麦', '花生', '芝麻',
  ];

  // 偏好餐食
  const mealPreferences = [
    '中式菜肴', '西式菜肴', '日韩料理', '东南亚菜', '地中海菜', '素食料理', '轻食沙拉', '汤品粥类',
  ];

  const handleInputChange = <K extends keyof typeof profileData,>(
    field: K,
    value: (typeof profileData)[K],
  ) => {
    setProfileData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleMultiSelectChange = (field: string, value: string) => {
    setProfileData(prev => {
      const currentValues = prev[field as keyof typeof prev] as string[];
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
        return Object.entries(PROFILE_LIMITS).every(([field, { min, max }]) => {
          const raw = profileData[field as keyof typeof PROFILE_LIMITS];
          if (raw.trim() === '') return false;
          const value = Number(raw);
          return Number.isFinite(value) && value >= min && value <= max
            && (field !== 'age' || Number.isInteger(value));
        });
      case 2:
        return profileData.goals.length > 0;
      case 3:
        return !unsupportedProfileReason;
      default:
        return true;
    }
  };

  const handleNextStep = () => {
    if (validateCurrentStep() && currentStep < 3) {
      setCurrentStep(prev => prev + 1);
    } else if (currentStep === 3 && validateCurrentStep()) {
      void generateNutritionPlan();
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const generateNutritionPlan = async () => {
    if (unsupportedProfileReason) return;
    setIsLoading(true);
    setExportNotice(null);

    try {
      await new Promise(resolve => setTimeout(resolve, 2000));

      const age = parseInt(profileData.age, 10);
      const height = parseFloat(profileData.height);
      const weight = parseFloat(profileData.weight);

      let bmr = 0;
      if (profileData.gender === 'male') {
        bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
      } else {
        bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
      }

      const activityMultipliers = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        active: 1.725,
        very_active: 1.9,
      };

      const tdee = bmr * activityMultipliers[profileData.activityLevel];

      let targetCalories = tdee;
      if (profileData.goals.includes('weight_loss')) {
        targetCalories = Math.max(1200, tdee - 500);
      } else if (profileData.goals.includes('weight_gain')) {
        targetCalories = tdee + 500;
      }

      const mockNutritionPlan: NutritionPlan = {
        id: 'plan-' + Date.now(),
        userId: 'local-user',
        mealPlan: {
          breakfast: [
            {
              id: 'breakfast-1',
              name: '燕麦粥配蓝莓',
              description: '营养丰富的早餐，提供持久能量',
              ingredients: [
                { name: '燕麦片', amount: 50, unit: 'g', calories: 190 },
                { name: '牛奶', amount: 200, unit: 'ml', calories: 120 },
                { name: '蓝莓', amount: 80, unit: 'g', calories: 45 },
                { name: '蜂蜜', amount: 15, unit: 'g', calories: 45 },
              ],
              calories: 400,
              preparationTime: 10,
              cookingInstructions: [
                '将燕麦片倒入碗中',
                '加入热牛奶搅拌均匀',
                '放置2-3分钟让燕麦软化',
                '加入蓝莓和蜂蜜即可享用',
              ],
            },
          ],
          lunch: [
            {
              id: 'lunch-1',
              name: '鸡胸肉沙拉',
              description: '高蛋白低脂的健康午餐',
              ingredients: [
                { name: '鸡胸肉', amount: 120, unit: 'g', calories: 200 },
                { name: '生菜', amount: 100, unit: 'g', calories: 15 },
                { name: '西红柿', amount: 80, unit: 'g', calories: 15 },
                { name: '黄瓜', amount: 60, unit: 'g', calories: 10 },
                { name: '橄榄油', amount: 10, unit: 'ml', calories: 90 },
              ],
              calories: 330,
              preparationTime: 15,
              cookingInstructions: [
                '鸡胸肉用少量盐和胡椒调味',
                '平底锅煎制至熟透，切片',
                '蔬菜洗净切好装盘',
                '淋上橄榄油和柠檬汁即可',
              ],
            },
          ],
          dinner: [
            {
              id: 'dinner-1',
              name: '三文鱼配蒸蔬菜',
              description: '富含Omega-3的营养晚餐',
              ingredients: [
                { name: '三文鱼', amount: 150, unit: 'g', calories: 280 },
                { name: '西兰花', amount: 100, unit: 'g', calories: 25 },
                { name: '胡萝卜', amount: 80, unit: 'g', calories: 30 },
                { name: '糙米', amount: 80, unit: 'g', calories: 280 },
              ],
              calories: 615,
              preparationTime: 20,
              cookingInstructions: [
                '三文鱼用盐和柠檬汁腌制10分钟',
                '烤箱180度烤制15分钟',
                '蔬菜蒸制8-10分钟至软嫩',
                '糙米煮熟，搭配食用',
              ],
            },
          ],
          snacks: [
            {
              id: 'snack-1',
              name: '坚果酸奶',
              description: '健康的下午茶点心',
              ingredients: [
                { name: '希腊酸奶', amount: 150, unit: 'g', calories: 100 },
                { name: '混合坚果', amount: 20, unit: 'g', calories: 120 },
              ],
              calories: 220,
              preparationTime: 2,
              cookingInstructions: ['将坚果撒在酸奶上即可享用'],
            },
          ],
          totalCalories: Math.round(targetCalories),
          planDuration: 7,
        },
        nutritionAnalysis: {
          totalCalories: Math.round(targetCalories),
          protein: Math.round(targetCalories * 0.25 / 4),
          carbohydrates: Math.round(targetCalories * 0.45 / 4),
          fat: Math.round(targetCalories * 0.30 / 9),
          fiber: 35,
          sugar: 50,
          sodium: 2000,
          vitamins: { A: 900, C: 90, D: 15, E: 15, B12: 2.4 },
          minerals: { 钙: 1000, 铁: 18, 锌: 11, 镁: 400 },
        },
        status: 'active',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      };

      setNutritionPlan(mockNutritionPlan);
      setCurrentStep(4);
    } catch (error) {
      console.error('生成营养方案失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!nutritionPlan) return;
    const md = formatNutritionMarkdown(nutritionPlan);
    const ok = downloadTextFile(
      'ai-health-nutrition-plan.md',
      md,
      'text/markdown;charset=utf-8',
    );
    setExportNotice(ok ? '已导出 Markdown 方案文件（ai-health-nutrition-plan.md）。' : '当前环境不支持文件下载。');
  };

  const handleDownloadIcs = () => {
    if (!nutritionPlan) return;
    const ics = formatNutritionIcs(nutritionPlan);
    const ok = downloadTextFile(
      'ai-health-nutrition-plan.ics',
      ics,
      'text/calendar;charset=utf-8',
    );
    setExportNotice(ok ? '已导出 RFC 5545 日历文件（ai-health-nutrition-plan.ics），可导入系统日历。' : '当前环境不支持日历文件下载。');
  };

  const handleRestart = () => {
    setCurrentStep(1);
    setNutritionPlan(null);
    setExportNotice(null);
    setProfileData({
      age: '',
      gender: 'male',
      height: '',
      weight: '',
      activityLevel: 'moderate',
      goals: [],
      medicalConditions: [],
      dietaryRestrictions: [],
      allergies: [],
      preferredMeals: [],
    });
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6 sm:mb-8">
        <User className="h-14 w-14 sm:h-16 sm:w-16 text-blue-600 mx-auto mb-4" />
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">基本信息</h2>
        <p className="text-sm sm:text-base text-gray-600">
          请填写您的基本身体信息，我们将据此估算每日营养目标
        </p>
      </div>

      {hasPrefilledProfile && (
        <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-xs sm:text-sm text-green-800">
          已从本地健康档案自动预填年龄、身高或体重数据，您可直接核对或修改。
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div>
          <label htmlFor="nutrition-age" className="block text-sm font-medium text-gray-700 mb-2">
            年龄 *
          </label>
          <input
            id="nutrition-age"
            type="number"
            value={profileData.age}
            onChange={e => handleInputChange('age', e.target.value)}
            placeholder="请输入年龄"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            min={PROFILE_LIMITS.age.min}
            max={PROFILE_LIMITS.age.max}
          />
        </div>

        <div>
          <label htmlFor="nutrition-gender" className="block text-sm font-medium text-gray-700 mb-2">
            性别 *
          </label>
          <select
            id="nutrition-gender"
            value={profileData.gender}
            onChange={e => {
              const value = e.target.value;
              if (value === 'male' || value === 'female' || value === 'other') {
                handleInputChange('gender', value);
              }
            }}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="male">男性</option>
            <option value="female">女性</option>
            <option value="other">其他</option>
          </select>
        </div>

        <div>
          <label htmlFor="nutrition-height" className="block text-sm font-medium text-gray-700 mb-2">
            身高 (cm) *
          </label>
          <div className="relative">
            <Ruler className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              id="nutrition-height"
              type="number"
              value={profileData.height}
              onChange={e => handleInputChange('height', e.target.value)}
              placeholder="请输入身高"
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              min={PROFILE_LIMITS.height.min}
              max={PROFILE_LIMITS.height.max}
            />
          </div>
        </div>

        <div>
          <label htmlFor="nutrition-weight" className="block text-sm font-medium text-gray-700 mb-2">
            体重 (kg) *
          </label>
          <div className="relative">
            <Scale className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              id="nutrition-weight"
              type="number"
              value={profileData.weight}
              onChange={e => handleInputChange('weight', e.target.value)}
              placeholder="请输入体重"
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              min={PROFILE_LIMITS.weight.min}
              max={PROFILE_LIMITS.weight.max}
              step="0.1"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">活动水平 *</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {[
            { value: 'sedentary' as const, label: '久坐', desc: '很少运动' },
            { value: 'light' as const, label: '轻度', desc: '每周1-3次' },
            { value: 'moderate' as const, label: '中度', desc: '每周3-5次' },
            { value: 'active' as const, label: '活跃', desc: '每周6-7次' },
            { value: 'very_active' as const, label: '非常活跃', desc: '每天2次' },
          ].map(level => (
            <button
              key={level.value}
              type="button"
              onClick={() => handleInputChange('activityLevel', level.value)}
              className={`p-3 text-center border rounded-lg transition-colors ${
                profileData.activityLevel === level.value
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              <div className="font-medium text-sm sm:text-base">{level.label}</div>
              <div className="text-xs text-gray-500 mt-1">{level.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6 sm:mb-8">
        <Target className="h-14 w-14 sm:h-16 sm:w-16 text-green-600 mx-auto mb-4" />
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">健康目标</h2>
        <p className="text-sm sm:text-base text-gray-600">选择您的健康目标，估算每日热量参考</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        {healthGoals.map(goal => (
          <button
            key={goal.id}
            type="button"
            onClick={() => handleMultiSelectChange('goals', goal.id)}
            className={`p-4 text-center border rounded-xl transition-colors ${
              profileData.goals.includes(goal.id)
                ? 'border-green-500 bg-green-50 text-green-700'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <div className="text-2xl mb-2">{goal.icon}</div>
            <div className="font-medium text-sm sm:text-base">{goal.label}</div>
          </button>
        ))}
      </div>

      {profileData.goals.length === 0 && (
        <div className="text-center text-gray-500 mt-4 text-sm">
          <AlertCircle className="h-5 w-5 inline mr-1" />
          请至少选择一个健康目标
        </div>
      )}
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6 sm:mb-8">
        <Apple className="h-14 w-14 sm:h-16 sm:w-16 text-orange-600 mx-auto mb-4" />
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">饮食偏好</h2>
        <p className="text-sm sm:text-base text-gray-600">告诉我们您的饮食限制和偏好，以便核验适用范围</p>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3">疾病史（可选）</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
            {medicalConditions.map(condition => (
              <button
                key={condition}
                type="button"
                onClick={() => handleMultiSelectChange('medicalConditions', condition)}
                className={`p-2.5 sm:p-3 text-xs sm:text-sm border rounded-lg transition-colors ${
                  profileData.medicalConditions.includes(condition)
                    ? 'border-red-500 bg-red-50 text-red-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                {condition}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3">饮食限制（可选）</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
            {dietaryRestrictions.map(restriction => (
              <button
                key={restriction}
                type="button"
                onClick={() => handleMultiSelectChange('dietaryRestrictions', restriction)}
                className={`p-2.5 sm:p-3 text-xs sm:text-sm border rounded-lg transition-colors ${
                  profileData.dietaryRestrictions.includes(restriction)
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                {restriction}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3">过敏原（可选）</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
            {commonAllergies.map(allergy => (
              <button
                key={allergy}
                type="button"
                onClick={() => handleMultiSelectChange('allergies', allergy)}
                className={`p-2.5 sm:p-3 text-xs sm:text-sm border rounded-lg transition-colors ${
                  profileData.allergies.includes(allergy)
                    ? 'border-yellow-500 bg-yellow-50 text-yellow-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                {allergy}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-3">偏好菜系（可选）</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
            {mealPreferences.map(preference => (
              <button
                key={preference}
                type="button"
                onClick={() => handleMultiSelectChange('preferredMeals', preference)}
                className={`p-2.5 sm:p-3 text-xs sm:text-sm border rounded-lg transition-colors ${
                  profileData.preferredMeals.includes(preference)
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                {preference}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderNutritionPlan = () => {
    if (!nutritionPlan) return null;

    return (
      <div className="space-y-6">
        <div className="text-center mb-6 sm:mb-8">
          <CheckCircle className="h-14 w-14 sm:h-16 sm:w-16 text-green-600 mx-auto mb-4" />
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">示例营养方案</h2>
          <p className="text-sm sm:text-base text-gray-600">
            热量目标由本地公式估算，餐食为固定示例，未按热量目标调整份量。
          </p>
        </div>

        <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-xl p-5 sm:p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">每日营养目标</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {nutritionPlan.nutritionAnalysis.totalCalories}
              </div>
              <div className="text-sm text-gray-600">总卡路里</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {nutritionPlan.nutritionAnalysis.protein}g
              </div>
              <div className="text-sm text-gray-600">蛋白质</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {nutritionPlan.nutritionAnalysis.carbohydrates}g
              </div>
              <div className="text-sm text-gray-600">碳水化合物</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {nutritionPlan.nutritionAnalysis.fat}g
              </div>
              <div className="text-sm text-gray-600">脂肪</div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">每日餐食计划</h3>

          {[
            {
              label: '早',
              title: '早餐',
              time: '建议时间：7:00-9:00',
              badgeClass: 'bg-yellow-100 text-yellow-600',
              borderClass: 'border-yellow-400',
              meals: nutritionPlan.mealPlan.breakfast,
            },
            {
              label: '午',
              title: '午餐',
              time: '建议时间：12:00-13:30',
              badgeClass: 'bg-green-100 text-green-600',
              borderClass: 'border-green-400',
              meals: nutritionPlan.mealPlan.lunch,
            },
            {
              label: '晚',
              title: '晚餐',
              time: '建议时间：18:00-19:30',
              badgeClass: 'bg-blue-100 text-blue-600',
              borderClass: 'border-blue-400',
              meals: nutritionPlan.mealPlan.dinner,
            },
            {
              label: '加',
              title: '加餐',
              time: '建议时间：15:00-16:00',
              badgeClass: 'bg-purple-100 text-purple-600',
              borderClass: 'border-purple-400',
              meals: nutritionPlan.mealPlan.snacks,
            },
          ].map(section =>
            section.meals.length > 0 ? (
              <div key={section.title} className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6">
                <div className="flex items-center mb-4">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 flex-shrink-0 ${section.badgeClass}`}
                  >
                    <span className="font-semibold">{section.label}</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">{section.title}</h4>
                    <p className="text-xs sm:text-sm text-gray-500">{section.time}</p>
                  </div>
                </div>
                {section.meals.map(meal => (
                  <div key={meal.id} className={`border-l-4 ${section.borderClass} pl-4`}>
                    <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                      <div>
                        <h5 className="font-medium text-gray-900">{meal.name}</h5>
                        <p className="text-sm text-gray-600">{meal.description}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-base sm:text-lg font-semibold text-gray-900">
                          {meal.calories} 卡
                        </div>
                        <div className="text-xs text-gray-500 flex items-center justify-end">
                          <Clock className="h-3 w-3 mr-1" />
                          {meal.preparationTime}分钟
                        </div>
                      </div>
                    </div>
                    <div className="text-sm text-gray-600">
                      <strong>食材：</strong>
                      {meal.ingredients.map(ing => `${ing.name} ${ing.amount}${ing.unit}`).join('、')}
                    </div>
                  </div>
                ))}
              </div>
            ) : null,
          )}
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
            下载营养方案 (.md)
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
            重新制定方案
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      <div className="bg-white/90 backdrop-blur-md shadow-sm sticky top-0 z-50 border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-3 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
              <Link
                to="/"
                className="flex items-center text-sm sm:text-base text-gray-600 hover:text-green-600 transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 mr-1" />
                返回首页
              </Link>
              <div className="flex items-center space-x-1.5 min-w-0">
                <Heart className="h-5 w-5 sm:h-6 sm:w-6 text-green-600 flex-shrink-0" />
                <span className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                  饮食建议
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
                className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full transition-[width] duration-300"
                style={{ width: `${(currentStep / 3) * 100}%` }}
              />
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-5 sm:p-8">
          {isLoading ? (
            <div className="text-center py-12" aria-busy="true">
              <Loader2 className="h-12 w-12 animate-spin text-green-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">正在生成示例营养方案</h3>
              <p className="text-gray-600">正在使用本地公式估算热量并加载固定示例餐食，请稍候...</p>
            </div>
          ) : (
            <>
              {currentStep === 1 && renderStep1()}
              {currentStep === 2 && renderStep2()}
              {currentStep === 3 && renderStep3()}
              {currentStep === 3 && unsupportedProfileReason && (
                <p role="alert" className="mt-4 text-red-600 text-sm">
                  {unsupportedProfileReason}
                </p>
              )}
              {currentStep === 4 && renderNutritionPlan()}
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
              className="px-5 sm:px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
            >
              {currentStep === 3 ? (
                <>
                  <ChefHat className="h-5 w-5 mr-2" />
                  生成营养方案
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

export default HealthNutritionPage;
