import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Star, ArrowRight, Gift, Crown, Zap, Heart, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SiteNav } from '@/components/SiteNav';

interface PlanFeature {
  text: string;
  included: boolean;
}

interface PricingPlan {
  name: string;
  price: number;
  period: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  borderColor: string;
  cta: string;
  ctaVariant: 'primary' | 'secondary' | 'outline';
  ctaTo?: string;
  ctaHref?: string;
  features: PlanFeature[];
  popular?: boolean;
}

const DIGITAL_CHECKOUT_URL = 'https://zturnsgo.com/pricing?pack=ai-health-companion';

const plans: PricingPlan[] = [
  {
    name: '免费版',
    price: 0,
    period: '永久免费',
    description: '体验基础健康科普问答与本地规划工具',
    icon: <Gift className="h-6 w-6" />,
    color: 'text-gray-600',
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-200',
    cta: '免费开始',
    ctaVariant: 'outline',
    ctaTo: '/chat',
    features: [
      { text: '基础健康科普问答（含离线参考资料）', included: true },
      { text: '每日热量与三大营养素本地估算', included: true },
      { text: '伤病友好型基础运动计划生成', included: true },
      { text: '单份方案 Markdown (.md) 与 .ics 日历导出', included: true },
      { text: '多周结构化计划模板库', included: false },
      { text: '多周期进度追踪与本地数据归档', included: false },
    ],
  },
  {
    name: '专业版',
    price: 29,
    period: '/月',
    description: '纯数字进阶计划工具与全套导出能力',
    icon: <Zap className="h-6 w-6" />,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-300',
    cta: '前往订阅',
    ctaVariant: 'secondary',
    ctaHref: DIGITAL_CHECKOUT_URL,
    popular: true,
    features: [
      { text: '更高配额的健康科普问答服务', included: true },
      { text: '结构化每周饮食与运动计划模板', included: true },
      { text: '完整 Markdown (.md) 笔记与 .ics 日历排程导出', included: true },
      { text: '本地健康档案跨模块自动同步预填', included: true },
      { text: '多周期习惯打卡与趋势记录面板', included: true },
      { text: '家庭多档案本地预设管理', included: false },
    ],
  },
  {
    name: '进阶版',
    price: 99,
    period: '/月',
    description: '面向深度健康自律者与家庭多档案的纯数字套件',
    icon: <Crown className="h-6 w-6" />,
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-300',
    cta: '了解进阶版',
    ctaVariant: 'primary',
    ctaHref: DIGITAL_CHECKOUT_URL,
    features: [
      { text: '包含专业版全部纯数字软件功能', included: true },
      { text: '家庭多套本地健康档案独立管理', included: true },
      { text: '全周期营养与训练计划批量导出 (.md / .ics)', included: true },
      { text: '自定义运动强度与低冲击动作组合预设', included: true },
      { text: '长期习惯数据本地 JSON 备份与恢复', included: true },
      { text: '新数字工具与模板优先体验资格', included: true },
    ],
  },
];

const faqs = [
  {
    q: '订阅方案包含哪些交付内容？是否提供人工医疗问诊？',
    a: '所有方案均为 100% 纯数字软件功能（结构化健康规划模板、.md/.ics 导出、本地档案同步及科普问答配额），不包含任何人工医生咨询、临床诊断或处方服务。',
  },
  {
    q: 'AI 健康顾问的内容可以替代医生诊断吗？',
    a: '不能。所有健康科普、热量估算与运动参考仅供一般日常参考。如有明确疾病、持续不适或急症，请务必及时前往正规医疗机构就诊，紧急情况请立即拨打 120 / 911 / 999 / 112。',
  },
  {
    q: '如何取消订阅或联系账单支持？',
    a: '您可以随时取消自动续费，取消后当前周期内的软件权益仍可继续使用。如需账单协助，请发送邮件至 tony@zturnsgo.com。',
  },
];

export const PricingPage: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50">
      <SiteNav />

      <section className="bg-gradient-to-r from-blue-600 to-green-600 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl sm:text-5xl font-bold text-white mb-4">选择您的纯数字软件方案</h1>
          <p className="text-lg sm:text-xl text-blue-100 max-w-2xl mx-auto">
            透明定价，100% 纯软件功能交付，不含人工医疗或咨询服务
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 -mt-6 sm:-mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {plans.map(plan => (
              <Card
                key={plan.name}
                className={`relative flex flex-col ${plan.borderColor} ${
                  plan.popular ? 'ring-2 ring-amber-400 shadow-xl' : 'shadow-md'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="bg-amber-500 text-white text-xs sm:text-sm font-semibold px-4 py-1 rounded-full flex items-center gap-1 whitespace-nowrap">
                      <Star className="h-3.5 w-3.5" /> 推荐方案
                    </span>
                  </div>
                )}
                <CardContent className="p-6 sm:p-8 flex-1 flex flex-col">
                  <div className={`inline-flex self-start p-3 rounded-lg ${plan.bgColor} ${plan.color} mb-4`}>
                    {plan.icon}
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h2>
                  <p className="text-gray-600 mb-6 text-sm sm:text-base">{plan.description}</p>
                  <div className="mb-6">
                    <span className="text-4xl font-bold text-gray-900">¥{plan.price}</span>
                    <span className="text-gray-500 ml-1">{plan.period}</span>
                  </div>
                  <ul className="space-y-3 mb-8 flex-1">
                    {plan.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm sm:text-base">
                        <Check
                          className={`h-5 w-5 flex-shrink-0 mt-0.5 ${
                            f.included ? 'text-green-500' : 'text-gray-300'
                          }`}
                        />
                        <span className={f.included ? 'text-gray-700' : 'text-gray-400'}>
                          {f.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {plan.ctaTo ? (
                    <Link to={plan.ctaTo} className="w-full block">
                      <Button variant={plan.ctaVariant} className="w-full">
                        {plan.cta}
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                  ) : (
                    <a
                      href={plan.ctaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full block"
                    >
                      <Button variant={plan.ctaVariant} className="w-full">
                        {plan.cta}
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </a>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-8 bg-white border border-gray-200 rounded-xl p-4 sm:p-5 flex items-start gap-3 text-sm text-gray-700">
            <ShieldCheck className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <p>
              <strong>纯数字软件合规说明：</strong>
              本页面所有套餐均为纯数字健康工具软件订阅，不提供医生问诊、临床诊断或处方服务。详情请参阅
              <Link to="/terms" className="text-blue-600 underline mx-1">服务条款</Link>
              与
              <Link to="/privacy" className="text-blue-600 underline mx-1">隐私政策</Link>
              。
            </p>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-900 mb-8 sm:mb-12">
            常见问题
          </h2>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div key={i} className="bg-gray-50 rounded-lg overflow-hidden border border-gray-100">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                  className="w-full text-left px-5 sm:px-6 py-4 flex justify-between items-center gap-4 hover:bg-gray-100 transition-colors"
                >
                  <span className="font-medium text-gray-900">{faq.q}</span>
                  <span className="text-gray-500 flex-shrink-0">{openFaq === i ? '−' : '+'}</span>
                </button>
                {openFaq === i && (
                  <div className="px-5 sm:px-6 pb-4 text-gray-600 text-sm sm:text-base leading-relaxed">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-gradient-to-r from-blue-600 to-green-600">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Heart className="h-12 w-12 text-white mx-auto mb-4" />
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">免费开始您的健康规划</h2>
          <p className="text-lg sm:text-xl text-blue-100 mb-8">
            无需信用卡、无需注册，立即体验健康问答与本地工具
          </p>
          <Link to="/chat">
            <Button variant="primary" className="bg-white text-blue-700 hover:bg-gray-100">
              开始免费体验 <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
};
