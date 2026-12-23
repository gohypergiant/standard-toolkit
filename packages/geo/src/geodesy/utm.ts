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
/** biome-ignore-all lint/style/useNamingConvention: this file uses direct translations of Karney's notation, so we use mathematical symbols as variable names */

/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */
/* UTM / WGS-84 Conversion Functions                                  (c) Chris Veness 2014-2022  */
/*                                                                                   MIT Licence  */
/* www.movable-type.co.uk/scripts/latlong-utm-mgrs.html                                           */
/* www.movable-type.co.uk/scripts/geodesy-library.html#utm                                        */
/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

import LatLonEllipsoidal, { datums } from './latlon-ellipsoidal-datum';
import { toDegrees, toRadians } from './vector3d';
import type { Datum, Ellipsoid } from './types';

/**
 * The Universal Transverse Mercator (UTM) system is a 2-dimensional Cartesian coordinate system
 * providing locations on the surface of the Earth.
 *
 * UTM is a set of 60 transverse Mercator projections, normally based on the WGS-84 ellipsoid.
 * Within each zone, coordinates are represented as eastings and northings, measures in metres; e.g.
 * ‘31 N 448251 5411932’.
 *
 * This method based on Karney 2011 ‘Transverse Mercator with an accuracy of a few nanometers’,
 * building on Krüger 1912 ‘Konforme Abbildung des Erdellipsoids in der Ebene’.
 *
 * @module utm
 */

/* Utm  - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */

type Hemisphere = 'N' | 'S';

const KRUGER_SERIES_ORDER = 6;
const MAX_CONVERGENCE_ITERATIONS = 16;
const CONVERGENCE_TOLERANCE = 1e-12;
const UTM_ZONE_RE = /^\d{1,2}$/;

type KrugerSeriesCoefficients = readonly [
  null,
  number,
  number,
  number,
  number,
  number,
  number,
];

type KrugerForwardSeries = {
  eta: number;
  pPrime: number;
  qPrime: number;
  xi: number;
};

type KrugerInverseSeries = {
  etaPrime: number;
  p: number;
  q: number;
  xiPrime: number;
};

type ZoneAndCentralMeridian = {
  zone: number;
  λ0: number;
};

type ProjectionConstants = {
  A: number;
  alpha: KrugerSeriesCoefficients;
  beta: KrugerSeriesCoefficients;
  e: number;
};

const projectionConstantsCache = new WeakMap<Ellipsoid, ProjectionConstants>();

function normalizeHemisphere(hemisphere: unknown): Hemisphere {
  const hemisphereValue =
    typeof hemisphere === 'string' ? hemisphere.toUpperCase() : '';

  if (hemisphereValue !== 'N' && hemisphereValue !== 'S') {
    throw new RangeError(`invalid UTM hemisphere ‘${String(hemisphere)}’`);
  }

  return hemisphereValue;
}

function buildAlphaCoefficients(
  n: number,
  n2: number,
  n3: number,
  n4: number,
  n5: number,
  n6: number,
): KrugerSeriesCoefficients {
  return [
    null, // note α is one-based array (6th order Krüger expressions)
    (1 / 2) * n -
      (2 / 3) * n2 +
      (5 / 16) * n3 +
      (41 / 180) * n4 -
      (127 / 288) * n5 +
      (7891 / 37800) * n6,
    (13 / 48) * n2 -
      (3 / 5) * n3 +
      (557 / 1440) * n4 +
      (281 / 630) * n5 -
      (1983433 / 1935360) * n6,
    (61 / 240) * n3 -
      (103 / 140) * n4 +
      (15061 / 26880) * n5 +
      (167603 / 181440) * n6,
    (49561 / 161280) * n4 - (179 / 168) * n5 + (6601661 / 7257600) * n6,
    (34729 / 80640) * n5 - (3418889 / 1995840) * n6,
    (212378941 / 319334400) * n6,
  ];
}

function buildBetaCoefficients(
  n: number,
  n2: number,
  n3: number,
  n4: number,
  n5: number,
  n6: number,
): KrugerSeriesCoefficients {
  return [
    null, // note β is one-based array (6th order Krüger expressions)
    (1 / 2) * n -
      (2 / 3) * n2 +
      (37 / 96) * n3 -
      (1 / 360) * n4 -
      (81 / 512) * n5 +
      (96199 / 604800) * n6,
    (1 / 48) * n2 +
      (1 / 15) * n3 -
      (437 / 1440) * n4 +
      (46 / 105) * n5 -
      (1118711 / 3870720) * n6,
    (17 / 480) * n3 - (37 / 840) * n4 - (209 / 4480) * n5 + (5569 / 90720) * n6,
    (4397 / 161280) * n4 - (11 / 504) * n5 - (830251 / 7257600) * n6,
    (4583 / 161280) * n5 - (108847 / 3991680) * n6,
    (20648693 / 638668800) * n6,
  ];
}

function getKrugerCoefficient(
  coefficients: KrugerSeriesCoefficients,
  index: number,
): number {
  const coefficient = coefficients[index];

  if (coefficient == null) {
    throw new Error(`missing Krüger series coefficient for index ${index}`);
  }

  return coefficient;
}

function getProjectionConstants(ellipsoid: Ellipsoid): ProjectionConstants {
  const cachedProjectionConstants = projectionConstantsCache.get(ellipsoid);
  if (cachedProjectionConstants) {
    return cachedProjectionConstants;
  }

  const { a, f } = ellipsoid;
  const e = Math.sqrt(f * (2 - f)); // eccentricity
  const n = f / (2 - f); // 3rd flattening
  const n2 = n * n;
  const n3 = n * n2;
  const n4 = n * n3;
  const n5 = n * n4;
  const n6 = n * n5;

  const projectionConstants: ProjectionConstants = {
    A: (a / (1 + n)) * (1 + (1 / 4) * n2 + (1 / 64) * n4 + (1 / 256) * n6),
    alpha: buildAlphaCoefficients(n, n2, n3, n4, n5, n6),
    beta: buildBetaCoefficients(n, n2, n3, n4, n5, n6),
    e,
  };

  projectionConstantsCache.set(ellipsoid, projectionConstants);

  return projectionConstants;
}

function evaluateForwardKrugerSeries(
  coefficients: KrugerSeriesCoefficients,
  ξʹ: number,
  ηʹ: number,
): KrugerForwardSeries {
  let ξ = ξʹ;
  let η = ηʹ;
  let pPrime = 1;
  let qPrime = 0;

  for (let j = 1; j <= KRUGER_SERIES_ORDER; j++) {
    const coefficient = getKrugerCoefficient(coefficients, j);
    const angle = 2 * j;
    ξ += coefficient * Math.sin(angle * ξʹ) * Math.cosh(angle * ηʹ);
    η += coefficient * Math.cos(angle * ξʹ) * Math.sinh(angle * ηʹ);
    pPrime +=
      angle * coefficient * Math.cos(angle * ξʹ) * Math.cosh(angle * ηʹ);
    qPrime +=
      angle * coefficient * Math.sin(angle * ξʹ) * Math.sinh(angle * ηʹ);
  }

  return { xi: ξ, eta: η, pPrime, qPrime };
}

function evaluateInverseKrugerSeries(
  coefficients: KrugerSeriesCoefficients,
  ξ: number,
  η: number,
): KrugerInverseSeries {
  let ξʹ = ξ;
  let ηʹ = η;
  let p = 1;
  let q = 0;

  for (let j = 1; j <= KRUGER_SERIES_ORDER; j++) {
    const coefficient = getKrugerCoefficient(coefficients, j);
    const angle = 2 * j;
    ξʹ -= coefficient * Math.sin(angle * ξ) * Math.cosh(angle * η);
    ηʹ -= coefficient * Math.cos(angle * ξ) * Math.sinh(angle * η);
    p -= angle * coefficient * Math.cos(angle * ξ) * Math.cosh(angle * η);
    q += angle * coefficient * Math.sin(angle * ξ) * Math.sinh(angle * η);
  }

  return { xiPrime: ξʹ, etaPrime: ηʹ, p, q };
}

function iterateLatitudinalConvergence(τʹ: number, e: number): number {
  let τi = τʹ;

  for (let iteration = 0; iteration < MAX_CONVERGENCE_ITERATIONS; iteration++) {
    const σi = Math.sinh(e * Math.atanh((e * τi) / Math.sqrt(1 + τi * τi)));
    const τiʹ = τi * Math.sqrt(1 + σi * σi) - σi * Math.sqrt(1 + τi * τi);
    const δτi =
      (((τʹ - τiʹ) / Math.sqrt(1 + τiʹ * τiʹ)) * (1 + (1 - e * e) * τi * τi)) /
      ((1 - e * e) * Math.sqrt(1 + τi * τi));

    τi += δτi;

    if (Math.abs(δτi) <= CONVERGENCE_TOLERANCE) {
      return τi;
    }
  }

  throw new Error('UTM toLatLon convergence exceeded iteration limit');
}

function validateProjectedCoordinateBounds(
  hemisphere: Hemisphere,
  easting: number,
  northing: number,
  verifyEN: boolean,
): void {
  if (!verifyEN) {
    return;
  }

  // (rough) range-check of E/N values
  if (!(0 <= easting && easting <= 1000e3)) {
    throw new RangeError(`invalid UTM easting ‘${easting}’`);
  }
  if (hemisphere === 'N' && !(0 <= northing && northing < 9331738)) {
    throw new RangeError(`invalid UTM northing ‘${northing}’`);
  }
  if (hemisphere === 'S' && !(1116914 < northing && northing <= 10000e3)) {
    throw new RangeError(`invalid UTM northing ‘${northing}’`);
  }
}

function resolveZoneAndCentralMeridian(
  lat: number,
  lon: number,
  zoneOverride?: number,
): ZoneAndCentralMeridian {
  let zone = zoneOverride ?? Math.floor((lon + 180) / 6) + 1; // longitudinal zone
  let λ0 = toRadians((zone - 1) * 6 - 180 + 3); // longitude of central meridian

  // ---- handle Norway/Svalbard exceptions
  // grid zones are 8° tall; 0°N is offset 10 into latitude bands array
  const mgrsLatBands = 'CDEFGHJKLMNPQRSTUVWXX'; // X is repeated for 80-84°N
  const latBand = mgrsLatBands.charAt(Math.floor(lat / 8 + 10));

  // adjust zone & central meridian for Norway
  if (zone === 31 && latBand === 'V' && lon >= 3) {
    zone++;
    λ0 += toRadians(6);
  }

  // adjust zone & central meridian for Svalbard
  if (zone === 32 && latBand === 'X' && lon < 9) {
    zone--;
    λ0 -= toRadians(6);
  }
  if (zone === 32 && latBand === 'X' && lon >= 9) {
    zone++;
    λ0 += toRadians(6);
  }
  if (zone === 34 && latBand === 'X' && lon < 21) {
    zone--;
    λ0 -= toRadians(6);
  }
  if (zone === 34 && latBand === 'X' && lon >= 21) {
    zone++;
    λ0 += toRadians(6);
  }
  if (zone === 36 && latBand === 'X' && lon < 33) {
    zone--;
    λ0 -= toRadians(6);
  }
  if (zone === 36 && latBand === 'X' && lon >= 33) {
    zone++;
    λ0 += toRadians(6);
  }

  return { zone, λ0 };
}

/**
 * UTM coordinates, with functions to parse them and convert them to LatLon points.
 */
class Utm {
  zone: number;
  hemisphere: Hemisphere;
  easting: number;
  northing: number;
  datum: Datum;
  convergence: number | null;
  scale: number | null;
  /**
   * Creates a Utm coordinate object comprising zone, hemisphere, easting, northing on a given
   * datum (normally WGS84).
   *
   * @param  {number}        zone - UTM 6° longitudinal zone (1..60 covering 180°W..180°E).
   * @param  {string}        hemisphere - N for northern hemisphere, S for southern hemisphere.
   * @param  {number}        easting - Easting in metres from false easting (-500km from central meridian).
   * @param  {number}        northing - Northing in metres from equator (N) or from false northing -10,000km (S).
   * @param  {Datum} [datum=WGS84] - Datum UTM coordinate is based on.
   * @param  {number}        [convergence=null] - Meridian convergence (bearing of grid north
   *                         clockwise from true north), in degrees.
   * @param  {number}        [scale=null] - Grid scale factor.
   * @params {boolean=true}  verifyEN - Check easting/northing is within 'normal' values (may be
   *                         suppressed for extended coherent coordinates or alternative datums
   *                         e.g. ED50 (epsg.io/23029).
   * @throws {TypeError} Invalid UTM coordinate.
   *
   * @example
   *   import Utm from '/js/geodesy/utm.js';
   *   const utmCoord = new Utm(31, 'N', 448251, 5411932);
   */
  constructor(
    zone: number,
    hemisphere: Hemisphere,
    easting: number,
    northing: number,
    datum: Datum | undefined = datums.WGS84,
    convergence: number | null = null,
    scale: number | null = null,
    verifyEN = true,
  ) {
    const zoneNumber = Number(zone);
    if (
      !(1 <= zoneNumber && zoneNumber <= 60 && Number.isInteger(zoneNumber))
    ) {
      throw new RangeError(`invalid UTM zone ‘${zone}’`);
    }

    const hemisphereValue = normalizeHemisphere(hemisphere);
    validateProjectedCoordinateBounds(
      hemisphereValue,
      easting,
      northing,
      verifyEN,
    );
    if (!datum?.ellipsoid) {
      throw new TypeError(`unrecognised datum ‘${JSON.stringify(datum)}’`);
    }

    this.zone = zoneNumber;
    this.hemisphere = hemisphereValue;
    this.easting = Number(easting);
    this.northing = Number(northing);
    this.datum = datum;
    this.convergence = convergence === null ? null : Number(convergence);
    this.scale = scale === null ? null : Number(scale);
  }

  /**
   * Converts UTM zone/easting/northing coordinate to latitude/longitude.
   *
   * Implements Karney’s method, using Krüger series to order n⁶, giving results accurate to 5nm
   * for distances up to 3900km from the central meridian.
   *
   * @param   {Utm} utmCoord - UTM coordinate to be converted to latitude/longitude.
   * @returns {LatLon} Latitude/longitude of supplied grid reference.
   *
   * @example
   *   const grid = new Utm(31, 'N', 448251.795, 5411932.678);
   *   const latlong = grid.toLatLon(); // 48°51′29.52″N, 002°17′40.20″E
   */
  toLatLon(): LatLonUtm {
    const { zone: z, hemisphere: h } = this;

    const falseEasting = 500e3;
    const falseNorthing = 10000e3;
    const ellipsoid = this.datum.ellipsoid;
    const { a } = ellipsoid; // WGS-84: a = 6378137
    const { A, beta: β, e } = getProjectionConstants(ellipsoid);
    const k0 = 0.9996; // UTM scale on the central meridian
    const x = this.easting - falseEasting; // make x ± relative to central meridian
    const y = h === 'S' ? this.northing - falseNorthing : this.northing; // make y ± relative to equator

    // ---- from Karney 2011 Eq 15-22, 36:
    const η = x / (k0 * A);
    const ξ = y / (k0 * A);
    const {
      xiPrime: ξʹ,
      etaPrime: ηʹ,
      p,
      q,
    } = evaluateInverseKrugerSeries(β, ξ, η);
    const sinhηʹ = Math.sinh(ηʹ);
    const sinξʹ = Math.sin(ξʹ);
    const cosξʹ = Math.cos(ξʹ);
    const τʹ = sinξʹ / Math.hypot(sinhηʹ, cosξʹ);
    const τ = iterateLatitudinalConvergence(τʹ, e);
    const φ = Math.atan(τ);
    let λ = Math.atan2(sinhηʹ, cosξʹ);

    // ---- convergence: Karney 2011 Eq 26, 27
    const γʹ = Math.atan(Math.tan(ξʹ) * Math.tanh(ηʹ));
    const γʺ = Math.atan2(q, p);
    const γ = γʹ + γʺ;

    // ---- scale: Karney 2011 Eq 28
    const sinφ = Math.sin(φ);
    const kʹ =
      Math.sqrt(1 - e * e * sinφ * sinφ) *
      Math.sqrt(1 + τ * τ) *
      Math.hypot(sinhηʹ, cosξʹ);
    const kʺ = A / a / Math.hypot(p, q);
    const k = k0 * kʹ * kʺ;

    // ------------
    const λ0 = toRadians((z - 1) * 6 - 180 + 3); // longitude of central meridian
    λ += λ0; // move λ from zonal to global coordinates

    // round to reasonable precision
    const lat = Number(toDegrees(φ).toFixed(14)); // nm precision (1nm = 10^-14°)
    const lon = Number(toDegrees(λ).toFixed(14)); // (strictly lat rounding should be φ⋅cosφ!)
    const convergence = Number(toDegrees(γ).toFixed(9));
    const scale = Number(k.toFixed(12));

    const latLong = new LatLonUtm(lat, lon, 0, this.datum);
    latLong.convergence = convergence;
    latLong.scale = scale;

    return latLong;
  }

  /**
   * Parses string representation of UTM coordinate.
   *
   * A UTM coordinate comprises (space-separated)
   *  - zone
   *  - hemisphere
   *  - easting
   *  - northing.
   *
   * @param   {string} utmCoord - UTM coordinate (WGS 84).
   * @param   {Datum}  [datum=WGS84] - Datum coordinate is defined in (default WGS 84).
   * @returns {Utm} Parsed UTM coordinate.
   * @throws  {TypeError} Invalid UTM coordinate.
   *
   * @example
   *   const utmCoord = Utm.parse('31 N 448251 5411932');
   *   // utmCoord: {zone: 31, hemisphere: 'N', easting: 448251, northing: 5411932 }
   */
  static parse<T extends typeof Utm>(
    this: T,
    utmCoord: string,
    datum: Datum = LatLonEllipsoidal.datums.WGS84,
  ): InstanceType<T> {
    // match separate elements (separated by whitespace)
    const utmCoordMatch = utmCoord.trim().match(/\S+/g);

    if (utmCoordMatch?.length !== 4) {
      throw new Error(`invalid UTM coordinate ‘${utmCoord}’`);
    }

    // `Number()` alone would accept exponent, hex and decimal notation ('1e1', '0x12', '1.0')
    if (!UTM_ZONE_RE.test(utmCoordMatch[0] ?? '')) {
      throw new Error(`invalid UTM coordinate ‘${utmCoord}’`);
    }

    const zone = Number(utmCoordMatch[0]);
    const hemisphere = normalizeHemisphere(utmCoordMatch[1]);
    const easting = Number(utmCoordMatch[2]);
    const northing = Number(utmCoordMatch[3]);

    return new this(
      zone,
      hemisphere,
      easting,
      northing,
      datum,
    ) as InstanceType<T>; // 'new this' as may return subclassed types
  }

  /**
   * Returns a string representation of a UTM coordinate.
   *
   * To distinguish from MGRS grid zone designators, a space is left between the zone and the
   * hemisphere.
   *
   * Note that UTM coordinates get rounded, not truncated (unlike MGRS grid references).
   *
   * @param   {number} [digits=0] - Number of digits to appear after the decimal point (3 ≡ mm).
   * @returns {string} A string representation of the coordinate.
   *
   * @example
   *   const utm = new Utm('31', 'N', 448251, 5411932).toString(4);  // 31 N 448251.0000 5411932.0000
   */
  toString(digits = 0): string {
    const z = this.zone.toString().padStart(2, '0');
    const h = this.hemisphere;
    const e = this.easting.toFixed(digits);
    const n = this.northing.toFixed(digits);

    return `${z} ${h} ${e} ${n}`;
  }
}

/* LatLonUtm - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - */

/**
 * Extends LatLon with method to convert LatLon points to UTM coordinates.
 *
 * @extends LatLon
 */
class LatLonUtm extends LatLonEllipsoidal {
  convergence?: number;
  scale?: number;
  /**
   * Converts latitude/longitude to UTM coordinate.
   *
   * Implements Karney’s method, using Krüger series to order n⁶, giving results accurate to 5nm
   * for distances up to 3900km from the central meridian.
   *
   * @param   {number} [zoneOverride] - Use specified zone rather than zone within which point lies;
   *          note overriding the UTM zone has the potential to result in negative eastings, and
   *          perverse results within Norway/Svalbard exceptions.
   * @returns {Utm} UTM coordinate.
   * @throws  {TypeError} Latitude outside UTM limits.
   *
   * @example
   *   const latlong = new LatLon(48.8582, 2.2945);
   *   const utmCoord = latlong.toUtm(); // 31 N 448252 5411933
   */
  toUtm(zoneOverride?: number): Utm {
    if (!(-80 <= this.lat && this.lat <= 84)) {
      throw new RangeError(`latitude ‘${this.lat}’ outside UTM limits`);
    }

    const falseEasting = 500e3;
    const falseNorthing = 10000e3;
    const { zone, λ0 } = resolveZoneAndCentralMeridian(
      this.lat,
      this.lon,
      zoneOverride,
    );
    const φ = toRadians(this.lat); // latitude ± from equator
    const λ = toRadians(this.lon) - λ0; // longitude ± from central meridian

    // allow alternative ellipsoid to be specified
    const ellipsoid = this.datum
      ? this.datum.ellipsoid
      : (LatLonEllipsoidal.ellipsoids.WGS84 as Ellipsoid); // default to WGS-84 ellipsoid
    const { a } = ellipsoid; // WGS-84: a = 6378137
    const { A, alpha: α, e } = getProjectionConstants(ellipsoid);
    const k0 = 0.9996; // UTM scale on the central meridian

    // ---- easting, northing: Karney 2011 Eq 7-14, 29, 35:
    const cosλ = Math.cos(λ);
    const sinλ = Math.sin(λ);
    const tanλ = Math.tan(λ);
    const τ = Math.tan(φ); // τ ≡ tanφ, τʹ ≡ tanφʹ; prime (ʹ) indicates angles on the conformal sphere
    const σ = Math.sinh(e * Math.atanh((e * τ) / Math.sqrt(1 + τ * τ)));
    const τʹ = τ * Math.sqrt(1 + σ * σ) - σ * Math.sqrt(1 + τ * τ);
    const ξʹ = Math.atan2(τʹ, cosλ);
    const ηʹ = Math.asinh(sinλ / Math.hypot(τʹ, cosλ));
    const {
      xi: ξ,
      eta: η,
      pPrime: pʹ,
      qPrime: qʹ,
    } = evaluateForwardKrugerSeries(α, ξʹ, ηʹ);

    let x = k0 * A * η;
    let y = k0 * A * ξ;

    // ---- convergence: Karney 2011 Eq 23, 24
    const γʹ = Math.atan((τʹ / Math.sqrt(1 + τʹ * τʹ)) * tanλ);
    const γʺ = Math.atan2(qʹ, pʹ);
    const γ = γʹ + γʺ;

    // ---- scale: Karney 2011 Eq 25
    const sinφ = Math.sin(φ);
    const kʹ =
      (Math.sqrt(1 - e * e * sinφ * sinφ) * Math.sqrt(1 + τ * τ)) /
      Math.hypot(τʹ, cosλ);
    const kʺ = (A / a) * Math.hypot(pʹ, qʹ);
    const k = k0 * kʹ * kʺ;

    // ------------
    x = x + falseEasting; // make x relative to false easting
    if (y < 0) {
      y = y + falseNorthing; // make y in southern hemisphere relative to false northing
    }

    // round to reasonable precision
    x = Number(x.toFixed(9)); // nm precision
    y = Number(y.toFixed(9)); // nm precision
    const convergence = Number(toDegrees(γ).toFixed(9));
    const scale = Number(k.toFixed(12));
    const h = this.lat >= 0 ? 'N' : 'S'; // hemisphere

    return new Utm(
      zone,
      h,
      x,
      y,
      this.datum,
      convergence,
      scale,
      zoneOverride !== undefined,
    );
  }
}

/* - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  */

export default Utm;
export {
  compassPoint,
  fromLocale,
  getDmsSeparator,
  parseDms,
  setDmsSeparator,
  toBrng,
  toDms,
  toLat,
  toLocale,
  toLon,
  wrap90,
  wrap180,
  wrap360,
} from './latlon-ellipsoidal-datum';
export { LatLonUtm as LatLon };
