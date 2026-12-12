type Tool = 'RotateCcw' | 'RotateCw' | 'ArrowUp' | 'ArrowDown' | 'X'

export function ToolIcon({ name }: { name: Tool }) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <use href={`/tools.svg#${name}`} />
  </svg>
}
