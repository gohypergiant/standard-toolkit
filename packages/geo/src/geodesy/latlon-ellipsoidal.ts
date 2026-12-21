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

/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */
/* Geodesy tools for an ellipsoidal earth model                       (c) Chris Veness 2005-2024  */
/*                                                                                   MIT Licence  */
/* Core class for latlon-ellipsoidal-datum & latlon-ellipsoidal-referenceframe.                   */
/*                                                                                                */
/* www.movable-type.co.uk/scripts/latlong-convert-coords.html                                     */
/* www.movable-type.co.uk/scripts/geodesy-library.html#latlon-ellipsoidal                         */
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

import { parseDms, toLat, toLon, wrap90, wrap180 } from './dms';
import Vector3d, { toDegrees, toRadians } from './vector3d';
import type { Datum, Ellipsoid, GeoJsonPoint } from './types';

/**
 * A latitude/longitude point defines a geographic location on or above/below the earth’s surface,
 * measured in degrees from the equator & the International Reference Meridian and in metres above
 * the ellipsoid, and based on a given datum.
 *
 * As so much modern geodesy is based on WGS-84 (as used by GPS), this module includes WGS-84
 * ellipsoid parameters, and it has methods for converting geodetic (latitude/longitude) points to/from
 * geocentric cartesian points; the latlon-ellipsoidal-datum and latlon-ellipsoidal-referenceframe
 * modules provide transformation parameters for converting between historical datums and between
 * modern reference frames.
 *
 * This module is used for both trigonometric geodesy (eg latlon-ellipsoidal-vincenty) and n-vector
 * geodesy (eg latlon-nvector-ellipsoidal), and also for UTM/MGRS mapping.
 *
 * @module latlon-ellipsoidal
 */

/*
 * Ellipsoid parameters; exposed through static getter below.
 *
 * The only ellipsoid defined is WGS84, for use in utm/mgrs, vincenty, nvector.
 */
const ellipsoids: Wgs84Ellipsoids = {
  WGS84: { a: 6378137, b: 6356752.314245, f: 1 / 298.257223563 },
};

/*
 * Datums; exposed through static getter below.
 *
 * The only datum defined is WGS84, for use in utm/mgrs, vincenty, nvector.
 */
const datums: Wgs84Datums = {
  WGS84: {
    ellipsoid: ellipsoids.WGS84,
    transform: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  },
};

// freeze static properties
Object.freeze(ellipsoids.WGS84);
Object.freeze(datums.WGS84);

type Wgs84Ellipsoids = Record<'WGS84', Ellipsoid>;
type Wgs84Datums = Record<'WGS84', Datum>;
type ReferenceFrame = {
  ellipsoid: Ellipsoid;
};

type CoordinateInput = number | string;
type CoordinateValue = CoordinateInput | null | undefined;
type HeightValue = number | string | null | undefined;
type PointFormat = 'd' | 'dm' | 'dms' | 'n';

type LatLonObject = {
  lat?: CoordinateInput;
  latitude?: CoordinateInput;
  lon?: CoordinateInput;
  lng?: CoordinateInput;
  longitude?: CoordinateInput;
  height?: number | string;
};

type ParsedPoint = {
  lat: number;
  lon: number;
  height: number;
};

function isCoordinateInput(value: unknown): value is CoordinateInput {
  return typeof value === 'number' || typeof value === 'string';
}

function isNumericLike(value: unknown): value is number | string {
  return (
    isCoordinateInput(value) && !Number.isNaN(Number.parseFloat(String(value)))
  );
}

function isLatLonObject(value: unknown): value is LatLonObject | GeoJsonPoint {
  return typeof value === 'object' && value !== null;
}

function isGeoJsonPoint(
  value: LatLonObject | GeoJsonPoint,
): value is GeoJsonPoint {
  return (
    'type' in value &&
    value.type === 'Point' &&
    Array.isArray(value.coordinates)
  );
}

function normalizeAngleValue(
  value: CoordinateValue,
  label: string,
  wrapCoordinate: (degrees: number) => number,
): number {
  if (value == null) {
    throw new TypeError(`invalid ${label} ‘${value}’`);
  }

  const numericValue = typeof value === 'number' ? value : Number(value);
  const normalized = Number.isFinite(numericValue)
    ? wrapCoordinate(numericValue)
    : wrapCoordinate(parseDms(value));

  if (Number.isNaN(normalized)) {
    throw new TypeError(`invalid ${label} ‘${value}’`);
  }

  return normalized;
}

function normalizeLatitudeValue(value: CoordinateValue, label: string): number {
  return normalizeAngleValue(value, label, wrap90);
}

function normalizeLongitudeValue(
  value: CoordinateValue,
  label: string,
): number {
  return normalizeAngleValue(value, label, wrap180);
}

function normalizeHeightValue(value: HeightValue): number {
  if (value == null) {
    throw new TypeError(`invalid height ‘${value}’`);
  }

  const normalized = Number(value);
  if (Number.isNaN(normalized)) {
    throw new TypeError(`invalid height ‘${value}’`);
  }

  return normalized;
}

function parseLatitudeValue(value: unknown): number {
  return isCoordinateInput(value) ? wrap90(parseDms(value)) : Number.NaN;
}

function parseLongitudeValue(value: unknown): number {
  return isCoordinateInput(value) ? wrap180(parseDms(value)) : Number.NaN;
}

function parseHeightValue(value: HeightValue | undefined): number {
  return value === undefined ? 0 : normalizeHeightValue(value);
}

function parseObjectPoint(
  input: LatLonObject | GeoJsonPoint,
  overrideHeight: HeightValue | undefined,
): ParsedPoint {
  if (isGeoJsonPoint(input)) {
    const [lon, lat, height] = input.coordinates;
    const parsedPoint = {
      lat: parseLatitudeValue(lat),
      lon: parseLongitudeValue(lon),
      height: parseHeightValue(overrideHeight ?? height),
    };

    if (Number.isNaN(parsedPoint.lat) || Number.isNaN(parsedPoint.lon)) {
      throw new TypeError(`invalid point ‘${JSON.stringify(input)}’`);
    }

    return parsedPoint;
  }

  const parsedPoint = {
    lat: parseLatitudeValue(input.latitude ?? input.lat),
    lon: parseLongitudeValue(input.longitude ?? input.lng ?? input.lon),
    height: parseHeightValue(overrideHeight ?? input.height),
  };

  if (Number.isNaN(parsedPoint.lat) || Number.isNaN(parsedPoint.lon)) {
    throw new TypeError(`invalid point ‘${JSON.stringify(input)}’`);
  }

  return parsedPoint;
}

function parseCommaSeparatedPoint(
  input: string,
  height: HeightValue,
  commaIndex = input.indexOf(','),
): ParsedPoint {
  const lat = input.slice(0, commaIndex);
  const lon = input.slice(commaIndex + 1);
  const parsedPoint = {
    lat: parseLatitudeValue(lat),
    lon: parseLongitudeValue(lon),
    height: parseHeightValue(height),
  };

  if (Number.isNaN(parsedPoint.lat) || Number.isNaN(parsedPoint.lon)) {
    throw new TypeError(`invalid point ‘${input}’`);
  }

  return parsedPoint;
}

function parsePointArguments(
  lat: unknown,
  lon: unknown,
  height: HeightValue,
): ParsedPoint {
  const parsedPoint = {
    lat: parseLatitudeValue(lat),
    lon: parseLongitudeValue(lon),
    height: parseHeightValue(height),
  };

  if (Number.isNaN(parsedPoint.lat) || Number.isNaN(parsedPoint.lon)) {
    throw new TypeError(`invalid point ‘${[lat, lon, height].toString()}’`);
  }

  return parsedPoint;
}

/* LatLonEllipsoidal - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

/**
 * Latitude/longitude points on an ellipsoidal model earth, with ellipsoid parameters and methods
 * for converting points to/from cartesian (ECEF) coordinates.
 *
 * This is the core class, which will usually be used via LatLonEllipsoidalDatum or
 * LatLonEllipsoidal_ReferenceFrame.
 */
class LatLonEllipsoidal {
  private _lat!: number;
  private _lon!: number;
  private _height!: number;
  _datum: Datum | undefined;
  referenceFrame: ReferenceFrame | undefined;
  epoch: number | undefined;
  /**
   * Creates a geodetic latitude/longitude point on a (WGS84) ellipsoidal model earth.
   *
   * Ellipsoidal LatLon is set without any datum / referenceFrame: these are set up in
   * LatLonEllipsoidalDatum / LatLonEllipsoidal_ReferenceFrame, or if calling LatLonEllipsoidal
   * directly, by manually setting this.datum / this.referenceFrame.
   *
   * @param  {number} lat - Latitude (in degrees).
   * @param  {number} lon - Longitude (in degrees).
   * @param  {number} [height=0] - Height above ellipsoid in metres.
   * @throws {TypeError} Invalid lat/lon/height.
   *
   * @example
   *   import LatLon from '/js/geodesy/latlon-ellipsoidal.js';
   *   const p = new LatLon(51.47788, -0.00147, 17);
   */
  constructor(lat: number, lon: number, height = 0) {
    this.lat = lat; // use setter to set lat
    this.lon = lon; // use setter to set lon
    this.height = height; // use setter to set height
  }

  /**
   * Latitude in degrees north from equator (including aliases lat, latitude): can be set as
   * numeric or hexagesimal (deg-min-sec); returned as numeric.
   */
  get lat(): number {
    return this._lat;
  }
  get latitude(): number {
    return this._lat;
  }
  set lat(lat: CoordinateValue) {
    this._lat = normalizeLatitudeValue(lat, 'lat');
  }
  set latitude(lat: CoordinateValue) {
    this._lat = normalizeLatitudeValue(lat, 'latitude');
  }

  /**
   * Longitude in degrees east from international reference meridian (including aliases lon, lng,
   * longitude): can be set as numeric or hexagesimal (deg-min-sec); returned as numeric.
   */
  get lon(): number {
    return this._lon;
  }
  get lng(): number {
    return this._lon;
  }
  get longitude(): number {
    return this._lon;
  }
  set lon(lon: number) {
    this._lon = normalizeLongitudeValue(lon, 'lon');
  }
  set lng(lon: number) {
    this._lon = normalizeLongitudeValue(lon, 'lng');
  }
  set longitude(lon: number) {
    this._lon = normalizeLongitudeValue(lon, 'longitude');
  }

  /**
   * Height in metres above ellipsoid.
   */
  get height(): number {
    return this._height;
  }
  set height(height: number) {
    this._height = normalizeHeightValue(height);
  }

  /**
   * Datum.
   *
   * Note this is replicated within LatLonEllipsoidal in order that a LatLonEllipsoidal object can
   * be monkey-patched to look like a LatLonEllipsoidalDatum, for Vincenty calculations on
   * different ellipsoids.
   *
   * @private
   */
  get datum(): Datum | undefined {
    return this._datum;
  }
  set datum(datum: Datum | undefined) {
    this._datum = datum;
  }

  /**
   * Ellipsoids with their parameters; this module only defines WGS84 parameters a = 6378137, b =
   * 6356752.314245, f = 1/298.257223563.
   *
   * @example
   *   const a = LatLon.ellipsoids.WGS84.a; // 6378137
   */
  static get ellipsoids(): Wgs84Ellipsoids {
    return ellipsoids;
  }

  /**
   * Datums; this module only defines WGS84 datum, hence no datum transformations.
   *
   * @example
   *   const a = LatLon.datums.WGS84.ellipsoid.a; // 6377563.396
   */
  static get datums(): typeof datums {
    return datums;
  }

  /**
   * Parses a latitude/longitude point from a variety of formats.
   *
   * Latitude & longitude (in degrees) can be supplied as two separate parameters, as a single
   * comma-separated lat/lon string, or as a single object with { lat, lon } or GeoJSON properties.
   *
   * The latitude/longitude values may be numeric or strings; they may be signed decimal or
   * deg-min-sec (hexagesimal) suffixed by compass direction (NSEW); a variety of separators are
   * accepted. Examples -3.62, '3 37 12W', '3°37′12″W'.
   *
   * Thousands/decimal separators must be comma/dot; use fromLocale to convert locale-specific
   * thousands/decimal separators.
   *
   * @param   args - Latitude and longitude as: numeric pair `(lat, lon, height?)`, DMS string `(dms, height?)`, or object `({lat, lon}, height?)`.
   * @returns {LatLon} Latitude/longitude point on WGS84 ellipsoidal model earth.
   * @throws  {TypeError} Invalid coordinate.
   *
   * @example
   *   const p1 = LatLon.parse(51.47788, -0.00147);              // numeric pair
   *   const p2 = LatLon.parse('51°28′40″N, 000°00′05″W', 17);   // dms string + height
   *   const p3 = LatLon.parse({ lat: 52.205, lon: 0.119 }, 17); // { lat, lon } object numeric + height
   */

  static parse(
    ...args:
      | [lat: number | string, lon: number | string, height?: number | string]
      | [dms: string, height?: number | string]
      | [
          point:
            | {
                lat?: number | string;
                latitude?: number | string;
                lon?: number | string;
                lng?: number | string;
                longitude?: number | string;
                height?: number | string;
              }
            | GeoJsonPoint,
          height?: number | string,
        ]
  ): LatLonEllipsoidal {
    if (
      isLatLonObject(args[0]) &&
      (args.length === 1 || isNumericLike(args[1]))
    ) {
      const point = parseObjectPoint(args[0], args[1]);
      return new LatLonEllipsoidal(point.lat, point.lon, point.height);
    }

    if (typeof args[0] === 'string') {
      const commaIndex = args[0].indexOf(',');

      if (commaIndex !== -1 && !args[0].includes(',', commaIndex + 1)) {
        const point = parseCommaSeparatedPoint(args[0], args[1], commaIndex);
        return new LatLonEllipsoidal(point.lat, point.lon, point.height);
      }
    }

    const point = parsePointArguments(args[0], args[1], args[2]);
    return new LatLonEllipsoidal(point.lat, point.lon, point.height); // 'new this' as may return subclassed types
  }

  /**
   * Converts ‘this’ point from (geodetic) latitude/longitude coordinates to (geocentric)
   * cartesian (x/y/z) coordinates.
   *
   * @returns {Cartesian} Cartesian point equivalent to lat/lon point, with x, y, z in metres from
   *   earth centre.
   */
  toCartesian(): Cartesian {
    // x = (ν+h)⋅cosφ⋅cosλ, y = (ν+h)⋅cosφ⋅sinλ, z = (ν⋅(1-e²)+h)⋅sinφ
    // where ν = a/√(1−e²⋅sinφ⋅sinφ), e² = (a²-b²)/a² or (better conditioned) 2⋅f-f²
    const ellipsoid = this.datum
      ? this.datum.ellipsoid
      : this.referenceFrame
        ? this.referenceFrame.ellipsoid
        : ellipsoids.WGS84;

    const latitudeRadians = toRadians(this.lat);
    const longitudeRadians = toRadians(this.lon);
    const height = this.height;
    const { a, f } = ellipsoid;

    const latitudeSine = Math.sin(latitudeRadians);
    const latitudeCosine = Math.cos(latitudeRadians);
    const longitudeSine = Math.sin(longitudeRadians);
    const longitudeCosine = Math.cos(longitudeRadians);

    const eSq = 2 * f - f * f; // 1st eccentricity squared ≡ (a²-b²)/a²
    const radiusOfCurvature =
      a / Math.sqrt(1 - eSq * latitudeSine * latitudeSine); // radius of curvature in prime vertical

    const x = (radiusOfCurvature + height) * latitudeCosine * longitudeCosine;
    const y = (radiusOfCurvature + height) * latitudeCosine * longitudeSine;
    const z = (radiusOfCurvature * (1 - eSq) + height) * latitudeSine;

    return new Cartesian(x, y, z);
  }

  /**
   * Checks if another point is equal to ‘this’ point.
   *
   * @param   {LatLon} point - Point to be compared against this point.
   * @returns {bool} True if points have identical latitude, longitude, height, and datum/referenceFrame.
   * @throws  {TypeError} Invalid point.
   *
   * @example
   *   const p1 = new LatLon(52.205, 0.119);
   *   const p2 = new LatLon(52.205, 0.119);
   *   const equal = p1.equals(p2); // true
   */
  equals(point: LatLonEllipsoidal): boolean {
    if (!(point instanceof LatLonEllipsoidal)) {
      throw new TypeError(`invalid point ‘${point}’`);
    }

    if (Math.abs(this.lat - point.lat) > Number.EPSILON) {
      return false;
    }
    if (Math.abs(this.lon - point.lon) > Number.EPSILON) {
      return false;
    }
    if (Math.abs(this.height - point.height) > Number.EPSILON) {
      return false;
    }
    if (this.datum !== point.datum) {
      return false;
    }
    if (this.referenceFrame !== point.referenceFrame) {
      return false;
    }
    if (this.epoch !== point.epoch) {
      return false;
    }

    return true;
  }

  /**
   * Returns a string representation of ‘this’ point, formatted as degrees, degrees+minutes, or
   * degrees+minutes+seconds.
   *
   * @param   {string} [format=d] - Format point as 'd', 'dm', 'dms', or 'n' for signed numeric.
   * @param   {number} [dp=4|2|0] - Number of decimal places to use: default 4 for d, 2 for dm, 0 for dms.
   * @param   {number} [dpHeight=null] - Number of decimal places to use for height; default is no height display.
   * @returns {string} Comma-separated formatted latitude/longitude.
   * @throws  {RangeError} Invalid format.
   *
   * @example
   *   const greenwich = new LatLon(51.47788, -0.00147, 46);
   *   const d = greenwich.toString();                        // 51.4779°N, 000.0015°W
   *   const dms = greenwich.toString('dms', 2);              // 51°28′40″N, 000°00′05″W
   *   const [lat, lon] = greenwich.toString('n').split(','); // 51.4779, -0.0015
   *   const dmsh = greenwich.toString('dms', 0, 0);          // 51°28′40″N, 000°00′06″W +46m
   */
  toString(
    format: PointFormat = 'd',
    dp: number | undefined = undefined,
    dpHeight: number | undefined = undefined,
  ): string {
    // note: explicitly set dp to undefined for passing through to toLat/toLon
    let coordinates: string;

    switch (format) {
      case 'n': {
        // signed numeric degrees
        const resolvedDp = dp ?? 4;
        const lat = this.lat.toFixed(resolvedDp);
        const lon = this.lon.toFixed(resolvedDp);
        coordinates = `${lat}, ${lon}`;
        break;
      }
      case 'd':
      case 'dm':
      case 'dms':
        coordinates = `${toLat(this.lat, format, dp)}, ${toLon(this.lon, format, dp)}`;
        break;
      default:
        throw new RangeError(`invalid format ‘${format}’`);
    }

    const height =
      dpHeight == null
        ? ''
        : `${this.height >= 0 ? ' +' : ' '}${this.height.toFixed(dpHeight)}m`;

    return `${coordinates}${height}`;
  }
}

/* Cartesian  - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */

/**
 * ECEF (earth-centered earth-fixed) geocentric cartesian coordinates.
 *
 * @extends Vector3d
 */
class Cartesian extends Vector3d {
  /**
   * Creates cartesian coordinate representing ECEF (earth-centric earth-fixed) point.
   *
   * @param {number} x - X coordinate in metres (=> 0°N,0°E).
   * @param {number} y - Y coordinate in metres (=> 0°N,90°E).
   * @param {number} z - Z coordinate in metres (=> 90°N).
   *
   * @example
   *   import { Cartesian } from '/js/geodesy/latlon-ellipsoidal.js';
   *   const coord = new Cartesian(3980581.210, -111.159, 4966824.522);
   */

  /**
   * Converts ‘this’ (geocentric) cartesian (x/y/z) coordinate to (geodetic) latitude/longitude
   * point on specified ellipsoid.
   *
   * Uses Bowring’s (1985) formulation for μm precision in concise form; ‘The accuracy of geodetic
   * latitude and height equations’, B R Bowring, Survey Review vol 28, 218, Oct 1985.
   *
   * @param   {LatLon.ellipsoids} [ellipsoid=WGS84] - Ellipsoid to use when converting point.
   * @returns {LatLon} Latitude/longitude point defined by cartesian coordinates, on given ellipsoid.
   * @throws  {TypeError} Invalid ellipsoid.
   *
   * @example
   *   const c = new Cartesian(4027893.924, 307041.993, 4919474.294);
   *   const p = c.toLatLon(); // 50.7978°N, 004.3592°E
   */
  toLatLon(ellipsoid: Ellipsoid = ellipsoids.WGS84): LatLonEllipsoidal {
    // note ellipsoid is available as a parameter for when toLatLon gets subclassed to
    // Ellipsoidal_Datum / Ellipsoidal_Referenceframe.
    if (!ellipsoid?.a) {
      throw new TypeError(`invalid ellipsoid ‘${ellipsoid}’`);
    }

    const { x, y, z } = this;
    const { a, b, f } = ellipsoid;

    const e2 = 2 * f - f * f; // 1st eccentricity squared ≡ (a²−b²)/a²
    const secondEccentricitySquared = e2 / (1 - e2); // 2nd eccentricity squared ≡ (a²−b²)/b²
    const distanceFromMinorAxis = Math.hypot(x, y); // distance from minor axis
    const polarRadius = Math.hypot(distanceFromMinorAxis, z); // polar radius

    // parametric latitude (Bowring eqn.17, replacing tanβ = z·a / p·b)
    const parametricLatitudeTangent =
      ((b * z) / (a * distanceFromMinorAxis)) *
      (1 + (secondEccentricitySquared * b) / polarRadius);
    const parametricLatitudeSine =
      parametricLatitudeTangent /
      Math.sqrt(1 + parametricLatitudeTangent * parametricLatitudeTangent);
    const parametricLatitudeCosine =
      parametricLatitudeSine / parametricLatitudeTangent;

    // geodetic latitude (Bowring eqn.18: tanφ = z+ε²⋅b⋅sin³β / p−e²⋅cos³β)
    const phi = Number.isNaN(parametricLatitudeCosine)
      ? 0
      : Math.atan2(
          z +
            secondEccentricitySquared *
              b *
              parametricLatitudeSine *
              parametricLatitudeSine *
              parametricLatitudeSine,
          distanceFromMinorAxis -
            e2 *
              a *
              parametricLatitudeCosine *
              parametricLatitudeCosine *
              parametricLatitudeCosine,
        );

    // longitude
    const delta = Math.atan2(y, x);

    // height above ellipsoid (Bowring eqn.7)
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const nu = a / Math.sqrt(1 - e2 * sinPhi * sinPhi); // length of the normal terminated by the minor axis
    const h = distanceFromMinorAxis * cosPhi + z * sinPhi - (a * a) / nu;

    const point = new LatLonEllipsoidal(toDegrees(phi), toDegrees(delta), h);

    return point;
  }

  /**
   * Returns a string representation of ‘this’ cartesian point.
   *
   * @param   {number} [dp=0] - Number of decimal places to use.
   * @returns {string} Comma-separated latitude/longitude.
   */
  override toString(dp = 0): string {
    const x = this.x.toFixed(dp);
    const y = this.y.toFixed(dp);
    const z = this.z.toFixed(dp);
    return `[${x},${y},${z}]`;
  }
}

/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

export default LatLonEllipsoidal;
export {
  compassPoint,
  fromLocale,
  getDmsSeparator,
  setDmsSeparator,
  toBrng,
  toDms,
  toLocale,
  wrap360,
} from './dms';
export { Cartesian, parseDms, toLat, toLon, Vector3d, wrap90, wrap180 };
