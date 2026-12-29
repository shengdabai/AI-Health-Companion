import React from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Brain,
  Activity,
  Apple,
  Dumbbell,
  ShieldCheck,
  ArrowRight,
  CheckCircle,
  MessageCircle,
  AlertTriangle,
  FileDown,
} from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';

/**
 * AI健康顾问网站首页组件
 * 展示产品定位、非医疗安全边界与核心健康规划工具入口
 */
const HealthHomePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50">
      <SiteNav />

      {/* 主要内容区域 */}
      <main>
        {/* 英雄区域 */}
        <section className="relative py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="text-center">
              <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                您的日常
                <span className="text-blue-600"> AI健康顾问</span>
              </h1>
              <p className="text-lg sm:text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
                面向个人日常健康管理的纯数字软件工具，提供健康科普问答、基础营养热量估算和伤病友好型运动参考计划，支持
                Markdown 与日历文件一键导出。
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  to="/chat"
                  className="bg-blue-600 text-white px-6 sm:px-8 py-3.5 sm:py-4 rounded-lg text-base sm:text-lg font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center"
                >
                  <MessageCircle className="mr-2 h-5 w-5" />
                  立即体验健康问答
                </Link>
                <Link
                  to="/settings"
                  className="border-2 border-blue-600 text-blue-600 px-6 sm:px-8 py-3.5 sm:py-4 rounded-lg text-base sm:text-lg font-semibold hover:bg-blue-50 transition-colors flex items-center justify-center"
                >
                  配置本地健康档案
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </div>
            </div>

            {/* 首页显著非医疗声明 */}
            <div className="mt-10 max-w-4xl mx-auto bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5 text-left">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-amber-900 leading-relaxed">
                  <p className="font-semibold mb-1">重要声明：本软件为非医疗健康科普与生活规划工具</p>
                  <p>
                    AI健康顾问仅提供一般健康科普、饮食热量估算与低风险运动参考，不构成医疗器械、临床诊断或处方服务。如遇突发胸痛、呼吸困难、卒中征兆、严重过敏或心理危机，请立即拨打当地急救电话（
                    <strong>120 / 911 / 999 / 112</strong>
                    ）并寻求专业医疗救助。
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 核心功能介绍 */}
        <section className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12 sm:mb-16">
              <h2 className="text-2xl sm:text-4xl font-bold text-gray-900 mb-4">
                三大核心工具，陪伴您的日常健康管理
              </h2>
              <p className="text-lg sm:text-xl text-gray-600">
                清晰边界、可离线降级、支持导出与本地档案同步
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
              {/* 健康问答 */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 sm:p-8 rounded-2xl hover:shadow-lg transition-shadow">
                <div className="bg-blue-600 w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mb-6">
                  <Brain className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">智能健康科普问答</h3>
                <p className="text-gray-600 mb-6">
                  围绕睡眠作息、日常饮食、基础体能与健康习惯提供清晰科普解答，并内置服务端内容安全审核与紧急分诊提示。
                </p>
                <ul className="space-y-2 mb-6">
                  <li className="flex items-center text-gray-700">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    单次清晰问答与可执行小建议
                  </li>
                  <li className="flex items-center text-gray-700">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    急症与心理危机自动提示急救热线
                  </li>
                  <li className="flex items-center text-gray-700">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    未联网时可查看本地离线参考资料
                  </li>
                </ul>
                <Link
                  to="/chat"
                  className="inline-flex items-center text-blue-600 font-semibold hover:text-blue-700"
                >
                  立即体验 <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </div>

              {/* 饮食建议 */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 sm:p-8 rounded-2xl hover:shadow-lg transition-shadow">
                <div className="bg-green-600 w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mb-6">
                  <Apple className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">饮食热量估算与示例</h3>
                <p className="text-gray-600 mb-6">
                  根据您的身高、体重、年龄和活动水平自动估算每日热量及三大营养素目标，支持从本地档案预填并导出计划。
                </p>
                <ul className="space-y-2 mb-6">
                  <li className="flex items-center text-gray-700">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    基于本地公式估算热量与宏量营养素
                  </li>
                  <li className="flex items-center text-gray-700">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    对未适配的疾病史与过敏原主动拦截
                  </li>
                  <li className="flex items-center text-gray-700">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    支持一键导出 Markdown 与 .ics 日历
                  </li>
                </ul>
                <Link
                  to="/nutrition"
                  className="inline-flex items-center text-green-600 font-semibold hover:text-green-700"
                >
                  制定饮食计划 <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </div>

              {/* 运动指导 */}
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-6 sm:p-8 rounded-2xl hover:shadow-lg transition-shadow">
                <div className="bg-orange-600 w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mb-6">
                  <Dumbbell className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">伤病友好运动指导</h3>
                <p className="text-gray-600 mb-6">
                  结合您的运动基础、可用时间与关节伤病史自动排除禁忌动作，匹配低冲击替代方案，并内置运动计时器与导出功能。
                </p>
                <ul className="space-y-2 mb-6">
                  <li className="flex items-center text-gray-700">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    按膝/腰/肩/手腕伤病史自动规避风险动作
                  </li>
                  <li className="flex items-center text-gray-700">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    真实核算每周与单次热身/训练/拉伸时长
                  </li>
                  <li className="flex items-center text-gray-700">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                    支持下载 .md 计划与 .ics 日历提醒
                  </li>
                </ul>
                <Link
                  to="/exercise"
                  className="inline-flex items-center text-orange-600 font-semibold hover:text-orange-700"
                >
                  开始运动计划 <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 快速体验区域 */}
        <section className="py-16 sm:py-20 bg-gradient-to-r from-blue-600 to-green-600">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-2xl sm:text-4xl font-bold text-white mb-4">
              立即开始您的日常健康规划
            </h2>
            <p className="text-lg sm:text-xl text-blue-100 mb-8">
              基础工具无需注册，打开即可使用并导出到个人日历与笔记
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              <Link
                to="/chat"
                className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-xl hover:bg-white/20 transition-colors group"
              >
                <MessageCircle className="h-12 w-12 text-white mx-auto mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-lg font-semibold text-white mb-2">健康科普问答</h3>
                <p className="text-blue-100 text-sm">获取日常睡眠、作息与生活方式建议</p>
              </Link>
              <Link
                to="/nutrition"
                className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-xl hover:bg-white/20 transition-colors group"
              >
                <Apple className="h-12 w-12 text-white mx-auto mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-lg font-semibold text-white mb-2">营养热量估算</h3>
                <p className="text-blue-100 text-sm">测算每日目标热量并导出餐食示例</p>
              </Link>
              <Link
                to="/exercise"
                className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-xl hover:bg-white/20 transition-colors group"
              >
                <Activity className="h-12 w-12 text-white mx-auto mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-lg font-semibold text-white mb-2">伤病友好运动计划</h3>
                <p className="text-blue-100 text-sm">按身体限制筛选安全动作并导入日历</p>
              </Link>
            </div>
          </div>
        </section>

        {/* 安全原则与可验证设计 */}
        <section className="py-16 sm:py-20 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12 sm:mb-16">
              <h2 className="text-2xl sm:text-4xl font-bold text-gray-900 mb-4">
                透明边界与安全护栏
              </h2>
              <p className="text-lg sm:text-xl text-gray-600">
                不夸大疗效、不虚构案例，把隐私与安全规则写进代码
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                  <ShieldCheck className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">急症分诊优先于模型调用</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  当提问涉及胸痛、呼吸困难、卒中征兆、严重过敏或自伤倾向时，服务端直接返回国际急救电话（120 / 911 / 999 / 112）与危机援助热线，不交由生成式模型随意发挥。
                </p>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                  <Heart className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">伤病禁忌与边界诚实提示</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  运动计划会根据所选膝、腰、肩、手腕等损伤自动剔除高负荷动作并替换为低冲击训练；饮食示例遇到未适配的慢性病或过敏原会主动阻止生成，避免误导。
                </p>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                  <FileDown className="h-6 w-6 text-orange-600" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">本地优先与开放文件格式</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  健康档案与提醒偏好保存在浏览器本地，不锁定用户数据。所有生成的饮食和运动方案均可直接导出为标准 Markdown（.md）或 RFC 5545 日历（.ics）文件。
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 产品核心特性 */}
        <section className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 text-center">
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-blue-600 mb-2">本地优先</div>
                <p className="text-sm sm:text-base text-gray-600">档案仅存浏览器本地</p>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-green-600 mb-2">.md / .ics</div>
                <p className="text-sm sm:text-base text-gray-600">计划一键导出留存</p>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-orange-600 mb-2">安全护栏</div>
                <p className="text-sm sm:text-base text-gray-600">内容审核与急症分诊</p>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-purple-600 mb-2">免费起步</div>
                <p className="text-sm sm:text-base text-gray-600">基础工具无需注册</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 页脚 */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Heart className="h-7 w-7 text-blue-400" />
                <span className="text-xl font-bold">AI健康顾问</span>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed">
                面向个人日常健康科普、饮食热量估算与运动规划的纯数字软件工具（非医疗诊断服务）。
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">核心工具</h3>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li><Link to="/chat" className="hover:text-white transition-colors">健康科普问答</Link></li>
                <li><Link to="/nutrition" className="hover:text-white transition-colors">饮食建议</Link></li>
                <li><Link to="/exercise" className="hover:text-white transition-colors">运动指导</Link></li>
                <li><Link to="/settings" className="hover:text-white transition-colors">健康档案与设置</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">服务与合规</h3>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li><Link to="/pricing" className="hover:text-white transition-colors">软件定价计划</Link></li>
                <li><Link to="/help" className="hover:text-white transition-colors">帮助中心</Link></li>
                <li><Link to="/privacy" className="hover:text-white transition-colors">隐私政策</Link></li>
                <li><Link to="/terms" className="hover:text-white transition-colors">服务条款</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">联系与支持</h3>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li>
                  <a href="mailto:tony@zturnsgo.com" className="hover:text-white transition-colors">
                    tony@zturnsgo.com
                  </a>
                </li>
                <li>
                  <a
                    href="https://zturnsgo.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    https://zturnsgo.com
                  </a>
                </li>
                <li>
                  <Link to="/help#contact" className="hover:text-white transition-colors">
                    反馈与技术支持
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400 text-sm">
            <p>&copy; 2026 AI健康顾问. 保留所有权利.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HealthHomePage;
