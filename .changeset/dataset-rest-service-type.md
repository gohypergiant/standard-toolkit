---
"@accelint/dataset": patch
---

`anyDatasetSchema` and `validateDatasetConfig` now accept `serviceType: 'REST'`. `LayerServiceType` and the `*RESTDataset` types already allowed it, but validation rejected those datasets.
