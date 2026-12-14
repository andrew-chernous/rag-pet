import { readTitle } from '../lib/read-title';

/** Reads the local Markdown preview on the server, where Node can access the file. */
export default async function Home() {
  const title = await readTitle('fixtures/dynamic-routes.md');

  return (
    <main>
      <h1>{title}</h1>
    </main>
  );
}
