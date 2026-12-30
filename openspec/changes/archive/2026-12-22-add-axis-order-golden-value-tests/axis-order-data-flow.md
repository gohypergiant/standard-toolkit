# Axis-order data flow

```mermaid
flowchart LR
  Hover[Map hover or drag\n[longitude, latitude]] --> Format[formatCoordinate]
  Format --> Grid[Grid formatter input\n[latitude, longitude]]
  Hover --> Measure[useMeasurement]
  Measure --> Geodesy[distance and bearing\n[longitude, latitude]]

  Field[CoordinateField\n{ lat, lon }] --> Segments[Display segments]
  Segments --> FieldGrid[UTM and MGRS parts\n[latitude, longitude]]

  Grid --> Golden[Exact formatter golden values]
  Geodesy --> Golden
  FieldGrid --> Golden
```

The illustrated boundaries are the locations where a two-number coordinate must retain its documented axis order.
