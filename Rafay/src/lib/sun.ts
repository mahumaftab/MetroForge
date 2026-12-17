const RAD = Math.PI / 180;
const DAY_MS = 1000 * 60 * 60 * 24;
const J1970 = 2440588;
const J2000 = 2451545;
const OBLIQUITY = RAD * 23.4397;

function toJulian(date: Date): number {
  return date.valueOf() / DAY_MS - 0.5 + J1970;
}
function toDays(date: Date): number {
  return toJulian(date) - J2000;
}

function rightAscension(l: number, b: number): number {
  return Math.atan2(
    Math.sin(l) * Math.cos(OBLIQUITY) - Math.tan(b) * Math.sin(OBLIQUITY),
    Math.cos(l),
  );
}
function declination(l: number, b: number): number {
  return Math.asin(
    Math.sin(b) * Math.cos(OBLIQUITY) + Math.cos(b) * Math.sin(OBLIQUITY) * Math.sin(l),
  );
}
function siderealTime(d: number, lw: number): number {
  return RAD * (280.16 + 360.9856235 * d) - lw;
}
function solarMeanAnomaly(d: number): number {
  return RAD * (357.5291 + 0.98560028 * d);
}
function eclipticLongitude(M: number): number {
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const P = RAD * 102.9372;
  return M + C + P + Math.PI;
}

export interface SunPosition {

  altitude: number;

  azimuth: number;
}

export function getSunPosition(date: Date, lat: number, lon: number): SunPosition {
  const lw = RAD * -lon;
  const phi = RAD * lat;
  const d = toDays(date);

  const M = solarMeanAnomaly(d);
  const L = eclipticLongitude(M);
  const dec = declination(L, 0);
  const ra = rightAscension(L, 0);
  const H = siderealTime(d, lw) - ra;

  return {
    azimuth: Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)),
    altitude: Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)),
  };
}

export interface SunVector {

  x: number;
  y: number;
  z: number;

  altitude: number;
  azimuth: number;
}

export function sunDirection(date: Date, lat: number, lon: number): SunVector {
  const pos = getSunPosition(date, lat, lon);
  const bearing = Math.PI + pos.azimuth;
  const ca = Math.cos(pos.altitude);
  return {
    x: Math.sin(bearing) * ca,
    y: Math.sin(pos.altitude),
    z: -Math.cos(bearing) * ca,
    altitude: pos.altitude,
    azimuth: pos.azimuth,
  };
}

export function dateFromLocal(
  year: number,
  month: number,
  day: number,
  hour: number,
  utcOffsetMinutes: number,
): Date {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);

  const utc = Date.UTC(year, month - 1, day, h, m) - utcOffsetMinutes * 60 * 1000;
  return new Date(utc);
}

export function estimateUtcOffsetMinutes(lon: number): number {
  return Math.round(lon / 15) * 60;
}
