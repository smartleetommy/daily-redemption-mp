<template>
  <view class="container" :class="'theme-' + theme">
    <!-- Custom Navigation -->
    <view class="nav-bar" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="nav-content">
        <text class="nav-title">每日救赎</text>
        <view class="theme-btn" @tap="onToggleTheme">
          <text>{{ theme === 'dark' ? '☀️' : '🌙' }}</text>
        </view>
      </view>
    </view>

    <!-- Header -->
    <view class="header" :style="{ marginTop: statusBarHeight + 88 + 'px' }">
      <text class="title">每 日 救 赎</text>
      <text class="subtitle">自律即自由，每一天都是新的开始</text>
      <view class="date-tag">
        <text>{{ dateText }}</text>
      </view>
    </view>

    <!-- Stats -->
    <view class="stats-bar">
      <view class="stat-item">
        <text class="stat-num">{{ stats.total }}</text>
        <text class="stat-label">打卡项目</text>
      </view>
      <view class="stat-item">
        <text class="stat-num">{{ stats.done }}</text>
        <text class="stat-label">今日已完成</text>
      </view>
      <view class="stat-item">
        <text class="stat-num">{{ stats.maxStreak }}</text>
        <text class="stat-label">最长连续</text>
      </view>
    </view>

    <!-- Toolbar -->
    <view class="toolbar">
      <view class="btn-primary" @tap="goAdd">
        <text class="btn-text">＋ 新增打卡</text>
      </view>
    </view>

    <!-- Cards -->
    <view class="cards" v-if="items.length">
      <view
        class="card"
        :class="{ completed: getProgress(item).done >= item.targetDays, urgent: isNearDeadline(item) }"
        v-for="item in items"
        :key="item.id"
      >
        <!-- Card Header -->
        <view class="card-header">
          <view class="card-info">
            <text class="card-title">{{ item.name }}</text>
            <view class="card-tags">
              <text class="card-cycle">{{ cycleLabel(item) }}</text>
              <text
                class="card-deadline"
                :class="{ expired: isPastDeadline(item) }"
                v-if="item.deadline && item.deadline !== '23:59'"
              >{{ isPastDeadline(item) ? '已过期' : '截止 ' + item.deadline }}</text>
            </view>
          </view>
          <view class="card-actions">
            <view class="action-btn" @tap="goEdit(item.id)">
              <text>✎</text>
            </view>
            <view class="action-btn del-btn" @tap="onDelete(item)">
              <text>✕</text>
            </view>
          </view>
        </view>

        <!-- Progress -->
        <view class="card-progress">
          <view class="progress-bar">
            <view class="progress-fill" :style="{ width: getProgress(item).pct + '%' }"></view>
          </view>
          <view class="progress-text">
            <text>已完成 {{ getProgress(item).done }} / {{ getProgress(item).total }} 天</text>
            <text class="pct">{{ getProgress(item).pct }}%</text>
          </view>
        </view>

        <!-- Footer -->
        <view class="card-footer">
          <text class="streak">{{ calcStreak(item) > 0 ? '🔥 连续 ' + calcStreak(item) + ' 天' : '尚未开始' }}</text>
          <view v-if="getProgress(item).done >= item.targetDays" class="status-tag done">
            <text>🎉 已完成</text>
          </view>
          <view v-else-if="isPastDeadline(item)" class="status-tag expired">
            <text>今日已过期</text>
          </view>
          <view v-else-if="isCheckedToday(item)" class="status-tag checked">
            <text>✅ 已打卡</text>
          </view>
          <view v-else-if="shouldCheckIn(item)" class="checkin-btn" @tap="onCheckIn(item)">
            <text>今日打卡</text>
          </view>
          <view v-else class="status-tag off">
            <text>不在周期内</text>
          </view>
        </view>
      </view>
    </view>

    <!-- Empty State -->
    <view class="empty-state" v-else>
      <text class="empty-icon">📋</text>
      <text class="empty-text">还没有打卡项目，点击上方按钮开始吧</text>
    </view>

    <!-- Reminder Popup -->
    <view class="reminder-mask" v-if="showReminder" @tap="showReminder = false">
      <view class="reminder-box" @tap.stop>
        <text class="reminder-bell">🔔</text>
        <text class="reminder-title">打卡提醒</text>
        <text class="reminder-desc">以下项目即将到达最晚打卡时间</text>
        <view class="reminder-list">
          <view class="reminder-item" v-for="ri in urgentItems" :key="ri.id">
            <text class="ri-name">{{ ri.name }}</text>
            <text class="ri-time">剩余 {{ remainingTime(ri) }}（{{ ri.deadline }}）</text>
          </view>
        </view>
        <view class="reminder-actions">
          <view class="btn-ghost" @tap="showReminder = false"><text>稍后再说</text></view>
          <view class="btn-primary-sm" @tap="showReminder = false"><text>知道了</text></view>
        </view>
      </view>
    </view>

    <!-- Delete Confirm -->
    <view class="confirm-mask" v-if="showConfirm" @tap="showConfirm = false">
      <view class="confirm-box" @tap.stop>
        <text class="confirm-title">确认删除</text>
        <text class="confirm-msg">确定要删除「{{ confirmItem?.name }}」吗？打卡记录也将被清除。</text>
        <view class="confirm-actions">
          <view class="btn-ghost" @tap="showConfirm = false"><text>取消</text></view>
          <view class="btn-danger" @tap="onConfirmDelete"><text>确定</text></view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import {
  loadData, getStats, getProgress, calcStreak, isCheckedToday,
  shouldCheckIn, isPastDeadline, isNearDeadline, getUrgentItems,
  doCheckIn, deleteItem,
  todayStr, deadlineToMinutes, nowMinutes,
  type CheckInItem,
} from '../../store/checkin';
import { getTheme, toggleTheme, type Theme } from '../../store/theme';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

const theme = ref<Theme>(getTheme());
const items = ref<CheckInItem[]>([]);
const stats = ref({ total: 0, done: 0, maxStreak: 0 });
const statusBarHeight = ref(0);
const showReminder = ref(false);
const urgentItems = ref<CheckInItem[]>([]);
const showConfirm = ref(false);
const confirmItem = ref<CheckInItem | null>(null);

const dateText = computed(() => {
  const d = new Date();
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 星期${WEEKDAYS[d.getDay()]}`;
});

function refresh() {
  items.value = loadData();
  stats.value = getStats();
}

function cycleLabel(item: CheckInItem): string {
  return item.cycle === 'daily' ? '每天' : item.weekdays.map(d => '周' + WEEKDAYS[d]).join(' ');
}

function remainingTime(item: CheckInItem): string {
  const rem = deadlineToMinutes(item.deadline) - nowMinutes();
  const h = Math.floor(rem / 60);
  const m = rem % 60;
  return h > 0 ? `${h}小时${m}分钟` : `${m}分钟`;
}

function onToggleTheme() {
  theme.value = toggleTheme();
}

function goAdd() {
  uni.navigateTo({ url: '/pages/add/add' });
}

function goEdit(id: string) {
  uni.navigateTo({ url: `/pages/add/add?id=${id}` });
}

function onCheckIn(item: CheckInItem) {
  doCheckIn(item.id);
  uni.showToast({ title: '打卡成功！💪', icon: 'none' });
  refresh();
}

function onDelete(item: CheckInItem) {
  confirmItem.value = item;
  showConfirm.value = true;
}

function onConfirmDelete() {
  if (confirmItem.value) {
    deleteItem(confirmItem.value.id);
    uni.showToast({ title: '已删除', icon: 'none' });
  }
  showConfirm.value = false;
  refresh();
}

onMounted(() => {
  const sysInfo = uni.getSystemInfoSync();
  statusBarHeight.value = sysInfo.statusBarHeight || 0;
  refresh();
  urgentItems.value = getUrgentItems();
  if (urgentItems.value.length) {
    setTimeout(() => { showReminder.value = true; }, 800);
  }
});

onShow(() => { refresh(); });
</script>

<style scoped>
/* ===== Dark Theme ===== */
.theme-dark {
  --bg: #0f0f1a;
  --card-bg: #1a1a2e;
  --primary: #7c3aed;
  --primary-light: #a78bfa;
  --accent: #06b6d4;
  --success: #10b981;
  --warning: #f59e0b;
  --danger: #ef4444;
  --text: #e2e8f0;
  --text-muted: #94a3b8;
  --text-dim: #64748b;
  --border: #2d2d44;
  --nav-bg: #0f0f1a;
  --input-bg: rgba(255,255,255,.03);
  --progress-bg: rgba(255,255,255,.06);
  --cycle-bg: rgba(6,182,212,.1);
  --cycle-border: rgba(6,182,212,.2);
  --dl-bg: rgba(245,158,11,.08);
  --dl-border: rgba(245,158,11,.25);
  --exp-bg: rgba(239,68,68,.1);
  --exp-border: rgba(239,68,68,.3);
}

/* ===== Light Theme ===== */
.theme-light {
  --bg: #f8f6ff;
  --card-bg: #ffffff;
  --primary: #7c3aed;
  --primary-light: #6d28d9;
  --accent: #06b6d4;
  --success: #10b981;
  --warning: #f59e0b;
  --danger: #ef4444;
  --text: #1e293b;
  --text-muted: #64748b;
  --text-dim: #94a3b8;
  --border: #e2e8f0;
  --nav-bg: #f8f6ff;
  --input-bg: #f1f5f9;
  --progress-bg: rgba(0,0,0,.06);
  --cycle-bg: rgba(6,182,212,.08);
  --cycle-border: rgba(6,182,212,.2);
  --dl-bg: rgba(245,158,11,.06);
  --dl-border: rgba(245,158,11,.2);
  --exp-bg: rgba(239,68,68,.06);
  --exp-border: rgba(239,68,68,.2);
}

.container { background-color: var(--bg); min-height: 100vh; }

/* Nav */
.nav-bar {
  position: fixed; top: 0; left: 0; right: 0; z-index: 50;
  background-color: var(--nav-bg);
}
.nav-content {
  height: 44px; display: flex; align-items: center; justify-content: space-between; padding: 0 24rpx;
}
.nav-title {
  font-size: 34rpx; font-weight: 700;
  color: var(--primary-light);
}
.theme-btn {
  width: 64rpx; height: 64rpx; border-radius: 16rpx;
  background-color: var(--card-bg); border: 1px solid var(--border);
  display: flex; align-items: center; justify-content: center;
}
.theme-btn text { font-size: 28rpx; }

/* Header */
.header { text-align: center; padding: 32rpx 48rpx 24rpx; }
.title {
  font-size: 56rpx; font-weight: 700; letter-spacing: 8rpx;
  color: var(--primary-light);
}
.subtitle {
  color: var(--text-muted); font-size: 28rpx; margin-top: 16rpx; font-weight: 300;
  display: block;
}
.date-tag {
  display: inline-flex; margin-top: 24rpx; padding: 12rpx 36rpx;
  background-color: rgba(124,58,237,.12); border: 1rpx solid rgba(124,58,237,.2);
  border-radius: 40rpx;
}
.date-tag text { font-size: 26rpx; color: var(--primary-light); }

/* Stats */
.stats-bar {
  display: flex; justify-content: center; gap: 24rpx; padding: 32rpx 48rpx 16rpx; flex-wrap: wrap;
}
.stat-item {
  display: flex; align-items: center; gap: 12rpx; padding: 20rpx 32rpx;
  background-color: var(--card-bg); border: 1rpx solid var(--border); border-radius: 24rpx;
}
.stat-num { font-size: 40rpx; font-weight: 700; color: var(--accent); }
.stat-label { font-size: 24rpx; color: var(--text-muted); }

/* Toolbar */
.toolbar { display: flex; justify-content: center; padding: 32rpx 48rpx 0; }
.btn-primary {
  display: flex; align-items: center; justify-content: center; gap: 12rpx;
  padding: 24rpx 56rpx; border-radius: 24rpx;
  background: linear-gradient(135deg, var(--primary), #5b21b6);
  box-shadow: 0 8rpx 40rpx rgba(124,58,237,.35);
}
.btn-text { color: #fff; font-size: 30rpx; font-weight: 500; }

/* Cards */
.cards { padding: 24rpx 32rpx; }
.card {
  background-color: var(--card-bg); border: 1rpx solid var(--border);
  border-radius: 32rpx; padding: 40rpx; margin-bottom: 32rpx;
  position: relative; overflow: hidden;
}
.card.completed { border-color: rgba(16,185,129,.3); }
.card.urgent { border-color: rgba(245,158,11,.25); }

.card-header { display: flex; justify-content: space-between; align-items: flex-start; }
.card-info { flex: 1; }
.card-title { font-size: 34rpx; font-weight: 600; color: var(--text); display: block; }
.card-tags { display: flex; flex-wrap: wrap; gap: 12rpx; margin-top: 12rpx; }
.card-cycle {
  padding: 4rpx 20rpx; border-radius: 20rpx; font-size: 22rpx;
  background-color: var(--cycle-bg); color: var(--accent); border: 1rpx solid var(--cycle-border);
}
.card-deadline {
  padding: 4rpx 20rpx; border-radius: 20rpx; font-size: 22rpx;
  background-color: var(--dl-bg); color: var(--warning); border: 1rpx solid var(--dl-border);
}
.card-deadline.expired {
  background-color: var(--exp-bg); color: var(--danger); border-color: var(--exp-border);
}

.card-actions { display: flex; gap: 12rpx; flex-shrink: 0; }
.action-btn {
  width: 56rpx; height: 56rpx; border-radius: 14rpx;
  border: 1rpx solid var(--border); background-color: transparent;
  display: flex; align-items: center; justify-content: center;
}
.action-btn text { font-size: 28rpx; color: var(--text-muted); }
.del-btn text { color: var(--danger); }

/* Progress */
.card-progress { margin: 28rpx 0; }
.progress-bar {
  height: 12rpx; background-color: var(--progress-bg); border-radius: 6rpx;
}
.progress-fill {
  height: 100%; border-radius: 6rpx;
  background: linear-gradient(90deg, var(--primary), var(--accent));
}
.progress-text {
  display: flex; justify-content: space-between; margin-top: 12rpx;
  font-size: 22rpx; color: var(--text-muted);
}
.pct { color: var(--primary-light); font-weight: 600; }

/* Footer */
.card-footer {
  display: flex; justify-content: space-between; align-items: center;
  padding-top: 28rpx; border-top: 1rpx solid var(--border);
}
.streak { font-size: 24rpx; color: var(--text-muted); }

.checkin-btn {
  padding: 14rpx 36rpx; border-radius: 20rpx;
  background: linear-gradient(135deg, var(--primary), var(--accent));
}
.checkin-btn text { color: #fff; font-weight: 500; font-size: 26rpx; }

.status-tag text { font-size: 24rpx; font-weight: 500; }
.status-tag.done text { color: var(--success); }
.status-tag.checked text { color: var(--success); }
.status-tag.expired text { color: var(--danger); }
.status-tag.off text { color: var(--text-dim); }

/* Empty */
.empty-state { text-align: center; padding: 160rpx 48rpx; }
.empty-icon { font-size: 80rpx; opacity: .3; }
.empty-text { font-size: 30rpx; color: var(--text-dim); display: block; margin-top: 24rpx; }

/* Reminder */
.reminder-mask {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  background-color: rgba(0,0,0,.6);
  display: flex; align-items: center; justify-content: center; z-index: 80;
}
.reminder-box {
  width: 80%; background-color: var(--card-bg);
  border: 1rpx solid var(--border); border-radius: 40rpx; padding: 56rpx 48rpx;
  text-align: center;
}
.reminder-bell { font-size: 50rpx; }
.reminder-title { font-size: 36rpx; font-weight: 600; color: var(--text); margin-top: 16rpx; display: block; }
.reminder-desc { font-size: 26rpx; color: var(--text-muted); margin-top: 12rpx; display: block; }
.reminder-list { margin-top: 32rpx; }
.reminder-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: 20rpx 28rpx; margin-bottom: 16rpx; border-radius: 20rpx;
  background-color: var(--dl-bg); border: 1rpx solid var(--dl-border);
}
.ri-name { font-size: 28rpx; font-weight: 500; color: var(--text); }
.ri-time { font-size: 22rpx; color: var(--warning); }
.reminder-actions { display: flex; gap: 24rpx; justify-content: center; margin-top: 32rpx; }
.btn-ghost {
  padding: 16rpx 36rpx; border-radius: 16rpx;
  background-color: transparent; border: 1rpx solid var(--border);
}
.btn-ghost text { font-size: 26rpx; color: var(--text-muted); }
.btn-primary-sm {
  padding: 16rpx 36rpx; border-radius: 16rpx;
  background: linear-gradient(135deg, var(--primary), #5b21b6);
}
.btn-primary-sm text { font-size: 26rpx; color: #fff; }

/* Confirm */
.confirm-mask {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  background-color: rgba(0,0,0,.6);
  display: flex; align-items: center; justify-content: center; z-index: 200;
}
.confirm-box {
  width: 80%; background-color: var(--card-bg);
  border: 1rpx solid var(--border); border-radius: 32rpx; padding: 56rpx 40rpx;
  text-align: center;
}
.confirm-title { font-size: 34rpx; font-weight: 600; color: var(--text); display: block; }
.confirm-msg { font-size: 26rpx; color: var(--text-muted); margin-top: 24rpx; display: block; }
.confirm-actions { display: flex; gap: 24rpx; justify-content: center; margin-top: 48rpx; }
.btn-danger {
  padding: 16rpx 36rpx; border-radius: 16rpx;
  background-color: transparent; border: 1rpx solid rgba(239,68,68,.3);
}
.btn-danger text { font-size: 26rpx; color: var(--danger); }
</style>
