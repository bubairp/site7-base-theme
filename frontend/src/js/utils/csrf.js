/**
 * CSRF token for the site's forms, fetched when a form is sent.
 * Pages carry no token in their HTML: a token in the HTML sets a cookie and makes
 * the page uncacheable for everyone. Craft's session-info action gives the token
 * (and its field name); it is fetched once per page and reused.
 * The URL comes from <html data-session-info> (html.twig), so a site in a sub-folder works.
 */
let pending = null

export const csrfToken = () => {
  if (!pending) {
    // Same origin as the page (the token cookie is set for it), keeping the path and query
    const given = new URL(document.documentElement.dataset.sessionInfo || '/actions/users/session-info', window.location.href)
    const url = window.location.origin + given.pathname + given.search
    pending = fetch(url, {
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      credentials: 'same-origin',
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`session-info ${response.status}`))))
      .then((data) => ({ name: data.csrfTokenName || '', value: data.csrfTokenValue || '' }))
      .catch((error) => {
        // try again on the next submit
        pending = null
        throw error
      })
  }
  return pending
}

/** Puts the token in the form as a hidden input (Craft's own field name), so FormData and a normal submit both send it */
export const addCsrfInput = async (form) => {
  const { name, value } = await csrfToken()
  if (!name || !value) return
  let input = form.querySelector(`input[name="${CSS.escape(name)}"]`)
  if (!input) {
    input = document.createElement('input')
    input.type = 'hidden'
    input.name = name
    form.appendChild(input)
  }
  input.value = value
}
