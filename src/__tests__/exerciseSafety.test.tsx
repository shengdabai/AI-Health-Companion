import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { generateSafeExercisePlan } from '@/lib/exercisePlanGenerator';
import HealthExercisePage from '@/pages/HealthExercisePage';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('exercise injury safety and duration arithmetic', () => {
  it('excludes squats, lunges, and jogging when 膝盖疼痛 is selected', () => {
    const plan = generateSafeExercisePlan({
      fitnessLevel: 'beginner',
      timeAvailable: 30,
      exerciseFrequency: 3,
      goals: ['general_fitness'],
      preferredTypes: ['strength', 'cardio'],
      equipment: [],
      injuries: ['膝盖疼痛'],
      preferredTime: 'morning',
    });

    const allNames = plan.workoutSchedule.weeklyPlan.flatMap(day =>
      day.exercises.map(ex => ex.name),
    );
    expect(allNames.length).toBeGreaterThan(0);
    for (const name of allNames) {
      expect(name).not.toMatch(/深蹲|箭步蹲|慢跑|跳跃/);
    }
  });

  it('excludes pushups and planks when 肩膀疼痛 or 手腕疼痛 is selected', () => {
    for (const injury of ['肩膀疼痛', '手腕疼痛']) {
      const plan = generateSafeExercisePlan({
        fitnessLevel: 'intermediate',
        timeAvailable: 45,
        exerciseFrequency: 4,
        goals: ['strength'],
        preferredTypes: ['strength'],
        equipment: [],
        injuries: [injury],
        preferredTime: 'evening',
      });
      const allNames = plan.workoutSchedule.weeklyPlan.flatMap(day =>
        day.exercises.map(ex => ex.name),
      );
      expect(allNames.length).toBeGreaterThan(0);
      for (const name of allNames) {
        expect(name).not.toMatch(/俯卧撑|平板支撑/);
      }
    }
  });

  it('excludes pushups, planks, and high-impact jogging when 颈部疼痛 is selected', () => {
    const plan = generateSafeExercisePlan({
      fitnessLevel: 'intermediate',
      timeAvailable: 45,
      exerciseFrequency: 3,
      goals: ['general_fitness'],
      preferredTypes: ['strength', 'cardio'],
      equipment: [],
      injuries: ['颈部疼痛'],
      preferredTime: 'morning',
    });
    const allNames = plan.workoutSchedule.weeklyPlan.flatMap(day =>
      day.exercises.map(ex => ex.name),
    );
    expect(allNames.length).toBeGreaterThan(0);
    for (const name of allNames) {
      expect(name).not.toMatch(/俯卧撑|平板支撑|慢跑/);
    }
  });

  it('excludes lumbar-loading moves when 腰部疼痛 is selected and stays non-empty under combined injuries', () => {
    const plan = generateSafeExercisePlan({
      fitnessLevel: 'beginner',
      timeAvailable: 30,
      exerciseFrequency: 3,
      goals: ['flexibility'],
      preferredTypes: ['strength', 'cardio', 'yoga'],
      equipment: [],
      injuries: ['膝盖疼痛', '腰部疼痛', '肩膀疼痛', '手腕疼痛', '脚踝扭伤', '颈部疼痛'],
      preferredTime: 'afternoon',
    });

    const allNames = plan.workoutSchedule.weeklyPlan.flatMap(day =>
      day.exercises.map(ex => ex.name),
    );
    expect(allNames.length).toBeGreaterThan(0);
    for (const name of allNames) {
      expect(name).not.toMatch(/深蹲|箭步蹲|慢跑|俯卧撑|平板支撑|硬拉|快走/);
    }
  });

  it('computes totalDuration as the exact sum of session durations rather than hardcoded 315', () => {
    const plan = generateSafeExercisePlan({
      fitnessLevel: 'beginner',
      timeAvailable: 30,
      exerciseFrequency: 3,
      goals: ['general_fitness'],
      preferredTypes: ['cardio'],
      equipment: [],
      injuries: [],
      preferredTime: 'morning',
    });

    let expectedWeekly = 0;
    for (const day of plan.workoutSchedule.weeklyPlan) {
      const expectedDay =
        day.warmUp.reduce((sum, e) => sum + e.duration, 0) +
        day.exercises.reduce((sum, e) => sum + e.duration, 0) +
        day.coolDown.reduce((sum, e) => sum + e.duration, 0);
      expect(day.totalDuration).toBe(expectedDay);
      expectedWeekly += expectedDay;
    }

    expect(plan.workoutSchedule.totalDuration).toBe(expectedWeekly);
    expect(plan.workoutSchedule.totalDuration).toBe(90);
    expect(plan.workoutSchedule.totalDuration).not.toBe(315);
  });

  it('renders pre-exercise safety notice, injury-adapted plan, and wires .md/.ics exports', async () => {
    vi.useFakeTimers();
    const createUrl = vi.fn(() => 'blob:mock-url');
    const revokeUrl = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: createUrl, revokeObjectURL: revokeUrl }));
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    render(<MemoryRouter><HealthExercisePage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('运动经验描述 *'), { target: { value: '偶尔散步' } });
    fireEvent.change(screen.getByLabelText('目前的运动状况 *'), { target: { value: '每周一次' } });
    fireEvent.click(screen.getByRole('button', { name: '下一步' }));

    fireEvent.click(screen.getByRole('button', { name: /减脂瘦身/ }));
    fireEvent.click(screen.getByRole('button', { name: /力量训练/ }));
    fireEvent.click(screen.getByRole('button', { name: '下一步' }));

    expect(screen.getByText(/运动前医疗安全提示/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '膝盖疼痛' }));
    fireEvent.click(screen.getByRole('button', { name: /生成运动计划/ }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(screen.getByText(/已为您规避「膝盖疼痛」/)).toBeInTheDocument();
    expect(screen.queryByText('徒手深蹲')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /下载运动计划/ }));
    fireEvent.click(screen.getByRole('button', { name: /添加到日历/ }));
    expect(createUrl).toHaveBeenCalledTimes(2);
    expect(revokeUrl).toHaveBeenCalledTimes(2);
    expect(clickSpy).toHaveBeenCalledTimes(2);
  });
});
