import { describe, expect, it } from 'vitest';

import {
  STATUS_OPTIONS,
  TYPE_OPTIONS,
  formValuesToPayload,
  taskToFormValues,
} from './useTaskForm';

describe('taskToFormValues', () => {
  it('空任务给出可用的初值', () => {
    expect(taskToFormValues(null)).toEqual({
      title: '',
      type: 'daily',
      status: 'pending',
      template_id: null,
      deadline: '',
      description: '',
      is_starred: false,
    });
  });

  it('后端任务转换成表单值', () => {
    const values = taskToFormValues({
      title: '原神 6.0 前瞻',
      type: 'longterm',
      status: 'done',
      template_id: 12,
      deadline: '2026-12-01',
      description: '看直播',
      is_starred: 1,
    });
    expect(values).toEqual({
      title: '原神 6.0 前瞻',
      type: 'longterm',
      status: 'done',
      template_id: 12,
      deadline: '2026-12-01',
      description: '看直播',
      is_starred: true,
    });
  });
});

describe('formValuesToPayload', () => {
  const base = {
    title: '  写周报  ',
    type: 'daily',
    status: 'pending',
    template_id: null,
    deadline: '',
    description: '  ',
    is_starred: false,
  };

  it('每日任务不提交截止日期，空白描述转 null', () => {
    expect(formValuesToPayload({ ...base, deadline: '2026-12-01' })).toEqual({
      title: '写周报',
      type: 'daily',
      status: 'pending',
      deadline: null,
      description: null,
      is_starred: false,
    });
  });

  it('长期任务保留截止日期', () => {
    const payload = formValuesToPayload({
      ...base,
      type: 'longterm',
      deadline: '2026-12-01',
    });
    expect(payload.deadline).toBe('2026-12-01');
  });

  it('活动派生任务即使类型是 daily 也要保留截止日期', () => {
    const payload = formValuesToPayload({
      ...base,
      template_id: 5,
      deadline: '2026-11-12',
    });
    expect(payload.deadline).toBe('2026-11-12');
  });

  it('长期任务没填日期时提交 null', () => {
    const payload = formValuesToPayload({ ...base, type: 'longterm', deadline: '' });
    expect(payload.deadline).toBeNull();
  });
});

describe('选项常量', () => {
  it('类型与状态选项与后端枚举一致', () => {
    expect(TYPE_OPTIONS.map(option => option.value)).toEqual(['daily', 'longterm']);
    expect(STATUS_OPTIONS.map(option => option.value)).toEqual(['pending', 'done', 'archived']);
  });
});

describe('formValuesToPayload 其余字段', () => {
  const base = {
    title: '任务',
    type: 'daily',
    status: 'archived',
    template_id: 3,
    deadline: '2026-11-12',
    description: '说明',
    is_starred: true,
  };

  it('状态与星标原样提交', () => {
    const payload = formValuesToPayload(base);
    expect(payload.status).toBe('archived');
    expect(payload.is_starred).toBe(true);
    expect(payload.description).toBe('说明');
  });

  it('标题两侧空白会被去掉', () => {
    expect(formValuesToPayload({ ...base, title: '  前后有空格  ' }).title).toBe('前后有空格');
  });

  it('不把 template_id 提交给后端（由后端从任务本身判断）', () => {
    expect(formValuesToPayload(base)).not.toHaveProperty('template_id');
  });
});

describe('taskToFormValues 兼容缺失字段', () => {
  it('undefined 字段回退到默认值', () => {
    const values = taskToFormValues({ title: '只有标题' });
    expect(values.type).toBe('daily');
    expect(values.status).toBe('pending');
    expect(values.deadline).toBe('');
    expect(values.template_id).toBeNull();
    expect(values.is_starred).toBe(false);
  });
});
