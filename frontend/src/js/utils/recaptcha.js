/**
 * reCAPTCHA v3, loaded once per page and only when a visitor starts on a form.
 * Forms carry data-recaptcha-key; the token is made at submit time.
 */
let loading = null

export const loadRecaptcha = (siteKey) => {
  if (!siteKey) return Promise.resolve(null)
  if (window.grecaptcha?.execute) return Promise.resolve(window.grecaptcha)
  if (!loading) {
    loading = new Promise((resolve) => {
      const script = document.createElement('script')
      script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`
      script.async = true
      script.onload = () => window.grecaptcha.ready(() => resolve(window.grecaptcha))
      script.onerror = () => {
        loading = null
        resolve(null)
      }
      document.head.appendChild(script)
    })
  }
  return loading
}

export const recaptchaToken = async (siteKey, action) => {
  const grecaptcha = await loadRecaptcha(siteKey)
  if (!grecaptcha) return ''
  try {
    return await grecaptcha.execute(siteKey, { action })
  } catch {
    return ''
  }
}

/** Start loading when a visitor first touches a form with a key */
export const warmRecaptcha = (form) => {
  const siteKey = form.dataset.recaptchaKey
  if (!siteKey) return
  const start = () => loadRecaptcha(siteKey)
  form.addEventListener('focusin', start, { once: true })
  form.addEventListener('pointerdown', start, { once: true })
}
