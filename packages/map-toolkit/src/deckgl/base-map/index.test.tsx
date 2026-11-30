/*
 * Copyright 2026 Hypergiant Galactic Systems Inc. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import { Broadcast } from '@accelint/bus/broadcast';
import { uuid } from '@accelint/core';
import { act, render, screen } from '@testing-library/react';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from 'vitest';
import { RbzHandler } from '@/maplibre';
import { isActiveMap } from '@/maplibre/active-map-store';
import { CameraEventTypes } from '../../camera/events';
import { cameraStore, clearCameraState, MAX_PITCH } from '../../camera/store';
import { getCursor } from '../../map-cursor/store';
import { PARAMETERS } from './constants';
import { MapEvents } from './events';
import { BaseMap, stripLockedMapLibreOptions } from './index';
import { LOCKED_MAP_LIBRE_OPTION_KEYS } from './types';
import type { UniqueId } from '@accelint/core';
import type { MapOptions } from 'maplibre-gl';
import type { MjolnirGestureEvent } from 'mjolnir.js';
import type {
  CameraEvent,
  TransitionEasing,
  ViewType,
} from '../../camera/types';
import type {
  BaseMapProps,
  MapDragPayload,
  MapEventType,
  MapLibreOptions,
} from './types';

const TRANSFORM_REQUEST: NonNullable<MapOptions['transformRequest']> = (
  url,
) => ({ url });

const WORLD_BOUNDS: [[number, number], [number, number]] = [
  [-130, 20],
  [-60, 55],
];

type FakeOverlay = {
  onRemove: Mock;
  props: Record<string, unknown>;
};

type FakeMap = {
  _handlerManager?: { _add: Mock };
  addControl: Mock;
  boxZoom: { disable: Mock; enable: Mock };
  dragPan: { disable: Mock; enable: Mock };
  easeTo: Mock;
  emit: (type: string, event?: unknown) => void;
  getBearing: Mock;
  getCenter: Mock;
  getContainer: Mock;
  getPitch: Mock;
  getStyle: Mock;
  getZoom: Mock;
  isMoving: Mock;
  jumpTo: Mock;
  keyboard: { disable: Mock; enable: Mock };
  loaded: Mock;
  off: Mock;
  on: Mock;
  once: Mock;
  remove: Mock;
  removeControl: Mock;
  scrollZoom: { disable: Mock; enable: Mock };
  setMaxBounds: Mock;
  setMaxPitch: Mock;
  setMaxZoom: Mock;
  setMinPitch: Mock;
  setMinZoom: Mock;
  setProjection: Mock;
  setRenderWorldCopies: Mock;
  setStyle: Mock;
  touchPitch: { disable: Mock; enable: Mock };
  touchZoomRotate: { disable: Mock; enable: Mock };
};

function createFakeMap(): FakeMap {
  const controls = new Set<FakeOverlay>();
  const listeners = new Map<string, (event?: unknown) => void>();
  const toggle = () => ({ disable: vi.fn(), enable: vi.fn() });
  const map: FakeMap = {
    addControl: vi.fn((overlay: FakeOverlay) => {
      controls.add(overlay);
    }),
    boxZoom: toggle(),
    dragPan: toggle(),
    easeTo: vi.fn(),
    emit: (type: string, event?: unknown) => {
      listeners.get(type)?.(event);
    },
    getBearing: vi.fn(() => 0),
    getCenter: vi.fn(() => ({ lat: 0, lng: 0 })),
    getContainer: vi.fn(() => document.createElement('div')),
    getPitch: vi.fn(() => 0),
    // MapLibre returns `undefined` until the style has been parsed.
    getStyle: vi.fn(() => undefined),
    getZoom: vi.fn(() => 0),
    isMoving: vi.fn(() => false),
    jumpTo: vi.fn(),
    keyboard: toggle(),
    loaded: vi.fn(() => false),
    off: vi.fn((type: string) => listeners.delete(type)),
    on: vi.fn((type: string, listener: (event?: unknown) => void) => {
      listeners.set(type, listener);
      if (type === 'load') {
        capturedOnLoad = () => listener();
      }
    }),
    once: vi.fn((type: string, listener: (event?: unknown) => void) => {
      listeners.set(type, listener);
    }),
    remove: vi.fn(),
    removeControl: vi.fn((overlay: FakeOverlay) => {
      controls.delete(overlay);
      overlay.onRemove();
    }),
    scrollZoom: toggle(),
    setMaxBounds: vi.fn(),
    setMaxPitch: vi.fn(),
    setMaxZoom: vi.fn(),
    setMinPitch: vi.fn(),
    setMinZoom: vi.fn(),
    setProjection: vi.fn(),
    setRenderWorldCopies: vi.fn(),
    setStyle: vi.fn(),
    touchPitch: toggle(),
    touchZoomRotate: toggle(),
  };
  return map;
}

type DragHandler = (info: unknown, event: MjolnirGestureEvent) => void;
type PickHandler = (info: unknown, event: unknown) => void;
type ResizeHandler = (params: { height: number; width: number }) => void;

type FakeViewport = {
  id: string;
  latitude: number;
  longitude: number;
  zoom: number;
  width: number;
  height: number;
  getBounds: () => [number, number, number, number];
};

type FakeDeck = {
  isInitialized: boolean;
  getViewports: () => FakeViewport[];
  _getViewState: () => Record<string, unknown>;
};

let activeMap: FakeMap | null = null;
let fakeDeck: FakeDeck | undefined;
let capturedOnLoad: (() => void) | undefined;
let capturedMapProps: Record<string, unknown> | undefined;
let capturedDeckOnLoad: unknown;
let capturedDeckParameters: Record<string, unknown> | undefined;
let capturedDeckWidgets: unknown[] | undefined;
let deckRenderCount = 0;
let capturedOverlayProps: Record<string, unknown> | undefined;
let capturedResizeHandler: ResizeHandler | undefined;
let overlays: FakeOverlay[] = [];
let fiberStoreState: { setDeckgl: Mock };
let capturedDragHandlers: {
  onDragStart?: DragHandler;
  onDrag?: DragHandler;
  onDragEnd?: DragHandler;
} = {};
let capturedDeckHandlers: {
  getCursor?: () => string;
  onClick?: PickHandler;
  onHover?: PickHandler;
  onViewStateChange?: (params: unknown) => void;
} = {};

// Ids handed out by `newId` are cleared after each test so camera state never
// leaks between tests.
const createdIds: UniqueId[] = [];

function newId(): UniqueId {
  const id = uuid();

  createdIds.push(id);

  return id;
}

function installFakeMap(map: FakeMap): void {
  activeMap = map;
}

const busListeners: Array<() => void> = [];

function listenTo(event: MapEventType['type']): Mock {
  const listener = vi.fn();

  busListeners.push(Broadcast.getInstance<MapEventType>().on(event, listener));

  return listener;
}

/**
 * Points the fake map's camera getters at the store camera so the store-to-map
 * sync sees no difference.
 */
function matchMapToStore(map: FakeMap, id: UniqueId): void {
  const { latitude, longitude, pitch, rotation, zoom } = cameraStore.get(id);

  map.getCenter.mockReturnValue({ lat: latitude, lng: longitude });
  map.getZoom.mockReturnValue(zoom);
  map.getBearing.mockReturnValue(rotation);
  map.getPitch.mockReturnValue(pitch);
}

/**
 * Renders BaseMap against a fake MapLibre map.
 *
 * @param props - BaseMap props; `id` defaults to a fresh tracked id.
 * @param map - The fake map to construct; defaults to a new one.
 * @returns The render utilities plus the id and map used, and a `rerender`
 * that merges new props over the originals.
 */
function renderBaseMap(
  props: Partial<BaseMapProps> = {},
  map: FakeMap = createFakeMap(),
) {
  const id = props.id ?? newId();

  installFakeMap(map);

  const utils = render(<BaseMap {...props} id={id} />);

  return {
    ...utils,
    id,
    map,
    rerender: (next: Partial<BaseMapProps> = {}) =>
      utils.rerender(<BaseMap {...props} id={id} {...next} />),
  };
}

function fireMapLoad(): void {
  capturedOnLoad?.();
}

// Substitute MapLibre's constructor with a fake because jsdom has no WebGL2.
vi.mock('maplibre-gl', () => ({
  Map: class FakeMapConstructor {
    constructor(options: Record<string, unknown>) {
      capturedMapProps = options;
      Object.assign(this, activeMap ?? createFakeMap());
    }
  },
}));

// Mock the deck.gl fiber renderer so tests can drive the drag lifecycle
// (onDragStart/onDrag/onDragEnd) without a real Deck.gl/WebGL instance.
vi.mock('@deckgl-fiber-renderer/dom', () => ({
  Deckgl: ({
    children,
    onDragStart,
    onDrag,
    onDragEnd,
    onLoad,
    onResize,
    parameters,
    widgets,
    onClick,
    onHover,
    onViewStateChange,
    getCursor: deckGetCursor,
  }: {
    children?: React.ReactNode;
    onDragStart?: DragHandler;
    onDrag?: DragHandler;
    onDragEnd?: DragHandler;
    onLoad?: unknown;
    onResize?: ResizeHandler;
    parameters?: Record<string, unknown>;
    widgets?: unknown[];
    onClick?: PickHandler;
    onHover?: PickHandler;
    onViewStateChange?: (params: unknown) => void;
    getCursor?: () => string;
  }) => {
    capturedDragHandlers = { onDragStart, onDrag, onDragEnd };
    capturedDeckHandlers = {
      getCursor: deckGetCursor,
      onClick,
      onHover,
      onViewStateChange,
    };
    capturedDeckOnLoad = onLoad;
    capturedDeckParameters = parameters;
    capturedDeckWidgets = widgets;
    deckRenderCount += 1;
    capturedResizeHandler = onResize;

    return <div data-testid='deckgl-mock'>{children}</div>;
  },
  // biome-ignore lint/style/useNamingConvention: deck.gl fiber exposes the Deck instance as _deck
  useDeckgl: () => ({ _deck: fakeDeck }),
}));

vi.mock('@deck.gl/maplibre', () => ({
  MapLibreOverlay: class FakeMapLibreOverlay {
    onRemove = vi.fn();
    props: Record<string, unknown>;

    constructor(props: Record<string, unknown>) {
      this.props = props;
      overlays.push(this);
      capturedOverlayProps = props;
    }
  },
}));

vi.mock('@deckgl-fiber-renderer/shared', () => ({
  useStore: {
    getState: () => fiberStoreState,
  },
}));

beforeEach(() => {
  activeMap = null;
  fakeDeck = undefined;
  capturedOnLoad = undefined;
  capturedMapProps = undefined;
  capturedDeckOnLoad = undefined;
  capturedDeckParameters = undefined;
  capturedDeckWidgets = undefined;
  deckRenderCount = 0;
  capturedOverlayProps = undefined;
  capturedResizeHandler = undefined;
  overlays = [];
  fiberStoreState = { setDeckgl: vi.fn() };
  capturedDragHandlers = {};
  capturedDeckHandlers = {};
});

afterEach(() => {
  for (const unsubscribe of busListeners.splice(0)) {
    unsubscribe();
  }

  for (const id of createdIds.splice(0)) {
    clearCameraState(id);
  }
});

describe('BaseMap', () => {
  it('should render without crashing when given a valid id', () => {
    renderBaseMap();

    expect(screen.getByTestId('deckgl-mock')).toBeInTheDocument();
  });

  it('provides its owned map to OverlayBridge so the attached overlay reaches fiber', () => {
    // Arrange
    const fakeMap = createFakeMap();
    installFakeMap(fakeMap);

    // Act
    render(<BaseMap id={newId()} />);

    // Assert
    expect(overlays).toHaveLength(1);
    const overlay = overlays[0] as FakeOverlay;
    expect(fakeMap.addControl).toHaveBeenCalledExactlyOnceWith(overlay);
    expect(fiberStoreState.setDeckgl).toHaveBeenCalledExactlyOnceWith(overlay);
  });

  it('should apply className to the wrapping element', () => {
    installFakeMap(createFakeMap());

    render(<BaseMap className='custom-map-class' id={newId()} />);

    const map = screen.getByTestId('deckgl-mock');

    expect(map.closest('.custom-map-class')).not.toBeNull();
  });

  it('should keep className off the element MapLibre mounts into', () => {
    // Arrange
    installFakeMap(createFakeMap());

    // Act
    render(<BaseMap className='custom-map-class' id={newId()} />);

    // Assert
    // MapLibre's stylesheet gives `.maplibregl-map` an unlayered
    // `position: relative` that beats layered utilities such as `absolute`,
    // so the consumer class has to live on a wrapper, not on MapLibre's container.
    const container = capturedMapProps?.container as HTMLElement;

    expect(container).toBeInstanceOf(HTMLElement);
    expect(container).not.toHaveClass('custom-map-class');
    expect(container.parentElement).toHaveClass('custom-map-class');
  });

  it('should size the MapLibre container to fill the wrapper', () => {
    // Arrange
    installFakeMap(createFakeMap());

    // Act
    render(<BaseMap className='custom-map-class' id={newId()} />);

    // Assert
    const container = capturedMapProps?.container as HTMLElement;

    expect(container).toHaveStyle({ height: '100%', width: '100%' });
  });

  it('should not strip MapLibre-owned classes when className changes', () => {
    // Arrange
    installFakeMap(createFakeMap());
    const id = newId();
    const { rerender } = render(<BaseMap className='first-class' id={id} />);
    const container = capturedMapProps?.container as HTMLElement;

    // MapLibre adds this class to its container after construction.
    container.classList.add('maplibregl-map');

    // Act
    rerender(<BaseMap className='second-class' id={id} />);

    // Assert
    expect(container).toHaveClass('maplibregl-map');
    expect(container.parentElement).toHaveClass('second-class');
  });

  it.each([
    { view: '3D' as const, type: 'globe' },
    { view: '2D' as const, type: 'mercator' },
  ])(
    'applies $type projection after MapLibre style loads when defaultView is $view',
    ({ view, type }) => {
      // Arrange
      const { map } = renderBaseMap({ defaultView: view });

      expect(map.setProjection).not.toHaveBeenCalled();

      // Act
      act(() => {
        map.getStyle.mockReturnValue({ version: 8 });
        fireMapLoad();
      });

      // Assert
      expect(map.setProjection).toHaveBeenCalledExactlyOnceWith({ type });
    },
  );

  describe('projection sync', () => {
    function emitSetView(id: UniqueId, view: ViewType): void {
      act(() => {
        Broadcast.getInstance<CameraEvent>().emit(CameraEventTypes.setView, {
          id,
          view,
        });
      });
    }

    it('applies a projection change while tiles are still loading', () => {
      // Arrange: the style is parsed, but `isStyleLoaded()` would be false
      // because tiles are in flight. `setProjection` only needs the parsed style.
      const id = newId();
      const fakeMap = createFakeMap();
      fakeMap.getStyle.mockReturnValue({ version: 8 });
      installFakeMap(fakeMap);
      render(<BaseMap id={id} defaultView='2D' />);
      fakeMap.setProjection.mockClear();

      // Act
      emitSetView(id, '3D');

      // Assert
      expect(fakeMap.setProjection).toHaveBeenCalledExactlyOnceWith({
        type: 'globe',
      });
    });

    it('holds a projection change made before the style is parsed until it loads', () => {
      // Arrange
      const id = newId();
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);
      render(<BaseMap id={id} defaultView='2D' />);

      // Act: `setProjection` throws before the style exists, so it must wait.
      emitSetView(id, '3D');

      expect(fakeMap.setProjection).not.toHaveBeenCalled();

      act(() => {
        fakeMap.getStyle.mockReturnValue({ version: 8 });
        fakeMap.emit('style.load');
      });

      // Assert
      expect(fakeMap.setProjection).toHaveBeenCalledExactlyOnceWith({
        type: 'globe',
      });
    });

    it('restores the store projection whenever a style loads', () => {
      // Arrange
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);
      render(<BaseMap id={newId()} defaultView='3D' />);

      // Act: no style swap here; any style load must re-assert the projection.
      act(() => {
        fakeMap.emit('style.load');
      });

      // Assert
      expect(fakeMap.setProjection).toHaveBeenCalledExactlyOnceWith({
        type: 'globe',
      });
    });

    it('stops restoring the projection once the map is removed', () => {
      // Arrange
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);
      const { unmount } = render(<BaseMap id={newId()} defaultView='3D' />);

      // Act
      unmount();
      act(() => {
        fakeMap.emit('style.load');
      });

      // Assert
      expect(fakeMap.setProjection).not.toHaveBeenCalled();
    });
  });

  it.each([
    {
      label: 'a ctrl + left press in 2.5D',
      defaultPrevented: true,
      mouse: { button: 0, ctrlKey: true },
      view: '2.5D' as const,
    },
    {
      label: 'a plain left press',
      defaultPrevented: false,
      mouse: { button: 0, ctrlKey: false },
      view: '2.5D' as const,
    },
    {
      label: 'a right press',
      defaultPrevented: false,
      mouse: { button: 2, ctrlKey: true },
      view: '2.5D' as const,
    },
    {
      label: 'a ctrl + left press in 2D',
      defaultPrevented: false,
      mouse: { button: 0, ctrlKey: true },
      view: '2D' as const,
    },
  ])('default-prevents only $label', ({ defaultPrevented, mouse, view }) => {
    const fakeMap = createFakeMap();
    const preventDefault = vi.fn();
    installFakeMap(fakeMap);

    render(<BaseMap id={newId()} defaultView={view} />);

    act(() => {
      fakeMap.emit('mousedown', {
        originalEvent: mouse,
        preventDefault,
      });
    });

    expect(preventDefault).toHaveBeenCalledTimes(defaultPrevented ? 1 : 0);
  });

  describe('mouse tilt drag orchestration', () => {
    // Build the minimal gesture-event shape the tilt handlers read: buttons,
    // cumulative deltas, and the modifier on the wrapped `srcEvent`.
    function tiltEvent(
      overrides: Partial<{
        leftButton: boolean;
        rightButton: boolean;
        deltaX: number;
        deltaY: number;
        ctrlKey: boolean;
      }> = {},
    ): MjolnirGestureEvent {
      const {
        leftButton = false,
        rightButton = false,
        deltaX = 0,
        deltaY = 0,
        ctrlKey = false,
      } = overrides;

      return {
        leftButton,
        rightButton,
        deltaX,
        deltaY,
        srcEvent: { ctrlKey },
      } as unknown as MjolnirGestureEvent;
    }

    // Run any frame the drag handler scheduled. The handlers coalesce camera
    // updates into a `requestAnimationFrame`, so a drag has no effect until a
    // frame fires; faking it keeps the test synchronous and deterministic.
    let scheduledFrame: FrameRequestCallback | null = null;
    let requestFrame: Mock;
    let cancelFrame: Mock;

    beforeEach(() => {
      scheduledFrame = null;
      requestFrame = vi
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation((cb) => {
          scheduledFrame = cb;

          return 1;
        });
      cancelFrame = vi
        .spyOn(window, 'cancelAnimationFrame')
        .mockImplementation(() => {
          scheduledFrame = null;
        });
    });

    function runScheduledFrame(): void {
      act(() => {
        scheduledFrame?.(performance.now());
      });
    }

    it('promotes a flat 2D view to 2.5D on a right-drag tilt', () => {
      const id = newId();
      installFakeMap(createFakeMap());

      render(<BaseMap id={id} defaultView='2D' />);

      act(() => {
        capturedDragHandlers.onDragStart?.(
          {},
          tiltEvent({ rightButton: true }),
        );
      });

      expect(cameraStore.get(id).view).toBe('2.5D');
    });

    it('rotates and pitches the camera on a right-drag, applied on the next frame', () => {
      const id = newId();
      installFakeMap(createFakeMap());

      render(<BaseMap id={id} defaultView='2.5D' />);

      // 2.5D initializes at pitch 60, so the drag continues from that baseline.
      act(() => {
        capturedDragHandlers.onDragStart?.(
          {},
          tiltEvent({ rightButton: true }),
        );
        // rotation 0 + 40 * 0.5 = 20; pitch 60 - (-30 * 0.5) = 75
        capturedDragHandlers.onDrag?.(
          {},
          tiltEvent({ rightButton: true, deltaX: 40, deltaY: -30 }),
        );
      });

      // Nothing applied until the coalescing frame fires.
      expect(cameraStore.get(id).rotation).toBe(0);

      runScheduledFrame();

      expect(cameraStore.get(id).rotation).toBe(20);
      expect(cameraStore.get(id).pitch).toBe(75);
    });

    it('leaves the camera untouched on a plain left-drag pan', () => {
      const id = newId();
      installFakeMap(createFakeMap());

      render(<BaseMap id={id} defaultView='2.5D' />);

      act(() => {
        capturedDragHandlers.onDragStart?.({}, tiltEvent({ leftButton: true }));
        capturedDragHandlers.onDrag?.(
          {},
          tiltEvent({ leftButton: true, deltaX: 40, deltaY: -30 }),
        );
      });
      runScheduledFrame();

      expect(cameraStore.get(id).rotation).toBe(0);
      expect(cameraStore.get(id).view).toBe('2.5D');
    });

    it('flushes the last pending angle on drag end even if no frame fired', () => {
      const id = newId();
      installFakeMap(createFakeMap());

      render(<BaseMap id={id} defaultView='2.5D' />);

      act(() => {
        capturedDragHandlers.onDragStart?.(
          {},
          tiltEvent({ rightButton: true }),
        );
        capturedDragHandlers.onDrag?.(
          {},
          tiltEvent({ rightButton: true, deltaX: 20, deltaY: 0 }),
        );
        // End the drag before the scheduled frame runs; the flush must still land.
        capturedDragHandlers.onDragEnd?.(
          {},
          tiltEvent({ rightButton: true, deltaX: 20, deltaY: 0 }),
        );
      });

      expect(cameraStore.get(id).rotation).toBe(10);
    });

    it('coalesces several drags within one frame into a single camera write', () => {
      // Arrange
      const { id } = renderBaseMap({ defaultView: '2.5D' });
      const onStoreChange = vi.fn();
      const unsubscribe = cameraStore.subscribe(id)(onStoreChange);

      try {
        // Act: the last delta wins; rotation 0 + 40 * 0.5, pitch 60 - (-30 * 0.5).
        act(() => {
          capturedDragHandlers.onDragStart?.(
            {},
            tiltEvent({ rightButton: true }),
          );
          capturedDragHandlers.onDrag?.(
            {},
            tiltEvent({ rightButton: true, deltaX: 10, deltaY: -5 }),
          );
          capturedDragHandlers.onDrag?.(
            {},
            tiltEvent({ rightButton: true, deltaX: 20, deltaY: -10 }),
          );
          capturedDragHandlers.onDrag?.(
            {},
            tiltEvent({ rightButton: true, deltaX: 40, deltaY: -30 }),
          );
        });

        // Assert
        expect(requestFrame).toHaveBeenCalledTimes(1);
        expect(onStoreChange).not.toHaveBeenCalled();

        runScheduledFrame();

        expect(onStoreChange).toHaveBeenCalledTimes(1);
        expect(cameraStore.get(id)).toMatchObject({ rotation: 20, pitch: 75 });
      } finally {
        unsubscribe();
      }
    });

    it('cancels the scheduled frame when the map unmounts mid-drag', () => {
      // Arrange
      const { unmount } = renderBaseMap({ defaultView: '2.5D' });

      act(() => {
        capturedDragHandlers.onDragStart?.(
          {},
          tiltEvent({ rightButton: true }),
        );
        capturedDragHandlers.onDrag?.(
          {},
          tiltEvent({ rightButton: true, deltaX: 40, deltaY: -30 }),
        );
      });

      // Act
      unmount();

      // Assert
      expect(cancelFrame).toHaveBeenCalledExactlyOnceWith(1);
    });

    it('continues a second tilt drag from the angle the first one ended at', () => {
      // Arrange
      const { id } = renderBaseMap({ defaultView: '2.5D' });

      act(() => {
        capturedDragHandlers.onDragStart?.(
          {},
          tiltEvent({ rightButton: true }),
        );
        capturedDragHandlers.onDrag?.(
          {},
          tiltEvent({ rightButton: true, deltaX: 40, deltaY: -30 }),
        );
        capturedDragHandlers.onDragEnd?.(
          {},
          tiltEvent({ rightButton: true, deltaX: 40, deltaY: -30 }),
        );
      });

      expect(cameraStore.get(id)).toMatchObject({ rotation: 20, pitch: 75 });

      // Act: deltas restart from zero for each gesture.
      act(() => {
        capturedDragHandlers.onDragStart?.(
          {},
          tiltEvent({ rightButton: true }),
        );
        capturedDragHandlers.onDrag?.(
          {},
          tiltEvent({ rightButton: true, deltaX: 10, deltaY: 10 }),
        );
      });
      runScheduledFrame();

      // Assert: rotation 20 + 10 * 0.5, pitch 75 - 10 * 0.5.
      expect(cameraStore.get(id)).toMatchObject({ rotation: 25, pitch: 70 });
    });

    it('emits dragEnd once for a plain drag that follows a completed tilt', () => {
      // Arrange
      renderBaseMap({ defaultView: '2.5D' });
      const dragEnd = listenTo(MapEvents.dragEnd);

      act(() => {
        capturedDragHandlers.onDragStart?.(
          {},
          tiltEvent({ rightButton: true }),
        );
        capturedDragHandlers.onDragEnd?.({}, tiltEvent({ rightButton: true }));
      });

      expect(dragEnd).not.toHaveBeenCalled();

      // Act
      act(() => {
        capturedDragHandlers.onDragStart?.(
          { coordinate: [1, 2] },
          tiltEvent({ leftButton: true }),
        );
        capturedDragHandlers.onDragEnd?.(
          { coordinate: [3, 4] },
          tiltEvent({ leftButton: true }),
        );
      });

      // Assert
      expect(dragEnd).toHaveBeenCalledTimes(1);
      expect(dragEnd).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({ coordinate: [3, 4] }),
        }),
      );
    });

    it.each([
      {
        prop: 'onDragStart',
        label: 'a plain left drag',
        event: { leftButton: true },
      },
      {
        prop: 'onDrag',
        label: 'a plain left drag',
        event: { leftButton: true },
      },
      {
        prop: 'onDragEnd',
        label: 'a plain left drag',
        event: { leftButton: true },
      },
      {
        prop: 'onDragStart',
        label: 'a right-button tilt',
        event: { rightButton: true },
      },
      {
        prop: 'onDrag',
        label: 'a right-button tilt',
        event: { rightButton: true },
      },
      {
        prop: 'onDragEnd',
        label: 'a right-button tilt',
        event: { rightButton: true },
      },
    ] as const)(
      'forwards $label to the consumer $prop callback',
      ({ prop, event }) => {
        // Arrange
        const consumer = vi.fn();
        const info = { coordinate: [10, 20] };
        const gesture = tiltEvent(event);

        renderBaseMap({ [prop]: consumer });

        // Act
        act(() => {
          capturedDragHandlers[prop]?.(info, gesture);
        });

        // Assert
        expect(consumer).toHaveBeenCalledTimes(1);
        expect(consumer.mock.calls[0]?.[0]).toBe(info);
        expect(consumer.mock.calls[0]?.[1]).toBe(gesture);
      },
    );
  });

  describe('load handling', () => {
    // deck's MapLibre overlay wraps `onLoad` to install the listener that
    // copies the map camera into deck, then re-sends every overlay prop on
    // each `setProps`. An `onLoad` in those props overwrites the wrapper if a
    // fiber commit lands before deck initializes, leaving deck's picking
    // viewport frozen at the initial frame.
    it('never passes a consumer onLoad prop to Deckgl or the overlay', () => {
      installFakeMap(createFakeMap());

      render(<BaseMap id={newId()} onLoad={vi.fn()} />);

      expect(capturedDeckOnLoad).toBeUndefined();
      expect(capturedOverlayProps).not.toHaveProperty('onLoad');
    });

    it('calls a consumer onLoad once the map has loaded', () => {
      const onLoad = vi.fn();
      installFakeMap(createFakeMap());
      render(<BaseMap id={newId()} onLoad={onLoad} />);

      expect(onLoad).not.toHaveBeenCalled();

      act(() => {
        fireMapLoad();
      });

      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    it('reports a failed RBZ registration, cleans up, and still finishes loading', () => {
      // Arrange: the fake map has no private `_handlerManager`, as on an
      // unsupported MapLibre version.
      const id = newId();
      const fakeMap = createFakeMap();
      const container = document.createElement('div');
      const onLoad = vi.fn();
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      fakeMap.getContainer.mockReturnValue(container);
      renderBaseMap({ enableRbz: true, id, onLoad }, fakeMap);

      // Act
      act(() => {
        fireMapLoad();
      });
      act(() => {
        Broadcast.getInstance<MapEventType>().emit(MapEvents.enableZoom, {
          id,
        });
      });
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }));
      });

      // Assert
      expect(consoleError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('_handlerManager._add'),
        }),
      );
      // The selection box the handler appended is removed, not orphaned.
      expect(container.querySelector('[data-rbz-selection]')).toBeNull();
      // RBZ remains absent, so a Shift press never arms it.
      expect(fakeMap.dragPan.disable).not.toHaveBeenCalled();
      // The consumer's `onLoad` is not lost to an optional feature failing.
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    it('registers and starts RBZ only after handler registration succeeds', () => {
      // Arrange
      const fakeMap = createFakeMap();
      const add = vi.fn();
      fakeMap._handlerManager = {
        // biome-ignore lint/style/useNamingConvention: MapLibre private API name
        _add: add,
      };
      const container = document.createElement('div');
      fakeMap.getContainer.mockReturnValue(container);
      const startListening = vi.spyOn(RbzHandler.prototype, 'startListening');
      const focus = vi
        .spyOn(window, 'focus')
        .mockImplementation(() => undefined);

      // Act
      const { unmount } = renderBaseMap({ enableRbz: true }, fakeMap);
      act(() => {
        fireMapLoad();
      });

      // Assert
      expect(add).toHaveBeenCalledExactlyOnceWith(
        'customRbz',
        expect.any(RbzHandler),
      );
      expect(startListening).toHaveBeenCalledTimes(1);
      expect(focus).toHaveBeenCalledTimes(1);
      expect(container.querySelector('[data-rbz-selection]')).not.toBeNull();

      unmount();
    });

    it.each([
      {
        label: 'the active map with no consumer gate',
        active: true,
        consumer: undefined,
        armed: true,
      },
      {
        label: 'the active map whose consumer gate refuses',
        active: true,
        consumer: () => false,
        armed: false,
      },
      {
        label: 'an inactive map whose consumer gate allows',
        active: false,
        consumer: () => true,
        armed: false,
      },
    ])('arms RBZ on Shift only for $label', ({ active, consumer, armed }) => {
      // Arrange
      const fakeMap = createFakeMap();
      fakeMap._handlerManager = {
        // biome-ignore lint/style/useNamingConvention: MapLibre private API name
        _add: vi.fn(),
      };
      vi.spyOn(window, 'focus').mockImplementation(() => undefined);
      renderBaseMap(
        { enableRbz: true, rbzOptions: { shouldActivate: consumer } },
        fakeMap,
      );
      act(() => {
        fireMapLoad();
      });

      if (active) {
        act(() => {
          capturedDeckHandlers.onHover?.({}, {});
        });
      }

      // Act
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }));
      });

      // Assert
      expect(fakeMap.dragPan.disable).toHaveBeenCalledTimes(armed ? 1 : 0);
    });

    it('applies the map projection exactly once when the map has already loaded', () => {
      // Arrange: a cached style finished loading before the listener effect ran.
      const onLoad = vi.fn();
      const fakeMap = createFakeMap();
      fakeMap.loaded.mockReturnValue(true);

      // Act
      renderBaseMap({ defaultView: '3D', onLoad }, fakeMap);
      act(() => {
        fireMapLoad();
      });

      // Assert
      expect(fakeMap.setProjection).toHaveBeenCalledExactlyOnceWith({
        type: 'globe',
      });
      expect(onLoad).toHaveBeenCalledTimes(1);
    });

    it('detaches the load listener from a replaced map and loads the new one', () => {
      // Arrange
      const onLoad = vi.fn();
      const firstMap = createFakeMap();
      const secondMap = createFakeMap();
      const { rerender } = renderBaseMap({ onLoad }, firstMap);

      act(() => {
        fireMapLoad();
      });

      // Act: a new id gives BaseMap a new map instance.
      installFakeMap(secondMap);
      rerender({ id: newId() });
      act(() => {
        fireMapLoad();
      });

      // Assert
      expect(firstMap.off).toHaveBeenCalledWith('load', expect.any(Function));
      expect(onLoad).toHaveBeenCalledTimes(2);
    });

    it('does not emit a load viewport before the deck initializes', () => {
      // Arrange
      const id = newId();
      fakeDeck = {
        isInitialized: false,
        getViewports: () => [],
        // biome-ignore lint/style/useNamingConvention: deck.gl private API name
        _getViewState: () => ({}),
      };
      const viewportListener = vi.fn();
      const unsubscribe = Broadcast.getInstance<MapEventType>().on(
        MapEvents.viewport,
        viewportListener,
      );
      installFakeMap(createFakeMap());

      try {
        render(<BaseMap id={id} />);

        // Act
        act(() => {
          fireMapLoad();
        });

        // Assert
        expect(viewportListener).not.toHaveBeenCalled();
      } finally {
        unsubscribe();
      }
    });

    it('emits initialized viewport state after projection on load and after the resize debounce', () => {
      // Arrange
      const id = newId();
      const calls: string[] = [];
      const fakeMap = createFakeMap();
      const viewport: FakeViewport = {
        id: 'main',
        latitude: 20,
        longitude: 10,
        zoom: 5,
        width: 1280,
        height: 720,
        getBounds: () => [-20, -10, 20, 10],
      };
      fakeDeck = {
        isInitialized: true,
        getViewports: () => [viewport],
        // biome-ignore lint/style/useNamingConvention: deck.gl private API name
        _getViewState: () => ({}),
      };
      fakeMap.setProjection.mockImplementation(() => {
        calls.push('setProjection');
      });
      const viewportListener = vi.fn(() => {
        calls.push('map:viewport');
      });
      const unsubscribe = Broadcast.getInstance<MapEventType>().on(
        MapEvents.viewport,
        viewportListener,
      );
      const onLoad = vi.fn(() => {
        calls.push('onLoad');
      });
      installFakeMap(fakeMap);
      vi.useFakeTimers();

      try {
        render(<BaseMap id={id} onLoad={onLoad} />);

        // Act
        act(() => {
          fireMapLoad();
        });

        // Assert
        expect(calls).toEqual(['setProjection', 'map:viewport', 'onLoad']);
        expect(viewportListener).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({
            payload: {
              bounds: [-20, -10, 20, 10],
              latitude: 20,
              longitude: 10,
              zoom: 5,
              width: 1280,
              height: 720,
              id,
            },
          }),
        );

        viewport.width = 800;
        viewport.height = 600;
        act(() => {
          capturedResizeHandler?.({ width: 800, height: 600 });
          vi.advanceTimersByTime(200);
        });

        expect(viewportListener).toHaveBeenLastCalledWith(
          expect.objectContaining({
            payload: {
              bounds: [-20, -10, 20, 10],
              latitude: 20,
              longitude: 10,
              zoom: 5,
              width: 800,
              height: 600,
              id,
            },
          }),
        );
      } finally {
        unsubscribe();
        vi.useRealTimers();
      }
    });
  });

  describe('drag event bus emission', () => {
    function dragEvent(
      overrides: Partial<
        Pick<MapDragPayload, 'shiftKey' | 'ctrlKey' | 'altKey'> & {
          rightButton: boolean;
        }
      > = {},
    ): MjolnirGestureEvent {
      const {
        shiftKey = false,
        ctrlKey = false,
        altKey = false,
        rightButton = false,
      } = overrides;

      return {
        leftButton: !rightButton,
        rightButton,
        deltaX: 0,
        deltaY: 0,
        srcEvent: { shiftKey, ctrlKey, altKey },
      } as unknown as MjolnirGestureEvent;
    }

    it.each([
      {
        handler: 'onDragStart',
        event: MapEvents.dragStart,
        coordinate: [10, 20],
        modifiers: { shiftKey: true, ctrlKey: false, altKey: false },
      },
      {
        handler: 'onDrag',
        event: MapEvents.drag,
        coordinate: [-74.006, 40.7128],
        modifiers: { shiftKey: false, ctrlKey: true, altKey: false },
      },
      {
        handler: 'onDragEnd',
        event: MapEvents.dragEnd,
        coordinate: [5.5, 52.3],
        modifiers: { shiftKey: false, ctrlKey: false, altKey: true },
      },
    ] as const)(
      'emits $event on the bus with coordinate and modifier keys',
      ({ handler, event, coordinate, modifiers }) => {
        const id = newId();
        installFakeMap(createFakeMap());
        const listener = listenTo(event);
        render(<BaseMap id={id} />);

        act(() => {
          capturedDragHandlers[handler]?.({ coordinate }, dragEvent(modifiers));
        });

        expect(listener).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({
            payload: { id, coordinate, ...modifiers },
          }),
        );
      },
    );

    it('emits dragEnd with a null coordinate when info has none', () => {
      const id = newId();
      installFakeMap(createFakeMap());
      const listener = listenTo(MapEvents.dragEnd);
      render(<BaseMap id={id} />);

      act(() => {
        capturedDragHandlers.onDragEnd?.({}, dragEvent());
      });

      expect(listener).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          payload: {
            id,
            coordinate: null,
            shiftKey: false,
            ctrlKey: false,
            altKey: false,
          },
        }),
      );
    });

    it.each([
      { handler: 'onDragStart', event: MapEvents.dragStart },
      { handler: 'onDrag', event: MapEvents.drag },
      { handler: 'onDragEnd', event: MapEvents.dragEnd },
    ] as const)(
      'emits $event with a 2-element coordinate when deck picks a 3-element one',
      ({ handler, event }) => {
        const id = newId();
        installFakeMap(createFakeMap());
        const listener = listenTo(event);
        render(<BaseMap id={id} />);

        act(() => {
          capturedDragHandlers[handler]?.(
            { coordinate: [10, 20, 300] },
            dragEvent(),
          );
        });

        expect(listener).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({
            payload: expect.objectContaining({ id, coordinate: [10, 20] }),
          }),
        );
      },
    );

    it.each([
      ['right-button', { rightButton: true }],
      ['ctrl + left-button', { ctrlKey: true }],
    ])(
      'does not emit drag events for a %s tilt gesture',
      (_label, overrides) => {
        const id = newId();
        installFakeMap(createFakeMap());
        const listeners = [
          listenTo(MapEvents.dragStart),
          listenTo(MapEvents.drag),
          listenTo(MapEvents.dragEnd),
        ];
        render(<BaseMap id={id} />);

        act(() => {
          capturedDragHandlers.onDragStart?.(
            { coordinate: [10, 20] },
            dragEvent(overrides),
          );
          capturedDragHandlers.onDrag?.(
            { coordinate: [11, 21] },
            dragEvent(overrides),
          );
          capturedDragHandlers.onDragEnd?.(
            { coordinate: [11, 21] },
            dragEvent(overrides),
          );
        });

        for (const listener of listeners) {
          expect(listener).not.toHaveBeenCalled();
        }
      },
    );

    it.each([
      { handler: 'onDragStart', event: MapEvents.dragStart },
      { handler: 'onDrag', event: MapEvents.drag },
    ] as const)(
      'does not emit $event when coordinate is missing from info',
      ({ handler, event }) => {
        const id = newId();
        installFakeMap(createFakeMap());
        const listener = listenTo(event);
        render(<BaseMap id={id} />);

        act(() => {
          capturedDragHandlers[handler]?.({}, dragEvent());
        });

        expect(listener).not.toHaveBeenCalled();
      },
    );
  });

  describe('camera synchronization', () => {
    it('moves once for a programmatic update and ignores its delayed move event', async () => {
      const id = newId();
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);

      fakeMap.jumpTo.mockImplementation((nextCamera) => {
        const [longitude, latitude] = nextCamera.center;
        fakeMap.getCenter.mockReturnValue({ lat: latitude, lng: longitude });
        fakeMap.getZoom.mockReturnValue(nextCamera.zoom);
        fakeMap.getBearing.mockReturnValue(nextCamera.bearing);
        fakeMap.getPitch.mockReturnValue(nextCamera.pitch);
      });

      render(<BaseMap id={id} />);
      fakeMap.jumpTo.mockClear();
      const setCameraState = vi.spyOn(
        cameraStore.actions(id),
        'setCameraState',
      );

      act(() => {
        cameraStore.set(id, { longitude: 10, latitude: 20, zoom: 5 });
      });
      // MapLibre v6 can emit move after the synchronous echo guard resets.
      await act(async () => {
        await Promise.resolve();
      });
      act(() => {
        fakeMap.emit('move');
      });

      expect(fakeMap.jumpTo).toHaveBeenCalledExactlyOnceWith({
        center: [10, 20],
        zoom: 5,
        bearing: 0,
        pitch: 0,
      });
      expect(setCameraState).not.toHaveBeenCalled();
    });

    it('applies a programmatic camera request while MapLibre is moving', () => {
      // Arrange
      const id = newId();
      const fakeMap = createFakeMap();
      fakeMap.isMoving.mockReturnValue(true);
      installFakeMap(fakeMap);

      render(<BaseMap id={id} />);
      fakeMap.jumpTo.mockClear();

      // Act: a request arrives mid-gesture (follow-entity, saved viewport, ...).
      act(() => {
        cameraStore.set(id, { longitude: 10, latitude: 20, zoom: 5 });
      });

      // Assert: jumpTo interrupts the in-flight motion, so the request lands.
      expect(fakeMap.jumpTo).toHaveBeenCalledExactlyOnceWith({
        center: [10, 20],
        zoom: 5,
        bearing: 0,
        pitch: 0,
      });
    });

    it('does not feed the map’s own movement back to the map while MapLibre is moving', async () => {
      // Arrange
      const id = newId();
      const fakeMap = createFakeMap();
      fakeMap.isMoving.mockReturnValue(true);
      installFakeMap(fakeMap);

      render(<BaseMap id={id} />);
      // The mount-time sync jumps to the store camera and holds the
      // programmatic-update guard until a microtask; let it release first so the
      // move event below is handled.
      await act(async () => {
        await Promise.resolve();
      });
      fakeMap.jumpTo.mockClear();

      // The move handler reads the camera once and writes it to the store; by the
      // time the sync effect runs the live camera has already moved on.
      fakeMap.getCenter
        .mockReturnValueOnce({ lat: 20, lng: 10 })
        .mockReturnValue({ lat: 21, lng: 11 });
      fakeMap.getZoom.mockReturnValueOnce(5).mockReturnValue(6);

      // Act
      act(() => {
        fakeMap.emit('move');
      });

      // Assert
      expect(fakeMap.jumpTo).not.toHaveBeenCalled();
    });

    it('runs a later transition after the map is replaced mid-transition', () => {
      // Arrange
      const firstId = newId();
      const secondId = newId();
      const firstMap = createFakeMap();
      const secondMap = createFakeMap();
      installFakeMap(firstMap);
      const { rerender } = render(<BaseMap id={firstId} />);

      // The first transition never reports `moveend`: its map is torn down below.
      act(() => {
        cameraStore.set(firstId, {
          longitude: 10,
          latitude: 20,
          zoom: 5,
          transitionDuration: 500,
        });
      });

      expect(firstMap.easeTo).toHaveBeenCalledTimes(1);

      // Act: a new id gives BaseMap a new map instance.
      installFakeMap(secondMap);
      rerender(<BaseMap id={secondId} />);
      act(() => {
        cameraStore.set(secondId, {
          longitude: 30,
          latitude: 40,
          zoom: 6,
          transitionDuration: 500,
        });
      });

      // Assert
      expect(secondMap.easeTo).toHaveBeenCalledTimes(1);
    });

    it('ignores a synchronous move event raised while jumpTo applies a programmatic update', async () => {
      // Arrange
      const { id, map } = renderBaseMap();

      await act(async () => {
        await Promise.resolve();
      });
      map.jumpTo.mockClear();
      // MapLibre can emit `move` from inside `jumpTo`, before its camera has
      // committed, so the getters still report the stale camera.
      map.getCenter.mockReturnValue({ lat: 50, lng: 60 });
      map.jumpTo.mockImplementation(() => {
        map.emit('move');
      });

      // Act
      act(() => {
        cameraStore.set(id, { longitude: 10, latitude: 20, zoom: 5 });
      });

      // Assert
      expect(map.jumpTo).toHaveBeenCalledTimes(1);
      expect(cameraStore.get(id)).toMatchObject({
        longitude: 10,
        latitude: 20,
        zoom: 5,
      });
    });

    it('writes the map camera into the store on a user move', async () => {
      // Arrange
      const { id, map } = renderBaseMap({ defaultView: '2.5D' });

      await act(async () => {
        await Promise.resolve();
      });
      map.getCenter.mockReturnValue({ lat: 20, lng: 10 });
      map.getZoom.mockReturnValue(5);
      map.getBearing.mockReturnValue(30);
      map.getPitch.mockReturnValue(40);

      // Act
      act(() => {
        map.emit('move');
      });

      // Assert
      expect(cameraStore.get(id)).toMatchObject({
        latitude: 20,
        longitude: 10,
        zoom: 5,
        rotation: 30,
        pitch: 40,
      });
    });

    it.each([
      {
        label: 'rotation',
        change: { rotation: 30 },
        expected: { bearing: 30 },
      },
      {
        label: 'pitch and view',
        change: { pitch: 45, view: '2.5D' as const },
        expected: { pitch: 45 },
      },
    ])(
      'jumps the map for a store-only $label change',
      ({ change, expected }) => {
        // Arrange
        const { id, map } = renderBaseMap();

        matchMapToStore(map, id);
        map.jumpTo.mockClear();

        // Act
        act(() => {
          cameraStore.set(id, change);
        });

        // Assert
        expect(map.jumpTo).toHaveBeenCalledTimes(1);
        expect(map.jumpTo).toHaveBeenCalledWith(
          expect.objectContaining(expected),
        );
      },
    );

    it('does not jump the map when the store camera already matches it', () => {
      // Arrange
      const { id, map } = renderBaseMap();

      matchMapToStore(map, id);
      map.jumpTo.mockClear();

      // Act
      act(() => {
        cameraStore.set(id, { ...cameraStore.get(id) });
      });

      // Assert
      expect(map.jumpTo).not.toHaveBeenCalled();
    });

    it('does not reapply the locked maxPitch option during camera updates', () => {
      const id = newId();
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);

      render(<BaseMap id={id} />);
      fakeMap.setMaxPitch.mockClear();

      act(() => {
        cameraStore.set(id, { longitude: 10, latitude: 20, zoom: 5 });
      });

      expect(fakeMap.setMaxPitch).not.toHaveBeenCalled();
    });
  });

  describe('camera transitions', () => {
    const transitionRequest = {
      longitude: 10,
      latitude: 20,
      zoom: 5,
      transitionDuration: 500,
    } as const;

    it('eases once, clears the transition on moveend, and allows a later transition', () => {
      // Arrange
      const { id, map } = renderBaseMap();

      act(() => {
        cameraStore.set(id, transitionRequest);
      });

      expect(map.easeTo).toHaveBeenCalledTimes(1);

      // Act
      act(() => {
        map.emit('moveend');
      });

      // Assert
      expect(cameraStore.get(id).transitionDuration).toBeUndefined();
      expect(cameraStore.get(id).transitionEasing).toBeUndefined();
      expect(map.off).toHaveBeenCalledWith('moveend', expect.any(Function));

      act(() => {
        cameraStore.set(id, { ...transitionRequest, zoom: 6 });
      });

      expect(map.easeTo).toHaveBeenCalledTimes(2);
    });

    it.each([
      { easing: 'linear' as const, t: 0.25, expected: 0.25 },
      { easing: 'ease-in' as const, t: 0.5, expected: 0.25 },
      { easing: 'ease-out' as const, t: 0.5, expected: 0.75 },
      { easing: 'ease-in-out' as const, t: 0.25, expected: 0.125 },
      { easing: 'ease-in-out' as const, t: 0.75, expected: 0.875 },
      { easing: undefined, t: 0.5, expected: 0.75 },
    ])(
      'maps t=$t to $expected for $easing easing',
      ({ easing, t, expected }) => {
        // Arrange
        const { id, map } = renderBaseMap();

        // Act
        act(() => {
          cameraStore.set(id, {
            ...transitionRequest,
            transitionEasing: easing,
          });
        });

        // Assert
        const options = map.easeTo.mock.calls[0]?.[0] as {
          easing: (t: number) => number;
        };

        expect(options.easing(t)).toBe(expected);
      },
    );

    it('falls back to ease-out for an unrecognized easing key', () => {
      // Arrange
      const { id, map } = renderBaseMap();

      // Act
      act(() => {
        cameraStore.set(id, {
          ...transitionRequest,
          // Covers invalid runtime input that the type system would reject.
          transitionEasing: 'bounce' as unknown as TransitionEasing,
        });
      });

      // Assert
      const options = map.easeTo.mock.calls[0]?.[0] as {
        easing: (t: number) => number;
      };

      expect(options.easing(0.5)).toBeCloseTo(0.75);
    });
  });

  describe('deck pointer handlers', () => {
    const info = {
      index: 3,
      x: 1,
      y: 2,
      layer: { id: 'layer-a', render: () => undefined },
      sourceLayer: { id: 'source-a' },
      viewport: { project: () => undefined },
    };
    const pointerEvent = {
      type: 'click',
      leftButton: true,
      srcEvent: { target: document.body },
      pointers: [{ id: 1 }],
      changedPointers: [{ id: 1 }],
      stopPropagation: () => undefined,
    };

    it('forwards a click to the consumer and emits a serializable payload', () => {
      // Arrange
      const onClick = vi.fn();
      const { id } = renderBaseMap({ onClick });
      const listener = listenTo(MapEvents.click);

      // Act
      act(() => {
        capturedDeckHandlers.onClick?.(info, pointerEvent);
      });

      // Assert
      expect(onClick).toHaveBeenCalledExactlyOnceWith(info, pointerEvent);
      expect(listener).toHaveBeenCalledTimes(1);

      const [{ payload }] = listener.mock.calls[0] as [
        { payload: Record<string, unknown> },
      ];

      expect(payload).toEqual({
        id,
        info: {
          layerId: 'layer-a',
          sourceLayerId: 'source-a',
          index: 3,
          x: 1,
          y: 2,
        },
        event: { type: 'click', leftButton: true },
      });
      expect(() => structuredClone(payload)).not.toThrow();
    });

    it('forwards a hover to the consumer, emits it, and marks the map active', () => {
      // Arrange
      const onHover = vi.fn();
      const { id } = renderBaseMap({ onHover });
      const listener = listenTo(MapEvents.hover);

      expect(isActiveMap(id)).toBe(false);

      // Act
      act(() => {
        capturedDeckHandlers.onHover?.(info, pointerEvent);
      });

      // Assert
      expect(onHover).toHaveBeenCalledExactlyOnceWith(info, pointerEvent);
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({ id }),
        }),
      );
      expect(isActiveMap(id)).toBe(true);
    });

    it("resolves the cursor from this map's cursor store", () => {
      // Arrange
      const { id } = renderBaseMap();

      // Act
      const cursor = capturedDeckHandlers.getCursor?.();

      // Assert
      expect(cursor).toBe(getCursor(id));
    });
  });

  describe('viewport events', () => {
    const viewport: FakeViewport = {
      id: 'main',
      latitude: 20,
      longitude: 10,
      zoom: 5,
      width: 1280,
      height: 720,
      getBounds: () => [-20, -10, 20, 10],
    };

    beforeEach(() => {
      fakeDeck = {
        isInitialized: true,
        getViewports: () => [viewport],
        // biome-ignore lint/style/useNamingConvention: deck.gl private API name
        _getViewState: () => ({}),
      };
    });

    it('calls the consumer but emits nothing for a view state of an unknown view', () => {
      // Arrange
      const onViewStateChange = vi.fn();
      const params = {
        viewId: 'other',
        viewState: { latitude: 1, longitude: 2, zoom: 3 },
      };

      renderBaseMap({ onViewStateChange });
      const listener = listenTo(MapEvents.viewport);

      // Act
      act(() => {
        capturedDeckHandlers.onViewStateChange?.(params);
      });

      // Assert
      expect(onViewStateChange).toHaveBeenCalledExactlyOnceWith(params);
      expect(listener).not.toHaveBeenCalled();
    });

    it('emits the viewport for a view state of a known view', () => {
      // Arrange
      const { id } = renderBaseMap();
      const listener = listenTo(MapEvents.viewport);

      // Act
      act(() => {
        capturedDeckHandlers.onViewStateChange?.({
          viewId: 'main',
          viewState: { latitude: 21, longitude: 11, zoom: 6 },
        });
      });

      // Assert
      expect(listener).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          payload: {
            id,
            bounds: [-20, -10, 20, 10],
            latitude: 21,
            longitude: 11,
            zoom: 6,
            width: 1280,
            height: 720,
          },
        }),
      );
    });

    it('debounces rapid resizes into one trailing viewport emit', () => {
      // Arrange
      const { id } = renderBaseMap();
      const listener = listenTo(MapEvents.viewport);

      vi.useFakeTimers();

      try {
        // Act
        act(() => {
          capturedResizeHandler?.({ width: 800, height: 600 });
          vi.advanceTimersByTime(100);
          capturedResizeHandler?.({ width: 900, height: 700 });
          vi.advanceTimersByTime(199);
        });

        // Assert
        expect(listener).not.toHaveBeenCalled();

        act(() => {
          vi.advanceTimersByTime(1);
        });

        expect(listener).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({
            payload: expect.objectContaining({
              id,
              latitude: 20,
              longitude: 10,
            }),
          }),
        );
      } finally {
        vi.useRealTimers();
      }
    });

    it('cancels a pending resize debounce on unmount', () => {
      // Arrange
      const resizeDebounceMs = 200;
      const { unmount } = renderBaseMap();
      const listener = listenTo(MapEvents.viewport);

      vi.useFakeTimers();

      try {
        act(() => {
          capturedResizeHandler?.({ width: 800, height: 600 });
          vi.advanceTimersByTime(100);
        });

        expect(vi.getTimerCount()).toBe(1);

        // Act
        unmount();
        vi.advanceTimersByTime(resizeDebounceMs);

        // Assert
        expect(vi.getTimerCount()).toBe(0);
        expect(listener).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('deck parameters', () => {
    it('keeps depth writes on in a flat view', () => {
      renderBaseMap({ defaultView: '2D' });

      expect(capturedDeckParameters).toMatchObject({
        depthCompare: 'always',
        depthTest: false,
        depthWriteEnabled: true,
      });
    });

    it('turns depth writes off in the globe view so layers stay visible', () => {
      renderBaseMap({ defaultView: '3D' });

      expect(capturedDeckParameters).toMatchObject({
        depthCompare: 'always',
        depthTest: false,
        depthWriteEnabled: false,
      });
    });

    it('lets consumer parameters override the globe default', () => {
      installFakeMap(createFakeMap());

      render(
        <BaseMap
          defaultView='3D'
          id={newId()}
          parameters={{ depthWriteEnabled: true }}
        />,
      );

      expect(capturedDeckParameters).toMatchObject({
        depthWriteEnabled: true,
      });
    });

    it('keeps the same parameters object across camera-driven re-renders', () => {
      // Arrange
      const { id } = renderBaseMap();
      const initial = capturedDeckParameters;
      const rendersBefore = deckRenderCount;

      // Act
      act(() => {
        cameraStore.set(id, { zoom: cameraStore.get(id).zoom + 1 });
      });

      // Assert
      expect(deckRenderCount).toBeGreaterThan(rendersBefore);
      expect(initial).toBeDefined();
      expect(capturedDeckParameters).toBe(initial);
    });

    it('keeps consumer overrides winning in the globe view after a parameters change', () => {
      // Arrange
      const { rerender } = renderBaseMap({
        defaultView: '3D',
        parameters: { depthWriteEnabled: true },
      });

      // Act
      rerender({
        defaultView: '3D',
        parameters: { depthWriteEnabled: true, depthBias: 5, blend: false },
      });

      // Assert
      expect(capturedDeckParameters).toMatchObject({
        depthWriteEnabled: true,
        depthBias: 5,
        blend: false,
        depthCompare: PARAMETERS.depthCompare,
      });
    });

    it('keeps the same widgets array across re-renders when none is provided', () => {
      // Arrange
      const { id } = renderBaseMap();
      const initial = capturedDeckWidgets;
      const rendersBefore = deckRenderCount;

      // Act
      act(() => {
        cameraStore.set(id, { zoom: cameraStore.get(id).zoom + 1 });
      });

      // Assert
      expect(deckRenderCount).toBeGreaterThan(rendersBefore);
      expect(initial).toEqual([]);
      expect(capturedDeckWidgets).toBe(initial);
    });

    it('passes a consumer widgets array through by identity', () => {
      // Arrange
      const widgets: NonNullable<BaseMapProps['widgets']> = [];

      // Act
      renderBaseMap({ widgets });

      // Assert
      expect(capturedDeckWidgets).toBe(widgets);
    });

    it('follows the view when it changes at runtime', () => {
      const id = newId();
      installFakeMap(createFakeMap());
      const emitSetView = (view: ViewType) => {
        act(() => {
          Broadcast.getInstance<CameraEvent>().emit(CameraEventTypes.setView, {
            id,
            view,
          });
        });
      };

      render(<BaseMap id={id} defaultView='2D' />);

      expect(capturedDeckParameters).toMatchObject({
        depthWriteEnabled: true,
      });

      emitSetView('3D');

      expect(capturedDeckParameters).toMatchObject({
        depthWriteEnabled: false,
      });

      emitSetView('2D');

      expect(capturedDeckParameters).toMatchObject({
        depthWriteEnabled: true,
      });
    });
  });

  describe('options, styles, errors, and load handling', () => {
    it('reapplies a changed maxZoom exactly once', () => {
      const id = newId();
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);
      const { rerender } = render(
        <BaseMap id={id} mapLibreOptions={{ maxZoom: 18 }} />,
      );

      expect(fakeMap.setMaxZoom).toHaveBeenCalledExactlyOnceWith(18);

      rerender(<BaseMap id={id} mapLibreOptions={{ maxZoom: 10 }} />);

      expect(fakeMap.setMaxZoom).toHaveBeenCalledTimes(2);
      expect(fakeMap.setMaxZoom).toHaveBeenLastCalledWith(10);
    });

    it('keeps handlers disabled by map events when options are recreated with the same values', () => {
      // Arrange
      const id = newId();
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);
      const { rerender } = render(
        <BaseMap id={id} mapLibreOptions={{ minZoom: 3, scrollZoom: true }} />,
      );

      act(() => {
        Broadcast.getInstance<MapEventType>().emit(MapEvents.disableZoom, {
          id,
        });
      });
      fakeMap.boxZoom.enable.mockClear();
      fakeMap.scrollZoom.enable.mockClear();
      fakeMap.setMinZoom.mockClear();

      // Act: a parent re-render hands BaseMap a new options object, same values.
      rerender(
        <BaseMap id={id} mapLibreOptions={{ minZoom: 3, scrollZoom: true }} />,
      );

      // Assert
      expect(fakeMap.scrollZoom.enable).not.toHaveBeenCalled();
      expect(fakeMap.boxZoom.enable).not.toHaveBeenCalled();
      expect(fakeMap.setMinZoom).not.toHaveBeenCalled();
    });

    it('applies a handler option when its value changes', () => {
      // Arrange
      const id = newId();
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);
      const { rerender } = render(
        <BaseMap id={id} mapLibreOptions={{ dragPan: true }} />,
      );
      fakeMap.dragPan.disable.mockClear();

      // Act
      rerender(<BaseMap id={id} mapLibreOptions={{ dragPan: false }} />);

      // Assert
      expect(fakeMap.dragPan.disable).toHaveBeenCalledTimes(1);
    });

    it.each([
      { key: 'boxZoom', object: undefined },
      { key: 'dragPan', object: { linearity: 0.3 } },
      { key: 'keyboard', object: undefined },
      { key: 'scrollZoom', object: { around: 'center' } },
      { key: 'touchPitch', object: { around: 'center' } },
      { key: 'touchZoomRotate', object: { around: 'center' } },
    ] as const)(
      'applies the $key handler option only for boolean values',
      ({ key, object }) => {
        // Arrange
        const optionProps = (value: unknown) =>
          key === 'boxZoom'
            ? { boxZoom: value as boolean }
            : { mapLibreOptions: { [key]: value } as MapLibreOptions };

        const enabled = renderBaseMap(optionProps(true));
        const disabled = renderBaseMap(optionProps(false));

        // Assert
        expect(enabled.map[key].enable).toHaveBeenCalledTimes(1);
        expect(enabled.map[key].disable).not.toHaveBeenCalled();
        expect(disabled.map[key].disable).toHaveBeenCalledTimes(1);
        expect(disabled.map[key].enable).not.toHaveBeenCalled();

        if (object) {
          const configured = renderBaseMap(optionProps(object));

          expect(configured.map[key].enable).not.toHaveBeenCalled();
          expect(configured.map[key].disable).not.toHaveBeenCalled();
        }
      },
    );

    it('applies minPitch, maxBounds and renderWorldCopies once and re-applies only changed values', () => {
      // Arrange
      const { map, rerender } = renderBaseMap({
        mapLibreOptions: {
          minPitch: 10,
          maxBounds: WORLD_BOUNDS,
          renderWorldCopies: false,
        },
      });

      expect(map.setMinPitch).toHaveBeenCalledExactlyOnceWith(10);
      expect(map.setMaxBounds).toHaveBeenCalledExactlyOnceWith(WORLD_BOUNDS);
      expect(map.setRenderWorldCopies).toHaveBeenCalledExactlyOnceWith(false);

      // Act: only `minPitch` changes; the bounds keep their identity.
      rerender({
        mapLibreOptions: {
          minPitch: 20,
          maxBounds: WORLD_BOUNDS,
          renderWorldCopies: false,
        },
      });

      // Assert
      expect(map.setMinPitch).toHaveBeenCalledTimes(2);
      expect(map.setMinPitch).toHaveBeenLastCalledWith(20);
      expect(map.setMaxBounds).toHaveBeenCalledTimes(1);
      expect(map.setRenderWorldCopies).toHaveBeenCalledTimes(1);
    });

    it.each([
      { props: { enableRbz: true }, boxZoom: false },
      { props: {}, boxZoom: true },
      { props: { enableRbz: true, boxZoom: true }, boxZoom: true },
    ])(
      'constructs the map with boxZoom $boxZoom for $props',
      ({ props, boxZoom }) => {
        // Act
        renderBaseMap(props);

        // Assert
        expect(capturedMapProps?.boxZoom).toBe(boxZoom);
      },
    );

    it('ignores locked camera options passed at runtime', () => {
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);
      const unsafeOptions = {
        zoom: 99,
        pitch: 50,
        maxPitch: 4,
      } as unknown as MapLibreOptions;

      render(
        <BaseMap
          id={newId()}
          initialViewState={{ longitude: 7, latitude: 6, zoom: 3 }}
          mapLibreOptions={unsafeOptions}
        />,
      );

      expect(capturedMapProps).toMatchObject({
        zoom: 3,
        pitch: 0,
        maxPitch: MAX_PITCH,
      });
      expect(fakeMap.setMaxPitch).not.toHaveBeenCalled();
    });

    it('preserves the current projection when the style URL changes', () => {
      const id = newId();
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);
      const { rerender } = render(
        <BaseMap id={id} defaultView='3D' styleUrl='first-style' />,
      );

      rerender(<BaseMap id={id} defaultView='3D' styleUrl='next-style' />);

      expect(fakeMap.setStyle).toHaveBeenCalledExactlyOnceWith('next-style', {
        diff: true,
      });

      act(() => {
        fakeMap.emit('style.load');
      });

      expect(fakeMap.setProjection).toHaveBeenCalledExactlyOnceWith({
        type: 'globe',
      });
    });

    it('reports map errors without removing the map', () => {
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      const errorEvent = { error: new Error('tile load failed') };

      render(<BaseMap id={newId()} />);

      act(() => {
        fakeMap.emit('error', errorEvent);
      });

      expect(consoleError).toHaveBeenCalledExactlyOnceWith(errorEvent);
      expect(fakeMap.remove).not.toHaveBeenCalled();
    });

    it('applies projection before calling onLoad once per map instance', () => {
      const id = newId();
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);
      const calls: string[] = [];
      fakeMap.setProjection.mockImplementation(() => {
        calls.push('setProjection');
      });
      const firstOnLoad = vi.fn(() => {
        calls.push('onLoad');
      });
      const secondOnLoad = vi.fn();
      const { rerender } = render(
        <BaseMap id={id} defaultView='3D' onLoad={firstOnLoad} />,
      );

      act(() => {
        fireMapLoad();
      });
      rerender(<BaseMap id={id} defaultView='3D' onLoad={secondOnLoad} />);
      act(() => {
        fireMapLoad();
      });

      expect(calls).toEqual(['setProjection', 'onLoad']);
      expect(firstOnLoad).toHaveBeenCalledExactlyOnceWith();
      expect(secondOnLoad).not.toHaveBeenCalled();
    });
  });

  describe('MapLibre handler and maxPitch invariants', () => {
    // `maxPitch` is constant across views; see the note on `mapOptions` in
    // index.tsx for why toggling it per view broke 2D → 2.5D.
    function flipView(id: UniqueId, view: ViewType): void {
      act(() => {
        Broadcast.getInstance<CameraEvent>().emit(CameraEventTypes.setView, {
          id,
          view,
        });
      });
    }

    it.each(['2D', '2.5D', '3D'] as const)(
      'keeps MapLibre rotate/pitch off and a constant maxPitch in the %s view',
      (view) => {
        installFakeMap(createFakeMap());

        render(<BaseMap id={newId()} defaultView={view} />);

        expect(capturedMapProps).toMatchObject({
          dragRotate: false,
          pitchWithRotate: false,
          maxPitch: MAX_PITCH,
        });
      },
    );

    it('keeps a 2D view flat when MapLibre reports a tilted camera through onMove', () => {
      // With a constant ceiling, MapLibre no longer clamps a touch or keyboard
      // tilt in 2D; the camera store's 2D variant is what zeroes it.
      // Arrange
      const { id, map } = renderBaseMap({ defaultView: '2D' });

      map.getPitch.mockReturnValue(45);

      // Act
      act(() => {
        map.emit('move');
      });

      // Assert
      expect(cameraStore.get(id)).toMatchObject({ view: '2D', pitch: 0 });
    });

    it('keeps the 60° tilt after a UI toggle flips 2D → 2.5D', () => {
      // Regression: with a per-view ceiling, `maxPitch` changed in the same
      // render as the pitch, and the Map mock's echo (like maplibre-gl 5.17.0+)
      // wrote the pre-flip pitch 0 back into the store.
      const id = newId();
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);

      render(<BaseMap id={id} defaultView='2D' />);

      expect(capturedMapProps).toMatchObject({ pitch: 0 });

      flipView(id, '2.5D');

      expect(cameraStore.get(id).pitch).toBe(60);
      expect(fakeMap.jumpTo).toHaveBeenCalledWith(
        expect.objectContaining({ pitch: 60 }),
      );
    });

    it('flattens the map when a UI toggle flips 2.5D → 2D', () => {
      // The store's `setView` handler must zero the pitch on the way out of
      // 2.5D; a pitch left in the store would otherwise render a tilted "2D"
      // map until the next pan re-synced it.
      const id = newId();
      const fakeMap = createFakeMap();
      installFakeMap(fakeMap);

      render(<BaseMap id={id} defaultView='2.5D' />);

      expect(capturedMapProps).toMatchObject({
        maxPitch: MAX_PITCH,
        pitch: 60,
      });

      flipView(id, '2D');

      expect(fakeMap.jumpTo).toHaveBeenCalledWith(
        expect.objectContaining({ pitch: 0 }),
      );
    });
  });
});

describe('stripLockedMapLibreOptions', () => {
  // Type alias for tests that need to inject keys outside the public
  // `MapLibreOptions` surface (which omits locked keys). Casts via `unknown`
  // are required to exercise the function's defensive behavior against
  // runtime inputs that include locked keys.
  type UnsafeInput = Partial<MapOptions>;

  it('should return an empty object when input is undefined', () => {
    const result = stripLockedMapLibreOptions(undefined);

    expect(result).toEqual({});
  });

  it('should return an empty object when input is empty', () => {
    const result = stripLockedMapLibreOptions({});

    expect(result).toEqual({});
  });

  it('should pass through non-locked keys unchanged', () => {
    const transformRequest = TRANSFORM_REQUEST;
    const input: MapLibreOptions = {
      transformRequest,
      maxBounds: WORLD_BOUNDS,
      minZoom: 2,
      maxZoom: 18,
      locale: { 'AttributionControl.ToggleAttribution': 'Toggle' },
    };

    const result = stripLockedMapLibreOptions(input);

    expect(result).toEqual(input);
  });

  it.each(LOCKED_MAP_LIBRE_OPTION_KEYS)(
    'should strip locked key %s',
    (lockedKey) => {
      const unsafe: UnsafeInput = { [lockedKey]: 'arbitrary' };
      const input = unsafe as unknown as MapLibreOptions;

      const result = stripLockedMapLibreOptions(input);

      expect(result).toEqual({});
    },
  );

  it('should preserve reference equality for passthrough values', () => {
    const transformRequest = TRANSFORM_REQUEST;

    const result = stripLockedMapLibreOptions({ transformRequest });

    expect(result.transformRequest).toBe(transformRequest);
  });

  it('should keep only passthrough keys when input mixes locked and passthrough', () => {
    const transformRequest = TRANSFORM_REQUEST;
    const unsafe: UnsafeInput = {
      transformRequest,
      container: 'evil-container',
      zoom: 99,
      maxBounds: WORLD_BOUNDS,
    };
    const input = unsafe as unknown as MapLibreOptions;

    const result = stripLockedMapLibreOptions(input);

    expect(result).toEqual({
      transformRequest,
      maxBounds: WORLD_BOUNDS,
    });
  });

  it('should not mutate the input object', () => {
    const transformRequest = TRANSFORM_REQUEST;
    const unsafe: UnsafeInput = { transformRequest, container: 'evil' };
    const input = unsafe as unknown as MapLibreOptions;
    const snapshot = { ...input };

    stripLockedMapLibreOptions(input);

    expect(input).toEqual(snapshot);
  });
});
