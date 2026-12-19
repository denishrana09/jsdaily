// Every date here is a Date at midnight UTC.
export function checkLeave(request, balance, publicHolidays) {
  const day = new Date(request.firstDay);
  let used = 0;

  while (day <= request.lastDay) {
    const weekday = day.getUTCDay();
    const isWeekend = weekday === 0 || weekday === 6;
    const isHoliday = publicHolidays.some((date) => +date === +day);

    if (!isWeekend && !isHoliday) used += 1;
    day.setUTCDate(day.getUTCDate() + 1);
  }

  return { used, approved: used <= balance };
}
