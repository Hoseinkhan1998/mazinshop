// vuetify.config.ts
import { fa } from 'vuetify/locale'
import type { ExternalVuetifyOptions } from 'vuetify-nuxt-module'
import { brand, primary, semantic } from './theme/colors'

// keep global defaults minimal; anything a component sets itself wins over these
const formField = { variant: 'outlined', color: 'primary' } as const

export default {
  locale: {
    locale: 'fa',
    messages: { fa },
    rtl: { fa: true }
  },
  // same numbers as the Tailwind breakpoints
  display: {
    thresholds: { xs: 0, sm: 640, md: 768, lg: 1024, xl: 1280, xxl: 1536 },
  },
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        dark: false,
        colors: {
          primary,
          'primary-darken-1': brand[700],
          primarymain: primary, // alias used by existing templates
          ...semantic,
        },
      },
    },
  },
  defaults: {
    VTextField: formField,
    VSelect: formField,
    VTextarea: formField,
    VCombobox: formField,
  },
} satisfies ExternalVuetifyOptions
