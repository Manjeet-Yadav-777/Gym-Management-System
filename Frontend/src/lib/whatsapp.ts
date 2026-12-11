export function getRenewalWhatsAppUrl(
  phone: string,
  memberName: string,
  expiryDate: string | null
): string {
  const digits = phone.replace(/\D/g, "")
  const normalized = digits.length === 10 ? `91${digits}` : digits
  const dateLabel = expiryDate
    ? new Date(expiryDate).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      })
    : "soon"

  const text = `Hi ${memberName}, your gym membership is expiring on ${dateLabel}. Please renew to continue uninterrupted workouts!`
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`
}
