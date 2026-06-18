import { useState, useEffect } from "react";
import { ArrowLeft, Calendar, Coins, Flame, RefreshCw, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useUserStore, RETRO_SIGN_COST, MAX_RETRO_DAYS } from "@/stores/useUserStore";

export default function SignInHistory() {
  const navigate = useNavigate();
  const {
    streakDays,
    coins,
    signInHistory,
    getMissedDays,
    retroCheckIn,
    hasSignedOn,
  } = useUserStore();

  const [missedDays, setMissedDays] = useState(getMissedDays());
  const [showMessage, setShowMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [recentDays, setRecentDays] = useState<
    { date: string; dayName: string; signed: boolean; isToday: boolean }[]
  >([]);

  const DAY_NAMES = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

  useEffect(() => {
    refreshData();
  }, [signInHistory, coins]);

  const refreshData = () => {
    setMissedDays(getMissedDays());

    const today = new Date();
    const days = [];
    for (let i = MAX_RETRO_DAYS - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const isToday = i === 0;
      let dayName = DAY_NAMES[date.getDay()];
      if (isToday) dayName = "今天";
      if (i === 1) dayName = "昨天";

      days.push({
        date: dateStr,
        dayName,
        signed: hasSignedOn(dateStr),
        isToday,
      });
    }
    setRecentDays(days);
  };

  const handleRetroCheckIn = (date: string) => {
    const result = retroCheckIn(date);
    setShowMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });
    setTimeout(() => setShowMessage(null), 2500);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  };

  return (
    <div className="container mx-auto px-4 py-6 sm:py-10 max-w-2xl">
      {showMessage && (
        <div
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-fade-in-up ${
            showMessage.type === "success"
              ? "bg-field-500"
              : "bg-gray-600"
          } text-white px-6 py-3 rounded-2xl shadow-lg flex items-center gap-2`}
        >
          {showMessage.type === "success" ? (
            <CheckCircle2 size={20} />
          ) : (
            <AlertCircle size={20} />
          )}
          <span className="font-medium">{showMessage.text}</span>
        </div>
      )}

      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-full bg-white shadow-soft hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft size={24} className="text-gray-600" />
        </button>
        <h1 className="font-display text-2xl sm:text-3xl text-gray-700">
          签到日历
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-white rounded-3xl p-5 shadow-soft">
          <div className="flex items-center gap-2 text-warm-500 mb-2">
            <Flame size={22} />
            <span className="text-sm text-gray-500">连续签到</span>
          </div>
          <div className="font-display text-3xl text-warm-600">
            {streakDays} <span className="text-lg">天</span>
          </div>
        </div>
        <div className="bg-white rounded-3xl p-5 shadow-soft">
          <div className="flex items-center gap-2 text-yellow-500 mb-2">
            <Coins size={22} />
            <span className="text-sm text-gray-500">当前金币</span>
          </div>
          <div className="font-display text-3xl text-yellow-600">
            {coins} <span className="text-lg">枚</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-soft mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Calendar size={20} className="text-sky-500" />
          <h2 className="font-display text-lg text-gray-700">最近 {MAX_RETRO_DAYS} 天签到情况</h2>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {recentDays.map((day) => (
            <div
              key={day.date}
              className={`text-center p-2 sm:p-3 rounded-2xl transition-all ${
                day.signed
                  ? "bg-warm-100"
                  : day.isToday
                  ? "bg-gray-50 border-2 border-dashed border-gray-300"
                  : "bg-gray-50"
              }`}
            >
              <div
                className={`text-xs mb-1 ${
                  day.isToday ? "text-warm-500 font-medium" : "text-gray-400"
                }`}
              >
                {day.dayName}
              </div>
              <div
                className={`text-sm font-medium ${
                  day.signed ? "text-warm-600" : "text-gray-400"
                }`}
              >
                {day.signed ? (
                  <CheckCircle2 size={20} className="mx-auto text-warm-500" />
                ) : (
                  <span className="text-lg">-</span>
                )}
              </div>
              <div className="text-xs text-gray-400 mt-1">
                {formatDate(day.date).slice(0, -1)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {missedDays.length > 0 ? (
        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-soft">
          <div className="flex items-center gap-2 mb-4">
            <RefreshCw size={20} className="text-field-500" />
            <h2 className="font-display text-lg text-gray-700">可补签的日期</h2>
          </div>

          <div className="bg-field-50 rounded-2xl p-4 mb-4">
            <div className="flex items-start gap-2">
              <Info size={18} className="text-field-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-field-700">
                <p className="font-medium mb-1">补签规则</p>
                <ul className="space-y-1 text-field-600">
                  <li>• 只能补签最近 {MAX_RETRO_DAYS} 天内的漏签</li>
                  <li>• 必须从最早的漏签日开始按顺序补签</li>
                  <li>• 每次补签消耗 {RETRO_SIGN_COST} 金币</li>
                  <li>• 补签只恢复连续天数，不额外发放金币</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {missedDays.map((day) => (
              <div
                key={day.date}
                className={`flex items-center justify-between p-4 rounded-2xl transition-all ${
                  day.isEarliest
                    ? "bg-warm-50 border-2 border-warm-200"
                    : "bg-gray-50 opacity-70"
                }`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-gray-700">
                      {day.dayName}
                    </span>
                    <span className="text-sm text-gray-400">
                      {formatDate(day.date)}
                    </span>
                    {day.isEarliest && (
                      <span className="text-xs bg-warm-500 text-white px-2 py-0.5 rounded-full">
                        可补签
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-gray-500 flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Coins size={14} className="text-yellow-500" />
                      {day.cost} 金币
                    </span>
                    <span className="flex items-center gap-1">
                      <Flame size={14} className="text-warm-500" />
                      补签后连续 {day.newStreakAfterRetro} 天
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleRetroCheckIn(day.date)}
                  disabled={!day.isEarliest || !day.canRetro}
                  className={`px-4 py-2 rounded-xl font-medium transition-all ${
                    day.isEarliest && day.canRetro
                      ? "bg-warm-500 text-white hover:bg-warm-600 shadow-warm btn-bounce"
                      : "bg-gray-200 text-gray-400 cursor-not-allowed"
                  }`}
                >
                  {!day.canRetro && day.isEarliest
                    ? "金币不足"
                    : !day.isEarliest
                    ? "需按顺序"
                    : "立即补签"}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-8 shadow-soft text-center">
          <div className="text-5xl mb-4">🎉</div>
          <h3 className="font-display text-xl text-gray-700 mb-2">
            太棒啦！最近 {MAX_RETRO_DAYS} 天都签到了
          </h3>
          <p className="text-gray-500">
            继续保持，连续签到奖励会越来越丰厚哦～
          </p>
        </div>
      )}
    </div>
  );
}
