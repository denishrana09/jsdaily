import { ORDER, loadPuzzle } from '../../lib/puzzles.js';

/** One file per bug, with the answer, so a page only downloads the one it shows. */
export const getStaticPaths = () =>
  ORDER.map((slug, i) => ({ params: { n: String(i + 1) }, props: { slug } }));

export async function GET({ props }) {
  return new Response(JSON.stringify(await loadPuzzle(props.slug)), {
    headers: { 'Content-Type': 'application/json' },
  });
}
