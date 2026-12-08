import { useLayoutEffect, useMemo, useRef } from "react"
import { debounce } from "lodash"

export function useDebounce<T extends (...args: never[]) => void>(
  fn: T,
  ms: number,
  maxWait?: number
) {
  // Always call the latest `fn` without re-creating the debounced function.
  const funcRef = useRef<T | null>(null)
  useLayoutEffect(() => {
    funcRef.current = fn
  })

  return useMemo(
    () =>
      debounce(
        // The ref is read when the debounced call fires (a timer), never during render. The
        // compiler can't see through lodash.debounce, so it assumes the callback might run now.
        // eslint-disable-next-line react-hooks/refs
        (...args: Parameters<T>) => {
          if (funcRef.current) {
            funcRef.current(...args)
          }
        },
        ms,
        { maxWait }
      ),
    [ms, maxWait]
  )
}
