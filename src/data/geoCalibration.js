/**
 * Georeferencing & GPS Calibration Configuration
 *
 * Map image coordinate space: 1024 x 576 pixels (matching the annotated satellite reference).
 *
 * Calibrated with 3 user-measured WGS84 Ground Control Points (East Gate,
 * C Block Main Entrance Forecourt, and Northwest Walkway Corner).
 * Adding the 4th check point (Southeast Football Ground Corner) is optional for extra accuracy verification.
 */
export const GEO_CALIBRATION = {
  datum: 'WGS84',
  imageSpace: { width: 1024, height: 576 },
  maxAcceptableAccuracyMeters: 45,
  maxNetworkSnapMeters: 65,

  controlPoints: [
    {
      id: 'gcp-east-gate',
      label: 'East Campus Gate (Approach Road threshold)',
      whereToStand: 'Center of the blue path at the northeast gate opening to the main road.',
      lat: 12.967476,
      lng: 77.713919,
      mapX: 962,
      mapY: 90,
    },
    {
      id: 'gcp-c-main-entrance',
      label: 'C Block Main Entrance Forecourt',
      whereToStand: 'Southern tip of the west blue walkway directly in front of C Block Main Entrance.',
      lat: 12.965907,
      lng: 77.711554,
      mapX: 327,
      mapY: 487,
    },
    {
      id: 'gcp-nw-corner',
      label: 'Northwest Walkway Corner (E Block / Sitting Area)',
      whereToStand: 'Northwest intersection of the blue paths just northeast of E Block.',
      lat: 12.966981533067864,
      lng: 77.71112111275914,
      mapX: 234,
      mapY: 204,
    },
    {
      id: 'gcp-se-football',
      label: 'Southeast Football Ground Corner (optional 4th check point)',
      whereToStand: 'Intersection of the central blue spine and south football walkway between B Block and A Block.',
      lat: null,
      lng: null,
      mapX: 504,
      mapY: 400,
    },
  ],
}
