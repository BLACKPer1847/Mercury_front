/*
 * 活动日历纯函数：模板筛选、按游戏分组、日期覆盖、标记计数与区间事件转换。
 * 模板日期来自后端 DATE 字段（YYYY-MM-DD），全部按本地日历日处理，避免时区偏移。
 */
import { formatDate, parseDate } from './date';

export const CALENDAR_LAST_GAME_KEY = 'mercury_calendar_last_game';

export function isValidCalendarTemplate(template) {
  if (!template || !template.start_date || !template.end_date) return false;
  const start = parseDate(template.start_date);
  const end = parseDate(template.end_date);
  if (!start || !end) return false;
  return formatDate(start) <= formatDate(end);
}

export function getCalendarTemplates(items = []) {
  return items.filter(isValidCalendarTemplate);
}

// 游戏顺序沿用后端模板接口的排序（MySQL 上为拼音顺序），只去重，不再重排。
export function getCalendarGames(templates = []) {
  const games = [];
  const seen = new Set();
  templates.forEach((template) => {
    const game = template.game_name || '未分类';
    if (!seen.has(game)) {
      seen.add(game);
      games.push(game);
    }
  });
  return games;
}

// 当天覆盖的活动：start_date <= 所选日 <= end_date，按开始日期升序、名称兜底。
export function getTemplatesCoveringDate(templates = [], dateStr) {
  if (!dateStr) return [];
  return templates
    .filter((template) => (
      isValidCalendarTemplate(template)
      && template.start_date <= dateStr
      && dateStr <= template.end_date
    ))
    .sort((a, b) => (
      a.start_date.localeCompare(b.start_date)
      || String(a.title || '').localeCompare(String(b.title || ''), 'zh-CN')
      || a.id - b.id
    ));
}

// 每个日期被多少个模板覆盖，用于月历上的圆点/数量标记。
export function buildMarkerCounts(templates = []) {
  const counts = {};
  templates.forEach((template) => {
    if (!isValidCalendarTemplate(template)) return;
    const end = parseDate(template.end_date);
    let current = parseDate(template.start_date);
    while (current && end && current <= end) {
      const key = formatDate(current);
      counts[key] = (counts[key] || 0) + 1;
      current = new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1);
    }
  });
  return counts;
}

// react-big-calendar 的 end 是排他的，所以区间结束日要加一天。
export function toCalendarEvent(template) {
  if (!isValidCalendarTemplate(template)) return null;
  const start = parseDate(template.start_date);
  const end = parseDate(template.end_date);
  if (!start || !end) return null;
  return {
    id: template.id,
    title: template.title,
    start,
    end: new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1),
    allDay: true,
    template,
  };
}

export function startOfMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function moveSelectedDateToMonth(selectedDateStr, targetMonthDate) {
  const selected = parseDate(selectedDateStr);
  const day = selected ? selected.getDate() : 1;
  const year = targetMonthDate.getFullYear();
  const month = targetMonthDate.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  return formatDate(new Date(year, month, Math.min(day, lastDay)));
}
