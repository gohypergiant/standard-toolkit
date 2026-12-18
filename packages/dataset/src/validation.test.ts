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

import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  anyDatasetSchema,
  validateDatasetConfig,
  validateSchema,
} from './validation';
import type {
  LayerDataset,
  LayerDataType,
  LayerServiceType,
} from './types/datasets';

const genericDatasetConfig = <
  T extends LayerDataType,
  S extends LayerServiceType,
>(
  t: T,
  s: S,
): LayerDataset<T, S> => ({
  id: 'this-test-id',
  level: 'generated',
  visible: true,
  mutatable: false,
  name: 'Unit test',
  description: 'Testing',
  serviceType: s,
  dataType: t,
  presentationTypes: { geometry: ['point', 'icon'] },
  fields: [],
  metadata: {
    table: 'unittest',
    positionFormat: 'XY',
    maxRequests: -1,
    geometryProperty: 'geometry',
    defaultFields: ['geometry'],
    filterDialect: 'cql',
  },
});

// == Positive space

describe('validateDatasetConfig - Service/Data Type Combinations', () => {
  it.each([
    ['GEOJSON', 'VTS'],
    ['GEOJSON', 'WMS'],
    ['GEOJSON', 'WFS'],
    ['GEOJSON', 'FS'],
    ['GEOJSON', 'REST'],
    ['ARROW', 'VTS'],
    ['ARROW', 'WMS'],
    ['ARROW', 'FS'],
    ['ARROW', 'REST'],
    ['Unknown', 'Unknown'],
    ['Unknown', 'REST'],
  ] as const)('should validate %s/%s combination', (dataType, serviceType) => {
    const ds = genericDatasetConfig(dataType, serviceType);

    expect(() => validateDatasetConfig(ds)).not.toThrow();
  });
});

describe('validateDatasetConfig - Optional Fields', () => {
  it('should validate with minimal required fields', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      metadata: {
        table: 'test',
        geometryProperty: 'geom',
        defaultFields: ['geom'],
      },
    };

    expect(() => validateDatasetConfig(ds)).not.toThrow();
  });

  it('should validate with all optional fields present', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      metadata: {
        table: 'test',
        serviceUrls: ['https://example.com'],
        serviceVersion: '1.0.0',
        serviceLayer: 'layer1',
        backend: 'geoserver',
        vendorParams: {
          formatOptions: 'includeFids:false;batchSize:10000',
          viewparams: 'minMagnitude:5.0',
        },
        idProperty: 'id',
        geometryProperty: 'geom',
        minZoom: 0,
        maxZoom: 20,
        positionFormat: 'XYZ' as const,
        maxRequests: 10,
        refetchInterval: 5000,
        defaultFields: ['geom'],
        batchSize: 100,
        filterDialect: 'cql' as const,
      },
    };

    expect(() => validateDatasetConfig(ds)).not.toThrow();
  });
});

describe('validateDatasetConfig - Backend and Vendor Parameters', () => {
  it('should validate known WFS backend types', () => {
    const backends = ['geoserver', 'mapserver', 'qgis'];

    backends.forEach((backend) => {
      const ds = {
        ...genericDatasetConfig('ARROW', 'WFS'),
        metadata: {
          ...genericDatasetConfig('ARROW', 'WFS').metadata,
          backend,
        },
      };

      expect(() => validateDatasetConfig(ds)).not.toThrow();
    });
  });

  it('should validate arbitrary backend strings', () => {
    const backends = ['custom-backend', 'my-server', 'backend-v2'];

    backends.forEach((backend) => {
      const ds = {
        ...genericDatasetConfig('ARROW', 'WFS'),
        metadata: {
          ...genericDatasetConfig('ARROW', 'WFS').metadata,
          backend,
        },
      };

      expect(() => validateDatasetConfig(ds)).not.toThrow();
    });
  });

  it('should validate GeoServer vendor parameters', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      metadata: {
        ...genericDatasetConfig('ARROW', 'WFS').metadata,
        backend: 'geoserver',
        vendorParams: {
          formatOptions: 'includeFids:false;batchSize:10000',
          viewparams: 'minMagnitude:5.0;maxDepth:100',
        },
      },
    };

    expect(() => validateDatasetConfig(ds)).not.toThrow();
  });

  it('should validate arbitrary vendor parameters', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      metadata: {
        ...genericDatasetConfig('ARROW', 'WFS').metadata,
        backend: 'custom-backend',
        vendorParams: {
          customParam1: 'value1',
          customParam2: 42,
          customParam3: true,
          customParam4: { nested: 'object' },
          customParam5: ['array', 'of', 'values'],
        },
      },
    };

    expect(() => validateDatasetConfig(ds)).not.toThrow();
  });

  it('should validate empty vendor parameters object', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      metadata: {
        ...genericDatasetConfig('ARROW', 'WFS').metadata,
        backend: 'geoserver',
        vendorParams: {},
      },
    };

    expect(() => validateDatasetConfig(ds)).not.toThrow();
  });

  it('should validate backend without vendorParams', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      metadata: {
        ...genericDatasetConfig('ARROW', 'WFS').metadata,
        backend: 'geoserver',
      },
    };

    expect(() => validateDatasetConfig(ds)).not.toThrow();
  });

  it('should validate vendorParams without backend', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      metadata: {
        ...genericDatasetConfig('ARROW', 'WFS').metadata,
        vendorParams: {
          someParam: 'value',
        },
      },
    };

    expect(() => validateDatasetConfig(ds)).not.toThrow();
  });
});

describe('validateDatasetConfig - Field Validation', () => {
  it('should validate fields with availableValues', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      fields: [
        {
          id: 'status',
          visible: true,
          nullable: false,
          type: 'str' as const,
          label: 'Status',
          availableValues: [
            { name: 'active', label: 'Active' },
            { name: 'inactive', label: 'Inactive' },
          ],
        },
      ],
    };

    expect(() => validateDatasetConfig(ds)).not.toThrow();
  });

  it('should validate all field types', () => {
    const fieldTypes = [
      'bool',
      'date',
      'datetime',
      'f32',
      'f64',
      'geometry',
      'i32',
      'i64',
      'linestring',
      'multilinestring',
      'multipoint',
      'multipolygon',
      'point',
      'polygon',
      'str',
      'time',
    ] as const;

    fieldTypes.forEach((type) => {
      const ds = {
        ...genericDatasetConfig('ARROW', 'WFS'),
        fields: [
          {
            id: `field_${type}`,
            visible: true,
            nullable: true,
            type,
            label: `Test ${type}`,
          },
        ],
      };

      expect(() => validateDatasetConfig(ds)).not.toThrow();
    });
  });

  it.each(['Point', 'str[]', 'geom'])(
    'should reject unknown field type %s with a path-aware message',
    (type) => {
      const ds = {
        ...genericDatasetConfig('ARROW', 'WFS'),
        fields: [
          {
            id: 'f',
            visible: true,
            nullable: true,
            type,
            label: 'F',
          },
        ],
      };

      expect(() => validateDatasetConfig(ds)).toThrow('fields.0.type:');
    },
  );

  it('should validate a single geometry field named by geometryProperty', () => {
    const base = genericDatasetConfig('ARROW', 'WFS');
    const ds = {
      ...base,
      metadata: {
        ...base.metadata,
        geometryProperty: 'the_geom',
      },
      fields: [
        {
          id: 'shape',
          visible: true,
          nullable: false,
          type: 'geometry',
          label: 'Shape',
        },
      ],
    };

    expect(() => validateDatasetConfig(ds)).not.toThrow();
  });
});

const fieldWith = (availableValues: unknown) => ({
  ...genericDatasetConfig('ARROW', 'WFS'),
  fields: [
    {
      id: 'status',
      visible: true,
      nullable: false,
      type: 'str' as const,
      label: 'Status',
      availableValues,
    },
  ],
});

describe('validateDatasetConfig - Option Names', () => {
  it.each([['active'], [10], [-0], [true], [false]])(
    'accepts option name %j',
    (name) => {
      const ds = fieldWith([{ name, label: 'L' }]);

      expect(() => validateDatasetConfig(ds)).not.toThrow();
    },
  );

  it.each([
    [null],
    [{}],
    [[]],
    [Number.NaN],
    [Number.POSITIVE_INFINITY],
    [undefined],
  ])('rejects option name %j', (name) => {
    const ds = fieldWith([{ name, label: 'L' }]);

    expect(() => validateDatasetConfig(ds)).toThrow(
      'fields.0.availableValues.0.name:',
    );
  });

  it.each([[10], [undefined]])('rejects option label %j', (label) => {
    const ds = fieldWith([{ name: 'a', label }]);

    expect(() => validateDatasetConfig(ds)).toThrow(
      'fields.0.availableValues.0.label:',
    );
  });

  it.each([[10], [-0], ['10']])('preserves option name %j', (name) => {
    const result = validateDatasetConfig(fieldWith([{ name, label: 'L' }]));

    expect(Object.is(result.fields[0]?.availableValues?.[0]?.name, name)).toBe(
      true,
    );
  });

  it('accepts a numeric name on a str field', () => {
    const ds = fieldWith([{ name: 1, label: 'One' }]);

    expect(() => validateDatasetConfig(ds)).not.toThrow();
  });

  it('accepts an empty availableValues', () => {
    expect(() => validateDatasetConfig(fieldWith([]))).not.toThrow();
  });

  it('reports a path-aware message for a null name', () => {
    const ds = fieldWith([
      { name: 'a', label: 'A' },
      { name: 'b', label: 'B' },
      { name: null, label: 'C' },
    ]);

    expect(() => validateDatasetConfig(ds)).toThrow(
      /^Validation failed:[\s\S]*fields\.0\.availableValues\.2\.name:[\s\S]*string[\s\S]*number[\s\S]*boolean/,
    );
  });
});

// == Negative space

describe('validateDatasetConfig - Version Validation', () => {
  const withVersion = (serviceVersion?: string) => {
    const base = genericDatasetConfig('ARROW', 'WFS');

    return {
      ...base,
      metadata: { ...base.metadata, serviceVersion },
    };
  };

  it.each(['1.2', '1.x.3'])(
    'should reject %s with a path-aware message',
    (v) => {
      expect(() => validateDatasetConfig(withVersion(v))).toThrow(
        'metadata.serviceVersion: Invalid version: must be x.y.z',
      );
    },
  );

  it('should accept an omitted version', () => {
    expect(() => validateDatasetConfig(withVersion())).not.toThrow();
  });

  it('should preserve the runtime value of a valid version', () => {
    expect(
      validateDatasetConfig(withVersion('2.0.0')).metadata.serviceVersion,
    ).toBe('2.0.0');
  });

  it('should keep the regex pattern in the input JSON Schema', () => {
    const json = z.toJSONSchema(anyDatasetSchema, {
      io: 'input',
    }) as unknown as {
      properties: {
        metadata: {
          properties: { serviceVersion: { pattern?: string } };
        };
      };
    };

    expect(json.properties.metadata.properties.serviceVersion.pattern).toBe(
      '^\\d+\\.\\d+\\.\\d+$',
    );
  });

  it('should reject invalid version formats', () => {
    const invalidVersions = ['1.0', '1', 'v1.0.0', '1.0.0-beta', '1.0.0.0'];

    invalidVersions.forEach((version) => {
      const ds = {
        ...genericDatasetConfig('ARROW', 'WFS'),
        metadata: {
          ...genericDatasetConfig('ARROW', 'WFS').metadata,
          serviceVersion: version,
        },
      };

      expect(() => validateDatasetConfig(ds)).toThrow(
        'Invalid version: must be x.y.z',
      );
    });
  });
});

describe('validateDatasetConfig - Required Fields', () => {
  it('should reject missing geometryProperty', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      metadata: {
        table: 'test',
        defaultFields: ['field1'],
        // geometryProperty is missing
      },
    };

    expect(() => validateDatasetConfig(ds)).toThrow();
  });
});

describe('validateDatasetConfig - Field Type Validation', () => {
  it('should reject invalid field types', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      fields: [
        {
          id: 'bad',
          visible: true,
          nullable: false,
          type: 'invalid_type', // Not in enum
          label: 'Bad',
        },
      ],
    };

    expect(() => validateDatasetConfig(ds)).toThrow();
  });
});

describe('validateDatasetConfig - Enum Validation', () => {
  it('should reject invalid positionFormat', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      metadata: {
        ...genericDatasetConfig('ARROW', 'WFS').metadata,
        positionFormat: 'XYZW', // Not XY or XYZ
      },
    };

    expect(() => validateDatasetConfig(ds)).toThrow();
  });

  it('should reject invalid filterDialect', () => {
    const ds = {
      ...genericDatasetConfig('ARROW', 'WFS'),
      metadata: {
        ...genericDatasetConfig('ARROW', 'WFS').metadata,
        filterDialect: 'sql', // Not cql or gml
      },
    };

    expect(() => validateDatasetConfig(ds)).toThrow();
  });
});

// == Generic func

describe('validateSchema', () => {
  it('should create a reusable validator', () => {
    const schema = z.object({ name: z.string(), age: z.number() });
    const validate = validateSchema(schema);

    const valid = { name: 'Alice', age: 30 };
    expect(validate(valid)).toEqual(valid);
  });

  it('should format multiple validation errors', () => {
    const schema = z.object({
      name: z.string(),
      age: z.number(),
      email: z.string().email(),
    });
    const validate = validateSchema(schema);

    const invalid = { name: 123, age: 'thirty', email: 'not-an-email' };

    expect(() => validate(invalid)).toThrow('Validation failed:');
    expect(() => validate(invalid)).toThrow('name:');
    expect(() => validate(invalid)).toThrow('age:');
    expect(() => validate(invalid)).toThrow('email:');
  });

  it('should handle nested validation errors', () => {
    const schema = z.object({
      user: z.object({
        profile: z.object({
          name: z.string(),
        }),
      }),
    });
    const validate = validateSchema(schema);

    const invalid = { user: { profile: { name: 123 } } };

    expect(() => validate(invalid)).toThrow('user.profile.name:');
  });

  it('should re-throw non-Zod errors', () => {
    const schema = z.string().refine(() => {
      throw new TypeError('Custom error');
    });
    const validate = validateSchema(schema);

    expect(() => validate('test')).toThrow(TypeError);
    expect(() => validate('test')).toThrow('Custom error');
  });
});
