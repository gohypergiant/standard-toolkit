// __private-exports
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

export type Format = 'd' | 'dm' | 'dms';

export type Transform = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface Datum {
  ellipsoid: Ellipsoid;
  transform: Transform;
}

export interface Ellipsoid {
  a: number;
  b: number;
  f: number;
}

export type EllipsoidName =
  | 'Airy1830'
  | 'AiryModified'
  | 'Bessel1841'
  | 'Clarke1866'
  | 'Clarke1880IGN'
  | 'GRS80'
  | 'Intl1924'
  | 'WGS72'
  | 'WGS84';
export type DatumName =
  | 'ED50'
  | 'ETRS89'
  | 'Irl1975'
  | 'NAD27'
  | 'NAD83'
  | 'NTF'
  | 'OSGB36'
  | 'Potsdam'
  | 'TokyoJapan'
  | 'WGS72'
  | 'WGS84';

export type Ellipsoids = Record<EllipsoidName, Ellipsoid>;

export type Datums = Record<DatumName, Datum>;

export type Polygon<T> = T[];
export interface GeoJsonPoint {
  type: 'Point';
  coordinates: [number, number] | [number, number, number];
}

export type CoordinateInput = number | string;
export type CoordinateValue = CoordinateInput | null | undefined;

/** Plain-object form of a point; each axis may be given under any of its aliases. */
export type LatLonObject = {
  lat?: CoordinateInput;
  latitude?: CoordinateInput;
  lon?: CoordinateInput;
  lng?: CoordinateInput;
  longitude?: CoordinateInput;
};
export type HeightValue = number | string | null | undefined;
export type PointFormat = 'd' | 'dm' | 'dms' | 'n';
