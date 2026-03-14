import type { LayoutIntent } from './layoutSchema'

export function routePromptToIntent(prompt: string): LayoutIntent {
  const normalized = prompt.toLowerCase()

  if (
    normalized.includes('air') ||
    normalized.includes('aerial') ||
    normalized.includes('picture')
  ) {
    return 'air-picture'
  }

  return 'regional-surveillance'
}
