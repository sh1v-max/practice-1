import { useEffect } from 'react'

// Sets the browser tab title per page ("Overview · Crowd Management").
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} · Crowd Management`
  }, [title])
}
