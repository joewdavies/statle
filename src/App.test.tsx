import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MantineProvider } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { MAX_GUESSES } from './constants'

vi.mock('./components/globe/globe-journey', () => ({ default: () => <div data-testid="globe"><canvas /></div> }))
vi.mock('react-confetti-explosion', () => ({ default: () => <div data-testid="confetti" /> }))
vi.mock('react-snowfall', () => ({ default: ({ color }: { color: string }) => <div data-testid="snowfall" data-color={color} /> }))

const NOW = new Date(2025, 5, 1, 12)
const KEY = '2025-06-01'
const STATE_KEY = `statle:daily:${KEY}:state`
const FINISHED_KEY = `statle:daily:${KEY}:finished`

// App reads "today" once at import time, so each scenario loads a fresh copy.
async function loadApp() {
  vi.resetModules()
  const { LanguageProvider } = await import('./hooks/useLanguage')
  const { ChristmasProvider } = await import('./hooks/useChristmas')
  const { default: App } = await import('./App')
  const { getDailyCountry } = await import('./helpers/getRandomCountry')
  const { countries } = await import('./data/countries/countries')
  const target = getDailyCountry()
  const wrong = countries.filter((c) => c.code !== target.code).map((c) => c.name)
  const view = render(
    <MantineProvider>
      <LanguageProvider>
        <ChristmasProvider><App /></ChristmasProvider>
      </LanguageProvider>
    </MantineProvider>
  )
  return { ...view, target, wrong }
}

const history = () => JSON.parse(localStorage.getItem('statleHistory.v1') ?? '{"items":[]}').items as any[]
const persisted = () => JSON.parse(localStorage.getItem(STATE_KEY) ?? 'null')

async function guess(user: ReturnType<typeof userEvent.setup>, name: string) {
  const input = screen.getByRole('combobox')
  await user.clear(input)
  await user.click(input)
  await user.paste(name)
  await user.click(screen.getByRole('button', { name: 'Guess' }))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  vi.spyOn(notifications, 'show').mockImplementation(() => 'id')
})

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
})

function resultOutsideViewport() {
  const scroll = vi.fn()
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scroll })
  const original = HTMLElement.prototype.getBoundingClientRect
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.getAttribute('aria-label') === 'Game result') {
      return { top: 130, bottom: 1400, left: 0, right: 400, width: 400, height: 1270, x: 0, y: 130, toJSON() {} }
    }
    if (this.tagName === 'CANVAS') {
      return { top: 400, bottom: 1000, left: 0, right: 400, width: 400, height: 600, x: 0, y: 400, toJSON() {} }
    }
    return original.call(this)
  })
  return scroll
}

describe('<App /> daily game', () => {
  it('starts a fresh round with a single clue and a search box', async () => {
    await loadApp()
    expect(screen.getByText("Guess today's country!", { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toBeInTheDocument()
    expect(screen.getByText('1 / 6')).toBeInTheDocument()
    expect(document.title).toContain("Guess today's country!")
  })

  it('serves the same country to everyone on the same day', async () => {
    const a = await loadApp()
    a.unmount()
    const b = await loadApp()
    expect(b.target.code).toBe(a.target.code)
  })

  it('reveals another clue and persists progress after a wrong guess', async () => {
    const user = userEvent.setup()
    const { wrong } = await loadApp()
    await guess(user, wrong[0])
    expect(screen.getByText('2 / 6')).toBeInTheDocument()
    expect(persisted()).toMatchObject({ guessCount: 1, gameStatus: 'playing' })
    expect(persisted().guesses[0]).toBe(wrong[0])
    expect(localStorage.getItem(FINISHED_KEY)).toBeNull()
    expect(history()).toHaveLength(0)
  })

  it('records a win, locks the day and removes the search box', async () => {
    const user = userEvent.setup()
    const { target, wrong } = await loadApp()
    await guess(user, wrong[0])
    await guess(user, target.name)

    expect(localStorage.getItem(FINISHED_KEY)).toBe('won')
    expect(persisted()).toMatchObject({ guessCount: 2, gameStatus: 'won' })
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    const items = history()
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      countryCode: target.code,
      countryName: target.name,
      result: 'won',
      guessCount: 2,
      guesses: [wrong[0], target.name],
    })
  })

  it('records a loss after six wrong guesses', async () => {
    const user = userEvent.setup()
    const { target, wrong } = await loadApp()
    for (let i = 0; i < MAX_GUESSES; i++) await guess(user, wrong[i])

    expect(localStorage.getItem(FINISHED_KEY)).toBe('lost')
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    const items = history()
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ countryCode: target.code, result: 'lost', guessCount: MAX_GUESSES })
    expect(items[0].guesses).toEqual(wrong.slice(0, MAX_GUESSES))
    await waitFor(() => expect(screen.getByRole('region', { name: 'Game result' })).toHaveTextContent('Game over'), { timeout: 8000 })
    expect(screen.getByTestId('globe')).toBeInTheDocument()
    expect(screen.queryByTestId('confetti')).not.toBeInTheDocument()
  })

  it('does not record the same finished game twice across reloads', async () => {
    const user = userEvent.setup()
    const first = await loadApp()
    await guess(user, first.target.name)
    first.unmount()
    const second = await loadApp()
    second.unmount()
    await loadApp()
    expect(history()).toHaveLength(1)
  })

  it('resumes an in-progress round after a reload', async () => {
    const user = userEvent.setup()
    const first = await loadApp()
    await guess(user, first.wrong[0])
    await guess(user, first.wrong[1])
    first.unmount()

    await loadApp()
    expect(screen.getByText('3 / 6')).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toBeInTheDocument()
    expect(persisted().guessCount).toBe(2)
  })

  it('keeps a finished day finished after a reload', async () => {
    const user = userEvent.setup()
    const first = await loadApp()
    await guess(user, first.target.name)
    first.unmount()

    await loadApp()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(localStorage.getItem(FINISHED_KEY)).toBe('won')
  })

  it('cannot be replayed by clearing only the in-progress state', async () => {
    const user = userEvent.setup()
    const first = await loadApp()
    await guess(user, first.wrong[0])
    await guess(user, first.target.name)
    first.unmount()
    localStorage.removeItem(STATE_KEY)

    await loadApp()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('ignores corrupted saved state instead of crashing', async () => {
    localStorage.setItem(STATE_KEY, '{not json')
    await loadApp()
    expect(screen.getByRole('combobox')).toBeInTheDocument()
    expect(screen.getByText('1 / 6')).toBeInTheDocument()
  })

  it('shows a new puzzle on a new day', async () => {
    const user = userEvent.setup()
    const first = await loadApp()
    await guess(user, first.target.name)
    first.unmount()

    vi.setSystemTime(new Date(2025, 5, 2, 9))
    await loadApp()
    expect(screen.getByRole('combobox')).toBeInTheDocument()
    expect(screen.getByText('1 / 6')).toBeInTheDocument()
  })

  it('shows the globe journey and celebration once a win has finished revealing', async () => {
    const scroll = resultOutsideViewport()
    const user = userEvent.setup()
    const { target } = await loadApp()
    await guess(user, target.name)
    await waitFor(() => expect(screen.getByTestId('globe')).toBeInTheDocument(), { timeout: 8000 })
    expect(screen.getByRole('region', { name: 'Game result' }).compareDocumentPosition(screen.getByText('Factsheet')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await waitFor(() => expect(scroll).toHaveBeenCalledTimes(1))
    expect(screen.getByTestId('confetti')).toBeInTheDocument()
    // The row's reveal and this screen are the feedback: no toast.
    expect(notifications.show).not.toHaveBeenCalled()
  }, 15000)

  it('does not scroll a restored result or interrupt a user scrolling during the reveal', async () => {
    const scroll = resultOutsideViewport()
    const user = userEvent.setup()
    const first = await loadApp()
    await guess(user, first.target.name)
    fireEvent.wheel(window)
    await waitFor(() => expect(screen.getByTestId('globe')).toBeInTheDocument(), { timeout: 8000 })
    expect(scroll).not.toHaveBeenCalled()
    first.unmount()

    await loadApp()
    expect(screen.getByTestId('globe')).toBeInTheDocument()
    expect(scroll).not.toHaveBeenCalled()
  }, 15000)

  it('lets players turn off all Christmas decorations and remembers the choice', async () => {
    vi.setSystemTime(new Date(2025, 11, 25, 12))
    const user = userEvent.setup()
    const first = await loadApp()
    expect(document.querySelector('.christmas-mode')).toBeInTheDocument()
    expect(screen.getByTestId('snowfall')).toHaveAttribute('data-color', '#56789a99')
    expect(first.container.querySelector('img[src="./img/santa-hat.png"]')).toBeInTheDocument()
    expect(first.container.querySelector('.tabler-icon-snowman')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Toggle color scheme' }))
    await waitFor(() => expect(screen.getByTestId('snowfall')).toHaveAttribute('data-color', '#ffffffbb'))
    await user.click(screen.getByRole('button', { name: 'Help & About' }))
    await user.click(await screen.findByRole('switch', { name: /^Christmas decorations/ }))
    expect(localStorage.getItem('statle:christmas-decorations')).toBe('off')
    expect(document.querySelector('.christmas-mode')).not.toBeInTheDocument()
    expect(screen.queryByTestId('snowfall')).not.toBeInTheDocument()
    expect(first.container.querySelector('img[src="./img/santa-hat.png"]')).not.toBeInTheDocument()
    expect(first.container.querySelector('.tabler-icon-snowman')).not.toBeInTheDocument()
    first.unmount()

    await loadApp()
    expect(document.querySelector('.christmas-mode')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Help & About' }))
    expect(await screen.findByRole('switch', { name: /^Christmas decorations/ })).not.toBeChecked()
    await user.click(await screen.findByRole('switch', { name: /^Christmas decorations/ }))
    expect(document.querySelector('.christmas-mode')).toBeInTheDocument()
  })

  it('omits seasonal motion when reduced motion is requested', async () => {
    vi.setSystemTime(new Date(2025, 11, 25, 12))
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
    const user = userEvent.setup()
    const { target, container } = await loadApp()
    expect(document.querySelector('.christmas-mode')).toBeInTheDocument()
    expect(screen.queryByTestId('snowfall')).not.toBeInTheDocument()
    await guess(user, target.name)
    await waitFor(() => expect(screen.getByTestId('globe')).toBeInTheDocument(), { timeout: 8000 })
    expect(container.querySelector('.christmas-celebration')).not.toBeInTheDocument()
    expect(screen.queryByTestId('confetti')).not.toBeInTheDocument()
  }, 15000)

  it('uses a snowflake celebration for a Christmas win', async () => {
    vi.setSystemTime(new Date(2025, 11, 25, 12))
    const user = userEvent.setup()
    const { target, container } = await loadApp()
    await guess(user, target.name)
    await waitFor(() => expect(screen.getByTestId('globe')).toBeInTheDocument(), { timeout: 8000 })
    expect(container.querySelectorAll('.christmas-celebration span')).toHaveLength(7)
    expect(screen.queryByTestId('confetti')).not.toBeInTheDocument()
  }, 15000)

  it('uses the same January cutoff for all decorations', async () => {
    vi.setSystemTime(new Date(2026, 0, 7, 12))
    const { container } = await loadApp()
    expect(document.querySelector('.christmas-mode')).not.toBeInTheDocument()
    expect(container.querySelector('img[src="./img/santa-hat.png"]')).not.toBeInTheDocument()
  })

  it('reports a failed decoration preference save without changing the setting', async () => {
    vi.setSystemTime(new Date(2025, 11, 25, 12))
    const user = userEvent.setup()
    await loadApp()
    await user.click(screen.getByRole('button', { name: 'Help & About' }))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage unavailable') })
    await user.click(await screen.findByRole('switch', { name: /^Christmas decorations/ }))
    expect(screen.getByRole('switch', { name: /^Christmas decorations/ })).toBeChecked()
    expect(document.querySelector('.christmas-mode')).toBeInTheDocument()
    expect(notifications.show).toHaveBeenCalledWith(expect.objectContaining({ color: 'red', message: 'Could not save Christmas decoration settings.' }))
  })

  it('updates the decorations when the preference changes in another tab', async () => {
    vi.setSystemTime(new Date(2025, 11, 25, 12))
    await loadApp()
    act(() => {
      localStorage.setItem('statle:christmas-decorations', 'off')
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'statle:christmas-decorations',
        newValue: 'off',
        storageArea: localStorage,
      }))
    })
    expect(document.querySelector('.christmas-mode')).not.toBeInTheDocument()
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'statle:christmas-decorations',
        newValue: 'on',
        storageArea: sessionStorage,
      }))
    })
    expect(document.querySelector('.christmas-mode')).not.toBeInTheDocument()
  })

  it('reloads at local midnight so the next puzzle loads', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date(2025, 5, 1, 23, 59, 0))
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    await loadApp()
    expect(reload).not.toHaveBeenCalled()
    await act(async () => {
      vi.advanceTimersByTime(60_000)
    })
    expect(reload).not.toHaveBeenCalled()
    await act(async () => {
      vi.advanceTimersByTime(2_000)
    })
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
