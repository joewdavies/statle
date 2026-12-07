import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '../../test/render'
import { UserStatsService, type GameResult } from '../../services/userStats'
import { UserStats } from './user-stats'

function game(overrides: Partial<GameResult> = {}): GameResult {
  return {
    date: '2025-01-01',
    countryCode: 'FR',
    countryName: 'France',
    result: 'won',
    guesses: ['Germany', 'France'],
    guessCount: 2,
    finishedAt: 1,
    ...overrides,
  }
}

async function openStats() {
  const user = userEvent.setup()
  renderWithProviders(<UserStats />)
  await user.click(screen.getByRole('button', { name: 'Open stats' }))
  const dialog = await screen.findByRole('dialog', { name: 'User Stats' })
  return { user, dialog }
}

describe('<UserStats />', () => {
  it('shows a useful empty state and no misleading win rate', async () => {
    const { dialog } = await openStats()
    expect(within(dialog).getByText('—', { selector: '[aria-hidden="true"]' })).toBeVisible()
    expect(within(dialog).getByText('Complete a daily game to see your stats here.')).toBeInTheDocument()
    expect(within(dialog).queryByText('Wins by number of guesses')).not.toBeInTheDocument()
  })

  it('shows unique countries, wins-only distribution and expandable history', async () => {
    UserStatsService.upsert(game())
    UserStatsService.upsert(game({ date: '2025-01-02', finishedAt: 2 }))
    UserStatsService.upsert(game({ date: '2025-01-03', finishedAt: 3, countryCode: 'EL', countryName: 'Greece', guesses: ['Greece'], guessCount: 1 }))
    for (let day = 4; day <= 7; day++) {
      UserStatsService.upsert(game({ date: `2025-01-0${day}`, finishedAt: day, countryCode: 'DE', countryName: 'Germany', result: 'lost' }))
    }

    const { user, dialog } = await openStats()
    expect(within(dialog).getByText('Unique countries won: 2')).toBeInTheDocument()
    expect(within(dialog).getByText('Average guesses per win: 1.7')).toBeInTheDocument()
    expect(within(dialog).getByRole('listitem', { name: '2 guesses: 2 wins' })).toBeInTheDocument()
    expect(within(dialog).getByText('Jan 3, 2025')).toBeInTheDocument()
    expect(within(dialog).queryByText('Jan 1, 2025')).not.toBeInTheDocument()
    await user.click(within(dialog).getByText('View countries won'))
    expect(within(dialog).getByText('France', { selector: 'li' })).toBeVisible()
    expect(within(dialog).getByText('Greece', { selector: 'li' })).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: 'Show all games' }))
    expect(within(dialog).getByText('Jan 1, 2025')).toBeInTheDocument()
  })

  it('validates, confirms and restores a backup without changing daily progress', async () => {
    UserStatsService.upsert(game())
    localStorage.setItem('statle:daily:2025-01-01:state', 'daily progress')
    const restoredGame = game({ countryCode: 'DE', countryName: 'Germany', guesses: ['Germany'], guessCount: 1 })
    const contents = JSON.stringify({ format: 'statle-history', version: 1, games: [restoredGame] })
    const file = new File([contents], 'backup.json', { type: 'application/json' })
    const { user } = await openStats()
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!

    await user.upload(input, file)
    expect(await screen.findByRole('dialog', { name: 'Restore history?' })).toHaveTextContent('replaces all saved game history')
    expect(UserStatsService.getAll()).toEqual([game()])
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(UserStatsService.getAll()).toEqual([game()])

    await user.upload(document.querySelector<HTMLInputElement>('input[type="file"]')!, file)
    await screen.findByRole('dialog', { name: 'Restore history?' })
    await user.click(screen.getByRole('button', { name: 'Replace history' }))
    expect(UserStatsService.getAll()).toEqual([restoredGame])
    expect(localStorage.getItem('statle:daily:2025-01-01:state')).toBe('daily progress')
    expect(await screen.findByText('History restored.')).toBeInTheDocument()
    expect(screen.getByText('Germany', { selector: 'strong' })).toBeVisible()
    expect(screen.queryByText('France', { selector: 'strong' })).not.toBeInTheDocument()
    expect(screen.getByText('Average guesses per win: 1')).toBeVisible()
  })

  it('reports an invalid backup without replacing history', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    UserStatsService.upsert(game())
    const { user } = await openStats()
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!
    await user.upload(input, new File(['{"broken":true}'], 'bad.json', { type: 'application/json' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('This is not a valid Statle history backup.')
    expect(UserStatsService.getAll()).toEqual([game()])
  })
})
