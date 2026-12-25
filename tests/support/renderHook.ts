import { act, createElement } from 'react'
import { createRoot, type RootOptions } from 'test-renderer'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

/**
 * Runs a hook in a component on the real React reconciler. `props` are passed to `useHook`, and
 * `options` to test-renderer's `createRoot`, such as `{ isStrictMode: true }`.
 */
export async function renderHook<Props extends object, Result>(
  useHook: (props: Props) => Result,
  props: Props,
  options: RootOptions = {},
) {
  const results: Result[] = []
  function HookHost(hostProps: Props) {
    results.push(useHook(hostProps))
    return null
  }
  const root = createRoot(options)
  const render = (nextProps: Props) => act(async () => root.render(createElement(HookHost, nextProps)))
  await render(props)
  return {
    /** What the hook returned in each render, oldest first. */
    results,
    get current(): Result {
      return results[results.length - 1]
    },
    rerender: render,
    unmount: () => act(async () => root.unmount()),
  }
}
