import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, FileText, HelpCircle, AlertTriangle, Mail, ArrowRight } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';

const InfoLayout: React.FC<{
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, icon, children }) => (
  <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 flex flex-col">
    <SiteNav />
    <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 flex-shrink-0">{icon}</div>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{title}</h1>
            <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
          </div>
        </div>
        <div className="mt-6 space-y-6 text-gray-700 leading-relaxed">{children}</div>
      </div>
    </main>
    <footer className="bg-gray-900 text-gray-400 py-6 text-center text-sm">
      <div className="max-w-4xl mx-auto px-4 flex flex-wrap justify-center gap-x-6 gap-y-2">
        <Link to="/privacy" className="hover:text-white transition-colors">隐私政策</Link>
        <Link to="/terms" className="hover:text-white transition-colors">服务条款</Link>
        <Link to="/help" className="hover:text-white transition-colors">帮助中心</Link>
        <span>&copy; 2026 AI健康顾问</span>
      </div>
    </footer>
  </div>
);

export const PrivacyPage: React.FC = () => (
  <InfoLayout
    title="隐私政策"
    subtitle="本地优先存储 · 不在浏览器保存供应商密钥 · 不出售用户健康数据"
    icon={<Shield className="h-6 w-6" />}
  >
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-gray-900">1. 本地数据存储</h2>
      <p>
        您在「设置」页面填写的个人健康档案（昵称、年龄、身高、体重、健康目标）以及本地提醒偏好仅保存在您当前浏览器的
        <code className="mx-1 px-1.5 py-0.5 bg-gray-100 rounded text-sm">localStorage</code>
        中，用于自动预填饮食估算与运动计划工具，不会在未经您操作的情况下自动上传到第三方服务器。
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-gray-900">2. AI 问答请求边界</h2>
      <p>
        当配置并启用自有服务端（BFF）时，健康问答仅将您提交的单次问题文本发送至受控后端接口，经由服务端内容安全审核与急救分诊后再调用上游模型。浏览器端不接收、不存储、不传输任何模型供应商密钥，也不接受用户自定义 API Key 或第三方端点。
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-gray-900">3. 数据删除与联系我们</h2>
      <p>
        您可以随时在浏览器站点设置中清除本地数据。如对隐私保护或数据合规有任何疑问，请通过{' '}
        <a href="mailto:tony@zturnsgo.com" className="text-blue-600 underline hover:text-blue-700">
          tony@zturnsgo.com
        </a>{' '}
        或{' '}
        <a
          href="https://zturnsgo.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 underline hover:text-blue-700"
        >
          https://zturnsgo.com
        </a>{' '}
        联系我们。
      </p>
    </section>
  </InfoLayout>
);

export const TermsPage: React.FC = () => (
  <InfoLayout
    title="服务条款与非医疗声明"
    subtitle="纯数字健康科普与生活规划软件 · 不构成医疗诊断或处方服务"
    icon={<FileText className="h-6 w-6" />}
  >
    <section className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-900">
      <p className="font-semibold mb-1">重要非医疗免责声明</p>
      <p className="text-sm">
        AI健康顾问是一款面向日常健康科普、饮食热量估算和运动计划排程的纯数字软件工具，并非医疗器械，也不提供临床诊断、开具处方或真人医疗咨询。如遇胸痛、呼吸困难、卒中征兆、严重过敏或心理危机，请立即拨打当地急救电话（120 / 911 / 999 / 112）或联系危机援助热线。
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-gray-900">1. 服务范围与纯数字交付</h2>
      <p>
        本平台所有免费及付费方案均仅包含纯数字软件功能（健康科普问答、本地档案同步、结构化每周计划生成以及 Markdown / .ics 日历文件导出），不包含任何人工医师问诊、线下诊疗或药品销售服务。
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-gray-900">2. 安全使用规范</h2>
      <p>
        禁止向平台提交违法、成人色情（NSFW）、提示词越狱攻击或未授权的第三方 API 密钥与端点参数。服务端内容安全系统将对违规请求返回拒绝响应（HTTP 422）。
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-gray-900">3. 联系方式</h2>
      <p>
        服务支持邮箱：{' '}
        <a href="mailto:tony@zturnsgo.com" className="text-blue-600 underline hover:text-blue-700">
          tony@zturnsgo.com
        </a>
        ，官网：{' '}
        <a
          href="https://zturnsgo.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 underline hover:text-blue-700"
        >
          https://zturnsgo.com
        </a>
        。
      </p>
    </section>
  </InfoLayout>
);

export const HelpPage: React.FC = () => (
  <InfoLayout
    title="帮助中心"
    subtitle="快速上手、文件导出与安全支持指南"
    icon={<HelpCircle className="h-6 w-6" />}
  >
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-gray-900">常见问题</h2>
      <div className="space-y-3">
        <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
          <h3 className="font-semibold text-gray-900 mb-1">为什么对话页提示「AI 服务未配置」？</h3>
          <p className="text-sm text-gray-600">
            为保障安全，浏览器不存放任何模型密钥。当未配置后端 BFF 地址时，问答页自动进入离线参考模式，提供明确标注的本地健康科普资料；饮食估算、伤病安全运动计划及 .md/.ics 导出均可离线使用。
          </p>
        </div>
        <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
          <h3 className="font-semibold text-gray-900 mb-1">如何使用导出的 .md 与 .ics 文件？</h3>
          <p className="text-sm text-gray-600">
            生成营养或运动方案后，点击「下载方案（.md）」可保存到笔记软件（如 Obsidian、Notion）；点击「添加到日历（.ics）」可直接导入 Apple Calendar、Google Calendar 或 Outlook 建立周期提醒。
          </p>
        </div>
        <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
          <h3 className="font-semibold text-gray-900 mb-1">遇到紧急身体不适或心理危机怎么办？</h3>
          <p className="text-sm text-gray-600">
            请立即停止使用 AI 软件，拨打当地急救电话 <strong>120 / 911 / 999 / 112</strong>，或联系心理危机支持热线（12320 / 988 / 116 123 / findahelpline.com）。
          </p>
        </div>
      </div>
    </section>

    <section id="contact" className="p-5 rounded-xl bg-blue-50 border border-blue-100">
      <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-2">
        <Mail className="h-5 w-5 text-blue-600" />
        联系我们
      </h2>
      <p className="text-sm text-gray-700 mb-3">
        如需软件功能支持、隐私咨询或订阅账单帮助，请发送邮件至{' '}
        <a href="mailto:tony@zturnsgo.com" className="text-blue-700 font-medium underline">
          tony@zturnsgo.com
        </a>
        ，或访问{' '}
        <a
          href="https://zturnsgo.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-700 font-medium underline"
        >
          https://zturnsgo.com
        </a>
        。
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          to="/chat"
          className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          进入健康问答 <ArrowRight className="ml-1.5 h-4 w-4" />
        </Link>
        <Link
          to="/settings"
          className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          管理健康档案
        </Link>
      </div>
    </section>
  </InfoLayout>
);

export const NotFoundPage: React.FC = () => (
  <InfoLayout
    title="页面未找到 (404)"
    subtitle="您访问的链接不存在或已移动"
    icon={<AlertTriangle className="h-6 w-6 text-amber-600" />}
  >
    <p>您可以返回首页或直接进入以下常用健康工具：</p>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Link to="/" className="p-4 rounded-xl border border-gray-200 hover:border-blue-400 hover:bg-blue-50/40 transition-colors font-medium text-gray-900">
        返回首页
      </Link>
      <Link to="/chat" className="p-4 rounded-xl border border-gray-200 hover:border-blue-400 hover:bg-blue-50/40 transition-colors font-medium text-gray-900">
        健康科普问答
      </Link>
      <Link to="/nutrition" className="p-4 rounded-xl border border-gray-200 hover:border-green-400 hover:bg-green-50/40 transition-colors font-medium text-gray-900">
        饮食营养估算
      </Link>
      <Link to="/exercise" className="p-4 rounded-xl border border-gray-200 hover:border-purple-400 hover:bg-purple-50/40 transition-colors font-medium text-gray-900">
        伤病友好运动计划
      </Link>
    </div>
  </InfoLayout>
);
