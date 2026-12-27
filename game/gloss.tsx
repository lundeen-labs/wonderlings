/**
 * The white shine on a drawn piece (a banana, a stone, a little monkey): one soft ellipse, turned. Shared by
 * the piece drawings in `art.tsx` and `littleMonkey.tsx`. Inputs: the centre, the radii and the turn in degrees.
 */
export function Gloss({ cx, cy, rx, ry, rotate = -30 }: { cx: number; cy: number; rx: number; ry: number; rotate?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFFFF" opacity={0.55} transform={`rotate(${rotate} ${cx} ${cy})`} />;
}
