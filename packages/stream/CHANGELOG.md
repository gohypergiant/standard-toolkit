# @accelint/stream

## 0.3.2

### Patch Changes

- a4f6724: Removes the `engines.pnpm` constraint so consumers are no longer tied to a pnpm version range. Node support (`>=22`) is unchanged. The monorepo now requires pnpm >=12 through the root `devEngines.packageManager`.
- aebc239: Enable `isolatedDeclarations` for published builds and add explicit types to exported declarations. Runtime behavior is unchanged.
  
  Most emitted `.d.ts` types are unchanged. These changed:
  
  - `@accelint/constants`: `DEFAULT_COORDINATE` is typed `[number, number]` instead of `number[]`. `METERS_PER_UNIT` is typed `Readonly<Record<DistanceUnit, number>>`, so its values are `number` instead of literal numbers. It is still readonly.
  - `@accelint/hotkey-manager`: `HOTKEY_EXTRA_DEFAULTS` and `KEY_COMBINATION_DEFAULTS` flags are typed `boolean` instead of the literal `false`.
  - `@accelint/geo`: `EXHAUSTIVE_ERRORS` is typed `Record<'DD' | 'DDM' | 'DMS', Record<Format, string[]>>` instead of an index signature of `any`.
  - `@accelint/bus`: the private `Broadcast._connected` field is now `readonly`.
  - `@accelint/icons`, `@accelint/ntds` and `@accelint/smeegl`: generated React components declare a `JSX.Element` return type.

## 0.3.1

### Patch Changes

- ab93ee0: Rebuilt with the Node 24 toolchain and Biome 2.5. No functional changes. Supported Node range unchanged.

## 0.3.0

### Minor Changes

- 1b679d3: Add `StreamsObserver` and the plural `useStreams`/`useSSEStreams`/
  `useWebSocketStreams` hooks, the `QueriesObserver`/`useQueries` analog. One hook call (one
  `useSyncExternalStore` subscription) observes a dynamic-length array of
  stream configs, where mapping the singular hook would break the Rules of
  Hooks. `setOptions` reconciles children by `streamKey` hash: new configs
  connect, removed configs release their streams into the normal gc linger,
  and survivors keep observer state and result identity. An optional
  `combine` derives one value from the per-stream results, with structural
  sharing so the derived value keeps its reference (and skips the re-render)
  when no input it reads has changed.

## 0.2.0

### Minor Changes

- 9e99902: Initial release: TanStack-Query-style caching for held-open stream
  connections (SSE and WebSocket). The root export is the framework-agnostic
  core (Stream/StreamCache/StreamClient/StreamObserver, both transports,
  gcTime linger, injected decodeFn, opt-in per-stream message history);
  `@accelint/stream/react` adds the hooks (useSSEStream, useWebSocketStream,
  useStreamState, useStreamCount, StreamClientProvider). React is an optional
  peer — core-only consumers install and bundle zero React.

  `@accelint/stream-devtools` adds a Streams tab for TanStack Devtools (a
  SolidJS panel built on @tanstack/devtools-ui, Solid fully bundled): stream
  list per transport, status/observer/message counts, message log with
  duplicate detection, lifecycle timeline, and reconnect / close / clear /
  simulate-error / inject-message actions. Also exports a standalone
  `mountStreamDevtools(el, { client })` for hosts without the shell.
