import { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import { LanguageProvider } from '../hooks/useLanguage'
import { ChristmasProvider } from '../hooks/useChristmas'

export function renderWithProviders(ui: ReactElement) {
  return render(
    <MantineProvider>
      <LanguageProvider><ChristmasProvider>{ui}</ChristmasProvider></LanguageProvider>
    </MantineProvider>
  )
}
