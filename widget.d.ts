import type {Assumptions} from './index.js'
export const sample: Readonly<Assumptions>
export function renderPlanner(): string
export function planCsv(input: Assumptions): string
export function mountPlanner(root: HTMLElement): () => void
