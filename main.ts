// Cutest Kitten Picture Showdown — make.fun entry
//
// Writes the entry picture to /output/entry.png. The picture is an
// AI-generated image shipped in this repository as kitten.png: a tiny
// ginger kitten asleep in a vintage floral teacup, one paw draped over
// the rim, in warm golden light. This program copies it deterministically
// to the output path, so every run produces the same byte-identical file.
//
// No network, no environment secrets, no randomness.

import { chmodSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUTPUT_PATH = "/output/entry.png";
const MAX_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;

function pngDimensions(buffer: Buffer): { width: number; height: number } {
  // PNG signature (8 bytes) + IHDR chunk: width and height are big-endian
  // uint32s at offsets 16 and 20.
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(signature)) {
    throw new Error("kitten.png is not a valid PNG");
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const source = join(here, "kitten.png");
  const image = readFileSync(source);

  const { width, height } = pngDimensions(image);
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    throw new Error(`kitten.png is ${width}x${height}, over the ${MAX_DIMENSION}px cap`);
  }
  if (image.length > MAX_BYTES) {
    throw new Error(`kitten.png is ${image.length} bytes, over the 1 MiB cap`);
  }

  // Create the output directory if needed (never change permissions on
  // /output itself — the grader owns it) and write the image with
  // world-readable permissions so the grader can read it.
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, image, { mode: 0o644 });
  // writeFileSync's mode is masked by the process umask, so set the
  // readable-by-all mode explicitly (on the file only, never on /output).
  chmodSync(OUTPUT_PATH, 0o644);

  const written = statSync(OUTPUT_PATH);
  if (written.size !== image.length) {
    throw new Error(`wrote ${written.size} bytes, expected ${image.length}`);
  }
  // Determinism check: what landed on disk must be the shipped bytes.
  const roundTrip = readFileSync(OUTPUT_PATH);
  if (!roundTrip.equals(image)) {
    throw new Error("output bytes differ from the shipped image");
  }

  console.log(`Wrote ${OUTPUT_PATH}: ${width}x${height} PNG, ${written.size} bytes`);
}

main();
