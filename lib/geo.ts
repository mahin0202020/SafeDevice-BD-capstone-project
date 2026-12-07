/** Bangladesh bounding box, used to reject nonsense coordinates. */
export const inBangladesh = (lat: number, lon: number) => lat > 20.5 && lat < 26.7 && lon > 88 && lon < 92.8;
