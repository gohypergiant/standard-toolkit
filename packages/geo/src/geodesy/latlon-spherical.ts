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
/* Latitude/longitude spherical geodesy tools                         (c) Chris Veness 2002-2024  */
/*                                                                                   MIT Licence  */
/* www.movable-type.co.uk/scripts/latlong.html                                                    */
/* www.movable-type.co.uk/scripts/geodesy-library.html#latlon-spherical                           */
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

import {
  isGeoJsonPoint,
  normalizeLatitudeValue,
  normalizeLongitudeValue,
  parseLatitudeValue,
  parseLongitudeValue,
} from './coordinate-values';
import { toLat, toLon, wrap180, wrap360 } from './dms';
import { toDegrees, toRadians } from './vector3d';
import type {
  CoordinateInput,
  GeoJsonPoint,
  LatLonObject,
  PointFormat,
  Polygon,
} from './types';

/** Literal forms accepted by `LatLonSpherical.parse`: 'lat,lon' string, { lat, lon } object, or GeoJSON Point. */
type PointLiteral = string | LatLonObject | GeoJsonPoint;

/** Anything accepted where a point is expected: a `LatLonSpherical` or a literal form to be parsed. */
type PointInput = LatLonSpherical | PointLiteral;

/** Pair of meridians (degrees, -180..180) where a great circle crosses a given latitude. */
type CrossingParallels = { lon1: number; lon2: number };

/** Arguments accepted by `LatLonSpherical.parse`: a `(lat, lon)` pair or a single point literal. */
type ParseArguments =
  | [lat: CoordinateInput, lon: CoordinateInput]
  | [point: PointLiteral];

/** Latitude/longitude in decimal degrees; a component is NaN when the input was invalid. */
type ParsedPoint = { lat: number; lon: number };

/**
 * Resolves a point, or any literal form `LatLonSpherical.parse` accepts, to a `LatLonSpherical`.
 *
 * @param   {PointInput} point - A point instance, 'lat,lon' string, { lat, lon } object or GeoJSON Point.
 * @returns {LatLonSpherical} The same instance if already a `LatLonSpherical`, otherwise a newly parsed point.
 * @throws  {TypeError} If a literal form cannot be parsed as a valid point.
 *
 * @remarks
 * Methods use this rather than reassigning their `point` parameter: `LatLonSpherical` is
 * structurally assignable to `LatLonObject`, so after `point = parse(point)` TypeScript still
 * treats `point` as `LatLonSpherical | LatLonObject`.
 */
function resolvePoint(point: PointInput): LatLonSpherical {
  return point instanceof LatLonSpherical
    ? point
    : LatLonSpherical.parse(point);
}

/**
 * Returns the polygon vertex at `index`, throwing a descriptive error if it does not exist.
 *
 * @param   {Polygon<LatLonSpherical>} polygon - Polygon (array of vertices) to read from.
 * @param   {number} index - Zero-based vertex index.
 * @returns {LatLonSpherical} The vertex at `index`.
 * @throws  {TypeError} If `polygon` has no vertex at `index` (e.g. an empty or single-point polygon).
 *
 * @remarks
 * Callers index within bounds they have already established, so this only throws for a polygon
 * with too few vertices. It replaces an incidental TypeError about reading properties of
 * `undefined` with a descriptive one.
 */
function vertexAt(
  polygon: Polygon<LatLonSpherical>,
  index: number,
): LatLonSpherical {
  const vertex = polygon[index];
  if (vertex === undefined) {
    throw new TypeError(`invalid polygon: no vertex at index ${index}`);
  }

  return vertex;
}

/* parse helpers; these return NaN components for invalid input, and `parse` reports the error  */

/** Parses `lat`/`lon` into numbers; an invalid component becomes NaN and `parse` throws. */
function parseCoordinatePair(lat: unknown, lon: unknown): ParsedPoint {
  return { lat: parseLatitudeValue(lat), lon: parseLongitudeValue(lon) };
}

function parseCommaSeparatedPoint(input: string): ParsedPoint {
  const [lat, lon] = input.split(',');
  return parseCoordinatePair(lat, lon);
}

function parseObjectPoint(input: LatLonObject | GeoJsonPoint): ParsedPoint {
  if (isGeoJsonPoint(input)) {
    const [lon, lat] = input.coordinates;
    return parseCoordinatePair(lat, lon);
  }

  // lat beats latitude, and lon beats lng beats longitude
  return parseCoordinatePair(
    input.lat ?? input.latitude,
    input.lon ?? input.lng ?? input.longitude,
  );
}

function parseArguments(args: ParseArguments): ParsedPoint {
  if (args.length === 2) {
    // regular (lat, lon) arguments
    return parseCoordinatePair(args[0], args[1]);
  }

  // single argument; the length check also rejects stray extra arguments from untyped callers
  const [point] = args;
  if (args.length === 1 && typeof point === 'string') {
    return parseCommaSeparatedPoint(point);
  }
  if (args.length === 1 && typeof point === 'object') {
    return parseObjectPoint(point);
  }

  // unsupported argument shape
  return { lat: Number.NaN, lon: Number.NaN };
}

/** Describes `parse` arguments for the `invalid point` error message; never throws. */
function describeArguments(args: readonly unknown[]): string {
  if (args.length === 1 && typeof args[0] === 'object') {
    try {
      return JSON.stringify(args[0]);
    } catch {
      // circular or otherwise unserializable; keep the intended `invalid point` error
      return String(args[0]);
    }
  }

  return args.toString();
}

/**
 * Runtime allow-list of `PointFormat` values accepted by `toString`.
 *
 * @remarks
 * Needed because the `PointFormat` type is erased at runtime and untyped (JS) callers can pass
 * anything. Must be kept in sync with `PointFormat` in `./types`.
 */
const POINT_FORMATS: ReadonlySet<string> = new Set(['d', 'dm', 'dms', 'n']);

/* shared spherical maths helpers  */

/**
 * Returns the angular distance between two points, by the haversine formula.
 *
 * @param   {number} phi1 - Latitude of the first point, in radians.
 * @param   {number} phi2 - Latitude of the second point, in radians.
 * @param   {number} deltaPhi - Latitude difference `phi2 - phi1`, in radians.
 * @param   {number} deltaLambda - Longitude difference, in radians.
 * @returns {number} Central angle between the points, in radians (multiply by radius for distance).
 */
function haversineAngle(
  phi1: number,
  phi2: number,
  deltaPhi: number,
  deltaLambda: number,
): number {
  const sinHalfDeltaPhi = Math.sin(deltaPhi / 2);
  const sinHalfDeltaLambda = Math.sin(deltaLambda / 2);
  const a =
    sinHalfDeltaPhi * sinHalfDeltaPhi +
    Math.cos(phi1) * Math.cos(phi2) * sinHalfDeltaLambda * sinHalfDeltaLambda;

  return 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Wraps a longitude difference so a rhumb line takes the shorter way across the anti-meridian.
 *
 * @param   {number} deltaLambda - Longitude difference, in radians.
 * @returns {number} Equivalent difference of at most π in magnitude, in radians.
 */
function shortestDeltaLambda(deltaLambda: number): number {
  if (Math.abs(deltaLambda) <= Math.PI) {
    return deltaLambda;
  }

  return deltaLambda > 0
    ? -(2 * Math.PI - deltaLambda)
    : 2 * Math.PI + deltaLambda;
}

/**
 * Returns the difference in Mercator-projected (isometric) latitude between two latitudes.
 *
 * @param   {number} phi1 - Start latitude, in radians.
 * @param   {number} phi2 - End latitude, in radians.
 * @returns {number} Isometric latitude difference Δψ, dimensionless (callers name it `lambdaPsi`).
 */
function mercatorStretch(phi1: number, phi2: number): number {
  return Math.log(
    Math.tan(phi2 / 2 + Math.PI / 4) / Math.tan(phi1 / 2 + Math.PI / 4),
  );
}

/**
 * Returns the Mercator ‘stretch factor’ q: how much longitude distances shrink with latitude.
 *
 * @param   {number} deltaPhi - Latitude difference, in radians.
 * @param   {number} lambdaPsi - Isometric latitude difference from `mercatorStretch`.
 * @param   {number} phi1 - Start latitude, in radians; used as the fallback on an E-W line.
 * @returns {number} `deltaPhi / lambdaPsi`, or `cos(phi1)` when `lambdaPsi` is near zero.
 *
 * @remarks
 * q is ill-conditioned along an E-W line (0/0), so an empirical tolerance (10e-12) is used to
 * detect it; machine epsilon is too small for this.
 */
function stretchFactor(
  deltaPhi: number,
  lambdaPsi: number,
  phi1: number,
): number {
  return Math.abs(lambdaPsi) > 10e-12 ? deltaPhi / lambdaPsi : Math.cos(phi1);
}

/**
 * Computes the angles shared by the cross-track and along-track calculations.
 *
 * @param   {LatLonSpherical} start - Start of the great-circle path.
 * @param   {LatLonSpherical} end - End of the great-circle path.
 * @param   {LatLonSpherical} point - Point measured against the path.
 * @param   {number} radius - Earth radius, in the same units as the caller's result.
 * @returns {{ delta13: number; theta12: number; theta13: number; deltaXT: number }}
 *   `delta13` is the start→point angular distance, `theta12` and `theta13` are the start→end and
 *   start→point initial bearings, and `deltaXT` is the cross-track angular distance (all radians).
 */
function pathAngles(
  start: LatLonSpherical,
  end: LatLonSpherical,
  point: LatLonSpherical,
  radius: number,
): { delta13: number; theta12: number; theta13: number; deltaXT: number } {
  const delta13 = start.distanceTo(point, radius) / radius;
  const theta13 = toRadians(start.initialBearingTo(point));
  const theta12 = toRadians(start.initialBearingTo(end));
  const deltaXT = Math.asin(Math.sin(delta13) * Math.sin(theta13 - theta12));

  return { delta13, theta12, theta13, deltaXT };
}

/**
 * Returns the initial bearing from each of two points towards the other, for
 * `LatLonSpherical.intersection`.
 *
 * @param   {number} phi1 - Latitude of the first point, in radians.
 * @param   {number} phi2 - Latitude of the second point, in radians.
 * @param   {number} deltaLambda - Longitude difference `lambda2 - lambda1`, in radians.
 * @param   {number} delta12 - Angular distance between the points, in radians (non-zero).
 * @returns {{ theta12: number; theta21: number }} Initial bearing from point 1 to point 2, and
 *   from point 2 to point 1, in radians (0..2π).
 *
 * @remarks
 * The `acos` arguments are clamped to [-1, 1] to guard against rounding errors.
 */
function initialFinalBearings(
  phi1: number,
  phi2: number,
  deltaLambda: number,
  delta12: number,
): { theta12: number; theta21: number } {
  const cosThetaA =
    (Math.sin(phi2) - Math.sin(phi1) * Math.cos(delta12)) /
    (Math.sin(delta12) * Math.cos(phi1));
  const cosThetaB =
    (Math.sin(phi1) - Math.sin(phi2) * Math.cos(delta12)) /
    (Math.sin(delta12) * Math.cos(phi2));
  const thetaA = Math.acos(Math.min(Math.max(cosThetaA, -1), 1)); // protect against rounding errors
  const thetaB = Math.acos(Math.min(Math.max(cosThetaB, -1), 1)); // protect against rounding errors

  return {
    theta12: Math.sin(deltaLambda) > 0 ? thetaA : 2 * Math.PI - thetaA,
    theta21: Math.sin(deltaLambda) > 0 ? 2 * Math.PI - thetaB : thetaB,
  };
}

/**
 * Returns whether a spherical polygon encloses a pole.
 *
 * @param   {Polygon<LatLonSpherical>} p - Polygon vertices as a closed ring (last vertex equals first).
 * @returns {boolean} True if the sum of course deltas around the polygon is about 0° rather than ±360°.
 * @throws  {TypeError} If the polygon has fewer than two vertices.
 *
 * @remarks
 * See blog.element84.com/determining-if-a-spherical-polygon-contains-a-pole.html.
 * Known limitation: intermittently wrong when an edge crosses the pole, e.g. (85,90), (85,0),
 * (85,-90).
 */
function isPoleEnclosedBy(p: Polygon<LatLonSpherical>): boolean {
  // TODO(owner): find a more robust pole-enclosure test than the course-delta sum.
  let sigmaDelta = 0;
  const first = vertexAt(p, 0);
  const second = vertexAt(p, 1);
  const firstInitBrng = first.initialBearingTo(second);
  let prevBrng = firstInitBrng;
  const nEdges = p.length - 1;
  for (let v = 0; v < nEdges; v++) {
    const vertex = vertexAt(p, v);
    const nextVertex = vertexAt(p, v + 1);
    const initBrng = vertex.initialBearingTo(nextVertex);
    const finalBrng = vertex.finalBearingTo(nextVertex);
    sigmaDelta += ((initBrng - prevBrng + 540) % 360) - 180;
    sigmaDelta += ((finalBrng - initBrng + 540) % 360) - 180;
    prevBrng = finalBrng;
  }
  sigmaDelta += ((firstInitBrng - prevBrng + 540) % 360) - 180;
  const enclosed = Math.abs(sigmaDelta) < 90; // 0°-ish
  return enclosed;
}

/**
 * Library of geodesy functions for operations on a spherical earth model.
 *
 * Includes distances, bearings, destinations, etc, for both great circle paths and rhumb lines,
 * and other related functions.
 *
 * All calculations are done using simple spherical trigonometric formulae.
 *
 * @module latlon-spherical
 */

/* LatLonSpherical - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

/**
 * Latitude/longitude points on a spherical model earth, and methods for calculating distances,
 * bearings, destinations, etc on (orthodromic) great-circle paths and (loxodromic) rhumb lines.
 */
class LatLonSpherical {
  private _lat!: number;
  private _lon!: number;
  /**
   * Creates a latitude/longitude point on the earth’s surface, using a spherical model earth.
   *
   * @param  {number} lat - Latitude (in degrees).
   * @param  {number} lon - Longitude (in degrees).
   * @throws {TypeError} Invalid lat/lon.
   *
   * @example
   * ```typescript
   * import LatLonSpherical from './latlon-spherical';
   *
   * const p = new LatLonSpherical(52.205, 0.119);
   * ```
   */
  constructor(lat: number, lon: number) {
    this.lat = lat; // use setter to set lat
    this.lon = lon; // use setter to set lon
  }

  /**
   * Latitude in degrees north from equator (aliases: `lat`, `latitude`); returned as numeric.
   *
   * @remarks
   * The setter validates the value and wraps it into -90..90. Numeric strings and sexagesimal
   * (deg-min-sec) strings are also accepted at runtime. Throws `TypeError` for an invalid value.
   */
  get lat(): number {
    return this._lat;
  }
  /** Alias of `lat`. */
  get latitude(): number {
    return this._lat;
  }
  set lat(lat: number) {
    this._lat = normalizeLatitudeValue(lat, 'lat');
  }
  set latitude(lat: number) {
    this._lat = normalizeLatitudeValue(lat, 'latitude');
  }

  /**
   * Longitude in degrees east from the international reference meridian (aliases: `lon`, `lng`,
   * `longitude`); returned as numeric.
   *
   * @remarks
   * The setter validates the value and wraps it into -180..180. Numeric strings and sexagesimal
   * (deg-min-sec) strings are also accepted at runtime. Throws `TypeError` for an invalid value.
   */
  get lon(): number {
    return this._lon;
  }
  /** Alias of `lon`. */
  get lng(): number {
    return this._lon;
  }
  /** Alias of `lon`. */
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
   * Conversion factor from metres to kilometres.
   *
   * @returns {number} 1/1000.
   *
   * @example
   * ```typescript
   * 1000 * LatLonSpherical.metresToKm; // 1
   * ```
   */
  static get metresToKm(): number {
    return 1 / 1000;
  }
  /**
   * Conversion factor from metres to statute miles.
   *
   * @returns {number} 1/1609.344.
   *
   * @example
   * ```typescript
   * 1000 * LatLonSpherical.metresToMiles; // 0.621371192237334
   * ```
   */
  static get metresToMiles(): number {
    return 1 / 1609.344;
  }
  /**
   * Conversion factor from metres to nautical miles.
   *
   * @returns {number} 1/1852.
   *
   * @example
   * ```typescript
   * 1000 * LatLonSpherical.metresToNauticalMiles; // 0.5399568034557236
   * ```
   */
  static get metresToNauticalMiles(): number {
    return 1 / 1852;
  }

  /**
   * Parses a latitude/longitude point from a variety of formats.
   *
   * Latitude & longitude (in degrees) can be supplied as two separate parameters, as a single
   * comma-separated lat/lon string, or as a single object with { lat, lon } or GeoJSON properties.
   *
   * The latitude/longitude values may be numeric or strings; they may be signed decimal or
   * deg-min-sec (sexagesimal) suffixed by compass direction (NSEW); a variety of separators are
   * accepted. Examples -3.62, '3 37 12W', '3°37′12″W'.
   *
   * Thousands/decimal separators must be comma/dot; use `fromLocale` (from `./dms`) to convert
   * locale-specific thousands/decimal separators first.
   *
   * @param   {...(CoordinateInput|PointLiteral)} args - Either `(lat, lon)` (degrees, numeric or
   *   string) or a single comma-separated 'lat,lon' string, `{ lat, lon }` object or GeoJSON Point.
   * @returns {LatLonSpherical} Latitude/longitude point.
   * @throws  {TypeError} Empty arguments, a null argument, or an invalid point.
   *
   * @example
   * ```typescript
   * const p1 = LatLonSpherical.parse(52.205, 0.119); // numeric pair (≡ new LatLonSpherical)
   * const p2 = LatLonSpherical.parse('52.205', '0.119'); // numeric string pair
   * const p3 = LatLonSpherical.parse('52.205, 0.119'); // single string numerics
   * const p4 = LatLonSpherical.parse('52°12′18.0″N', '000°07′08.4″E'); // DMS pair
   * const p5 = LatLonSpherical.parse('52°12′18.0″N, 000°07′08.4″E'); // single string DMS
   * const p6 = LatLonSpherical.parse({ lat: 52.205, lon: 0.119 }); // { lat, lon } object numeric
   * const p7 = LatLonSpherical.parse({ lat: '52°12′18.0″N', lng: '000°07′08.4″E' }); // { lat, lng } object DMS
   * const p8 = LatLonSpherical.parse({ type: 'Point', coordinates: [0.119, 52.205] }); // GeoJSON
   * ```
   */
  static parse(...args: ParseArguments): LatLonSpherical {
    // untyped (JS) callers are not bound by the tuple types, so guard against a wider shape
    const input: readonly unknown[] = args;
    if (input.length === 0) {
      throw new TypeError('invalid (empty) point');
    }
    if (input[0] === null || input[1] === null) {
      throw new TypeError('invalid (null) point');
    }

    const { lat, lon } = parseArguments(args);
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      throw new TypeError(`invalid point ‘${describeArguments(args)}’`);
    }

    return new LatLonSpherical(lat, lon);
  }

  /**
   * Returns the distance along the surface of the earth from ‘this’ point to destination point.
   *
   * Uses haversine formula: a = sin²(deltaPhi/2) + cosφ1·cosφ2 · sin²(deltaLambda/2); d = 2 · atan2(√a, √(1−a)).
   *
   * @param   {PointInput} point - Destination point (a point or any literal form `parse` accepts).
   * @param   {number} [radius=6371e3] - Radius of earth (defaults to mean radius in metres).
   * @returns {number} Distance between this point and destination point, in same units as radius.
   * @throws  {TypeError} Invalid point or radius.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(52.205, 0.119);
   * const p2 = new LatLonSpherical(48.857, 2.351);
   * const d = p1.distanceTo(p2); // 404.3×10³ m
   * const m = p1.distanceTo(p2, 3959); // 251.2 miles
   * ```
   */
  distanceTo(point: PointInput, radius = 6371e3): number {
    const target = resolvePoint(point); // allow literal forms
    // coerce before the NaN check (as global isNaN() did) so non-numeric input is rejected
    if (Number.isNaN(Number(radius))) {
      throw new TypeError(`invalid radius ‘${radius}’`);
    }

    // a = sin²(deltaPhi/2) + cos(phi1)⋅cos(phi2)⋅sin²(deltaLambda/2)
    // delta = 2·atan2(√(a), √(1−a))
    // see mathforum.org/library/drmath/view/51879.html for derivation

    const R = radius;
    const phi1 = toRadians(this.lat);
    const lambda1 = toRadians(this.lon);
    const phi2 = toRadians(target.lat);
    const lambda2 = toRadians(target.lon);
    const deltaPhi = phi2 - phi1;
    const deltaLambda = lambda2 - lambda1;

    const c = haversineAngle(phi1, phi2, deltaPhi, deltaLambda);
    const d = R * c;

    return d;
  }

  /**
   * Returns the initial bearing from ‘this’ point to destination point.
   *
   * @param   {PointInput} point - Destination point (a point or any literal form `parse` accepts).
   * @returns {number} Initial bearing in degrees from north (0°..360°), or NaN if the points coincide.
   * @throws  {TypeError} Invalid point.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(52.205, 0.119);
   * const p2 = new LatLonSpherical(48.857, 2.351);
   * const b1 = p1.initialBearingTo(p2); // 156.2°
   * ```
   */
  initialBearingTo(point: PointInput): number {
    const target = resolvePoint(point); // allow literal forms
    if (this.equals(target)) {
      return Number.NaN; // coincident points
    }

    // tanθ = sinΔλ⋅cosφ2 / cosφ1⋅sinφ2 − sinφ1⋅cosφ2⋅cosΔλ
    // see mathforum.org/library/drmath/view/55417.html for derivation

    const phi1 = toRadians(this.lat);
    const phi2 = toRadians(target.lat);
    const deltaLambda = toRadians(target.lon - this.lon);

    const x =
      Math.cos(phi1) * Math.sin(phi2) -
      Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
    const y = Math.sin(deltaLambda) * Math.cos(phi2);
    const theta = Math.atan2(y, x);

    const bearing = toDegrees(theta);

    return wrap360(bearing);
  }

  /**
   * Returns final bearing arriving at destination point from ‘this’ point; the final bearing will
   * differ from the initial bearing by varying degrees according to distance and latitude.
   *
   * @param   {PointInput} point - Destination point (a point or any literal form `parse` accepts).
   * @returns {number} Final bearing in degrees from north (0°..360°), or NaN if the points coincide.
   * @throws  {TypeError} Invalid point.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(52.205, 0.119);
   * const p2 = new LatLonSpherical(48.857, 2.351);
   * const b2 = p1.finalBearingTo(p2); // 157.9°
   * ```
   */
  finalBearingTo(point: PointInput): number {
    const target = resolvePoint(point); // allow literal forms

    // get initial bearing from destination point to this point & reverse it by adding 180°

    const bearing = target.initialBearingTo(this) + 180;

    return wrap360(bearing);
  }

  /**
   * Returns the midpoint between ‘this’ point and destination point.
   *
   * @param   {PointInput} point - Destination point (a point or any literal form `parse` accepts).
   * @returns {LatLonSpherical} Midpoint between this point and destination point.
   * @throws  {TypeError} Invalid point.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(52.205, 0.119);
   * const p2 = new LatLonSpherical(48.857, 2.351);
   * const pMid = p1.midpointTo(p2); // 50.5363°N, 001.2746°E
   * ```
   */
  midpointTo(point: PointInput): LatLonSpherical {
    const target = resolvePoint(point); // allow literal forms

    // midPhi = atan2( sinPhi1 + sinPhi2, √( (cosPhi1 + cosφ2⋅cosΔλ)² + cos²φ2⋅sin²Δλ ) )
    // midLambda = lambda1 + atan2(cosφ2⋅sinΔλ, cosPhi1 + cosφ2⋅cosΔλ)
    // midpoint is sum of vectors to two points: mathforum.org/library/drmath/view/51822.html

    const phi1 = toRadians(this.lat);
    const lambda1 = toRadians(this.lon);
    const phi2 = toRadians(target.lat);
    const deltaLambda = toRadians(target.lon - this.lon);

    // get cartesian coordinates for the two points
    const A = { x: Math.cos(phi1), y: 0, z: Math.sin(phi1) }; // place point A on prime meridian y=0
    const B = {
      x: Math.cos(phi2) * Math.cos(deltaLambda),
      y: Math.cos(phi2) * Math.sin(deltaLambda),
      z: Math.sin(phi2),
    };

    // vector to midpoint is sum of vectors to two points (no need to normalise)
    const C = { x: A.x + B.x, y: A.y + B.y, z: A.z + B.z };

    const midPhi = Math.atan2(C.z, Math.sqrt(C.x * C.x + C.y * C.y));
    const midLambda = lambda1 + Math.atan2(C.y, C.x);

    const lat = toDegrees(midPhi);
    const lon = toDegrees(midLambda);

    return new LatLonSpherical(lat, lon);
  }

  /**
   * Returns the point at given fraction between ‘this’ point and given point.
   *
   * @param   {PointInput} point - Destination point (a point or any literal form `parse` accepts).
   * @param   {number} fraction - Fraction between the two points (0 = this point, 1 = specified point).
   * @returns {LatLonSpherical} Intermediate point; a copy of this point if the points coincide.
   * @throws  {TypeError} Invalid point.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(52.205, 0.119);
   * const p2 = new LatLonSpherical(48.857, 2.351);
   * const pInt = p1.intermediatePointTo(p2, 0.25); // 51.3721°N, 000.7073°E
   * ```
   */
  intermediatePointTo(point: PointInput, fraction: number): LatLonSpherical {
    const target = resolvePoint(point); // allow literal forms
    if (this.equals(target)) {
      return new LatLonSpherical(this.lat, this.lon); // coincident points
    }

    const phi1 = toRadians(this.lat);
    const lambda1 = toRadians(this.lon);
    const phi2 = toRadians(target.lat);
    const lambda2 = toRadians(target.lon);

    // distance between points
    const deltaPhi = phi2 - phi1;
    const deltaLambda = lambda2 - lambda1;
    const delta = haversineAngle(phi1, phi2, deltaPhi, deltaLambda);

    const A = Math.sin((1 - fraction) * delta) / Math.sin(delta);
    const B = Math.sin(fraction * delta) / Math.sin(delta);

    const x =
      A * Math.cos(phi1) * Math.cos(lambda1) +
      B * Math.cos(phi2) * Math.cos(lambda2);
    const y =
      A * Math.cos(phi1) * Math.sin(lambda1) +
      B * Math.cos(phi2) * Math.sin(lambda2);
    const z = A * Math.sin(phi1) + B * Math.sin(phi2);

    const phi3 = Math.atan2(z, Math.sqrt(x * x + y * y));
    const lambda3 = Math.atan2(y, x);

    const lat = toDegrees(phi3);
    const lon = toDegrees(lambda3);

    return new LatLonSpherical(lat, lon);
  }

  /**
   * Returns the destination point from ‘this’ point having travelled the given distance on the
   * given initial bearing (bearing normally varies around path followed).
   *
   * @param   {number} distance - Distance travelled, in same units as earth radius (default: metres).
   * @param   {number} bearing - Initial bearing in degrees from north.
   * @param   {number} [radius=6371e3] - (Mean) radius of earth (defaults to radius in metres).
   * @returns {LatLonSpherical} Destination point.
   * @throws  {TypeError} Invalid distance/bearing/radius.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(51.47788, -0.00147);
   * const p2 = p1.destinationPoint(7794, 300.7); // 51.5136°N, 000.0983°W
   * ```
   */
  destinationPoint(
    distance: number,
    bearing: number,
    radius = 6371e3,
  ): LatLonSpherical {
    if (Number.isNaN(Number(distance))) {
      throw new TypeError(`invalid distance ‘${distance}’`);
    }
    if (Number.isNaN(Number(bearing))) {
      throw new TypeError(`invalid bearing ‘${bearing}’`);
    }
    if (Number.isNaN(Number(radius))) {
      throw new TypeError(`invalid radius ‘${radius}’`);
    }

    // sinPhi2 = sinφ1⋅cosδ + cosφ1⋅sinδ⋅cosθ
    // tanΔλ = sinθ⋅sinδ⋅cosφ1 / cosδ−sinφ1⋅sinφ2
    // see mathforum.org/library/drmath/view/52049.html for derivation

    const delta = distance / radius; // angular distance in radians
    const theta = toRadians(Number(bearing));

    const phi1 = toRadians(this.lat);
    const lambda1 = toRadians(this.lon);

    const sinPhi2 =
      Math.sin(phi1) * Math.cos(delta) +
      Math.cos(phi1) * Math.sin(delta) * Math.cos(theta);
    const phi2 = Math.asin(sinPhi2);
    const y = Math.sin(theta) * Math.sin(delta) * Math.cos(phi1);
    const x = Math.cos(delta) - Math.sin(phi1) * sinPhi2;
    const lambda2 = lambda1 + Math.atan2(y, x);

    const lat = toDegrees(phi2);
    const lon = toDegrees(lambda2);

    return new LatLonSpherical(lat, lon);
  }

  /**
   * Returns the point of intersection of two paths defined by point and bearing.
   *
   * @param   {PointInput} p1 - First point.
   * @param   {number}     brng1 - Initial bearing from first point, in degrees.
   * @param   {PointInput} p2 - Second point.
   * @param   {number}     brng2 - Initial bearing from second point, in degrees.
   * @returns {LatLonSpherical|null} Intersection point; null if there is no unique intersection
   *   (infinite or ambiguous). A copy of `p1` if the points coincide.
   * @throws  {TypeError} Invalid point or bearing.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(51.8853, 0.2545);
   * const p2 = new LatLonSpherical(49.0034, 2.5735);
   * const pInt = LatLonSpherical.intersection(p1, 108.547, p2, 32.435); // 50.9078°N, 004.5084°E
   * ```
   */
  static intersection(
    p1: PointInput,
    brng1: number,
    p2: PointInput,
    brng2: number,
  ): LatLonSpherical | null {
    const point1 = resolvePoint(p1); // allow literal forms
    const point2 = resolvePoint(p2); // allow literal forms
    if (Number.isNaN(Number(brng1))) {
      throw new TypeError(`invalid brng1 ‘${brng1}’`);
    }
    if (Number.isNaN(Number(brng2))) {
      throw new TypeError(`invalid brng2 ‘${brng2}’`);
    }

    // see www.edwilliams.org/avform.htm#Intersection

    const phi1 = toRadians(point1.lat);
    const lambda1 = toRadians(point1.lon);
    const phi2 = toRadians(point2.lat);
    const lambda2 = toRadians(point2.lon);
    const theta13 = toRadians(Number(brng1));
    const theta23 = toRadians(Number(brng2));
    const deltaPhi = phi2 - phi1;
    const deltaLambda = lambda2 - lambda1;

    // angular distance p1-p2
    // asin form (not haversineAngle's atan2): results differ in the last digit, which matters
    // for the clamped-φ3 cases
    const delta12 =
      2 *
      Math.asin(
        Math.sqrt(
          Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
            Math.cos(phi1) *
              Math.cos(phi2) *
              Math.sin(deltaLambda / 2) *
              Math.sin(deltaLambda / 2),
        ),
      );
    if (Math.abs(delta12) < Number.EPSILON) {
      return new LatLonSpherical(point1.lat, point1.lon); // coincident points
    }

    // initial/final bearings between points
    const { theta12, theta21 } = initialFinalBearings(
      phi1,
      phi2,
      deltaLambda,
      delta12,
    );

    const alpha1 = theta13 - theta12; // angle 2-1-3
    const alpha2 = theta21 - theta23; // angle 1-2-3

    const sinAlpha1 = Math.sin(alpha1);
    const sinAlpha2 = Math.sin(alpha2);
    if ((sinAlpha1 === 0 && sinAlpha2 === 0) || sinAlpha1 * sinAlpha2 < 0) {
      // infinite intersections, or ambiguous (antipodal/360°)
      return null;
    }

    const cosAlpha3 =
      -Math.cos(alpha1) * Math.cos(alpha2) +
      Math.sin(alpha1) * Math.sin(alpha2) * Math.cos(delta12);

    const delta13 = Math.atan2(
      Math.sin(delta12) * Math.sin(alpha1) * Math.sin(alpha2),
      Math.cos(alpha2) + Math.cos(alpha1) * cosAlpha3,
    );

    const phi3 = Math.asin(
      Math.min(
        Math.max(
          Math.sin(phi1) * Math.cos(delta13) +
            Math.cos(phi1) * Math.sin(delta13) * Math.cos(theta13),
          -1,
        ),
        1,
      ),
    );

    const deltaLambda13 = Math.atan2(
      Math.sin(theta13) * Math.sin(delta13) * Math.cos(phi1),
      Math.cos(delta13) - Math.sin(phi1) * Math.sin(phi3),
    );
    const lambda3 = lambda1 + deltaLambda13;

    const lat = toDegrees(phi3);
    const lon = toDegrees(lambda3);

    return new LatLonSpherical(lat, lon);
  }

  /**
   * Returns (signed) distance from ‘this’ point to great circle defined by start-point and
   * end-point.
   *
   * @param   {PointInput} pathStart - Start point of great circle path.
   * @param   {PointInput} pathEnd - End point of great circle path.
   * @param   {number} [radius=6371e3] - (Mean) radius of earth (defaults to radius in metres).
   * @returns {number} Distance to great circle (-ve if to left, +ve if to right of path); 0 if
   *   this point equals the start point.
   * @throws  {TypeError} Invalid point.
   *
   * @example
   * ```typescript
   * const pCurrent = new LatLonSpherical(53.2611, -0.7972);
   * const p1 = new LatLonSpherical(53.3206, -1.7297);
   * const p2 = new LatLonSpherical(53.1887, 0.1334);
   * const d = pCurrent.crossTrackDistanceTo(p1, p2); // -307.5 m
   * ```
   */
  crossTrackDistanceTo(
    pathStart: PointInput,
    pathEnd: PointInput,
    radius = 6371e3,
  ): number {
    const start = resolvePoint(pathStart); // allow literal forms
    const end = resolvePoint(pathEnd); // allow literal forms
    const R = radius;

    if (this.equals(start)) {
      return 0;
    }

    const { deltaXT } = pathAngles(start, end, this, R);

    return deltaXT * R;
  }

  /**
   * Returns how far ‘this’ point is along a path from start-point, heading towards end-point.
   * That is, if a perpendicular is drawn from ‘this’ point to the (great circle) path, the
   * along-track distance is the distance from the start point to where the perpendicular crosses
   * the path.
   *
   * @param   {PointInput} pathStart - Start point of great circle path.
   * @param   {PointInput} pathEnd - End point of great circle path.
   * @param   {number} [radius=6371e3] - (Mean) radius of earth (defaults to radius in metres).
   * @returns {number} Distance along great circle to point nearest ‘this’ point; 0 if this point
   *   equals the start point.
   * @throws  {TypeError} Invalid point.
   *
   * @example
   * ```typescript
   * const pCurrent = new LatLonSpherical(53.2611, -0.7972);
   * const p1 = new LatLonSpherical(53.3206, -1.7297);
   * const p2 = new LatLonSpherical(53.1887, 0.1334);
   * const d = pCurrent.alongTrackDistanceTo(p1, p2); // 62.331 km
   * ```
   */
  alongTrackDistanceTo(
    pathStart: PointInput,
    pathEnd: PointInput,
    radius = 6371e3,
  ): number {
    const start = resolvePoint(pathStart); // allow literal forms
    const end = resolvePoint(pathEnd); // allow literal forms
    const R = radius;

    if (this.equals(start)) {
      return 0;
    }

    const { delta13, theta12, theta13, deltaXT } = pathAngles(
      start,
      end,
      this,
      R,
    );

    const deltaAT = Math.acos(Math.cos(delta13) / Math.abs(Math.cos(deltaXT)));

    return deltaAT * Math.sign(Math.cos(theta12 - theta13)) * R;
  }

  /**
   * Returns maximum latitude reached when travelling on a great circle on given bearing from
   * ‘this’ point (‘Clairaut’s formula’). Negate the result for the minimum latitude (in the
   * southern hemisphere).
   *
   * The maximum latitude is independent of longitude; it will be the same for all points on a
   * given latitude.
   *
   * @param   {number} bearing - Initial bearing, in degrees.
   * @returns {number} Maximum latitude reached, in degrees.
   *
   * @example
   * ```typescript
   * const p = new LatLonSpherical(52.205, 0.119);
   * const max = p.maxLatitude(10); // 83.89°
   * ```
   */
  maxLatitude(bearing: number): number {
    const theta = toRadians(Number(bearing));

    const phi = toRadians(this.lat);

    const phiMax = Math.acos(Math.abs(Math.sin(theta) * Math.cos(phi)));

    return toDegrees(phiMax);
  }

  /**
   * Returns the pair of meridians at which a great circle defined by two points crosses the given
   * latitude. If the great circle doesn't reach the given latitude, null is returned.
   *
   * @param   {LatLonSpherical} point1 - First point defining great circle.
   * @param   {LatLonSpherical} point2 - Second point defining great circle.
   * @param   {number}          latitude - Latitude (in degrees) crossings are to be determined for.
   * @returns {CrossingParallels|null} Object containing { lon1, lon2 } (longitudes in -180..180),
   *   or null if the points coincide or the given latitude is not reached.
   */
  static crossingParallels(
    point1: LatLonSpherical,
    point2: LatLonSpherical,
    latitude: number,
  ): CrossingParallels | null {
    if (point1.equals(point2)) {
      return null; // coincident points
    }

    const phi = toRadians(Number(latitude));

    const phi1 = toRadians(point1.lat);
    const lambda1 = toRadians(point1.lon);
    const phi2 = toRadians(point2.lat);
    const lambda2 = toRadians(point2.lon);

    const deltaLambda = lambda2 - lambda1;

    const x =
      Math.sin(phi1) * Math.cos(phi2) * Math.cos(phi) * Math.sin(deltaLambda);
    const y =
      Math.sin(phi1) * Math.cos(phi2) * Math.cos(phi) * Math.cos(deltaLambda) -
      Math.cos(phi1) * Math.sin(phi2) * Math.cos(phi);
    const z =
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(phi) * Math.sin(deltaLambda);

    if (z * z > x * x + y * y) {
      return null; // great circle doesn't reach latitude
    }

    // longitude at max latitude
    const midLambda = Math.atan2(-y, x);
    // deltaLambda from midLambda to intersection points
    const deltaLambdaIntersect = Math.acos(z / Math.sqrt(x * x + y * y));

    const lambdaIntersect1 = lambda1 + midLambda - deltaLambdaIntersect;
    const lambdaIntersect2 = lambda1 + midLambda + deltaLambdaIntersect;

    const lon1 = toDegrees(lambdaIntersect1);
    const lon2 = toDegrees(lambdaIntersect2);

    return {
      lon1: wrap180(lon1),
      lon2: wrap180(lon2),
    };
  }

  /* Rhumb - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

  /**
   * Returns the distance travelling from ‘this’ point to destination point along a rhumb line.
   *
   * @param   {PointInput} point - Destination point (a point or any literal form `parse` accepts).
   * @param   {number} [radius=6371e3] - (Mean) radius of earth (defaults to radius in metres).
   * @returns {number} Distance along the rhumb line between this point and destination point, in
   *   same units as radius.
   * @throws  {TypeError} Invalid point.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(51.127, 1.338);
   * const p2 = new LatLonSpherical(50.964, 1.853);
   * const d = p1.rhumbDistanceTo(p2); // 40.31×10³ m
   * ```
   */
  rhumbDistanceTo(point: PointInput, radius = 6371e3): number {
    const target = resolvePoint(point); // allow literal forms

    // see www.edwilliams.org/avform.htm#Rhumb

    const R = radius;
    const phi1 = toRadians(this.lat);
    const phi2 = toRadians(target.lat);
    const deltaPhi = phi2 - phi1;
    const deltaLambda = shortestDeltaLambda(
      toRadians(Math.abs(target.lon - this.lon)),
    );

    const lambdaPsi = mercatorStretch(phi1, phi2);
    const q = stretchFactor(deltaPhi, lambdaPsi, phi1);

    // distance is pythagoras on 'stretched' Mercator projection, √(Δφ² + q²·Δλ²)
    const delta = Math.sqrt(
      deltaPhi * deltaPhi + q * q * deltaLambda * deltaLambda,
    ); // angular distance in radians
    const d = delta * R;

    return d;
  }

  /**
   * Returns the bearing from ‘this’ point to destination point along a rhumb line.
   *
   * @param   {PointInput} point - Destination point (a point or any literal form `parse` accepts).
   * @returns {number}     Bearing in degrees from north (0°..360°), or NaN if the points coincide.
   * @throws  {TypeError} Invalid point.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(51.127, 1.338);
   * const p2 = new LatLonSpherical(50.964, 1.853);
   * const b = p1.rhumbBearingTo(p2); // 116.7°
   * ```
   */
  rhumbBearingTo(point: PointInput): number {
    const target = resolvePoint(point); // allow literal forms
    if (this.equals(target)) {
      return Number.NaN; // coincident points
    }

    const phi1 = toRadians(this.lat);
    const phi2 = toRadians(target.lat);
    const deltaLambda = shortestDeltaLambda(toRadians(target.lon - this.lon));

    const lambdaPsi = mercatorStretch(phi1, phi2);

    const theta = Math.atan2(deltaLambda, lambdaPsi);

    const bearing = toDegrees(theta);

    return wrap360(bearing);
  }

  /**
   * Returns the destination point having travelled along a rhumb line from ‘this’ point the given
   * distance on the given bearing.
   *
   * @param   {number} distance - Distance travelled, in same units as earth radius (default: metres).
   * @param   {number} bearing - Bearing in degrees from north.
   * @param   {number} [radius=6371e3] - (Mean) radius of earth (defaults to radius in metres).
   * @returns {LatLonSpherical} Destination point.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(51.127, 1.338);
   * const p2 = p1.rhumbDestinationPoint(40300, 116.7); // 50.9642°N, 001.8530°E
   * ```
   */
  rhumbDestinationPoint(
    distance: number,
    bearing: number,
    radius = 6371e3,
  ): LatLonSpherical {
    const phi1 = toRadians(this.lat);
    const lambda1 = toRadians(this.lon);
    const theta = toRadians(Number(bearing));

    const delta = distance / radius; // angular distance in radians

    const deltaPhi = delta * Math.cos(theta);
    let phi2 = phi1 + deltaPhi;

    // check for some daft bugger going past the pole, normalise latitude if so
    if (Math.abs(phi2) > Math.PI / 2) {
      phi2 = phi2 > 0 ? Math.PI - phi2 : -Math.PI - phi2;
    }

    const lambdaPsi = mercatorStretch(phi1, phi2);
    const q = stretchFactor(deltaPhi, lambdaPsi, phi1); // E-W course becomes ill-conditioned with 0/0

    const deltaLambda = (delta * Math.sin(theta)) / q;
    const lambda2 = lambda1 + deltaLambda;

    const lat = toDegrees(phi2);
    const lon = toDegrees(lambda2);

    return new LatLonSpherical(lat, lon);
  }

  /**
   * Returns the loxodromic midpoint (along a rhumb line) between ‘this’ point and second point.
   *
   * @param   {PointInput} point - Second point (a point or any literal form `parse` accepts).
   * @returns {LatLonSpherical} Midpoint between this point and second point.
   * @throws  {TypeError} Invalid point.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(51.127, 1.338);
   * const p2 = new LatLonSpherical(50.964, 1.853);
   * const pMid = p1.rhumbMidpointTo(p2); // 51.0455°N, 001.5957°E
   * ```
   */
  rhumbMidpointTo(point: PointInput): LatLonSpherical {
    const target = resolvePoint(point); // allow literal forms

    // see mathforum.org/kb/message.jspa?messageID=148837

    const phi1 = toRadians(this.lat);
    let lambda1 = toRadians(this.lon);
    const phi2 = toRadians(target.lat);
    const lambda2 = toRadians(target.lon);

    if (Math.abs(lambda2 - lambda1) > Math.PI) {
      lambda1 += 2 * Math.PI; // crossing anti-meridian
    }

    const phi3 = (phi1 + phi2) / 2;
    const f1 = Math.tan(Math.PI / 4 + phi1 / 2);
    const f2 = Math.tan(Math.PI / 4 + phi2 / 2);
    const f3 = Math.tan(Math.PI / 4 + phi3 / 2);
    let lambda3 =
      ((lambda2 - lambda1) * Math.log(f3) +
        lambda1 * Math.log(f2) -
        lambda2 * Math.log(f1)) /
      Math.log(f2 / f1);

    if (!Number.isFinite(lambda3)) {
      lambda3 = (lambda1 + lambda2) / 2; // parallel of latitude
    }

    const lat = toDegrees(phi3);
    const lon = toDegrees(lambda3);

    return new LatLonSpherical(lat, lon);
  }

  /* Area - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */

  /**
   * Calculates the area of a spherical polygon where the sides of the polygon are great circle
   * arcs joining the vertices.
   *
   * @param   {Polygon<LatLonSpherical>} polygon - Array of points defining vertices of the polygon
   *   (need not be closed; the array is not modified).
   * @param   {number}   [radius=6371e3] - (Mean) radius of earth (defaults to radius in metres).
   * @returns {number}   The area of the polygon in the same units as radius (squared).
   * @throws  {TypeError} If the polygon has fewer than two vertices.
   *
   * @example
   * ```typescript
   * const polygon = [
   *   new LatLonSpherical(0, 0),
   *   new LatLonSpherical(1, 0),
   *   new LatLonSpherical(0, 1),
   * ];
   * const area = LatLonSpherical.areaOf(polygon); // 6.18e9 m²
   * ```
   */
  static areaOf(polygon: Polygon<LatLonSpherical>, radius = 6371e3): number {
    // uses method due to Karney: osgeo-org.1560.x6.nabble.com/Area-of-a-spherical-polygon-td3841625.html;
    // for each edge of the polygon, tan(E/2) = tan(deltaLambda/2)·(tan(φ₁/2)+tan(φ₂/2)) / (1+tan(φ₁/2)·tan(φ₂/2))
    // where E is the spherical excess of the trapezium obtained by extending the edge to the equator
    // (Karney's method is probably more efficient than the more widely known L’Huilier’s Theorem)

    const R = radius;

    // close polygon so that last point equals first point; work on a copy so the caller's
    // array is never mutated, even if a calculation below throws
    const closed = vertexAt(polygon, 0).equals(
      vertexAt(polygon, polygon.length - 1),
    );
    const ring = closed ? polygon : [...polygon, vertexAt(polygon, 0)];

    const nVertices = ring.length - 1;

    let S = 0; // spherical excess in steradians
    // tan(phi/2) of each vertex is shared by the edges either side of it
    let tanHalfPhi1 = Math.tan(toRadians(vertexAt(ring, 0).lat) / 2);
    for (let v = 0; v < nVertices; v++) {
      const vertex = vertexAt(ring, v);
      const nextVertex = vertexAt(ring, v + 1);
      const tanHalfPhi2 = Math.tan(toRadians(nextVertex.lat) / 2);
      const deltaLambda = toRadians(nextVertex.lon - vertex.lon);
      const E =
        2 *
        Math.atan2(
          Math.tan(deltaLambda / 2) * (tanHalfPhi1 + tanHalfPhi2),
          1 + tanHalfPhi1 * tanHalfPhi2,
        );
      S += E;
      tanHalfPhi1 = tanHalfPhi2;
    }

    if (isPoleEnclosedBy(ring)) {
      S = Math.abs(S) - 2 * Math.PI;
    }

    return Math.abs(S * R * R); // area in units of R
  }

  /* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

  /**
   * Checks if another point is equal to ‘this’ point, within `Number.EPSILON` per component.
   *
   * @param   {PointInput} point - Point to be compared against this point.
   * @returns {boolean}    True if latitude and longitude each differ by no more than `Number.EPSILON`.
   * @throws  {TypeError} Invalid point.
   *
   * @example
   * ```typescript
   * const p1 = new LatLonSpherical(52.205, 0.119);
   * const p2 = new LatLonSpherical(52.205, 0.119);
   * const equal = p1.equals(p2); // true
   * ```
   */
  equals(point: PointInput): boolean {
    const resolvedPoint = resolvePoint(point); // allow literal forms

    if (Math.abs(this.lat - resolvedPoint.lat) > Number.EPSILON) {
      return false;
    }
    if (Math.abs(this.lon - resolvedPoint.lon) > Number.EPSILON) {
      return false;
    }

    return true;
  }

  /**
   * Converts ‘this’ point to a GeoJSON object.
   *
   * @returns {GeoJsonPoint} This point as a GeoJSON ‘Point’ object (coordinates in [lon, lat] order).
   */
  toGeoJSON(): GeoJsonPoint {
    return { type: 'Point', coordinates: [this.lon, this.lat] };
  }

  /**
   * Returns a string representation of ‘this’ point, formatted as degrees, degrees+minutes,
   * degrees+minutes+seconds, or signed numeric degrees.
   *
   * @param   {PointFormat} [format='d'] - Format point as 'd', 'dm', 'dms', or 'n' for signed numeric.
   * @param   {number} [dp] - Number of decimal places to use. Defaults to 4 for 'd' and 'n', 2 for
   *   'dm', and 0 for 'dms'.
   * @returns {string} Comma-separated formatted latitude/longitude: `lat, lon` for 'd', 'dm' and
   *   'dms'; `lat,lon` (no space) for 'n'.
   * @throws  {RangeError} Invalid format.
   *
   * @example
   * ```typescript
   * const greenwich = new LatLonSpherical(51.47788, -0.00147);
   * const d = greenwich.toString(); // 51.4779°N, 000.0015°W
   * const dms = greenwich.toString('dms', 2); // 51°28′40.37″N, 000°00′05.29″W
   * const n = greenwich.toString('n'); // 51.4779,-0.0015
   * ```
   */
  toString(format: PointFormat = 'd', dp?: number): string {
    if (!POINT_FORMATS.has(format)) {
      throw new RangeError(`invalid format ‘${format}’`);
    }

    if (format === 'n') {
      // signed numeric degrees
      const resolvedDp = dp ?? 4;
      const lat = this.lat.toFixed(resolvedDp);
      const lon = this.lon.toFixed(resolvedDp);
      return `${lat},${lon}`;
    }
    const lat = toLat(this.lat, format, dp);
    const lon = toLon(this.lon, format, dp);
    return `${lat}, ${lon}`;
  }
}

/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

export default LatLonSpherical;
