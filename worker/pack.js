// The one file format of the chat's search: a short JSON header, then plain arrays of numbers and bytes.
//
// A Worker on Cloudflare's free plan has about ten milliseconds of CPU time for a question. Reading megabytes of JSON would
// spend all of it, and a view on an array of numbers costs nothing. The site's build writes these files, the Worker reads
// them, and the Worker keeps its own vectors in the same form.
//
//   4 bytes   length of the header
//   header    JSON, with { name: [type, start, count] } for each array under "arrays"
//   arrays    each starting at a multiple of 8, counted from the end of the header

const TYPES = { u8: Uint8Array, i8: Int8Array, u16: Uint16Array, u32: Uint32Array, f32: Float32Array }
const typeOf = (array) => Object.keys(TYPES).find((k) => array instanceof TYPES[k])
const up = (n) => Math.ceil(n / 8) * 8

export function pack(header, arrays) {
  const places = {}
  let at = 0
  for (const [name, array] of Object.entries(arrays)) {
    places[name] = [typeOf(array), at, array.length]
    at = up(at + array.byteLength)
  }
  const head = new TextEncoder().encode(JSON.stringify({ ...header, arrays: places }))
  const start = up(4 + head.length)
  const out = new Uint8Array(start + at)
  new DataView(out.buffer).setUint32(0, head.length, true)
  out.set(head, 4)
  for (const [name, array] of Object.entries(arrays)) {
    out.set(new Uint8Array(array.buffer, array.byteOffset, array.byteLength), start + places[name][1])
  }
  return out
}

// The header and the arrays by name. The arrays are views on the buffer, so nothing is copied. Throws on anything that is
// not a whole file of this form.
export function unpack(buffer) {
  const length = new DataView(buffer).getUint32(0, true)
  const { arrays, ...header } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)))
  const start = up(4 + length)
  const out = { header }
  for (const [name, [type, at, count]] of Object.entries(arrays)) out[name] = new TYPES[type](buffer, start + at, count)
  return out
}
