import { describe, expect, it } from 'vitest';

import { diffInDays, formatDate, parseDate } from './date';

describe('parseDate', () => {
  it('按本地时区构造日期，不受 UTC 解析影响', () => {
    const date = parseDate('2026-10-01');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(9);
    expect(date.getDate()).toBe(1);
    expect(date.getHours()).toBe(0);
  });

  it('空值和非日期返回 null', () => {
    expect(parseDate('')).toBeNull();
    expect(parseDate(null)).toBeNull();
    expect(parseDate('abc')).toBeNull();
    expect(parseDate('2026-10')).toBeNull();
  });
});

describe('formatDate', () => {
  it('补零输出 YYYY-MM-DD', () => {
    expect(formatDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(formatDate(new Date(2026, 11, 31))).toBe('2026-12-31');
  });

  it('空值返回空字符串', () => {
    expect(formatDate(null)).toBe('');
  });

  it('与 parseDate 互为逆运算', () => {
    expect(formatDate(parseDate('2026-10-01'))).toBe('2026-10-01');
  });
});

describe('diffInDays', () => {
  const base = new Date(2026, 9, 1, 8, 30); // 2026-10-01 08:30 本地时间

  it('今天为 0', () => {
    expect(diffInDays('2026-10-01', base)).toBe(0);
  });

  it('明天为 1，即使基准时间是深夜', () => {
    expect(diffInDays('2026-10-02', base)).toBe(1);
    expect(diffInDays('2026-10-02', new Date(2026, 9, 1, 23, 59))).toBe(1);
  });

  it('已过期为负数', () => {
    expect(diffInDays('2026-09-30', base)).toBe(-1);
    expect(diffInDays('2026-09-25', base)).toBe(-6);
  });

  it('接受 Date 对象', () => {
    expect(diffInDays(new Date(2026, 9, 8), base)).toBe(7);
  });

  it('空目标返回 null', () => {
    expect(diffInDays('', base)).toBeNull();
  });
});

describe('日期边界', () => {
  it('跨月倒计时按日历天计算', () => {
    expect(diffInDays('2026-11-01', new Date(2026, 9, 31, 22, 0))).toBe(1);
  });

  it('闰年 2 月 29 日可解析', () => {
    expect(formatDate(parseDate('2028-02-29'))).toBe('2028-02-29');
  });

  it('日期溢出时按 Date 规则归一化，不抛异常', () => {
    // 表单里的日期来自 date input，正常不会溢出；这里只保证不会崩
    expect(() => parseDate('2026-13-40')).not.toThrow();
    expect(typeof formatDate(parseDate('2026-13-40'))).toBe('string');
  });

  it('同一年内的日期换算稳定', () => {
    const start = new Date(2026, 0, 1);
    expect(diffInDays('2026-12-31', start)).toBe(364);
  });
});
