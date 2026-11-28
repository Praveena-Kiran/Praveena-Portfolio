import React from 'react'
import { HomePage } from '@/pages/HomePage'
import { LanguageProvider } from '@/i18n/LanguageContext'
import { Preloader } from '@/components/fx'

function App() {
  return (
    <LanguageProvider>
      <Preloader />
      <HomePage />
    </LanguageProvider>
  )
}

export default App
