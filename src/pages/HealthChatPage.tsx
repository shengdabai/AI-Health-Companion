import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Send,
  Bot,
  User,
  Heart,
  ArrowLeft,
  MessageCircle,
  Loader2,
  Lightbulb,
  Clock,
  Star,
  AlertTriangle,
  WifiOff,
  Square,
  Trash2,
  ShieldAlert,
} from 'lucide-react';
import { ChatMessage, ChatResponse } from '../types/health';
import { ApiClientError, getAiServiceStatus } from '../services/aiApiClient';
import { askHealthQuestion } from '../services/healthChatApi';
import { getProfileCompleteness, loadStoredHealthProfile } from '../lib/profileStorage';

interface AlertState {
  kind: 'moderation' | 'rate_limit' | 'bad_request' | 'permission_denied' | 'service' | 'interrupted';
  title: string;
  detail: string;
}

const MESSAGES_PAGE_SIZE = 20;

const createWelcomeMessage = (configured: boolean): ChatMessage => ({
  id: 'welcome-1',
  sessionId: 'local-session',
  role: 'assistant',
  content: configured
    ? '您好！我是您的AI健康顾问（非医疗科普助手）。我可以围绕日常饮食营养、作息睡眠与低风险运动习惯为您提供一般健康参考。本工具不提供临床诊断、开具处方或替代执业医师诊疗，请问您想了解什么？'
    : 'AI 服务尚未配置。您仍可查看本地内置的一般健康资料，页面会明确标注其为离线内容。',
  confidenceScore: configured ? 1.0 : 0.0,
  createdAt: new Date().toISOString(),
});

/**
 * AI健康问答页面组件
 * 提供健康科普对话、服务端错误透明反馈、请求中断取消与离线参考降级
 */
const HealthChatPage: React.FC = () => {
  const aiServiceStatus = getAiServiceStatus();
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(aiServiceStatus.configured),
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [alertState, setAlertState] = useState<AlertState | null>(null);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [visibleLimit, setVisibleLimit] = useState(MESSAGES_PAGE_SIZE);

  const profileSummary = loadStoredHealthProfile();
  const profileStatus = getProfileCompleteness(profileSummary.profile);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // 常见问题建议
  const commonQuestions = [
    '我最近总是感到疲劳，日常作息可以怎么调整？',
    '如何制定一个循序渐进的健康减重计划？',
    '每天应该喝多少水？',
    '什么低冲击运动适合初学者？',
    '如何改善睡眠质量？',
  ];

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      abortControllerRef.current?.abort();
    };
  }, []);

  /**
   * 滚动到消息底部（只滚动消息容器，不带动整个窗口）
   */
  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    const container = messagesContainerRef.current;
    if (!container) return;
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({ top: container.scrollHeight, behavior });
    } else {
      container.scrollTop = container.scrollHeight;
    }
  };

  useEffect(() => {
    // 首次进入只有欢迎消息，无需滚动；其后有新消息 / 加载指示器时才滚到底
    if (messages.length > 1 || isLoading) scrollToBottom();
  }, [messages, isLoading]);

  /**
   * 降级方案：关键词匹配回复（仅在未配置端点或真实断网离线时使用）
   */
  const getFallbackResponse = (question: string): ChatResponse => {
    let answer = '';
    let suggestions: string[] = [];

    if (question.includes('疲劳') || question.includes('累')) {
      answer =
        '感到疲劳可能与多种日常因素相关：\n\n1. **睡眠不足**：成年人通常需要 7-9 小时规律睡眠\n2. **饮食不均衡**：蛋白质、铁或 B 族维生素摄入偏低\n3. **久坐少动**：适度步行或拉伸有助于恢复精力\n4. **长期压力**：持续高压会消耗精力并影响睡眠质量\n\n建议保持规律作息与均衡饮食。如果疲劳持续超过 2 周或伴随其他不适，建议咨询专业医生。';
      suggestions = ['如何改善睡眠质量？', '日常饮食如何均衡搭配？', '适合初学者的温和运动有哪些？'];
    } else if (question.includes('减肥') || question.includes('减重') || question.includes('瘦身')) {
      answer =
        '制定循序渐进的体重管理计划需要综合考虑：\n\n**饮食方面：**\n- 适度控制总热量，避免极端节食\n- 保证优质蛋白与膳食纤维，减少含糖饮料\n\n**运动方面：**\n- 每周累计约 150 分钟中等强度有氧活动\n- 配合每周 2 次基础力量或核心训练\n\n**生活习惯：**\n- 规律睡眠、充足饮水并记录变化趋势\n\n一般建议控制减重节奏在每周 0.5 公斤左右，如有慢性病请先咨询医生。';
      suggestions = ['如何估算每日所需热量？', '减重期间加餐如何选择？', '如何安排每周运动频次？'];
    } else if (question.includes('水') || question.includes('喝水')) {
      answer =
        '一般成年人日常饮水参考：\n\n- 温和环境下，多数健康成年人每日总饮水量约为 1.5-2.5 升（含白水、淡茶及汤类）\n- 运动出汗较多、天气炎热或干燥时可少量多次适当补水\n- 患有肾病、心衰等需要限水的人群，请严格遵循医生指导\n\n实用小技巧：晨起一杯温水，运动前后分次小口补水，观察尿液呈浅淡黄色通常提示水分较充足。';
      suggestions = ['运动前后如何补水？', '什么时候喝水比较合适？', '咖啡和茶算入饮水量吗？'];
    } else if (question.includes('运动') || question.includes('健身')) {
      answer =
        '初学者安全运动参考：\n\n**低冲击有氧（每周 3-4 次）：**\n- 平地快走：每次 20-35 分钟\n- 固定骑行或游泳：对膝踝关节冲击较小\n\n**基础力量与柔韧（每周 2-3 次）：**\n- 从低负荷自重与核心稳定动作开始\n- 运动前 5 分钟热身，运动后 5 分钟拉伸\n\n如有关节损伤史，请前往「运动指导」勾选对应部位以自动过滤高风险动作。';
      suggestions = ['膝盖不适适合什么运动？', '如何制定每周运动计划？', '运动前需要热身多久？'];
    } else if (question.includes('睡眠') || question.includes('失眠')) {
      answer =
        '改善日常睡眠质量的一般建议：\n\n**睡眠环境：**\n- 保持卧室安静、避光、温度适宜\n- 睡前 30-60 分钟减少强光与电子屏幕刺激\n\n**作息习惯：**\n- 固定起床和入睡时间，周末尽量不要相差过大\n- 下午晚些时候避免咖啡因，睡前避免饮酒或剧烈运动\n- 白天适当接触自然光\n\n如果长期入睡困难或白天严重嗜睡持续超过 3 周，建议前往正规医院睡眠门诊评估。';
      suggestions = ['午睡多长时间合适？', '睡前放松可以做哪些拉伸？', '如何调整不规律作息？'];
    } else {
      answer =
        '本地离线参考资料暂未覆盖这个问题。\n\n本页面资料仅供一般健康科普参考，不能替代专业医疗诊断。如有持续不适或紧急症状，请及时就医。';
      suggestions = ['如何改善睡眠质量？', '每天应该喝多少水？', '什么低冲击运动适合初学者？'];
    }

    return { answer, confidence: 0.5, suggestions };
  };

  /**
   * 将后端错误精确映射为用户可见提示，绝不吞掉 422 / 429 / 400 / 403
   */
  const classifyApiError = (error: unknown): { fallbackToOffline: boolean; alert?: AlertState } => {
    if (!(error instanceof ApiClientError)) {
      return {
        fallbackToOffline: !isOnline,
        alert: isOnline
          ? {
              kind: 'service',
              title: '请求未能完成',
              detail: '暂时无法获取回复，您的输入草稿已保留，请稍后重试。',
            }
          : undefined,
      };
    }

    if (error.code === 'AI_API_ABORTED') {
      return {
        fallbackToOffline: false,
        alert: {
          kind: 'interrupted',
          title: '已取消本次请求',
          detail: '生成已中断，您的输入草稿已保留在输入框中，可随时修改后重新发送。',
        },
      };
    }

    if (error.code === 'AI_API_UNCONFIGURED') {
      return { fallbackToOffline: true };
    }

    if (error.status === 422 || error.serverCode === 'MODERATION_BLOCKED') {
      return {
        fallbackToOffline: false,
        alert: {
          kind: 'moderation',
          title: '内容安全审核未通过（422 MODERATION_BLOCKED）',
          detail:
            '当前请求包含受限内容或不被允许的自定义密钥/端点参数，已被服务端拦截。您的草稿已保留，请修改内容后重试。',
        },
      };
    }

    if (error.status === 429 || error.serverCode === 'RATE_LIMITED') {
      return {
        fallbackToOffline: false,
        alert: {
          kind: 'rate_limit',
          title: '请求频率超限（429 RATE_LIMITED）',
          detail: '当前分钟内请求次数已达上限，请稍候片刻后再试。您的草稿已保留。',
        },
      };
    }

    if (error.status === 403 || error.serverCode === 'FORBIDDEN') {
      return {
        fallbackToOffline: false,
        alert: {
          kind: 'permission_denied',
          title: '访问权限不足（403 Forbidden / 无权限）',
          detail: '当前访问来源未被服务端授权或配额受限，无法调用 AI 服务。您的草稿已保留。',
        },
      };
    }

    if (
      error.status === 400 ||
      error.serverCode === 'BAD_REQUEST' ||
      error.code === 'AI_API_INVALID_INPUT'
    ) {
      return {
        fallbackToOffline: false,
        alert: {
          kind: 'bad_request',
          title: '请求内容无效（400）',
          detail: '问题格式或长度不符合要求（最多 2000 字），请调整后重试。您的草稿已保留。',
        },
      };
    }

    // Real network/offline unavailability (no HTTP status received) -> fall back to labeled offline reference
    if (error.code === 'AI_API_REQUEST_FAILED' && error.status === undefined) {
      return { fallbackToOffline: true };
    }

    return {
      fallbackToOffline: false,
      alert: {
        kind: 'service',
        title: `AI 服务暂时不可用${error.status ? `（HTTP ${error.status}）` : ''}`,
        detail:
          error.serverCode === 'MODERATION_UNAVAILABLE'
            ? '内容安全审核服务暂时不可用，系统已按安全策略暂停响应。您的草稿已保留，请稍后重试。'
            : '服务端未能返回有效结果，您的草稿已保留，请稍后重试。',
      },
    };
  };

  /**
   * 取消正在进行的请求（interrupted 状态）
   */
  const handleCancelRequest = () => {
    abortControllerRef.current?.abort();
  };

  /**
   * 清空历史对话，回到空状态
   */
  const handleClearChat = () => {
    abortControllerRef.current?.abort();
    setMessages([createWelcomeMessage(aiServiceStatus.configured)]);
    setAlertState(null);
    setVisibleLimit(MESSAGES_PAGE_SIZE);
  };

  /**
   * 发送消息
   */
  const handleSendMessage = async () => {
    const trimmedQuestion = inputMessage.trim();
    if (!trimmedQuestion || isLoading) return;

    setAlertState(null);
    setIsLoading(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sessionId: 'local-session',
      role: 'user',
      content: trimmedQuestion,
      confidenceScore: 1.0,
      createdAt: new Date().toISOString(),
    };

    try {
      const response = await askHealthQuestion(trimmedQuestion, { signal: controller.signal });
      const aiMessage: ChatMessage = {
        id: `ai-${Date.now() + 1}`,
        sessionId: 'local-session',
        role: 'assistant',
        content: response.answer,
        confidenceScore: response.confidence,
        createdAt: new Date().toISOString(),
      };
      setMessages(prev => [...prev, userMessage, aiMessage]);
      setInputMessage('');
    } catch (error) {
      const decision = classifyApiError(error);
      if (decision.fallbackToOffline) {
        console.warn(
          'AI 服务不可用，切换离线参考资料:',
          error instanceof ApiClientError ? error.code : 'OFFLINE',
        );
        const fallbackResponse = getFallbackResponse(trimmedQuestion);
        const offlineAiMessage: ChatMessage = {
          id: `offline-${Date.now() + 1}`,
          sessionId: 'local-session',
          role: 'assistant',
          content: `【离线规则资料】\n\nAI 服务未连接，以下内容来自本地固定资料，不是模型生成或个性化诊断。\n\n${fallbackResponse.answer}`,
          confidenceScore: Math.min(fallbackResponse.confidence, 0.5),
          createdAt: new Date().toISOString(),
        };
        setMessages(prev => [...prev, userMessage, offlineAiMessage]);
        setInputMessage('');
      } else if (decision.alert) {
        // Preserve the user's draft in inputMessage so they can edit and retry
        setAlertState(decision.alert);
        setInputMessage(trimmedQuestion);
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsLoading(false);
    }
  };

  /**
   * 处理回车发送（保护中文/CJK 输入法组合输入阶段）
   */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  /**
   * 点击建议问题
   */
  const handleSuggestionClick = (question: string) => {
    setInputMessage(question);
    setAlertState(null);
    inputRef.current?.focus();
  };

  /**
   * 格式化时间显示
   */
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const hasUserMessages = messages.some(msg => msg.role === 'user');
  const hiddenCount = Math.max(0, messages.length - visibleLimit);
  const visibleMessages = hiddenCount > 0 ? messages.slice(hiddenCount) : messages;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50">
      {/* 顶部导航 */}
      <div className="bg-white/90 backdrop-blur-md shadow-sm sticky top-0 z-50 border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-3 sm:py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Link
                to="/"
                className="flex items-center whitespace-nowrap text-sm sm:text-base text-gray-600 hover:text-blue-600 transition-colors"
              >
                <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 mr-1 flex-shrink-0" />
                返回首页
              </Link>
              <div className="flex items-center space-x-1.5 min-w-0">
                <Heart className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600 flex-shrink-0" />
                <span className="whitespace-nowrap text-base sm:text-lg font-semibold text-gray-900">
                  AI健康问答
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs sm:text-sm text-gray-500">
              <div className="flex items-center space-x-1.5">
                <div
                  className={`w-2 h-2 rounded-full ${
                    !isOnline
                      ? 'bg-red-500'
                      : aiServiceStatus.configured
                        ? 'bg-green-500'
                        : 'bg-amber-500'
                  }`}
                />
                <span>
                  {!isOnline
                    ? '离线模式'
                    : aiServiceStatus.configured
                      ? '接口地址已配置'
                      : 'AI 服务未配置'}
                </span>
              </div>
              {hasUserMessages && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  className="inline-flex items-center text-gray-500 hover:text-red-600 transition-colors"
                  aria-label="清空对话记录"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  清空
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 主要内容区域 */}
      <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-4">
        {/* 离线状态横幅 */}
        {!isOnline && (
          <div
            role="status"
            className="bg-amber-50 border border-amber-200 rounded-xl p-3 sm:p-4 flex items-center gap-2.5 text-sm text-amber-900"
          >
            <WifiOff className="h-4 w-4 text-amber-600 flex-shrink-0" />
            <span>检测到当前设备处于断网离线状态，提问将仅返回明确标注的本地离线参考资料。</span>
          </div>
        )}

        {/* 本地档案部分完成引导（partial state） */}
        {profileStatus !== 'complete' && (
          <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-blue-900">
            <span>
              {profileStatus === 'partial'
                ? '本地健康档案部分完成（草稿状态），补充完整后可自动预填饮食估算与运动计划。'
                : '尚未填写本地健康档案，补充基础数据后可一键联动饮食与运动工具。'}
            </span>
            <Link
              to="/settings"
              className="text-blue-700 font-semibold underline hover:text-blue-800 whitespace-nowrap"
            >
              前往完善档案
            </Link>
          </div>
        )}

        {/* 错误 / 审核拦截 / 限流 / 权限不足 / 中断提示 */}
        {alertState && (
          <div
            role="alert"
            className={`rounded-xl p-4 border text-sm flex items-start justify-between gap-3 ${
              alertState.kind === 'interrupted'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {alertState.kind === 'permission_denied' ? (
                <ShieldAlert className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle
                  className={`h-5 w-5 flex-shrink-0 mt-0.5 ${
                    alertState.kind === 'interrupted' ? 'text-amber-600' : 'text-red-600'
                  }`}
                />
              )}
              <div className="min-w-0">
                <p className="font-semibold">{alertState.title}</p>
                <p className="mt-1 leading-relaxed">{alertState.detail}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAlertState(null)}
              className="text-xs underline flex-shrink-0 opacity-80 hover:opacity-100"
            >
              关闭
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
          {/* 聊天区域 */}
          <div className="h-chat flex flex-col">
            {/* 消息列表 */}
            <div
              ref={messagesContainerRef}
              aria-busy={isLoading}
              className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"
            >
              {hiddenCount > 0 && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit(prev => prev + MESSAGES_PAGE_SIZE)}
                    className="text-xs sm:text-sm text-blue-600 hover:text-blue-700 underline px-3 py-1.5 rounded-lg bg-blue-50"
                  >
                    加载更早消息（还有 {hiddenCount} 条）
                  </button>
                </div>
              )}

              {visibleMessages.map(message => (
                <div
                  key={message.id}
                  className={`flex items-start gap-2.5 sm:gap-3 ${
                    message.role === 'user' ? 'flex-row-reverse' : ''
                  }`}
                >
                  {/* 头像 */}
                  <div
                    className={`flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center ${
                      message.role === 'user'
                        ? 'bg-blue-600'
                        : 'bg-gradient-to-r from-green-500 to-blue-500'
                    }`}
                  >
                    {message.role === 'user' ? (
                      <User className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
                    ) : (
                      <Bot className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
                    )}
                  </div>

                  {/* 消息内容 */}
                  <div
                    className={`flex-1 max-w-[85%] sm:max-w-[80%] min-w-0 ${
                      message.role === 'user' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <div
                      className={`inline-block p-3 sm:p-4 rounded-2xl text-sm sm:text-base break-words ${
                        message.role === 'user'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      <div className="whitespace-pre-wrap">{message.content}</div>
                      {message.role === 'assistant' && !message.id.startsWith('welcome-') && message.confidenceScore < 1 && (
                        <div className="mt-2 flex items-center text-xs opacity-70">
                          <Star className="h-3 w-3 mr-1 flex-shrink-0" />
                          模型自评（未校准）: {Math.round(message.confidenceScore * 100)}%
                        </div>
                      )}
                    </div>
                    <div
                      className={`mt-1 text-xs text-gray-500 flex items-center ${
                        message.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <Clock className="h-3 w-3 mr-1" />
                      {formatTime(message.createdAt)}
                    </div>
                  </div>
                </div>
              ))}

              {/* 空状态引导（empty-state） */}
              {!hasUserMessages && !isLoading && (
                <div className="empty-state rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-4 text-center text-sm text-gray-600">
                  暂无历史问答记录，您可以在下方输入框提问，或直接点选常见健康科普问题开始。
                </div>
              )}

              {/* 加载指示器 + 取消按钮 */}
              {isLoading && (
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-r from-green-500 to-blue-500 flex items-center justify-center">
                    <Bot className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="inline-flex flex-wrap items-center gap-3 p-3 sm:p-4 rounded-2xl bg-gray-100">
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                        <span className="text-sm text-gray-600">正在加载回复...</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCancelRequest}
                        aria-label="取消本次请求"
                        className="inline-flex items-center px-2.5 py-1 rounded-md bg-white border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        <Square className="h-3 w-3 mr-1 text-red-500" />
                        取消请求
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 输入区域 */}
            <div className="border-t border-gray-200 p-3 sm:p-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex-1 min-w-0">
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputMessage}
                    onChange={e => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    maxLength={2000}
                    placeholder="请输入您的健康问题..."
                    aria-label="输入健康问题"
                    className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base"
                    disabled={isLoading}
                  />
                </div>
                {isLoading ? (
                  <button
                    type="button"
                    onClick={handleCancelRequest}
                    aria-label="停止生成"
                    className="bg-red-600 text-white p-2.5 sm:p-3 rounded-xl hover:bg-red-700 transition-colors flex-shrink-0"
                  >
                    <Square className="h-5 w-5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendMessage}
                    disabled={!inputMessage.trim() || isLoading}
                    aria-label="发送健康问题"
                    className="bg-blue-600 text-white p-2.5 sm:p-3 rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
                  >
                    <Send className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 常见问题建议 */}
        {!hasUserMessages && (
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-100">
            <div className="flex items-center space-x-2 mb-4">
              <Lightbulb className="h-5 w-5 text-yellow-500 flex-shrink-0" />
              <h2 className="text-base sm:text-lg font-semibold text-gray-900">常见健康科普问题</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {commonQuestions.map((question, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleSuggestionClick(question)}
                  className="text-left p-3 bg-gray-50 hover:bg-blue-50 rounded-lg transition-colors text-sm text-gray-700 hover:text-blue-700"
                >
                  <MessageCircle className="h-4 w-4 inline mr-2 flex-shrink-0" />
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 紧急求助与非医疗免责声明 */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
          <div className="flex items-start space-x-2.5">
            <div className="w-5 h-5 bg-yellow-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-white text-xs font-bold">!</span>
            </div>
            <div className="text-xs sm:text-sm text-yellow-900 leading-relaxed">
              <p className="font-semibold mb-1">重要医疗边界与紧急求助提示：</p>
              <p>
                本服务仅供一般健康科普参考，不提供临床诊断、开具处方或替代执业医师诊疗。如遇急性胸痛、呼吸困难、卒中征兆、严重过敏或突发危重情况，请立即拨打当地急救电话：
                <strong>120 / 911 / 999 / 112</strong>
                。如遇心理危机或自伤念头，请立即联系专业危机援助热线（中国大陆 12320 / 美加 988 / 英国 111 或 116 123 / 国际查询 findahelpline.com）。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthChatPage;
