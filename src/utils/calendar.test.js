import { describe, expect, it } from 'vitest';

import {
  buildMarkerCounts,
  getCalendarGames,
  getCalendarTemplates,
  getTemplatesCoveringDate,
  isValidCalendarTemplate,
  moveSelectedDateToMonth,
  startOfMonth,
  toCalendarEvent,
} from './calendar';

function makeTemplate(overrides = {}) {
  return {
    id: 1,
    game_name: '鸣潮',
    title: '活动A',
    start_date: '2026-12-01',
    end_date: '2026-12-10',
    ...overrides,
  };
}

describe('isValidCalendarTemplate', () => {
  it('要求开始、结束日期都存在且开始不晚于结束', () => {
    expect(isValidCalendarTemplate(makeTemplate())).toBe(true);
    expect(isValidCalendarTemplate(makeTemplate({ start_date: null }))).toBe(false);
    expect(isValidCalendarTemplate(makeTemplate({ end_date: '' }))).toBe(false);
    expect(isValidCalendarTemplate(makeTemplate({ start_date: '2026-12-11', end_date: '2026-12-10' }))).toBe(false);
    expect(isValidCalendarTemplate(makeTemplate({ start_date: '2026-12-10', end_date: '2026-12-10' }))).toBe(true);
    expect(isValidCalendarTemplate(makeTemplate({ start_date: 'bad', end_date: '2026-12-10' }))).toBe(false);
  });

  it('getCalendarTemplates 只保留日期完整的模板', () => {
    const items = [
      makeTemplate({ id: 1 }),
      makeTemplate({ id: 2, start_date: null }),
      makeTemplate({ id: 3, end_date: null }),
    ];
    expect(getCalendarTemplates(items).map((item) => item.id)).toEqual([1]);
  });
});

describe('getCalendarGames', () => {
  it('保持模板顺序并去重', () => {
    const templates = [
      makeTemplate({ id: 1, game_name: '鸣潮' }),
      makeTemplate({ id: 2, game_name: '原神' }),
      makeTemplate({ id: 3, game_name: '鸣潮' }),
      makeTemplate({ id: 4, game_name: '崩坏：星穹铁道' }),
    ];
    expect(getCalendarGames(templates)).toEqual(['鸣潮', '原神', '崩坏：星穹铁道']);
  });

  it('没有游戏名时归为未分类', () => {
    expect(getCalendarGames([makeTemplate({ game_name: '' })])).toEqual(['未分类']);
  });
});

describe('getTemplatesCoveringDate', () => {
  const templates = [
    makeTemplate({ id: 2, title: 'B活动', start_date: '2026-12-01', end_date: '2026-12-05' }),
    makeTemplate({ id: 1, title: 'A活动', start_date: '2026-12-01', end_date: '2026-12-05' }),
    makeTemplate({ id: 3, title: '晚一点', start_date: '2026-12-03', end_date: '2026-12-10' }),
    makeTemplate({ id: 4, title: '不覆盖', start_date: '2026-12-06', end_date: '2026-12-09' }),
    makeTemplate({ id: 5, title: '日期不完整', start_date: null, end_date: '2026-12-09' }),
  ];

  it('包含边界日期，只返回当天覆盖的活动', () => {
    expect(getTemplatesCoveringDate(templates, '2026-12-05').map((item) => item.id)).toEqual([1, 2, 3]);
    expect(getTemplatesCoveringDate(templates, '2026-12-01').map((item) => item.id)).toEqual([1, 2]);
    expect(getTemplatesCoveringDate(templates, '2026-12-10').map((item) => item.id)).toEqual([3]);
    expect(getTemplatesCoveringDate(templates, '2026-12-11')).toEqual([]);
  });

  it('开始日期升序，开始日期相同按名称排序', () => {
    const result = getTemplatesCoveringDate(templates, '2026-12-04');
    expect(result.map((item) => item.title)).toEqual(['A活动', 'B活动', '晚一点']);
  });

  it('空日期返回空列表', () => {
    expect(getTemplatesCoveringDate(templates, '')).toEqual([]);
  });
});

describe('buildMarkerCounts', () => {
  it('跨月统计每天覆盖的模板数量', () => {
    const counts = buildMarkerCounts([
      makeTemplate({ id: 1, start_date: '2026-01-30', end_date: '2026-02-02' }),
      makeTemplate({ id: 2, start_date: '2026-02-01', end_date: '2026-02-01' }),
    ]);
    expect(counts['2026-01-30']).toBe(1);
    expect(counts['2026-01-31']).toBe(1);
    expect(counts['2026-02-01']).toBe(2);
    expect(counts['2026-02-02']).toBe(1);
    expect(counts['2026-02-03']).toBeUndefined();
  });

  it('日期不完整的模板不计入标记', () => {
    const counts = buildMarkerCounts([makeTemplate({ start_date: null })]);
    expect(counts).toEqual({});
  });
});

describe('toCalendarEvent', () => {
  it('生成排他结束日的全天事件', () => {
    const event = toCalendarEvent(makeTemplate({ start_date: '2026-12-01', end_date: '2026-12-10' }));
    expect(event.title).toBe('活动A');
    expect(event.start.getFullYear()).toBe(2026);
    expect(event.start.getMonth()).toBe(11);
    expect(event.start.getDate()).toBe(1);
    expect(event.end.getFullYear()).toBe(2026);
    expect(event.end.getMonth()).toBe(11);
    expect(event.end.getDate()).toBe(11);
    expect(event.allDay).toBe(true);
    expect(event.template.start_date).toBe('2026-12-01');
  });

  it('日期不完整返回 null', () => {
    expect(toCalendarEvent(makeTemplate({ end_date: null }))).toBeNull();
  });
});

describe('日历月份切换', () => {
  it('startOfMonth 返回本地月份第一天', () => {
    const result = startOfMonth(new Date(2026, 11, 19, 15, 30));
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(11);
    expect(result.getDate()).toBe(1);
  });

  it('切换月份时尽量保持同日，月末对齐', () => {
    expect(moveSelectedDateToMonth('2026-12-19', new Date(2027, 0, 1))).toBe('2027-01-19');
    expect(moveSelectedDateToMonth('2026-12-31', new Date(2027, 1, 1))).toBe('2027-02-28');
    expect(moveSelectedDateToMonth('2026-12-31', new Date(2027, 0, 1))).toBe('2027-01-31');
  });
});
