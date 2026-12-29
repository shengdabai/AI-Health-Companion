import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, User, Server, Bell, Shield, Save, Check, AlertTriangle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { getAiServiceStatus } from '@/services/aiApiClient';
import {
  loadStoredHealthProfile,
  loadStoredPreferences,
  PROFILE_NUMERIC_LIMITS,
  saveStoredHealthProfile,
  saveStoredPreferences,
  validateStoredHealthProfile,
  type StoredHealthProfile,
  type StoredPreferences,
} from '@/lib/profileStorage';

export const SettingsPage: React.FC = () => {
  const initialLoad = loadStoredHealthProfile();
  const [activeTab, setActiveTab] = useState<'profile' | 'service' | 'notifications'>('profile');
  const [saved, setSaved] = useState(false);
  const [profile, setProfile] = useState<StoredHealthProfile>(initialLoad.profile);
  const [storageWarning, setStorageWarning] = useState<string | null>(
    initialLoad.corrupted
      ? '检测到本地档案数据损坏或包含无效数值，已自动恢复为安全默认值。'
      : null,
  );
  const [validationErrors, setValidationErrors] = useState<
    Partial<Record<keyof StoredHealthProfile, string>>
  >({});
  const [preferences, setPreferences] = useState<StoredPreferences>(() => loadStoredPreferences());
  const [prefSavedNotice, setPrefSavedNotice] = useState(false);

  const aiServiceStatus = getAiServiceStatus();

  const saveProfile = () => {
    const check = validateStoredHealthProfile(profile);
    if (!check.valid) {
      setValidationErrors(check.errors);
      setSaved(false);
      return;
    }
    setValidationErrors({});
    setStorageWarning(null);
    const ok = saveStoredHealthProfile(profile);
    if (!ok) {
      setStorageWarning('无法写入浏览器本地存储，请检查隐私浏览或存储配额设置。');
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const togglePreference = (key: keyof StoredPreferences) => {
    const next: StoredPreferences = {
      ...preferences,
      [key]: !preferences[key],
    };
    setPreferences(next);
    const ok = saveStoredPreferences(next);
    if (ok) {
      setPrefSavedNotice(true);
      setTimeout(() => setPrefSavedNotice(false), 1800);
    }
  };

  const tabs = [
    { id: 'profile' as const, label: '健康档案', icon: User },
    { id: 'service' as const, label: 'AI 服务', icon: Server },
    { id: 'notifications' as const, label: '提醒偏好', icon: Bell },
  ];

  const preferenceItems: Array<{
    key: keyof StoredPreferences;
    title: string;
    description: string;
  }> = [
    {
      key: 'dailyCheckinReminder',
      title: '每日健康记录偏好',
      description: '在本地标记每日记录健康状态的个人偏好（用于导出计划提示）',
    },
    {
      key: 'hydrationReminder',
      title: '定时饮水提醒偏好',
      description: '在本地记录规律饮水目标偏好，帮助保持水分摄入习惯',
    },
    {
      key: 'exerciseReminder',
      title: '运动计划排程偏好',
      description: '在导出 .ics 日历文件时优先启用周期性运动提醒',
    },
    {
      key: 'reducedMotionPreference',
      title: '减少界面动效偏好',
      description: '配合系统 prefers-reduced-motion 设置，记录您的低动效阅读偏好',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50">
      <div className="bg-white/90 backdrop-blur-md shadow-sm sticky top-0 z-50 border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3 sm:space-x-4">
            <Link
              to="/"
              className="flex items-center text-sm sm:text-base text-gray-600 hover:text-blue-600 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 mr-1" /> 返回首页
            </Link>
            <span className="text-base sm:text-lg font-semibold text-gray-900">设置</span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
        <div className="flex flex-wrap sm:flex-nowrap gap-1.5 sm:gap-2 mb-6 sm:mb-8 bg-white p-1.5 rounded-lg shadow-sm border border-gray-100">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[90px] py-2 px-2.5 sm:px-4 rounded-md text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 sm:gap-2 transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'service' && (
          <Card>
            <CardContent className="p-5 sm:p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Server className="h-5 w-5" /> AI 服务状态
              </h2>
              <div className="space-y-4">
                <div
                  className={
                    aiServiceStatus.configured
                      ? 'bg-green-50 p-4 rounded-lg text-sm text-green-800 border border-green-200'
                      : 'bg-amber-50 p-4 rounded-lg text-sm text-amber-800 border border-amber-200'
                  }
                >
                  <strong>{aiServiceStatus.configured ? '端点已配置' : '端点未配置'}</strong>
                  <p className="mt-2">{aiServiceStatus.message}</p>
                </div>
                <div className="text-sm text-gray-600 flex items-start gap-2">
                  <Shield className="h-4 w-4 flex-shrink-0 mt-0.5 text-blue-600" />
                  <span>供应商密钥由自有服务端保管，浏览器不保存或传输密钥，也不接受自定义端点覆盖。</span>
                </div>
                {!aiServiceStatus.configured && (
                  <div className="bg-blue-50 p-4 rounded-lg text-sm text-blue-800 border border-blue-100">
                    AI 服务启用前，对话页只会显示明确标注的离线健康资料。
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'profile' && (
          <Card>
            <CardContent className="p-5 sm:p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <User className="h-5 w-5" /> 健康档案
              </h2>

              {storageWarning && (
                <div
                  role="alert"
                  className="mb-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-3 text-sm flex items-start gap-2"
                >
                  <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>{storageWarning}</span>
                </div>
              )}

              {Object.keys(validationErrors).length > 0 && (
                <div
                  role="alert"
                  className="mb-4 bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 text-sm space-y-1"
                >
                  {Object.values(validationErrors).map((msg, idx) => (
                    <p key={idx}>{msg}</p>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div>
                  <label htmlFor="profile-name" className="block text-sm font-medium text-gray-700 mb-1">
                    姓名 / 昵称
                  </label>
                  <input
                    id="profile-name"
                    value={profile.name}
                    maxLength={50}
                    onChange={e => setProfile({ ...profile, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="你的昵称"
                  />
                </div>
                <div>
                  <label htmlFor="profile-age" className="block text-sm font-medium text-gray-700 mb-1">
                    年龄 ({PROFILE_NUMERIC_LIMITS.age.min}-{PROFILE_NUMERIC_LIMITS.age.max})
                  </label>
                  <input
                    id="profile-age"
                    type="number"
                    min={PROFILE_NUMERIC_LIMITS.age.min}
                    max={PROFILE_NUMERIC_LIMITS.age.max}
                    value={profile.age}
                    onChange={e => setProfile({ ...profile, age: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="25"
                  />
                </div>
                <div>
                  <label htmlFor="profile-height" className="block text-sm font-medium text-gray-700 mb-1">
                    身高 (cm, {PROFILE_NUMERIC_LIMITS.height.min}-{PROFILE_NUMERIC_LIMITS.height.max})
                  </label>
                  <input
                    id="profile-height"
                    type="number"
                    min={PROFILE_NUMERIC_LIMITS.height.min}
                    max={PROFILE_NUMERIC_LIMITS.height.max}
                    value={profile.height}
                    onChange={e => setProfile({ ...profile, height: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="170"
                  />
                </div>
                <div>
                  <label htmlFor="profile-weight" className="block text-sm font-medium text-gray-700 mb-1">
                    体重 (kg, {PROFILE_NUMERIC_LIMITS.weight.min}-{PROFILE_NUMERIC_LIMITS.weight.max})
                  </label>
                  <input
                    id="profile-weight"
                    type="number"
                    min={PROFILE_NUMERIC_LIMITS.weight.min}
                    max={PROFILE_NUMERIC_LIMITS.weight.max}
                    step="0.1"
                    value={profile.weight}
                    onChange={e => setProfile({ ...profile, weight: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    placeholder="65"
                  />
                </div>
              </div>

              <div className="mb-6">
                <label htmlFor="profile-goals" className="block text-sm font-medium text-gray-700 mb-1">
                  健康目标
                </label>
                <textarea
                  id="profile-goals"
                  value={profile.goals}
                  maxLength={300}
                  onChange={e => setProfile({ ...profile, goals: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg h-24"
                  placeholder="例如：改善睡眠、维持健康体重、增强日常体能"
                />
              </div>

              <Button variant="primary" onClick={saveProfile}>
                {saved ? (
                  <>
                    <Check className="mr-2 h-4 w-4" /> 已保存
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" /> 保存档案
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {activeTab === 'notifications' && (
          <Card>
            <CardContent className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Bell className="h-5 w-5" /> 本地提醒与无障碍偏好
                </h2>
                {prefSavedNotice && (
                  <span role="status" className="text-xs sm:text-sm text-green-700 font-medium">
                    已自动保存到本地
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-600 mb-5">
                所有开关均保存在当前浏览器本地存储，可随时切换，不依赖远程推送权限。
              </p>

              <div className="space-y-3">
                {preferenceItems.map(item => {
                  const enabled = preferences[item.key];
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-4 p-4 bg-gray-50 rounded-lg border border-gray-100"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-gray-900 text-sm sm:text-base">
                          {item.title}
                        </div>
                        <div className="text-xs sm:text-sm text-gray-500 mt-0.5">
                          {item.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={item.title}
                        onClick={() => togglePreference(item.key)}
                        className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
                          enabled ? 'bg-blue-600' : 'bg-gray-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
