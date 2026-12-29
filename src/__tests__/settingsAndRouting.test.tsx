import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsPage } from '@/pages/SettingsPage';
import HealthNutritionPage from '@/pages/HealthNutritionPage';
import HealthHomePage from '@/pages/HealthHomePage';
import { PricingPage } from '@/pages/PricingPage';
import { PrivacyPage, TermsPage, HelpPage, NotFoundPage } from '@/pages/InfoPages';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('Settings safety, localStorage prefill, and registered routes', () => {
  it('recovers gracefully from corrupted health_profile JSON in localStorage', () => {
    localStorage.setItem('health_profile', '{not-valid-json');
    render(<MemoryRouter><SettingsPage /></MemoryRouter>);

    expect(screen.getByRole('alert')).toHaveTextContent(/已自动恢复为安全默认值/);
    expect(screen.getByLabelText(/年龄/)).toHaveValue(null);
  });

  it('rejects negative age, height, and weight on save without persisting invalid data', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><SettingsPage /></MemoryRouter>);

    fireEvent.change(screen.getByLabelText(/年龄/), { target: { value: '-5' } });
    fireEvent.change(screen.getByLabelText(/身高/), { target: { value: '-170' } });
    fireEvent.change(screen.getByLabelText(/体重/), { target: { value: '-60' } });
    await user.click(screen.getByRole('button', { name: /保存档案/ }));

    expect(screen.getByRole('alert')).toHaveTextContent(/年龄须为/);
    expect(screen.getByRole('alert')).toHaveTextContent(/身高须在/);
    expect(screen.getByRole('alert')).toHaveTextContent(/体重须在/);
    expect(localStorage.getItem('health_profile')).toBeNull();
  });

  it('persists local notification & accessibility preference switches without dead placeholders', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><SettingsPage /></MemoryRouter>);

    await user.click(screen.getByRole('button', { name: /提醒偏好/ }));
    expect(screen.queryByText(/即将上线/)).not.toBeInTheDocument();

    const switches = screen.getAllByRole('switch');
    expect(switches.length).toBeGreaterThanOrEqual(3);
    expect(switches[0]).toHaveAttribute('aria-checked', 'false');

    await user.click(switches[0]);
    expect(switches[0]).toHaveAttribute('aria-checked', 'true');
    const stored = JSON.parse(localStorage.getItem('health_preferences') || '{}');
    expect(stored.dailyCheckinReminder).toBe(true);
  });

  it('prefills HealthNutritionPage inputs from saved localStorage health_profile', () => {
    localStorage.setItem(
      'health_profile',
      JSON.stringify({ name: 'Test', age: '28', height: '175', weight: '68', goals: '维持体重' }),
    );
    render(<MemoryRouter><HealthNutritionPage /></MemoryRouter>);

    expect(screen.getByLabelText('年龄 *')).toHaveValue(28);
    expect(screen.getByLabelText('身高 (cm) *')).toHaveValue(175);
    expect(screen.getByLabelText('体重 (kg) *')).toHaveValue(68);
  });

  it('removes false medical claims on homepage and removes human consulting on pricing', () => {
    render(<MemoryRouter><HealthHomePage /></MemoryRouter>);
    const bodyText = document.body.textContent || '';
    expect(bodyText).not.toContain('基于GPT-4');
    expect(bodyText).not.toContain('多轮对话');
    expect(bodyText).not.toContain('症状分析');
    expect(bodyText).not.toContain('用药指导');
    expect(bodyText).not.toContain('3个月内成功减重15斤');
    expect(bodyText).not.toContain('数万用户');
    expect(bodyText).toContain('2026');
    cleanup();

    render(<MemoryRouter><PricingPage /></MemoryRouter>);
    expect(document.body.textContent || '').not.toContain('专家在线咨询');
    const links = screen.getAllByRole('link');
    expect(links.some(a => a.getAttribute('href')?.includes('https://zturnsgo.com/pricing?pack=ai-health-companion'))).toBe(true);
    const bottomCtaBtn = screen.getByRole('button', { name: /开始免费体验/ });
    expect(bottomCtaBtn).toHaveClass('bg-white', 'text-blue-700');
    expect(bottomCtaBtn).not.toHaveClass('text-white');
    expect(bottomCtaBtn).not.toHaveClass('bg-blue-600');
  });

  it('renders /privacy, /terms, /help, and 404 fallback routes cleanly', () => {
    const routes: Array<[string, RegExp]> = [
      ['/privacy', /隐私政策/],
      ['/terms', /服务条款与非医疗声明/],
      ['/help', /帮助中心/],
      ['/does-not-exist', /页面未找到 \(404\)/],
    ];
    for (const [path, heading] of routes) {
      render(
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </MemoryRouter>,
      );
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
      cleanup();
    }
  });
});
