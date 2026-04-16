import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCards, getReviewHistory, getSessionHistory } from '@mnemo/shared/api';
import { calculateStreak, calculateMasteryPercent, formatDate, startOfDay } from '@mnemo/shared/utils';

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();
  if (!authUser) redirect('/login');

  let allCards, reviews, sessions;
  try {
    [allCards, reviews, sessions] = await Promise.all([
      getCards(supabase as never, authUser.id),
      getReviewHistory(supabase as never, authUser.id, 2000),
      getSessionHistory(supabase as never, authUser.id, 100),
    ]);
  } catch {
    redirect('/login');
  }

  const reviewDates = reviews.map((r) => new Date(r.reviewed_at));
  const streak = calculateStreak(reviewDates);
  const mastery = calculateMasteryPercent(allCards);
  const totalReviews = reviews.length;

  // Aggregate reviews by day for last 12 weeks (heatmap)
  const heatmapDays = 84; // 12 weeks
  const dayMap = new Map<string, number>();
  const today = startOfDay(new Date());
  for (let i = 0; i < heatmapDays; i++) {
    const d = new Date(today.getTime() - i * 86400000);
    dayMap.set(d.toISOString().slice(0, 10), 0);
  }
  for (const r of reviews) {
    const key = r.reviewed_at.slice(0, 10);
    if (dayMap.has(key)) {
      dayMap.set(key, (dayMap.get(key) ?? 0) + 1);
    }
  }

  // Build weekly grid (columns = weeks, rows = days Mon–Sun)
  const weeks: { date: string; count: number }[][] = [];
  const dayEntries = [...dayMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, count, dow: new Date(date).getDay() }));

  let currentWeek: { date: string; count: number }[] = [];
  for (const entry of dayEntries) {
    if (entry.dow === 1 && currentWeek.length > 0) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push({ date: entry.date, count: entry.count });
  }
  if (currentWeek.length > 0) weeks.push(currentWeek);

  const maxCount = Math.max(1, ...dayMap.values());

  // Retention: correct / total across all sessions
  const totalSessionCards = sessions.reduce((a, s) => a + s.cards_reviewed, 0);
  const totalSessionCorrect = sessions.reduce((a, s) => a + s.cards_correct, 0);
  const retention = totalSessionCards > 0
    ? Math.round((totalSessionCorrect / totalSessionCards) * 100)
    : 0;

  // Reviews per day (last 7 days)
  const last7 = [];
  const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    last7.push({ day: dayNames[d.getDay()]!, count: dayMap.get(key) ?? 0 });
  }
  const maxLast7 = Math.max(1, ...last7.map((d) => d.count));

  return (
    <div className="max-w-4xl mx-auto p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Profil & Statistiques</h1>
      <p className="text-sm text-gray-500 mb-8">{authUser.email}</p>

      {/* Overview stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">🔥 {streak}</p>
          <p className="text-xs text-gray-500 mt-1">jour{streak > 1 ? 's' : ''} de streak</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{totalReviews}</p>
          <p className="text-xs text-gray-500 mt-1">révisions totales</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{retention}%</p>
          <p className="text-xs text-gray-500 mt-1">taux de rétention</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{mastery}%</p>
          <p className="text-xs text-gray-500 mt-1">maîtrise globale</p>
        </div>
      </div>

      {/* Review heatmap */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-8">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Activité (12 semaines)</h2>
        <div className="flex gap-1 overflow-x-auto">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {week.map((day) => {
                const intensity = day.count === 0 ? 0 : Math.ceil((day.count / maxCount) * 4);
                const bg = [
                  'bg-gray-100',
                  'bg-indigo-100',
                  'bg-indigo-200',
                  'bg-indigo-400',
                  'bg-indigo-600',
                ][intensity]!;
                return (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.count} révision${day.count > 1 ? 's' : ''}`}
                    className={`w-3.5 h-3.5 rounded-sm ${bg}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 mt-3 text-xs text-gray-400">
          <span>Moins</span>
          {['bg-gray-100', 'bg-indigo-100', 'bg-indigo-200', 'bg-indigo-400', 'bg-indigo-600'].map((bg) => (
            <div key={bg} className={`w-3 h-3 rounded-sm ${bg}`} />
          ))}
          <span>Plus</span>
        </div>
      </div>

      {/* Bar chart: last 7 days */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-8">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Révisions (7 derniers jours)</h2>
        <div className="flex items-end gap-3 h-32">
          {last7.map((d, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <span className="text-xs text-gray-500 font-medium">{d.count}</span>
              <div
                className="w-full bg-indigo-500 rounded-t-md transition-all"
                style={{ height: `${(d.count / maxLast7) * 100}%`, minHeight: d.count > 0 ? 4 : 0 }}
              />
              <span className="text-xs text-gray-400">{d.day}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent sessions */}
      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Sessions récentes</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-gray-400">Aucune session pour l'instant.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {sessions.slice(0, 10).map((s) => {
              const pct = s.cards_reviewed > 0 ? Math.round((s.cards_correct / s.cards_reviewed) * 100) : 0;
              return (
                <div key={s.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm text-gray-900">{formatDate(new Date(s.started_at))}</p>
                    <p className="text-xs text-gray-500">{s.cards_reviewed} cartes révisées</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-semibold ${pct >= 80 ? 'text-emerald-600' : pct >= 50 ? 'text-amber-600' : 'text-red-500'}`}>
                      {pct}%
                    </p>
                    <p className="text-xs text-gray-400">correctes</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
