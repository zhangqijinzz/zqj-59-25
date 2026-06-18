import { create } from "zustand";
import { getStorage, setStorage, getTodayString } from "@/utils/storage";

export const RETRO_SIGN_COST = 20;
export const MAX_RETRO_DAYS = 7;

interface MissedDayInfo {
  date: string;
  dayName: string;
  cost: number;
  canRetro: boolean;
  isEarliest: boolean;
  newStreakAfterRetro: number;
}

interface UserState {
  nickname: string;
  avatar: string;
  coins: number;
  mood: string | null;
  streakDays: number;
  lastSignDate: string | null;
  signInHistory: string[];
  safetyBadges: string[];
  setNickname: (name: string) => void;
  setMood: (mood: string) => void;
  addCoins: (amount: number) => void;
  spendCoins: (amount: number) => boolean;
  checkIn: () => boolean;
  retroCheckIn: (date: string) => { success: boolean; message: string };
  getMissedDays: () => MissedDayInfo[];
  calculateStreak: (history?: string[]) => number;
  hasSignedOn: (date: string) => boolean;
  addSafetyBadge: (badge: string) => void;
  hasBadge: (badge: string) => boolean;
}

const initialState = {
  nickname: "小燕子",
  avatar: "🐦",
  coins: 100,
  mood: null,
  streakDays: 3,
  lastSignDate: null,
  signInHistory: [] as string[],
  safetyBadges: [] as string[],
};

function loadFromStorage(): Partial<UserState> {
  const saved = getStorage<Partial<UserState>>("user", {});
  return saved;
}

function saveToStorage(state: Partial<UserState>) {
  setStorage("user", state);
}

function getDayName(dateStr: string): string {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const todayStr = today.toISOString().split("T")[0];
  const yesterdayStr = yesterday.toISOString().split("T")[0];

  if (dateStr === todayStr) return "今天";
  if (dateStr === yesterdayStr) return "昨天";

  const days = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  return days[date.getDay()];
}

export const useUserStore = create<UserState>((set, get) => {
  const saved = loadFromStorage();
  const state = { ...initialState, ...saved };

  return {
    ...state,

    setNickname: (name) => {
      set({ nickname: name });
      saveToStorage({ ...get(), nickname: name });
    },

    setMood: (mood) => {
      set({ mood });
      saveToStorage({ ...get(), mood });
    },

    addCoins: (amount) => {
      const newCoins = get().coins + amount;
      set({ coins: newCoins });
      saveToStorage({ ...get(), coins: newCoins });
    },

    spendCoins: (amount) => {
      if (get().coins < amount) return false;
      const newCoins = get().coins - amount;
      set({ coins: newCoins });
      saveToStorage({ ...get(), coins: newCoins });
      return true;
    },

    hasSignedOn: (date: string) => {
      return get().signInHistory.includes(date);
    },

    calculateStreak: (history?: string[]) => {
      const signHistory = history || [...get().signInHistory];
      if (signHistory.length === 0) return 0;

      const sorted = [...signHistory].sort().reverse();
      const today = getTodayString();

      let streak = 0;
      let checkDate = new Date(today);

      if (!sorted.includes(today)) {
        checkDate.setDate(checkDate.getDate() - 1);
      }

      while (true) {
        const dateStr = checkDate.toISOString().split("T")[0];
        if (sorted.includes(dateStr)) {
          streak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }

      return streak;
    },

    checkIn: () => {
      const today = getTodayString();

      if (get().signInHistory.includes(today)) return false;

      const newHistory = [...get().signInHistory, today];
      const newStreak = get().calculateStreak(newHistory);

      const bonusCoins = 10 + (newStreak - 1) * 2;
      const newCoins = get().coins + bonusCoins;

      set({
        lastSignDate: today,
        streakDays: newStreak,
        coins: newCoins,
        signInHistory: newHistory,
      });

      saveToStorage({
        ...get(),
        lastSignDate: today,
        streakDays: newStreak,
        coins: newCoins,
        signInHistory: newHistory,
      });

      return true;
    },

    getMissedDays: (): MissedDayInfo[] => {
      const today = new Date();
      const missedDays: MissedDayInfo[] = [];
      const history = get().signInHistory;
      const coins = get().coins;

      for (let i = 1; i <= MAX_RETRO_DAYS; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = checkDate.toISOString().split("T")[0];

        if (!history.includes(dateStr)) {
          const simulatedHistory = [...history, dateStr];
          const newStreak = get().calculateStreak(simulatedHistory);

          missedDays.push({
            date: dateStr,
            dayName: getDayName(dateStr),
            cost: RETRO_SIGN_COST,
            canRetro: coins >= RETRO_SIGN_COST,
            isEarliest: false,
            newStreakAfterRetro: newStreak,
          });
        }
      }

      missedDays.sort((a, b) => a.date.localeCompare(b.date));

      if (missedDays.length > 0) {
        missedDays[0].isEarliest = true;
      }

      return missedDays;
    },

    retroCheckIn: (date: string) => {
      const today = getTodayString();
      const history = get().signInHistory;
      const missedDays = get().getMissedDays();

      if (date >= today) {
        return { success: false, message: "只能补签过去的日期哦～" };
      }

      const checkDate = new Date(date);
      const todayDate = new Date(today);
      const diffDays = Math.floor(
        (todayDate.getTime() - checkDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (diffDays > MAX_RETRO_DAYS) {
        return { success: false, message: "超过7天的漏签不能补签啦～" };
      }

      if (history.includes(date)) {
        return { success: false, message: "这一天已经签到过啦～" };
      }

      const earliestMissed = missedDays.find((d) => d.isEarliest);
      if (!earliestMissed || earliestMissed.date !== date) {
        return { success: false, message: "需要从最早的漏签日开始按顺序补签哦～" };
      }

      if (get().coins < RETRO_SIGN_COST) {
        return { success: false, message: `金币不足，补签需要 ${RETRO_SIGN_COST} 金币哦～` };
      }

      const spent = get().spendCoins(RETRO_SIGN_COST);
      if (!spent) {
        return { success: false, message: "金币扣除失败，请重试～" };
      }

      const newHistory = [...history, date];
      const newStreak = get().calculateStreak(newHistory);

      set({
        signInHistory: newHistory,
        streakDays: newStreak,
      });

      saveToStorage({
        ...get(),
        signInHistory: newHistory,
        streakDays: newStreak,
      });

      return { success: true, message: `补签成功！连续签到天数恢复到 ${newStreak} 天啦～` };
    },

    addSafetyBadge: (badge) => {
      if (get().safetyBadges.includes(badge)) return;
      const badges = [...get().safetyBadges, badge];
      set({ safetyBadges: badges });
      saveToStorage({ ...get(), safetyBadges: badges });
    },

    hasBadge: (badge) => {
      return get().safetyBadges.includes(badge);
    },
  };
});
