export function getPayableSalaryInfo(
  monthlySalary: number,
  joinedAtIso: string,
  refDate = new Date()
) {
  if (monthlySalary <= 0) {
    return { payable: 0, isProRata: false, activeDays: 0, daysInMonth: 30 };
  }

  const joinedAt = new Date(joinedAtIso);
  const sameMonth =
    joinedAt.getFullYear() === refDate.getFullYear() &&
    joinedAt.getMonth() === refDate.getMonth();

  const daysInMonth = new Date(
    refDate.getFullYear(),
    refDate.getMonth() + 1,
    0
  ).getDate();

  if (!sameMonth || joinedAt.getDate() === 1) {
    return {
      payable: monthlySalary,
      isProRata: false,
      activeDays: daysInMonth,
      daysInMonth,
    };
  }

  const activeDays = daysInMonth - joinedAt.getDate() + 1;
  const payable = Math.round((monthlySalary * activeDays) / daysInMonth);

  return { payable, isProRata: true, activeDays, daysInMonth };
}
