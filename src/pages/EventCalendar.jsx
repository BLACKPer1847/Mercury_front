import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import { Calendar, dateFnsLocalizer, Navigate } from 'react-big-calendar';
import { format, getDay, parse, startOfWeek } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import 'react-big-calendar/lib/css/react-big-calendar.css';

import { templateApi } from '../api/client';
import { formatDate, parseDate } from '../utils/date';
import {
  CALENDAR_LAST_GAME_KEY,
  buildMarkerCounts,
  getCalendarGames,
  getCalendarTemplates,
  getTemplatesCoveringDate,
  moveSelectedDateToMonth,
  startOfMonth,
  toCalendarEvent,
} from '../utils/calendar';
import styles from './EventCalendar.module.css';

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: (date) => startOfWeek(date, { weekStartsOn: 1 }),
  getDay,
  locales: { 'zh-CN': zhCN },
});

const VIEWS = ['month'];
const FORMATS = {
  dateFormat: 'd',
  monthHeaderFormat: 'yyyy年M月',
  weekdayFormat: 'EEE',
  dayHeaderFormat: 'M月d日 EEE',
};
const MESSAGES = {
  previous: '上一月',
  next: '下一月',
  today: '今天',
  month: '月',
  noEventsInRange: '这一天没有活动',
  showMore: (total) => `还有 ${total} 个活动`,
};
const getDrilldownView = () => null;
const eventPropGetter = () => ({ className: styles.rangeEvent });

function CalendarToolbar({ date, onNavigate }) {
  return (
    <div className={styles.toolbar}>
      <div className={styles.toolbarTitle}>{format(date, 'yyyy年M月')}</div>
      <div className={styles.toolbarButtons}>
        <Button size="sm" variant="outline-secondary" onClick={() => onNavigate(Navigate.PREVIOUS)}>上一月</Button>
        <Button size="sm" variant="outline-secondary" onClick={() => onNavigate(Navigate.TODAY)}>今天</Button>
        <Button size="sm" variant="outline-secondary" onClick={() => onNavigate(Navigate.NEXT)}>下一月</Button>
      </div>
    </div>
  );
}

function CalendarDateHeader({ label, date, onDrillDown, markerCount }) {
  const handleClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (onDrillDown) onDrillDown(event);
  };
  return (
    <div className={styles.dateHeader}>
      <button type="button" className={styles.dateButton} onClick={handleClick} aria-label={format(date, 'yyyy年M月d日')}>
        {label}
      </button>
      {markerCount > 0 && (
        <span
          className={`${styles.marker} ${markerCount === 1 ? styles.markerDot : styles.markerCount}`}
          title={`当天覆盖 ${markerCount} 个活动`}
        >
          {markerCount > 1 ? markerCount : ''}
        </span>
      )}
    </div>
  );
}

function formatRange(template) {
  return `${template.start_date} ~ ${template.end_date}`;
}

function EventCalendar({ onClaimTemplate }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedGame, setSelectedGame] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => formatDate(new Date()));
  const [viewDate, setViewDate] = useState(() => startOfMonth(new Date()));
  const [claimingId, setClaimingId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const allItems = [];
        let page = 1;
        let pages = 1;
        do {
          // eslint-disable-next-line no-await-in-loop
          const data = await templateApi.getAll({ page, limit: 100 });
          allItems.push(...(data.items || []));
          pages = data.pages || 1;
          page += 1;
        } while (page <= pages);
        if (cancelled) return;
        const games = getCalendarGames(getCalendarTemplates(allItems));
        const saved = localStorage.getItem(CALENDAR_LAST_GAME_KEY);
        if (saved && !games.includes(saved)) localStorage.removeItem(CALENDAR_LAST_GAME_KEY);
        setItems(allItems);
        setSelectedGame((prev) => {
          if (prev && games.includes(prev)) return prev;
          return saved && games.includes(saved) ? saved : '';
        });
      } catch (err) {
        if (!cancelled) setError(err?.message || '加载活动日历失败');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const calendarTemplates = useMemo(() => getCalendarTemplates(items), [items]);
  const games = useMemo(() => getCalendarGames(calendarTemplates), [calendarTemplates]);
  const gameTemplates = useMemo(() => (
    calendarTemplates.filter((template) => (template.game_name || '未分类') === selectedGame)
  ), [calendarTemplates, selectedGame]);
  const selectedTemplate = useMemo(() => (
    gameTemplates.find((template) => template.id === selectedTemplateId) || null
  ), [gameTemplates, selectedTemplateId]);
  const selectedEvents = useMemo(() => {
    const event = selectedTemplate ? toCalendarEvent(selectedTemplate) : null;
    return event ? [event] : [];
  }, [selectedTemplate]);
  const templatesOnSelectedDay = useMemo(
    () => getTemplatesCoveringDate(gameTemplates, selectedDate),
    [gameTemplates, selectedDate],
  );
  const markerCounts = useMemo(() => buildMarkerCounts(gameTemplates), [gameTemplates]);

  const components = useMemo(() => ({
    toolbar: CalendarToolbar,
    month: {
      dateHeader: (props) => (
        <CalendarDateHeader
          {...props}
          markerCount={markerCounts[formatDate(props.date)] || 0}
        />
      ),
    },
    event: () => null,
  }), [markerCounts]);

  const dayPropGetter = useCallback((date) => {
    const key = formatDate(date);
    const classes = [];
    if (selectedTemplate && key >= selectedTemplate.start_date && key <= selectedTemplate.end_date) {
      classes.push(styles.coveredDay);
    }
    if (key === selectedDate) classes.push(styles.selectedDay);
    return classes.length ? { className: classes.join(' ') } : {};
  }, [selectedTemplate, selectedDate]);

  const handleDateSelect = useCallback((date) => {
    if (!date) return;
    const key = formatDate(date);
    setSelectedDate(key);
    setViewDate((prev) => (
      formatDate(prev).slice(0, 7) === key.slice(0, 7) ? prev : startOfMonth(date)
    ));
  }, []);

  const handleSelectTemplate = (template) => {
    if (!template) return;
    if (selectedTemplateId === template.id) {
      setSelectedTemplateId(null);
      return;
    }
    setSelectedTemplateId(template.id);
    setSelectedDate(template.start_date);
    const start = parseDate(template.start_date);
    if (start) setViewDate(startOfMonth(start));
  };

  const handleGameChange = (event) => {
    const nextGame = event.target.value;
    setSelectedGame(nextGame);
    setSelectedTemplateId(null);
    setSelectedDate(formatDate(new Date()));
    setViewDate(startOfMonth(new Date()));
    setError('');
    if (nextGame) localStorage.setItem(CALENDAR_LAST_GAME_KEY, nextGame);
    else localStorage.removeItem(CALENDAR_LAST_GAME_KEY);
  };

  const handleNavigate = useCallback((newDate, view, action) => {
    if (action === Navigate.TODAY) {
      const today = new Date();
      setViewDate(startOfMonth(today));
      setSelectedDate(formatDate(today));
      return;
    }
    setViewDate(startOfMonth(newDate));
    setSelectedDate((prev) => moveSelectedDateToMonth(prev, newDate));
  }, []);

  const handleClaim = async (template) => {
    if (claimingId !== null || template.claimed) return;
    setError('');
    setClaimingId(template.id);
    try {
      if (onClaimTemplate) await onClaimTemplate(template.id);
      else await templateApi.claim(template.id);
      setItems((prev) => (
        prev.map((item) => (item.id === template.id ? { ...item, claimed: true } : item))
      ));
    } catch (err) {
      setError(err?.message || '添加待办失败');
    } finally {
      setClaimingId(null);
    }
  };

  const handleSelectEvent = (event) => {
    if (event?.template) handleSelectTemplate(event.template);
  };

  return (
    <div className={styles.eventCalendar}>
      <div className={styles.header}>
        <div className={styles.headerInfo}>
          <div className={styles.title}>活动日历</div>
          <div className={styles.subtitle}>选择游戏查看活动区间</div>
        </div>
        <Form.Select
          size="sm"
          aria-label="选择游戏日历"
          className={styles.gameSelect}
          value={selectedGame}
          onChange={handleGameChange}
          disabled={loading}
        >
          <option value="">请选择游戏</option>
          {games.map((game) => (
            <option key={game} value={game}>{game}</option>
          ))}
        </Form.Select>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')} className={styles.error}>
          {error}
        </Alert>
      )}

      {loading ? (
        <div className={styles.loading}>
          <Spinner animation="border" size="sm" />
          <span>加载中...</span>
        </div>
      ) : !selectedGame ? (
        <div className={styles.empty}>
          {games.length === 0 ? '暂无可显示的已发布活动模板' : '请选择游戏开始查看活动日历'}
        </div>
      ) : (
        <>
          <div className={styles.calendarWrapper}>
            <Calendar
              localizer={localizer}
              culture="zh-CN"
              views={VIEWS}
              view="month"
              date={viewDate}
              events={selectedEvents}
              selectable
              formats={FORMATS}
              messages={MESSAGES}
              components={components}
              dayPropGetter={dayPropGetter}
              eventPropGetter={eventPropGetter}
              getDrilldownView={getDrilldownView}
              onNavigate={handleNavigate}
              onDrillDown={handleDateSelect}
              onSelectSlot={(slotInfo) => handleDateSelect(slotInfo.start)}
              onSelectEvent={handleSelectEvent}
            />
          </div>

          <div className={styles.listHeader}>
            <span>{selectedDate.replaceAll('-', '/')} 覆盖的活动</span>
            <span className={styles.listCount}>{templatesOnSelectedDay.length} 个</span>
          </div>
          <div className={styles.activityList}>
            {templatesOnSelectedDay.length === 0 ? (
              <div className={styles.listEmpty}>这一天没有活动</div>
            ) : templatesOnSelectedDay.map((template) => {
              const selected = selectedTemplateId === template.id;
              return (
                <div
                  key={template.id}
                  className={`${styles.item} ${selected ? styles.itemSelected : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelectTemplate(template)}
                  onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) return;
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      handleSelectTemplate(template);
                    }
                  }}
                >
                  <div className={styles.itemMain}>
                    <span
                      className={styles.itemTitle}
                      title={template.title}
                    >
                      {template.title}
                    </span>
                    <span className={styles.itemMeta}>{formatRange(template)}</span>
                  </div>
                  <Button
                    size="sm"
                    variant={template.claimed ? 'secondary' : 'primary'}
                    disabled={template.claimed || claimingId !== null}
                    onClick={(event) => {
                      event.stopPropagation();
                      handleClaim(template);
                    }}
                  >
                    {template.claimed ? '已接取' : claimingId === template.id ? '添加中...' : '添加为待办'}
                  </Button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default EventCalendar;
