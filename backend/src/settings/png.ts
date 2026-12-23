const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const TRAILER = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
const HEADER_CHUNK = { typeOffset: 12, widthOffset: 16, heightOffset: 20, end: 33 };
const MAX_SIDE = 4096;

export function isPng(data: Uint8Array): boolean {
  const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  if (bytes.length < HEADER_CHUNK.end + TRAILER.length) return false;
  if (!bytes.subarray(0, SIGNATURE.length).equals(SIGNATURE)) return false;
  if (!bytes.subarray(-TRAILER.length).equals(TRAILER)) return false;
  if (bytes.toString('latin1', HEADER_CHUNK.typeOffset, HEADER_CHUNK.widthOffset) !== 'IHDR') {
    return false;
  }
  return [HEADER_CHUNK.widthOffset, HEADER_CHUNK.heightOffset]
    .map((offset) => bytes.readUInt32BE(offset))
    .every((side) => side > 0 && side <= MAX_SIDE);
}
