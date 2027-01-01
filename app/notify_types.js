'use strict';

/**
 * 通知类型目录 & 归一化工具
 *
 * 为什么单独抽一个模块：
 *   - 个人消息通知设置（user.notify.types）与系统级通知（settings.notify.types）共用同一套类型清单；
 *   - auth_manager 持久化时需要把"缺省字段"补齐（默认全开），server.js 发送时需要按类型过滤；
 *   - 新类型只需在 NOTIFY_TYPES 里加一行，前后端 & 默认值自动同步。
 */

const NOTIFY_TYPES = [
  // ---- 任务成功 ----
  { key: 'task_sign_success', label: '登录打卡成功', group: '任务成功' },
  { key: 'task_ai_chat_success', label: 'AI 对话任务成功', group: '任务成功' },
  { key: 'task_hang_success', label: '挂机 1 小时任务成功', group: '任务成功' },
  // ---- 任务失败与异常 ----
  { key: 'task_sign_fail', label: '登录打卡失败 / 未确认', group: '任务失败' },
  { key: 'task_ai_chat_fail', label: 'AI 对话任务失败', group: '任务失败' },
  { key: 'task_hang_fail', label: '挂机任务异常', group: '任务失败' },
  { key: 'scheduler_error', label: '定时任务执行链路异常', group: '任务失败' },
  // ---- 保活与登录 ----
  { key: 'keepalive_fail', label: '天翼云保活中断 / 异常', group: '保活与登录' },
  { key: 'ydpc_keepalive_fail', label: '移动爱家保活失效（运行中→已关机）', group: '保活与登录' },
  { key: 'ydpc_keepalive_verify_fail', label: '移动爱家保活效果核验未通过', group: '保活与登录' },
  { key: 'ecloud_sms_verify', label: '移动公众需要短信验证', group: '保活与登录' },
  { key: 'session_expired', label: '天翼云账号凭据失效', group: '保活与登录' },
  // ---- 积分与汇报 ----
  { key: 'redeem_success', label: '积分兑换成功', group: '积分与汇报' },
  { key: 'redeem_fail', label: '积分兑换失败 / 触发风控', group: '积分与汇报' },
  { key: 'daily_summary', label: '每日定时汇总汇报', group: '积分与汇报' },
  // ---- 其他 ----
  { key: 'power_event', label: '云电脑电源控制生效', group: '其他' },
  { key: 'notify_config', label: '通知配置保存成功', group: '其他' }
];

const NOTIFY_TYPE_KEYS = NOTIFY_TYPES.map(t => t.key);
const DEFAULT_DAILY_SUMMARY_TIME = '23:00';

function getDefaultNotifyTypes() {
  const out = {};
  for (const k of NOTIFY_TYPE_KEYS) out[k] = true;
  return out;
}

/**
 * 补齐并归一化通知类型开关：缺省（含旧配置里没有 types 字段）一律视为开启。
 * 只接受布尔语义（truthy/falsy），并保留目录之外的未知键为 true 以外的原值 —— 无未知键时输出严格按目录。
 */
function normalizeNotifyTypes(input) {
  const out = getDefaultNotifyTypes();
  if (!input || typeof input !== 'object') return out;
  for (const k of NOTIFY_TYPE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(input, k)) out[k] = !!input[k];
  }
  return out;
}

/**
 * 归一化每日汇总时间：支持逗号分隔的多个 HH:MM（如 "09:00,23:00"），非法项丢弃；
 * 全部非法或为空时回退默认值 '23:00'。
 */
function normalizeDailySummaryTime(raw) {
  const text = String(raw == null ? '' : raw).trim();
  if (!text) return DEFAULT_DAILY_SUMMARY_TIME;
  const valid = [];
  for (const part of text.split(/[,，\s]+/)) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(part.trim());
    if (!m) continue;
    const h = parseInt(m[1], 10);
    const mi = parseInt(m[2], 10);
    if (h < 0 || h > 23 || mi < 0 || mi > 59) continue;
    const norm = `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
    if (!valid.includes(norm)) valid.push(norm);
  }
  return valid.length ? valid.join(',') : DEFAULT_DAILY_SUMMARY_TIME;
}

/** 该通知类型在给定 notify 配置下是否开启（未配置 types 视为全开） */
function isNotifyTypeEnabled(notify, type) {
  if (!type) return true;
  if (!notify || !notify.types) return true;
  return notify.types[type] !== false;
}

module.exports = {
  NOTIFY_TYPES,
  NOTIFY_TYPE_KEYS,
  DEFAULT_DAILY_SUMMARY_TIME,
  getDefaultNotifyTypes,
  normalizeNotifyTypes,
  normalizeDailySummaryTime,
  isNotifyTypeEnabled
};
