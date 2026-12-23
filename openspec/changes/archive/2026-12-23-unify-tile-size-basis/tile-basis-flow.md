# Tile-basis data flow

```mermaid
flowchart LR
  Deck[Deck view state\nzoom, bounds, width, height] --> Event[map:viewport]
  Event --> Store[viewportStore]
  Store --> Readout[ViewportSize / getViewportSize]
  Deck --> Grid[BaseGridLayer / getViewportBounds]
  Basis[Private 512-pixel\nWeb Mercator tile basis] --> Readout
  Basis --> Grid
  Readout --> Display[Localized ground-size readout]
  Grid --> Bounds[Grid viewport bounds]
```
