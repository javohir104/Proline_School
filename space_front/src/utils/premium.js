// ProLine Premium yordamchilari
export const PREMIUM_PRICE = 399

export const isPremium = (user) => Boolean(user?.premiumUntil && new Date(user.premiumUntil) > new Date())

// Avatar ramkalari (Premium o'zi tanlaydi)
export const FRAMES = {
  gold: { label: 'Oltin', ring: 'ring-amber-400', grad: 'from-amber-300 to-yellow-600', text: 'text-amber-300' },
  violet: { label: 'Binafsha', ring: 'ring-violet-400', grad: 'from-violet-400 to-fuchsia-600', text: 'text-violet-300' },
  emerald: { label: 'Zumrad', ring: 'ring-emerald-400', grad: 'from-emerald-300 to-teal-600', text: 'text-emerald-300' },
  rose: { label: 'Atirgul', ring: 'ring-rose-400', grad: 'from-rose-400 to-pink-600', text: 'text-rose-300' },
  sky: { label: 'Osmon', ring: 'ring-sky-400', grad: 'from-sky-300 to-blue-600', text: 'text-sky-300' },
}

export const frameOf = (user) => (isPremium(user) ? FRAMES[user.premiumFrame] || FRAMES.gold : null)
