import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import HealthChatPage from '@/pages/HealthChatPage';

beforeEach(() => {
  vi.stubEnv('VITE_AI_API_BASE_URL', 'https://api.example.com');
  Element.prototype.scrollTo = vi.fn();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('HealthChatPage safety alerts, CJK IME guard, and AbortController cancellation', () => {
  it('does not show illegal 症状分析 copy, hides 0% confidence badge on welcome message, and shows international emergency numbers', () => {
    vi.stubEnv('VITE_AI_API_BASE_URL', '');
    render(<MemoryRouter><HealthChatPage /></MemoryRouter>);
    expect(document.body.textContent || '').not.toContain('症状分析');
    expect(document.body.textContent || '').not.toContain('用药指导');
    expect(screen.queryByText(/模型自评（未校准）: 0%/)).not.toBeInTheDocument();
    expect(screen.getByText(/120 \/ 911 \/ 999 \/ 112/)).toBeInTheDocument();
  });

  it('ignores Enter during CJK IME composition (isComposing or keyCode 229)', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(<MemoryRouter><HealthChatPage /></MemoryRouter>);

    const input = screen.getByPlaceholderText('请输入您的健康问题...');
    fireEvent.change(input, { target: { value: '睡眠' } });

    // Simulate IME composition Enter (keyCode 229)
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
    expect(fetchMock).not.toHaveBeenCalled();

    // Simulate nativeEvent.isComposing = true
    const composingEvent = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(composingEvent, 'isComposing', { value: true });
    input.dispatchEvent(composingEvent);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [422, 'MODERATION_BLOCKED', /内容安全审核未通过/],
    [429, 'RATE_LIMITED', /请求频率超限/],
    [403, 'FORBIDDEN', /访问权限不足/],
    [400, 'BAD_REQUEST', /请求内容无效/],
  ])(
    'does NOT swallow HTTP %i (%s) into offline fallback and preserves user draft',
    async (status, code, expectedAlert) => {
      const user = userEvent.setup();
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          new Response(
            JSON.stringify({ ok: false, error: { code, message: 'blocked', retryable: false } }),
            { status, headers: { 'Content-Type': 'application/json' } },
          ),
        ),
      );

      render(<MemoryRouter><HealthChatPage /></MemoryRouter>);
      const input = screen.getByPlaceholderText('请输入您的健康问题...');
      await user.type(input, '保留草稿测试内容');
      await user.click(screen.getByRole('button', { name: '发送健康问题' }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(expectedAlert);
      });
      expect(screen.queryByText(/【离线规则资料】/)).not.toBeInTheDocument();
      expect(input).toHaveValue('保留草稿测试内容');
    },
  );

  it('supports AbortController cancellation while preserving draft', async () => {
    const user = userEvent.setup();
    let capturedSignal: AbortSignal | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: RequestInfo | URL, init?: RequestInit) => {
        capturedSignal = init?.signal ?? undefined;
        return new Promise<Response>((_resolve, reject) => {
          capturedSignal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      }),
    );

    render(<MemoryRouter><HealthChatPage /></MemoryRouter>);
    const input = screen.getByPlaceholderText('请输入您的健康问题...');
    await user.type(input, '正在取消的提问');
    await user.click(screen.getByRole('button', { name: '发送健康问题' }));

    const cancelBtn = await screen.findByRole('button', { name: '取消本次请求' });
    await user.click(cancelBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/已取消本次请求/);
    });
    expect(capturedSignal?.aborted).toBe(true);
    expect(input).toHaveValue('正在取消的提问');
  });
});
