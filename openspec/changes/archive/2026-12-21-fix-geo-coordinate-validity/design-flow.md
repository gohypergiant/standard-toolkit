# Coordinate validation flow

```mermaid
flowchart TD
  input[Coordinate string] --> lex[Lexical checks and bearing normalization]
  lex --> oneBearing{Exactly one
hemisphere letter?}
  oneBearing -- Yes --> invalid[Invalid Coordinate
errors + empty raw]
  oneBearing -- No --> parse[DD / DDM / DMS / MGRS / UTM parser]
  parse --> convert[Convert both halves to decimal values]
  convert --> validate{Finite values and
within axis limits?}
  validate -- No --> invalid
  validate -- Yes --> result[Valid Coordinate
raw + formatter cache]

  tuple[Tuple or object] --> numeric[Numeric normalization]
  numeric --> validate
```

The final numeric validation converges all input forms on the same `Coordinate`
validity guarantee without changing standalone parser return values.
