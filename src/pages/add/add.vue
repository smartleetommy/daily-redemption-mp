<template>
  <view class="container" :class="'theme-' + theme">
    <!-- Custom Navigation -->
    <view class="nav-bar" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="nav-content">
        <view class="back-btn" @tap="goBack">
          <text>←</text>
        </view>
        <text class="nav-title">{{ isEdit ? '编辑打卡' : '新增打卡' }}</text>
        <view class="nav-placeholder"></view>
      </view>
    </view>

    <!-- Form -->
    <view class="form-wrap" :style="{ marginTop: statusBarHeight + 88 + 'px' }">
      <view class="form-group">
        <text class="form-label">打卡名称</text>
        <input
          class="form-input"
          v-model="name"
          placeholder="例如：早起、阅读、运动..."
          maxlength="30"
        />
      </view>

      <view class="form-row">
        <view class="form-group form-half">
          <text class="form-label">打卡周期</text>
          <picker
            class="form-picker"
            :range="cycleOptions"
            :value="cycleIndex"
            @change="onCycleChange"
          >
            <view class="picker-value">
              <text>{{ cycleOptions[cycleIndex] }}</text>
              <text class="picker-arrow">▾</text>
            </view>
          </picker>
        </view>
        <view class="form-group form-half">
          <text class="form-label">目标天数</text>
          <input
            class="form-input"
            v-model="targetDays"
            type="number"
            placeholder="30"
          />
        </view>
      </view>

      <!-- Weekday Selector -->
      <view class="form-group" v-if="cycle === 'weekly'">
        <text class="form-label">选择星期</text>
        <view class="weekday-row">
          <view
            v-for="d in weekdayLabels"
            :key="d.value"
            class="weekday-btn"
            :class="{ active: selectedWeekdays.includes(d.value) }"
            @tap="toggleWeekday(d.value)"
          >
            <text>{{ d.label }}</text>
          </view>
        </view>
      </view>

      <view class="form-group">
        <text class="form-label">最晚打卡时间</text>
        <picker
          class="form-picker"
          mode="time"
          :value="deadline"
          @change="onDeadlineChange"
        >
          <view class="picker-value">
            <text>{{ deadline }}</text>
            <text class="picker-arrow">▾</text>
          </view>
        </picker>
        <text class="form-hint">超过此时间后将无法打卡（23:59 表示不限）</text>
      </view>

      <!-- Submit -->
      <view class="form-submit">
        <view class="btn-primary" @tap="onSave">
          <text class="btn-text">{{ isEdit ? '保存修改' : '创建打卡' }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import {
  loadData, addItem, updateItem, todayStr,
  type CheckInItem,
} from '../../store/checkin';
import { getTheme, type Theme } from '../../store/theme';

const WEEKDAY_LABELS = [
  { label: '一', value: 1 },
  { label: '二', value: 2 },
  { label: '三', value: 3 },
  { label: '四', value: 4 },
  { label: '五', value: 5 },
  { label: '六', value: 6 },
  { label: '日', value: 0 },
];

const theme = ref<Theme>(getTheme());
const statusBarHeight = ref(0);
const isEdit = ref(false);
const editId = ref('');
const name = ref('');
const cycle = ref<'daily' | 'weekly'>('daily');
const cycleIndex = ref(0);
const cycleOptions = ['每天', '每周自选'];
const targetDays = ref('30');
const deadline = ref('23:59');
const selectedWeekdays = ref<number[]>([]);
const weekdayLabels = WEEKDAY_LABELS;

function onCycleChange(e: any) {
  cycleIndex.value = e.detail.value;
  cycle.value = cycleIndex.value === 0 ? 'daily' : 'weekly';
}

function onDeadlineChange(e: any) {
  deadline.value = e.detail.value;
}

function toggleWeekday(day: number) {
  const idx = selectedWeekdays.value.indexOf(day);
  if (idx >= 0) {
    selectedWeekdays.value.splice(idx, 1);
  } else {
    selectedWeekdays.value.push(day);
  }
}

function goBack() {
  uni.navigateBack();
}

function onSave() {
  if (!name.value.trim()) {
    uni.showToast({ title: '请输入打卡名称', icon: 'none' });
    return;
  }
  const days = parseInt(targetDays.value) || 30;
  if (days < 1) {
    uni.showToast({ title: '目标天数至少为1', icon: 'none' });
    return;
  }
  if (cycle.value === 'weekly' && !selectedWeekdays.value.length) {
    uni.showToast({ title: '请至少选择一个星期', icon: 'none' });
    return;
  }

  if (isEdit.value) {
    updateItem(editId.value, {
      name: name.value.trim(),
      cycle: cycle.value,
      weekdays: selectedWeekdays.value,
      targetDays: days,
      deadline: deadline.value,
    });
    uni.showToast({ title: '修改成功', icon: 'success' });
  } else {
    addItem(name.value.trim(), cycle.value, selectedWeekdays.value, days, deadline.value);
    uni.showToast({ title: '新增成功', icon: 'success' });
  }

  setTimeout(() => { uni.navigateBack(); }, 800);
}

onMounted(() => {
  const sysInfo = uni.getSystemInfoSync();
  statusBarHeight.value = sysInfo.statusBarHeight || 0;

  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1] as any;
  const options = currentPage.options || {};

  if (options.id) {
    isEdit.value = true;
    editId.value = options.id;
    const data = loadData();
    const item = data.find(i => i.id === options.id);
    if (item) {
      name.value = item.name;
      cycle.value = item.cycle;
      cycleIndex.value = item.cycle === 'daily' ? 0 : 1;
      targetDays.value = String(item.targetDays);
      deadline.value = item.deadline || '23:59';
      selectedWeekdays.value = item.weekdays ? [...item.weekdays] : [];
    }
  }
});
</script>

<style scoped>
/* ===== Dark Theme ===== */
.theme-dark {
  --bg: #0f0f1a;
  --card-bg: #1a1a2e;
  --primary: #7c3aed;
  --primary-light: #a78bfa;
  --accent: #06b6d4;
  --text: #e2e8f0;
  --text-muted: #94a3b8;
  --text-dim: #64748b;
  --border: #2d2d44;
  --nav-bg: #0f0f1a;
  --input-bg: rgba(255,255,255,.03);
}

/* ===== Light Theme ===== */
.theme-light {
  --bg: #f8f6ff;
  --card-bg: #ffffff;
  --primary: #7c3aed;
  --primary-light: #6d28d9;
  --accent: #06b6d4;
  --text: #1e293b;
  --text-muted: #64748b;
  --text-dim: #94a3b8;
  --border: #e2e8f0;
  --nav-bg: #f8f6ff;
  --input-bg: #f1f5f9;
}

.container { background-color: var(--bg); min-height: 100vh; }

/* Nav */
.nav-bar {
  position: fixed; top: 0; left: 0; right: 0; z-index: 50;
  background-color: var(--nav-bg);
}
.nav-content {
  height: 44px; display: flex; align-items: center; justify-content: space-between; padding: 0 20rpx;
}
.back-btn {
  width: 64rpx; height: 64rpx; border-radius: 16rpx;
  background-color: var(--card-bg); border: 1px solid var(--border);
  display: flex; align-items: center; justify-content: center;
}
.back-btn text { font-size: 32rpx; color: var(--text-muted); }
.nav-title { font-size: 34rpx; font-weight: 700; color: var(--primary-light); }
.nav-placeholder { width: 64rpx; }

/* Form */
.form-wrap { padding: 32rpx 40rpx; }
.form-group { margin-bottom: 36rpx; }
.form-label {
  font-size: 28rpx; color: var(--text-muted); font-weight: 500;
  display: block; margin-bottom: 16rpx;
}
.form-input {
  width: 100%; padding: 24rpx 32rpx; border: 1px solid var(--border);
  border-radius: 20rpx; background-color: var(--input-bg);
  color: var(--text); font-size: 30rpx;
}
.form-picker {
  width: 100%; padding: 24rpx 32rpx; border: 1px solid var(--border);
  border-radius: 20rpx; background-color: var(--input-bg);
}
.picker-value {
  display: flex; justify-content: space-between; align-items: center;
  color: var(--text); font-size: 30rpx;
}
.picker-arrow { color: var(--text-dim); }
.form-hint { font-size: 22rpx; color: var(--text-dim); margin-top: 8rpx; display: block; }

.form-row { display: flex; gap: 24rpx; }
.form-half { flex: 1; }

/* Weekday */
.weekday-row { display: flex; flex-wrap: wrap; gap: 16rpx; }
.weekday-btn {
  width: 76rpx; height: 76rpx; border-radius: 16rpx;
  border: 1px solid var(--border); background-color: transparent;
  display: flex; align-items: center; justify-content: center;
}
.weekday-btn text { font-size: 26rpx; color: var(--text-muted); font-weight: 500; }
.weekday-btn.active {
  background-color: var(--primary); border-color: var(--primary);
}
.weekday-btn.active text { color: #fff; }

/* Submit */
.form-submit { margin-top: 48rpx; }
.btn-primary {
  display: flex; align-items: center; justify-content: center;
  padding: 28rpx; border-radius: 24rpx;
  background: linear-gradient(135deg, var(--primary), #5b21b6);
  box-shadow: 0 8rpx 40rpx rgba(124,58,237,.35);
}
.btn-text { color: #fff; font-size: 32rpx; font-weight: 600; }
</style>
