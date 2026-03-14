import { z } from 'zod'

export const panelTypeSchema = z.enum([
  'TrackListPanel',
  'AlertFeedPanel',
  'EntityDetailPanel',
  'RecommendationPanel',
  'TimelinePanel',
  'SystemStatusBar',
  'MetricStrip',
])

export const panelZoneSchema = z.enum([
  'left-primary',
  'left-secondary',
  'right-primary',
  'right-secondary',
  'upper-band',
  'lower-ring',
])

export const panelStateSchema = z.enum([
  'default',
  'highlight',
  'critical',
  'compact',
])

export const layoutIntentSchema = z.enum([
  'regional-surveillance',
  'air-picture',
])

export const panelSpecSchema = z.object({
  id: z.string().min(1),
  type: panelTypeSchema,
  zone: panelZoneSchema,
  priority: z.number().int().nonnegative(),
  bind: z.string().min(1),
  state: panelStateSchema.default('default'),
  title: z.string().optional(),
  dockTargets: z.array(panelZoneSchema).min(1).optional(),
  size: z
    .object({
      width: z.number().positive(),
      height: z.number().positive(),
    })
    .optional(),
})

export const layoutSpecSchema = z.object({
  scene: z.literal('ops-room-v1'),
  intent: layoutIntentSchema,
  panels: z.array(panelSpecSchema).min(4),
})

export type PanelType = z.infer<typeof panelTypeSchema>
export type PanelZone = z.infer<typeof panelZoneSchema>
export type PanelState = z.infer<typeof panelStateSchema>
export type LayoutIntent = z.infer<typeof layoutIntentSchema>
export type PanelSpec = z.infer<typeof panelSpecSchema>
export type LayoutSpec = z.infer<typeof layoutSpecSchema>

export function validateLayoutSpec(input: unknown) {
  return layoutSpecSchema.parse(input)
}
